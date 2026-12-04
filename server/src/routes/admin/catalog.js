import { Router } from 'express';
import db from '../../config/db.js';
import { ah } from '../../utils/asyncHandler.js';
import { AppError } from '../../middleware/error.js';
import { uploadProductImage, hasValidImageBuffer } from '../../middleware/upload.js';
import cloudinary from '../../config/cloudinary.js';
import crypto from 'node:crypto';
import { productSchema, categorySchema } from '../../validators/schemas.js';
import { slugify } from '../../utils/calc.js';

const r = Router();

async function uniqueSlug(trx, table, name, ignoreId) {
  const base = slugify(name);
  let slug = base;
  for (let n = 2; ; n++) {
    const q = trx(table).where({ slug });
    if (ignoreId) q.whereNot({ id: ignoreId });
    if (!(await q.first('id'))) return slug;
    slug = `${base}-${n}`;
  }
}

// ---- categories
r.get('/categories', ah(async (req, res) => res.json(await db('categories').orderBy('sort_order').orderBy('name'))));

r.post('/categories', ah(async (req, res) => {
  const d = categorySchema.parse(req.body);
  const slug = await uniqueSlug(db, 'categories', d.name);
  const [row] = await db('categories').insert({ slug, name: d.name, description: d.description, sort_order: d.sortOrder, is_active: d.isActive }).returning('*');
  res.status(201).json(row);
}));

r.put('/categories/:id', ah(async (req, res) => {
  const d = categorySchema.parse(req.body);
  const [row] = await db('categories').where({ id: Number(req.params.id) || 0 }).update({ name: d.name, description: d.description, sort_order: d.sortOrder, is_active: d.isActive }).returning('*');
  if (!row) throw new AppError(404, 'Category not found');
  res.json(row);
}));

// ---- product image upload (returns a URL the product form then stores)
// ---- product image upload to Cloudinary
r.post('/products/upload-image', uploadProductImage, ah(async (req, res) => {
  if (!req.file) throw new AppError(400, 'No image provided.');

  if (!hasValidImageBuffer(req.file.buffer, req.file.mimetype)) {
    throw new AppError(400, 'The uploaded file is not a valid image.');
  }

  const result = await cloudinary.uploader.upload(
    `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`,
    {
      folder: 'maison-abay/products',
      public_id: crypto.randomUUID(),
      resource_type: 'image',
    }
  );

  res.status(201).json({ url: result.secure_url });
}));

// ---- products
r.get('/products', ah(async (req, res) => {
  res.json(await db('products as p').join('categories as c', 'c.id', 'p.category_id').orderBy('p.name').select('p.id', 'p.name', 'p.slug', 'p.status', 'p.moq', 'p.indicative_min', 'p.indicative_max', 'p.category_id', 'c.name as category_name'));
}));

r.get('/products/:id', ah(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const p = await db('products').where({ id }).first();
  if (!p) throw new AppError(404, 'Product not found');
  const [images, options] = await Promise.all([
    db('product_images').where({ product_id: id }).orderBy('sort_order', 'id').pluck('url'),
    db('customization_options').where({ product_id: id }).select('name', 'description'),
  ]);
  res.json({ ...p, imageUrls: images, customizationOptions: options });
}));

async function saveRelations(trx, id, d) {
  await trx('product_images').where({ product_id: id }).del();
  await trx('customization_options').where({ product_id: id }).del();
  if (d.imageUrls.length) await trx('product_images').insert(d.imageUrls.map((url, i) => ({ product_id: id, url, sort_order: i })));
  if (d.customizationOptions.length) await trx('customization_options').insert(d.customizationOptions.map((o) => ({ product_id: id, name: o.name, description: o.description || null })));
}

const productRow = (d) => ({ category_id: d.categoryId, name: d.name, description: d.description, features: JSON.stringify(d.features), indicative_min: d.indicativeMin ?? null, indicative_max: d.indicativeMax ?? null, moq: d.moq, status: d.status });

function checkPrices(d) {
  if (d.indicativeMin != null && d.indicativeMax != null && d.indicativeMax < d.indicativeMin) throw new AppError(400, 'Maximum price cannot be lower than minimum price.', { indicativeMax: 'Must be at least the minimum' });
}

r.post('/products', ah(async (req, res) => {
  const d = productSchema.parse(req.body);
  checkPrices(d);
  const id = await db.transaction(async (trx) => {
    const slug = await uniqueSlug(trx, 'products', d.name);
    const [p] = await trx('products').insert({ ...productRow(d), slug }).returning('id');
    await saveRelations(trx, p.id, d);
    return p.id;
  });
  res.status(201).json({ id });
}));

r.put('/products/:id', ah(async (req, res) => {
  const d = productSchema.parse(req.body);
  checkPrices(d);
  const id = Number(req.params.id) || 0;
  await db.transaction(async (trx) => {
    const n = await trx('products').where({ id }).update(productRow(d));
    if (!n) throw new AppError(404, 'Product not found');
    await saveRelations(trx, id, d);
  });
  res.json({ ok: true });
}));

// "Delete" archives the product so past inquiries and quotations keep their references.
r.delete('/products/:id', ah(async (req, res) => {
  const n = await db('products').where({ id: Number(req.params.id) || 0 }).update({ status: 'ARCHIVED' });
  if (!n) throw new AppError(404, 'Product not found');
  res.json({ ok: true });
}));

export default r;
