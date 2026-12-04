import { Router } from 'express';
import db from '../../config/db.js';
import { ah } from '../../utils/asyncHandler.js';
import { AppError } from '../../middleware/error.js';
import { quotationSchema, quotationStatusSchema, orderStageSchema } from '../../validators/schemas.js';
import { quoteTotals } from '../../utils/calc.js';
import { streamQuotePdf } from '../../services/quotePdf.js';
import { sendQuotationEmail } from '../../services/mail.js';

export const quotations = Router();
export const orders = Router();

const nextRef = async (trx, seq, prefix) => {
  const { rows } = await trx.raw(`select nextval('${seq}') as n`);
  return `${prefix}-${new Date().getFullYear()}-${String(rows[0].n).padStart(6, '0')}`;
};

const itemRows = (id, items) => items.map((i) => ({ quotation_id: id, product_id: i.productId || null, description: i.description, quantity: i.quantity, unit_price: i.unitPrice }));

async function loadQuotation(id) {
  const q = await db('quotations as q').join('customers as cu', 'cu.id', 'q.customer_id').join('companies as c', 'c.id', 'cu.company_id').where('q.id', id)
    .select('q.*', 'cu.full_name as customer_name', 'cu.email as customer_email', 'c.name as company_name').first();
  if (!q) throw new AppError(404, 'Quotation not found');
  q.items = await db('quotation_items').where({ quotation_id: id }).orderBy('id');
  q.totals = quoteTotals(q.items, q.discount_percent);
  return q;
}

quotations.get('/', ah(async (req, res) => {
  const rows = await db('quotations as q').join('customers as cu', 'cu.id', 'q.customer_id').join('companies as c', 'c.id', 'cu.company_id').join('inquiries as i', 'i.id', 'q.inquiry_id')
    .orderBy('q.created_at', 'desc').limit(200)
    .select('q.id', 'q.reference', 'q.status', 'q.valid_until', 'q.created_at', 'q.inquiry_id', 'i.reference as inquiry_reference', 'c.name as company_name',
      db.raw('(select coalesce(sum(quantity*unit_price),0) * (1 - q.discount_percent/100) from quotation_items where quotation_id = q.id) as total'),
      db.raw('(select id from orders where quotation_id = q.id) as order_id'));
  res.json(rows);
}));

quotations.post('/', ah(async (req, res) => {
  const d = quotationSchema.parse(req.body);
  if (!d.inquiryId) throw new AppError(400, 'inquiryId is required');
  const id = await db.transaction(async (trx) => {
    const inq = await trx('inquiries').where({ id: d.inquiryId }).forUpdate().first();
    if (!inq) throw new AppError(404, 'Inquiry not found');
    const reference = await nextRef(trx, 'quotation_ref_seq', 'QUO');
    const [q] = await trx('quotations').insert({ reference, inquiry_id: inq.id, customer_id: inq.customer_id, discount_percent: d.discountPercent, terms: d.terms || null, notes: d.notes || null, valid_until: d.validUntil || null, created_by: req.admin.id }).returning('id');
    await trx('quotation_items').insert(itemRows(q.id, d.items));
    if (['NEW', 'UNDER_REVIEW'].includes(inq.status)) {
      await trx('inquiries').where({ id: inq.id }).update({ status: 'QUOTATION_PREPARATION' });
      await trx('activity_logs').insert({ inquiry_id: inq.id, admin_id: req.admin.id, action: 'STATUS_CHANGED', details: JSON.stringify({ from: inq.status, to: 'QUOTATION_PREPARATION' }) });
    }
    await trx('activity_logs').insert({ inquiry_id: inq.id, admin_id: req.admin.id, action: 'QUOTATION_CREATED', details: JSON.stringify({ reference }) });
    return q.id;
  });
  res.status(201).json({ id });
}));

quotations.get('/:id', ah(async (req, res) => res.json(await loadQuotation(Number(req.params.id) || 0))));

quotations.put('/:id', ah(async (req, res) => {
  const d = quotationSchema.parse(req.body);
  const id = Number(req.params.id) || 0;
  await db.transaction(async (trx) => {
    const cur = await trx('quotations').where({ id }).forUpdate().first();
    if (!cur) throw new AppError(404, 'Quotation not found');
    if (['ACCEPTED'].includes(cur.status)) throw new AppError(409, 'An accepted quotation can no longer be edited.');
    await trx('quotations').where({ id }).update({ discount_percent: d.discountPercent, terms: d.terms || null, notes: d.notes || null, valid_until: d.validUntil || null });
    await trx('quotation_items').where({ quotation_id: id }).del();
    await trx('quotation_items').insert(itemRows(id, d.items));
  });
  res.json({ ok: true });
}));

// Status changes keep the parent inquiry's pipeline status in step.
const INQUIRY_STATUS_FOR = { SENT: 'QUOTATION_SENT', ACCEPTED: 'APPROVED', REJECTED: 'REJECTED' };
quotations.patch('/:id/status', ah(async (req, res) => {
  const { status } = quotationStatusSchema.parse(req.body);
  const id = Number(req.params.id) || 0;
  let notify = null;
  await db.transaction(async (trx) => {
    const q = await trx('quotations').where({ id }).forUpdate().first();
    if (!q) throw new AppError(404, 'Quotation not found');
    await trx('quotations').where({ id }).update({ status });
    const next = INQUIRY_STATUS_FOR[status];
    if (next) {
      await trx('inquiries').where({ id: q.inquiry_id }).update({ status: next });
      await trx('activity_logs').insert({ inquiry_id: q.inquiry_id, admin_id: req.admin.id, action: 'QUOTATION_' + status, details: JSON.stringify({ reference: q.reference }) });
    }
    if (status === 'SENT') {
      const cu = await trx('customers').where({ id: q.customer_id }).first();
      notify = { to: cu.email, name: cu.full_name, reference: q.reference, validUntil: q.valid_until ? new Date(q.valid_until).toISOString().slice(0, 10) : null };
    }
  });
  if (notify) sendQuotationEmail(notify).catch(() => {});
  res.json({ ok: true });
}));

quotations.get('/:id/pdf', ah(async (req, res) => streamQuotePdf(res, await loadQuotation(Number(req.params.id) || 0))));

// Turn an ACCEPTED quotation into an order (one order per quotation).
quotations.post('/:id/order', ah(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const orderId = await db.transaction(async (trx) => {
    const q = await trx('quotations').where({ id }).forUpdate().first();
    if (!q) throw new AppError(404, 'Quotation not found');
    if (q.status !== 'ACCEPTED') throw new AppError(409, 'Only accepted quotations can become orders.');
    if (await trx('orders').where({ quotation_id: id }).first('id')) throw new AppError(409, 'An order already exists for this quotation.');
    const items = await trx('quotation_items').where({ quotation_id: id });
    const reference = await nextRef(trx, 'order_ref_seq', 'ORD');
    const [o] = await trx('orders').insert({ reference, quotation_id: id, customer_id: q.customer_id, total_amount: quoteTotals(items, q.discount_percent).total }).returning('id');
    await trx('order_items').insert(items.map((i) => ({ order_id: o.id, product_id: i.product_id, description: i.description, quantity: i.quantity, unit_price: i.unit_price })));
    await trx('activity_logs').insert({ inquiry_id: q.inquiry_id, admin_id: req.admin.id, action: 'ORDER_CREATED', details: JSON.stringify({ reference }) });
    return o.id;
  });
  res.status(201).json({ id: orderId });
}));

orders.get('/', ah(async (req, res) => {
  res.json(await db('orders as o').join('customers as cu', 'cu.id', 'o.customer_id').join('companies as c', 'c.id', 'cu.company_id').join('quotations as q', 'q.id', 'o.quotation_id')
    .orderBy('o.created_at', 'desc').limit(200).select('o.id', 'o.reference', 'o.stage', 'o.total_amount', 'o.created_at', 'c.name as company_name', 'q.reference as quotation_reference'));
}));

orders.patch('/:id/stage', ah(async (req, res) => {
  const { stage } = orderStageSchema.parse(req.body);
  const n = await db('orders').where({ id: Number(req.params.id) || 0 }).update({ stage });
  if (!n) throw new AppError(404, 'Order not found');
  res.json({ ok: true });
}));
