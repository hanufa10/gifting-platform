import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate } from '../../services/api.js';
import { Spinner, Empty, StatusBadge, Alert } from '../../components/ui.jsx';

export const STATUSES = ['NEW', 'UNDER_REVIEW', 'QUOTATION_PREPARATION', 'QUOTATION_SENT', 'NEGOTIATION', 'APPROVED', 'REJECTED', 'CLOSED'];
export const pretty = (s) => String(s).replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export default function Inquiries() {
  const [filters, setFilters] = useState({ q: '', status: '', source: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      const qs = new URLSearchParams({ page, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) });
      api.get('/admin/inquiries?' + qs).then(setData).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [filters, page]);
  const set = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };

  return (
    <div className="space-y-5">
      <h1 className="text-4xl md:text-4xl">Inquiries</h1>
      <div className="flex flex-wrap gap-3">
        <input className="input max-w-xs" placeholder="Search company, email, reference" value={filters.q} onChange={set('q')} aria-label="Search" />
        <select className="input max-w-[220px]" value={filters.status} onChange={set('status')} aria-label="Status"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select>
        <select className="input max-w-[200px]" value={filters.source} onChange={set('source')} aria-label="Source"><option value="">All sources</option>{['HOMEPAGE', 'PRODUCT', 'BUILDER', 'QUOTE_PAGE'].map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select>
      </div>
      <Alert>{error}</Alert>
      {!data ? <Spinner /> : data.rows.length === 0 ? <Empty title="No inquiries found">Adjust the filters, or wait for new requests to arrive.</Empty> : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-sand text-navy"><tr>{['Reference', 'Company', 'Contact', 'Category', 'Qty', 'Budget', 'Source', 'Status', 'Date'].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-navy/10">
                {data.rows.map((r) => (
                  <tr key={r.id} className="hover:bg-ivory">
                    <td className="px-3 py-2"><Link className="font-semibold text-gold hover:underline" to={`/admin/inquiries/${r.id}`}>{r.reference}</Link></td>
                    <td className="px-3 py-2">{r.company_name}</td><td className="px-3 py-2">{r.contact_name}<br /><span className="text-xs text-ink/60">{r.email}</span></td>
                    <td className="px-3 py-2">{r.category_name || '-'}</td><td className="px-3 py-2">{r.estimated_quantity}</td><td className="px-3 py-2">{r.budget_range}</td>
                    <td className="px-3 py-2">{pretty(r.source)}</td><td className="px-3 py-2"><StatusBadge value={r.status} /></td><td className="px-3 py-2">{fmtDate(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span>{data.total} inquiries</span>
            <div className="flex items-center gap-2"><button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {data.page} of {data.pages}</span><button className="btn btn-outline btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button></div>
          </div>
        </>
      )}
    </div>
  );
}
