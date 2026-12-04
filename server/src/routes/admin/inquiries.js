import { Router } from 'express';
import path from 'node:path';
import db from '../../config/db.js';
import { ah } from '../../utils/asyncHandler.js';
import { AppError } from '../../middleware/error.js';
import { PRIVATE_DIR } from '../../middleware/upload.js';
import { statusSchema, noteSchema, INQUIRY_STATUSES } from '../../validators/schemas.js';

const r = Router();

r.get('/', ah(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const size = 20;
  const q = db('inquiries as i').join('companies as c', 'c.id', 'i.company_id').join('customers as cu', 'cu.id', 'i.customer_id').leftJoin('categories as cat', 'cat.id', 'i.category_id');
  if (req.query.status && INQUIRY_STATUSES.includes(req.query.status)) q.where('i.status', req.query.status);
  if (req.query.source) q.where('i.source', String(req.query.source));
  if (req.query.category) q.where('i.category_id', Number(req.query.category) || 0);
  if (req.query.q) {
    const s = `%${req.query.q}%`;
    q.whereRaw('(c.name ilike ? or i.reference ilike ? or cu.email ilike ? or cu.full_name ilike ?)', [s, s, s, s]);
  }
  const [{ n }] = await q.clone().count('* as n');
  const rows = await q.select('i.id', 'i.reference', 'i.status', 'i.source', 'i.estimated_quantity', 'i.budget_range', 'i.created_at', 'c.name as company_name', 'cu.full_name as contact_name', 'cu.email', 'cat.name as category_name').orderBy('i.created_at', 'desc').limit(size).offset((page - 1) * size);
  res.json({ rows, total: Number(n), page, pages: Math.max(Math.ceil(Number(n) / size), 1) });
}));

// Customer logos are private: only authenticated admins can fetch them.
r.get('/attachments/:id', ah(async (req, res) => {
  const a = await db('inquiry_attachments').where({ id: Number(req.params.id) || 0 }).first();
  if (!a) throw new AppError(404, 'File not found');
  res.setHeader('Content-Type', a.mime_type);
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(a.original_name)}"`);
  res.sendFile(path.join(PRIVATE_DIR, path.basename(a.stored_name)));
}));

r.get('/:id', ah(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const inquiry = await db('inquiries as i').join('companies as c', 'c.id', 'i.company_id').join('customers as cu', 'cu.id', 'i.customer_id').leftJoin('categories as cat', 'cat.id', 'i.category_id')
    .where('i.id', id).select('i.*', 'c.name as company_name', 'c.company_type', 'cu.full_name as contact_name', 'cu.email', 'cu.phone', 'cat.name as category_name').first();
  if (!inquiry) throw new AppError(404, 'Inquiry not found');
  const [items, attachments, notes, history, quotations, pkg] = await Promise.all([
    db('inquiry_items as ii').join('products as p', 'p.id', 'ii.product_id').where('ii.inquiry_id', id).select('ii.product_id', 'ii.quantity', 'p.name', 'p.indicative_min'),
    db('inquiry_attachments').where({ inquiry_id: id }).select('id', 'original_name', 'mime_type', 'size_bytes'),
    db('admin_notes as n').leftJoin('administrators as a', 'a.id', 'n.admin_id').where('n.inquiry_id', id).orderBy('n.created_at', 'desc').select('n.id', 'n.note', 'n.is_qualification', 'n.created_at', 'a.full_name as author'),
    db('activity_logs as l').leftJoin('administrators as a', 'a.id', 'l.admin_id').where('l.inquiry_id', id).orderBy('l.created_at', 'desc').select('l.action', 'l.details', 'l.created_at', 'a.full_name as author'),
    db('quotations as q').where('q.inquiry_id', id).orderBy('q.created_at', 'desc').select('q.id', 'q.reference', 'q.status', 'q.valid_until', 'q.discount_percent', db.raw('(select coalesce(sum(quantity*unit_price),0) from quotation_items where quotation_id = q.id) as subtotal'), db.raw('(select id from orders where quotation_id = q.id) as order_id')),
    inquiry.gift_package_id ? db('gift_packages').where({ id: inquiry.gift_package_id }).first() : null,
  ]);
  res.json({ inquiry, items, attachments, notes, history, quotations, package: pkg });
}));

r.patch('/:id/status', ah(async (req, res) => {
  const { status } = statusSchema.parse(req.body);
  const id = Number(req.params.id) || 0;
  await db.transaction(async (trx) => {
    const cur = await trx('inquiries').where({ id }).forUpdate().first();
    if (!cur) throw new AppError(404, 'Inquiry not found');
    await trx('inquiries').where({ id }).update({ status });
    await trx('activity_logs').insert({ inquiry_id: id, admin_id: req.admin.id, action: 'STATUS_CHANGED', details: JSON.stringify({ from: cur.status, to: status }) });
  });
  res.json({ ok: true });
}));

r.post('/:id/notes', ah(async (req, res) => {
  const { note, isQualification } = noteSchema.parse(req.body);
  const id = Number(req.params.id) || 0;
  const exists = await db('inquiries').where({ id }).first('id');
  if (!exists) throw new AppError(404, 'Inquiry not found');
  await db.transaction(async (trx) => {
    await trx('admin_notes').insert({ inquiry_id: id, admin_id: req.admin.id, note, is_qualification: isQualification });
    await trx('activity_logs').insert({ inquiry_id: id, admin_id: req.admin.id, action: isQualification ? 'QUALIFICATION_NOTE_ADDED' : 'NOTE_ADDED', details: '{}' });
  });
  res.status(201).json({ ok: true });
}));

export default r;
