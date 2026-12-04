import { Router } from 'express';
import db from '../../config/db.js';
import { ah } from '../../utils/asyncHandler.js';
import { AppError } from '../../middleware/error.js';

const r = Router();

r.get('/', ah(async (req, res) => {
  const q = db('companies as c').orderBy('c.created_at', 'desc').limit(300).select('c.id', 'c.name', 'c.company_type', 'c.created_at',
    db.raw('(select count(*) from customers where company_id = c.id)::int as contacts'),
    db.raw('(select count(*) from inquiries where company_id = c.id)::int as inquiries'),
    db.raw("(select count(*) from quotations qu join customers cu on cu.id = qu.customer_id where cu.company_id = c.id)::int as quotations"),
    db.raw('(select count(*) from orders o join customers cu on cu.id = o.customer_id where cu.company_id = c.id)::int as orders'));
  if (req.query.q) q.where('c.name', 'ilike', `%${req.query.q}%`);
  res.json(await q);
}));

r.get('/:id', ah(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const company = await db('companies').where({ id }).first();
  if (!company) throw new AppError(404, 'Company not found');
  const [contacts, inquiries, quotations, orders] = await Promise.all([
    db('customers').where({ company_id: id }).select('id', 'full_name', 'email', 'phone'),
    db('inquiries').where({ company_id: id }).orderBy('created_at', 'desc').select('id', 'reference', 'status', 'estimated_quantity', 'created_at'),
    db('quotations as q').join('customers as cu', 'cu.id', 'q.customer_id').where('cu.company_id', id).orderBy('q.created_at', 'desc').select('q.id', 'q.reference', 'q.status', 'q.created_at'),
    db('orders as o').join('customers as cu', 'cu.id', 'o.customer_id').where('cu.company_id', id).orderBy('o.created_at', 'desc').select('o.id', 'o.reference', 'o.stage', 'o.total_amount'),
  ]);
  res.json({ company, contacts, inquiries, quotations, orders });
}));

export default r;
