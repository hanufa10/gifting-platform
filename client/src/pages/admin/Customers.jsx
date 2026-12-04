import { useEffect, useState } from 'react';
import { api, fmtDate, money } from '../../services/api.js';
import { Spinner, Alert, Empty, Modal, StatusBadge } from '../../components/ui.jsx';
import { Link } from 'react-router-dom';
import { pretty } from './Inquiries.jsx';

function Detail({ id, onClose }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get(`/admin/customers/${id}`).then(setD).catch((e) => setError(e.message)); }, [id]);
  return (
    <Modal title={d?.company.name || 'Company'} onClose={onClose} wide>
      {error && <Alert>{error}</Alert>}{!d && !error && <Spinner />}
      {d && (
        <div className="space-y-5 text-sm">
          <div><h4 className="text-lg">Contacts</h4><ul>{d.contacts.map((c) => <li key={c.id}>{c.full_name}, {c.email}, {c.phone}</li>)}</ul></div>
          <div><h4 className="text-lg">Inquiries</h4>{d.inquiries.length ? <ul>{d.inquiries.map((i) => <li key={i.id}><Link className="text-gold hover:underline" to={`/admin/inquiries/${i.id}`}>{i.reference}</Link> | qty {i.estimated_quantity} | <StatusBadge value={i.status} /> | {fmtDate(i.created_at)}</li>)}</ul> : <p>None</p>}</div>
          <div><h4 className="text-lg">Quotations</h4>{d.quotations.length ? <ul>{d.quotations.map((q) => <li key={q.id}>{q.reference} <StatusBadge value={q.status} /></li>)}</ul> : <p>None</p>}</div>
          <div><h4 className="text-lg">Orders</h4>{d.orders.length ? <ul>{d.orders.map((o) => <li key={o.id}>{o.reference} | ETB {money(o.total_amount)} | {pretty(o.stage)}</li>)}</ul> : <p>None</p>}</div>
        </div>
      )}
    </Modal>
  );
}

export default function Customers() {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { const t = setTimeout(() => api.get('/admin/customers?q=' + encodeURIComponent(q)).then(setRows).catch((e) => setError(e.message)), 250); return () => clearTimeout(t); }, [q]);
  return (
    <div className="space-y-5">
      <h1 className="text-4xl md:text-4xl">Customers</h1>
      <p className="max-w-2xl text-sm">Companies who have contacted you. A company counts as a confirmed customer only after it has a real order.</p>
      <input className="input max-w-xs" placeholder="Search companies" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search companies" />
      <Alert>{error}</Alert>
      {!rows ? <Spinner /> : rows.length === 0 ? <Empty title="No companies yet" /> : (
        <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="bg-sand text-navy"><tr>{['Company', 'Type', 'Contacts', 'Inquiries', 'Quotations', 'Orders', 'First seen'].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-navy/10">{rows.map((c) => (
            <tr key={c.id}><td className="px-3 py-2"><button className="font-semibold text-gold hover:underline" onClick={() => setOpen(c.id)}>{c.name}</button></td><td className="px-3 py-2">{c.company_type}</td><td className="px-3 py-2">{c.contacts}</td><td className="px-3 py-2">{c.inquiries}</td><td className="px-3 py-2">{c.quotations}</td><td className="px-3 py-2">{c.orders}</td><td className="px-3 py-2">{fmtDate(c.created_at)}</td></tr>))}</tbody>
        </table></div>
      )}
      {open && <Detail id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
