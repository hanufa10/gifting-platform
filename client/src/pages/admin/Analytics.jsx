import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { api } from '../../services/api.js';
import { Spinner, Alert } from '../../components/ui.jsx';
import { Stat } from './Dashboard.jsx';

function Chart({ title, data, horizontal }) {
  return (
    <div className="card p-5">
      <h3 className="mb-3 text-xl">{title}</h3>
      {data.length === 0 ? <p className="py-8 text-center text-sm text-ink/60">No data yet</p> : (
        <ResponsiveContainer width="100%" height={Math.max(220, horizontal ? data.length * 34 : 220)}>
          <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ left: horizontal ? 40 : 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#0001" />
            {horizontal ? <><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11 }} /></> : <><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /></>}
            <Tooltip />
            <Bar dataKey="value" fill="#B08F52" />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

const Table = ({ title, head, rows }) => (
  <div className="card overflow-x-auto p-5"><h3 className="mb-3 text-xl">{title}</h3>
    {rows.length === 0 ? <p className="text-sm text-ink/60">No data yet</p> : <table className="w-full text-left text-sm"><thead><tr>{head.map((h) => <th key={h} className="pb-2 font-semibold text-navy">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className="border-t border-navy/10">{r.map((c, x) => <td key={x} className="py-1.5">{c}</td>)}</tr>)}</tbody></table>}
  </div>
);

export default function Analytics() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/admin/analytics').then(setD).catch((e) => setError(e.message)); }, []);
  if (error) return <Alert>{error}</Alert>;
  if (!d) return <Spinner />;
  const { totals: t, funnel: f } = d;
  const topCat = d.byCategory[0];
  const topQty = [...d.byQuantity].sort((a, b) => b.value - a.value)[0];
  const topBudget = [...d.byBudget].filter((b) => b.name !== 'Not specified').sort((a, b) => b.value - a.value)[0];

  const answers = [
    ['Are businesses interested in corporate gifting?', `${t.inquiries} inquiries from ${t.unique_companies} unique companies, plus ${t.contact_submissions} contact messages.`],
    ['Which categories attract the most inquiries?', topCat ? `${topCat.name} (${topCat.value}).` : 'No data yet.'],
    ['What quantities are requested?', topQty ? `Most common band: ${topQty.name} units (${topQty.value} inquiries).` : 'No data yet.'],
    ['What budgets are considered?', topBudget ? `Most common per-package budget: ${topBudget.name} (${topBudget.value}).` : 'No budgets stated yet.'],
    ['Are customers requesting customisation?', `${t.customization_requested} of ${t.inquiries} inquiries (${t.customizationPct}%).`],
    ['How many inquiries become quotations?', `${f.quoted} of ${f.inquiries} (${f.inquiryToQuotationPct}%).`],
    ['How many quotations become real orders?', `${f.orders} of ${f.quoted} (${f.quotationToOrderPct}%).`],
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-4xl md:text-4xl">Market validation report</h1>
      <section className="card p-5">
        <h2 className="mb-3 text-2xl md:text-2xl">The seven questions</h2>
        <dl className="space-y-3 text-sm">{answers.map(([q, a]) => <div key={q}><dt className="font-semibold text-navy">{q}</dt><dd>{a}</dd></div>)}</dl>
      </section>
      <section>
        <p className="mb-3 text-sm">Definitions: an <b>inquiry</b> is a submitted request; a <b>qualified lead</b> has reached quotation stage; a <b>confirmed customer</b> is a company with a real order. Website visitors are not counted as any of these.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Inquiries" value={t.inquiries} /><Stat label="Unique companies" value={t.unique_companies} />
          <Stat label="Qualified leads" value={d.qualifiedLeads} /><Stat label="Confirmed customers" value={d.confirmedCustomers} />
          <Stat label="Quotations" value={t.quotations} /><Stat label="Quotations accepted" value={t.quotations_accepted} />
          <Stat label="Orders" value={t.orders} /><Stat label="Contact submissions" value={t.contact_submissions} />
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <Chart title="Inquiries by gift category" data={d.byCategory} horizontal />
        <Chart title="Inquiries by estimated quantity" data={d.byQuantity} />
        <Chart title="Inquiries by budget per package" data={d.byBudget} horizontal />
        <Chart title="Monthly inquiries" data={d.monthly} />
        <Chart title="Most requested occasions" data={d.topOccasions} horizontal />
        <Chart title="Inquiry sources" data={d.bySource} horizontal />
        <Table title="Most requested products" head={['Product', 'Inquiries', 'Units']} rows={d.topProducts.map((p) => [p.name, p.inquiries, p.units])} />
        <Table title="Pipeline" head={['Stage', 'Count']} rows={[['Inquiries', f.inquiries], ['Quoted', f.quoted], ['Accepted', f.accepted], ['Orders', f.orders]]} />
      </div>
    </div>
  );
}
