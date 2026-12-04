import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate } from '../../services/api.js';
import { Spinner, Alert } from '../../components/ui.jsx';

const labels = { INQUIRY_CREATED: 'New inquiry received', STATUS_CHANGED: 'Status changed', NOTE_ADDED: 'Note added', QUALIFICATION_NOTE_ADDED: 'Lead qualification note', QUOTATION_CREATED: 'Quotation prepared', QUOTATION_SENT: 'Quotation sent', QUOTATION_ACCEPTED: 'Quotation accepted', QUOTATION_REJECTED: 'Quotation rejected', ORDER_CREATED: 'Order created' };

export function Stat({ label, value, sub }) {
  return <div className="card p-5"><p className="text-sm">{label}</p><p className="mt-1 font-serif text-4xl text-navy">{value}</p>{sub && <p className="mt-1 text-xs text-ink/70">{sub}</p>}</div>;
}

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/admin/dashboard').then(setD).catch((e) => setError(e.message)); }, []);
  if (error) return <Alert>{error}</Alert>;
  if (!d) return <Spinner />;
  const { stats: s, funnel: f, recent } = d;
  return (
    <div className="space-y-8">
      <h1 className="text-4xl md:text-4xl">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Total inquiries" value={s.total_inquiries} />
        <Stat label="New inquiries" value={s.new_inquiries} />
        <Stat label="Pending quotations" value={s.pending_quotations} sub="Draft or sent" />
        <Stat label="Approved quotations" value={s.approved_quotations} />
        <Stat label="Total orders" value={s.total_orders} />
      </div>
      <section>
        <h2 className="text-2xl md:text-2xl">Conversion</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <Stat label="Inquiry to quotation" value={`${f.inquiryToQuotationPct}%`} sub={`${f.quoted} of ${f.inquiries}`} />
          <Stat label="Quotation to order" value={`${f.quotationToOrderPct}%`} sub={`${f.orders} of ${f.quoted}`} />
          <Stat label="Inquiry to order" value={`${f.inquiryToOrderPct}%`} sub={`${f.orders} of ${f.inquiries}`} />
        </div>
      </section>
      <section>
        <h2 className="text-2xl md:text-2xl">Recent activity</h2>
        <ul className="card mt-3 divide-y divide-navy/10">
          {recent.length === 0 && <li className="p-4 text-sm">No activity yet. Inquiries will appear here as they arrive.</li>}
          {recent.map((a, i) => (
            <li key={i} className="flex items-center justify-between gap-3 p-4 text-sm">
              <span>{labels[a.action] || a.action}{a.reference && <> | <Link className="text-gold hover:underline" to={`/admin/inquiries/${a.inquiry_id}`}>{a.reference}</Link></>}</span>
              <span className="shrink-0 text-xs text-ink/60">{fmtDate(a.created_at)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
