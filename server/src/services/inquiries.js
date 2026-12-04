import db from '../config/db.js';
import { budgetRange } from '../utils/calc.js';
import { AppError } from '../middleware/error.js';

const nextRef = async (trx, seq, prefix) => {
  const { rows } = await trx.raw(`select nextval('${seq}') as n`);
  return `${prefix}-${new Date().getFullYear()}-${String(rows[0].n).padStart(6, '0')}`;
};

export async function findByKey(key) {
  if (!key) return null;
  return db('inquiries').where({ idempotency_key: key }).first();
}

// Creates company, customer, optional gift package, inquiry, items and attachment in ONE transaction.
export async function createInquiry(d, file) {
  try {
    return await db.transaction(async (trx) => {
      const email = d.email.toLowerCase();
      let company = await trx('companies').whereRaw('lower(name) = lower(?)', [d.companyName]).first();
      if (!company) [company] = await trx('companies').insert({ name: d.companyName, company_type: d.companyType }).returning('*');

      let customer = await trx('customers').where({ company_id: company.id, email }).first();
      if (!customer) {
        [customer] = await trx('customers').insert({ company_id: company.id, full_name: d.contactName, email, phone: d.phone }).returning('*');
      } else {
        await trx('customers').where({ id: customer.id }).update({ full_name: d.contactName, phone: d.phone });
      }

      let items = [...d.items];
      let packageId = null;
      if (d.package) {
        const [pkg] = await trx('gift_packages')
          .insert({
            packaging_style: d.package.packagingStyle,
            colors: d.package.colors || null,
            branding_notes: d.package.brandingNotes || null,
            personal_message: d.package.personalMessage || null,
            occasion: d.package.occasion || d.occasion || null,
            package_count: d.package.packageCount,
          })
          .returning('id');
        packageId = pkg.id;
        if (items.length) await trx('gift_package_items').insert(items.map((i) => ({ package_id: packageId, product_id: i.productId, quantity: i.quantity })));
      }

      if (items.length) {
        const ids = [...new Set(items.map((i) => i.productId))];
        const found = await trx('products').whereIn('id', ids).whereNot('status', 'ARCHIVED').pluck('id');
        if (found.length !== ids.length) {
          throw new AppError(400, 'One or more selected products are no longer available.');
        }
      }

      const reference = await nextRef(trx, 'inquiry_ref_seq', 'INQ');
      const [inq] = await trx('inquiries')
        .insert({
          reference,
          company_id: company.id,
          customer_id: customer.id,
          source: d.source,
          category_id: d.categoryId || null,
          occasion: d.occasion || d.package?.occasion || null,
          estimated_quantity: d.estimatedQuantity,
          budget_per_package: d.budgetPerPackage || null,
          total_budget: d.totalBudget || null,
          budget_range: budgetRange(d.budgetPerPackage),
          customization_requirements: d.customizationRequirements || null,
          delivery_location: d.deliveryLocation,
          preferred_delivery_date: d.preferredDeliveryDate || null,
          notes: d.notes || null,
          gift_package_id: packageId,
          idempotency_key: d.idempotencyKey || null,
        })
        .returning('*');

      if (items.length) await trx('inquiry_items').insert(items.map((i) => ({ inquiry_id: inq.id, product_id: i.productId, quantity: i.quantity })));
      if (file) {
        await trx('inquiry_attachments').insert({
          inquiry_id: inq.id,
          original_name: String(file.originalname).slice(0, 200),
          stored_name: file.filename,
          mime_type: file.mimetype,
          size_bytes: file.size,
        });
      }
      await trx('activity_logs').insert({ inquiry_id: inq.id, action: 'INQUIRY_CREATED', details: JSON.stringify({ source: d.source }) });
      return { reference: inq.reference, id: inq.id, duplicate: false };
    });
  } catch (e) {
    // Two identical submissions racing: the unique key rejects the second; return the first.
    if (e.code === '23505' && d.idempotencyKey) {
      const ex = await findByKey(d.idempotencyKey);
      if (ex) return { reference: ex.reference, id: ex.id, duplicate: true };
    }
    throw e;
  }
}
