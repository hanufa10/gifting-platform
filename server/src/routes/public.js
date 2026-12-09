import { Router } from 'express';
import db from '../config/db.js';
import { ah } from '../utils/asyncHandler.js';
import { AppError } from '../middleware/error.js';
import { formLimiter } from '../middleware/rateLimit.js';
import { uploadLogo, hasValidSignature, removeFile } from '../middleware/upload.js';
import { inquirySchema, contactSchema } from '../validators/schemas.js';
import { createInquiry, findByKey } from '../services/inquiries.js';
import { sendInquiryEmails, sendContactEmails } from '../services/mail.js';

const r = Router();

r.get('/categories', ah(async (req, res) => {
  res.json(await db('categories').where({ is_active: true }).orderBy('sort_order').select('id', 'slug', 'name', 'description'));
}));

const productSelect = (q) =>
  q.select('p.id', 'p.slug', 'p.name', 'p.description', 'p.indicative_min', 'p.indicative_max', 'p.moq', 'p.status',
    'c.slug as category_slug', 'c.name as category_name',
    db.raw('(select url from product_images i where i.product_id = p.id order by sort_order, id limit 1) as image_url'));

r.get('/products', ah(async (req, res) => {
  const q = db('products as p').join('categories as c', 'c.id', 'p.category_id').whereNot('p.status', 'ARCHIVED').where('c.is_active', true);
  if (req.query.category) q.where('c.slug', String(req.query.category));
  if (req.query.q) q.whereRaw('(p.name ilike ? or p.description ilike ?)', [`%${req.query.q}%`, `%${req.query.q}%`]);
  if (req.query.limit) q.limit(Math.min(Number(req.query.limit) || 12, 50));
  res.json(await productSelect(q).orderBy('c.sort_order').orderBy('p.name'));
}));

r.get('/products/:slug', ah(async (req, res) => {
  const base = db('products as p').join('categories as c', 'c.id', 'p.category_id').where('p.slug', req.params.slug).whereNot('p.status', 'ARCHIVED');
  const product = await productSelect(base).select('p.features', 'p.category_id').first();
  if (!product) throw new AppError(404, 'Product not found');
  const [images, options, related] = await Promise.all([
    db('product_images').where({ product_id: product.id }).orderBy('sort_order', 'id').select('url', 'alt'),
    db('customization_options').where({ product_id: product.id }).select('name', 'description'),
    productSelect(db('products as p').join('categories as c', 'c.id', 'p.category_id').where('p.category_id', product.category_id).whereNot('p.id', product.id).whereNot('p.status', 'ARCHIVED').limit(4)),
  ]);
  res.json({ ...product, images, options, related });
}));

// Plain text fields arrive as multipart strings; items/package arrive as JSON strings.
function parseInquiryBody(body) {
  const out = {};
  for (const [k, v] of Object.entries(body)) if (v !== '' && v !== undefined) out[k] = v;
  for (const k of ['items', 'package']) {
    if (typeof out[k] === 'string') {
      try { out[k] = JSON.parse(out[k]); } catch { throw new AppError(400, `Invalid ${k} data.`); }
    }
  }
  return out;
}

r.post('/inquiries', formLimiter, uploadLogo, ah(async (req, res) => {
  const file = req.file;
  try {
    if (file && !hasValidSignature(file.path)) throw new AppError(400, 'The uploaded file is not a valid PNG, JPG, WEBP or PDF.');
    const data = inquirySchema.parse(parseInquiryBody(req.body));
    const existing = await findByKey(data.idempotencyKey);
    if (existing) {
      if (file) removeFile(file.path);
      return res.status(200).json({ reference: existing.reference, duplicate: true });
    }
    const result = await createInquiry(data, file);
    if (result.duplicate && file) removeFile(file.path);
    if (!result.duplicate) sendInquiryEmails(data && { ...data, reference: result.reference }).catch(() => {});
    res.status(result.duplicate ? 200 : 201).json({ reference: result.reference, duplicate: result.duplicate });
  } catch (e) {
    if (file) removeFile(file.path);
    throw e;
  }
}));

r.post('/contact', formLimiter, ah(async (req, res) => {
  const d = contactSchema.parse(req.body);
  await db('contact_messages').insert({ full_name: d.fullName, company_name: d.companyName || null, email: d.email.toLowerCase(), phone: d.phone || null, subject: d.subject, message: d.message });
  sendContactEmails(d).catch(() => {});
  res.status(201).json({ ok: true });
}));

const SITE_URL = 'https://gifting-platform-psi.vercel.app';

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

r.get('/sitemap.xml', ah(async (req, res) => {
  const products = await db('products as p')
  .join('categories as c', 'c.id', 'p.category_id')
  .whereIn('p.status', ['AVAILABLE', 'MADE_TO_ORDER'])
  .where('c.is_active', true)
  .select('p.slug', 'p.updated_at');

  const staticUrls = [
    '/',
    '/about',
    '/collections',
    '/gift-builder',
    '/quote',
    '/contact',
  ];

  const urls = [
    ...staticUrls.map((path) => ({
      loc: `${SITE_URL}${path}`,
    })),

    ...products.map((product) => ({
      loc: `${SITE_URL}/collections/${encodeURIComponent(product.slug)}`,
      lastmod: product.updated_at,
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `
  <url>
    <loc>${escapeXml(url.loc)}</loc>
    ${url.lastmod ? `<lastmod>${new Date(url.lastmod).toISOString()}</lastmod>` : ''}
  </url>`).join('')}
</urlset>`;

  res.set('Content-Type', 'application/xml; charset=utf-8');
  res.send(xml);
}));

export default r;
