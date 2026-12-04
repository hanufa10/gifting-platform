import { Router } from 'express';
import db from '../../config/db.js';
import { ah } from '../../utils/asyncHandler.js';
import { BUDGET_RANGES } from '../../utils/calc.js';

const r = Router();
const rows = async (sql, b = []) => (await db.raw(sql, b)).rows;
const one = async (sql, b = []) => (await rows(sql, b))[0];
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : 0);

async function funnel() {
  const f = await one(`select
    (select count(*) from inquiries)::int as inquiries,
    (select count(distinct inquiry_id) from quotations)::int as quoted,
    (select count(distinct inquiry_id) from quotations where status = 'ACCEPTED')::int as accepted,
    (select count(*) from orders)::int as orders`);
  return { ...f, inquiryToQuotationPct: pct(f.quoted, f.inquiries), quotationToAcceptedPct: pct(f.accepted, f.quoted), quotationToOrderPct: pct(f.orders, f.quoted), inquiryToOrderPct: pct(f.orders, f.inquiries) };
}

r.get('/dashboard', ah(async (req, res) => {
  const s = await one(`select
    (select count(*) from inquiries)::int as total_inquiries,
    (select count(*) from inquiries where status = 'NEW')::int as new_inquiries,
    (select count(*) from quotations where status in ('DRAFT','SENT'))::int as pending_quotations,
    (select count(*) from quotations where status = 'ACCEPTED')::int as approved_quotations,
    (select count(*) from orders)::int as total_orders`);
  const recent = await rows(`select l.action, l.details, l.created_at, i.reference, i.id as inquiry_id from activity_logs l left join inquiries i on i.id = l.inquiry_id order by l.created_at desc limit 10`);
  res.json({ stats: s, recent, funnel: await funnel() });
}));

r.get('/analytics', ah(async (req, res) => {
  const totals = await one(`select
    (select count(*) from inquiries)::int as inquiries,
    (select count(distinct company_id) from inquiries)::int as unique_companies,
    (select count(*) from contact_messages)::int as contact_submissions,
    (select count(*) from quotations)::int as quotations,
    (select count(*) from quotations where status = 'ACCEPTED')::int as quotations_accepted,
    (select count(*) from orders)::int as orders,
    (select count(*) from inquiries where coalesce(customization_requirements,'') <> '' or gift_package_id is not null)::int as customization_requested`);
  const byCategory = await rows(`select coalesce(c.name,'Not specified') as name, count(*)::int as value from inquiries i left join categories c on c.id = i.category_id group by 1 order by 2 desc`);
  const byQuantity = await rows(`select case when estimated_quantity < 25 then '1-24' when estimated_quantity < 100 then '25-99' when estimated_quantity < 500 then '100-499' else '500+' end as name, count(*)::int as value from inquiries group by 1`);
  const order = ['1-24', '25-99', '100-499', '500+'];
  byQuantity.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  const budgetRaw = await rows(`select budget_range as name, count(*)::int as value from inquiries group by 1`);
  const byBudget = BUDGET_RANGES.map((n) => ({ name: n, value: budgetRaw.find((b) => b.name === n)?.value || 0 })).filter((b) => b.value > 0);
  const monthly = await rows(`select to_char(date_trunc('month', created_at), 'YYYY-MM') as name, count(*)::int as value from inquiries group by 1 order by 1`);
  const topProducts = await rows(`select p.name, count(distinct ii.inquiry_id)::int as inquiries, sum(ii.quantity)::int as units from inquiry_items ii join products p on p.id = ii.product_id group by p.name order by inquiries desc, units desc limit 10`);
  const topOccasions = await rows(`select occasion as name, count(*)::int as value from inquiries where coalesce(occasion,'') <> '' group by 1 order by 2 desc limit 10`);
  const bySource = await rows(`select source as name, count(*)::int as value from inquiries group by 1 order by 2 desc`);
  const byStatus = await rows(`select status as name, count(*)::int as value from inquiries group by 1 order by 2 desc`);
  const f = await funnel();
  res.json({
    totals: { ...totals, customizationPct: pct(totals.customization_requested, totals.inquiries) },
    byCategory, byQuantity, byBudget, monthly, topProducts, topOccasions, bySource, byStatus, funnel: f,
    // Visitors are intentionally NOT counted here. Only inquiries, quotations and real orders.
    definitions: { inquiry: 'A submitted quotation request', qualifiedLead: 'An inquiry that reached QUOTATION_PREPARATION or later', customer: 'A company with at least one real order' },
    qualifiedLeads: (await one(`select count(*)::int as n from inquiries where status in ('QUOTATION_PREPARATION','QUOTATION_SENT','NEGOTIATION','APPROVED')`)).n,
    confirmedCustomers: (await one(`select count(distinct cu.company_id)::int as n from orders o join customers cu on cu.id = o.customer_id`)).n,
  });
}));

r.get('/contact-messages', ah(async (req, res) => {
  res.json(await db('contact_messages').orderBy('created_at', 'desc').limit(200));
}));

export default r;
