import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { api, fmtDate, money, API_BASE } from '../../services/api.js';
import { Spinner, Alert, StatusBadge, Empty } from '../../components/ui.jsx';
import { pretty } from './Inquiries.jsx';

const STAGES = ['AWAITING_ADVANCE_PAYMENT', 'SUPPLIER_PROCUREMENT', 'CUSTOMIZATION', 'QUALITY_CONTROL', 'DELIVERY', 'COMPLETED', 'CANCELLED'];

export default function Quotations() {
  const [q, setQ] = useState(null);
  const [o, setO] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api.get('/admin/quotations').then(setQ).catch((e) => setError(e.message));
    api.get('/admin/orders').then(setO).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);
  async function stage(id, value) { try { await api.patch(`/admin/orders/${id}/stage`, { stage: value }); load(); } catch (x) { setError(x.message); } }

  return (
    <div className="space-y-8">
      <h1 className="text-4xl md:text-4xl">Quotations and orders</h1>
      <Alert>{error}</Alert>
      <section>
        <h2 className="mb-3 text-2xl md:text-2xl">Quotations</h2>
        {!q ? <Spinner /> : q.length === 0 ? <Empty title="No quotations yet">Open an inquiry and choose New quotation.</Empty> : (
          <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
            <thead className="bg-sand text-navy"><tr>{['Reference', 'Company', 'Inquiry', 'Total (ETB)', 'Status', 'Created', ''].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-navy/10">{q.map((r) => (
              <tr key={r.id}><td className="px-3 py-2 font-semibold text-navy">{r.reference}</td><td className="px-3 py-2">{r.company_name}</td>
                <td className="px-3 py-2"><Link className="text-gold hover:underline" to={`/admin/inquiries/${r.inquiry_id}`}>{r.inquiry_reference}</Link></td>
                <td className="px-3 py-2">{money(r.total)}</td><td className="px-3 py-2"><StatusBadge value={r.status} /></td><td className="px-3 py-2">{fmtDate(r.created_at)}</td>
                <td className="px-3 py-2"><a className="btn btn-outline btn-sm" href={`${API_BASE}/admin/quotations/${r.id}/pdf`}><Download className="h-3 w-3" /> PDF</a></td></tr>))}</tbody>
          </table></div>
        )}
      </section>
      <section>
        <h2 className="mb-1 text-2xl md:text-2xl">Orders</h2>
        <p className="mb-3 text-sm">Fulfilment stages: advance payment, procurement, customisation, quality control, delivery, completion.</p>
        {!o ? <Spinner /> : o.length === 0 ? <Empty title="No orders yet">Orders appear when an accepted quotation is converted.</Empty> : (
          <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
            <thead className="bg-sand text-navy"><tr>{['Order', 'Company', 'Quotation', 'Amount (ETB)', 'Stage'].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-navy/10">{o.map((r) => (
              <tr key={r.id}><td className="px-3 py-2 font-semibold text-navy">{r.reference}</td><td className="px-3 py-2">{r.company_name}</td><td className="px-3 py-2">{r.quotation_reference}</td><td className="px-3 py-2">{money(r.total_amount)}</td>
                <td className="px-3 py-2"><select className="input" value={r.stage} onChange={(e) => stage(r.id, e.target.value)} aria-label="Order stage">{STAGES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select></td></tr>))}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}
