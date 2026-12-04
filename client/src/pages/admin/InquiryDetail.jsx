import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Mail, Phone, Paperclip, Plus, Trash2, Download } from 'lucide-react';
import { api, fmtDate, money, API_BASE } from '../../services/api.js';
import { Spinner, Alert, StatusBadge, Modal, Field } from '../../components/ui.jsx';
import { STATUSES, pretty } from './Inquiries.jsx';

const DEFAULT_TERMS = 'Prices are in ETB and exclude delivery unless stated. An advance payment is required before procurement begins. Production starts after written approval of this quotation.';

function QuotationModal({ inquiry, items, multiplier = 1, onClose, onSaved }) {
  const [lines, setLines] = useState(items.length ? items.map((i) => ({ productId: i.product_id, description: i.name, quantity: i.quantity * multiplier, unitPrice: i.indicative_min || 0 })) : [{ productId: null, description: '', quantity: inquiry.estimated_quantity, unitPrice: 0 }]);
  const [discount, setDiscount] = useState(0);
  const [terms, setTerms] = useState(DEFAULT_TERMS);
  const [validUntil, setValidUntil] = useState(new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const upd = (i, k, v) => setLines(lines.map((l, x) => (x === i ? { ...l, [k]: v } : l)));
  const subtotal = lines.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0);
  const total = subtotal - (subtotal * (Number(discount) || 0)) / 100;

  async function save() {
    setBusy(true); setError('');
    try {
      await api.post('/admin/quotations', { inquiryId: inquiry.id, items: lines.map((l) => ({ ...l, quantity: Number(l.quantity), unitPrice: Number(l.unitPrice) })), discountPercent: Number(discount) || 0, terms, validUntil });
      onSaved();
    } catch (x) { setError(x.details ? Object.values(x.details).join(' ') : x.message); }
    finally { setBusy(false); }
  }
  return (
    <Modal title="Prepare quotation" onClose={onClose} wide>
      <p className="mb-3 text-xs">Line quantities are the total units for the whole order (items per package x number of packages). Unit prices were prefilled from indicative minimums: please review them.</p>
      <div className="space-y-2">
        {lines.map((l, i) => (
          <div key={i} className="grid grid-cols-12 gap-2">
            <input className="input col-span-6" placeholder="Description" value={l.description} onChange={(e) => upd(i, 'description', e.target.value)} aria-label="Description" />
            <input className="input col-span-2" type="number" min="1" value={l.quantity} onChange={(e) => upd(i, 'quantity', e.target.value)} aria-label="Quantity" />
            <input className="input col-span-3" type="number" min="0" step="0.01" value={l.unitPrice} onChange={(e) => upd(i, 'unitPrice', e.target.value)} aria-label="Unit price" />
            <button className="col-span-1 text-red-700" aria-label="Remove line" onClick={() => setLines(lines.filter((_, x) => x !== i))}><Trash2 className="mx-auto h-4 w-4" /></button>
          </div>
        ))}
      </div>
      <button className="btn btn-outline btn-sm mt-2" onClick={() => setLines([...lines, { productId: null, description: '', quantity: 1, unitPrice: 0 }])}><Plus className="h-3 w-3" /> Add line</button>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Discount (%)"><input className="input" type="number" min="0" max="100" value={discount} onChange={(e) => setDiscount(e.target.value)} /></Field>
        <Field label="Valid until"><input className="input" type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} /></Field>
      </div>
      <Field label="Terms and conditions"><textarea className="input mt-3" rows="4" value={terms} onChange={(e) => setTerms(e.target.value)} /></Field>
      <p className="mt-3 text-right text-sm">Subtotal ETB {money(subtotal)} | <b className="text-navy">Total ETB {money(total)}</b></p>
      <div className="mt-3"><Alert>{error}</Alert></div>
      <div className="mt-4 flex justify-end gap-2"><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving...' : 'Save as draft'}</button></div>
    </Modal>
  );
}

export default function InquiryDetail() {
  const { id } = useParams();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [qual, setQual] = useState(false);
  const [modal, setModal] = useState(false);
  const load = useCallback(() => api.get(`/admin/inquiries/${id}`).then(setD).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn) => { setError(''); try { await fn(); await load(); } catch (e) { setError(e.message); } };
  if (!d) return error ? <Alert>{error}</Alert> : <Spinner />;
  const { inquiry: i, items, attachments, notes, history, quotations, package: pkg } = d;

  return (
    <div className="space-y-8">
      <div><Link to="/admin/inquiries" className="text-sm text-gold hover:underline">All inquiries</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3"><h1 className="text-3xl md:text-4xl">{i.reference}</h1><StatusBadge value={i.status} /></div>
        <p className="text-sm">{i.company_name} | received {fmtDate(i.created_at)} via {pretty(i.source)}</p></div>
      <Alert>{error}</Alert>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-5 text-sm">
            <h2 className="mb-3 text-2xl md:text-2xl">Request</h2>
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {[['Category', i.category_name || 'Not specified'], ['Occasion', i.occasion || '-'], ['Estimated quantity', i.estimated_quantity], ['Budget per package', i.budget_per_package ? `ETB ${money(i.budget_per_package)}` : '-'], ['Total budget', i.total_budget ? `ETB ${money(i.total_budget)}` : '-'], ['Budget range', i.budget_range], ['Delivery location', i.delivery_location], ['Preferred date', fmtDate(i.preferred_delivery_date) || '-']].map(([k, v]) => <div key={k}><dt className="text-xs text-ink/60">{k}</dt><dd className="font-medium text-navy">{v}</dd></div>)}
            </dl>
            {i.customization_requirements && <p className="mt-4"><b>Customisation:</b> {i.customization_requirements}</p>}
            {i.notes && <p className="mt-2"><b>Notes:</b> {i.notes}</p>}
            {items.length > 0 && <div className="mt-4"><b>Products</b><ul className="mt-1 list-disc pl-5">{items.map((x) => <li key={x.product_id}>{x.name}, qty {x.quantity}</li>)}</ul></div>}
            {pkg && <div className="mt-4 rounded-sm bg-sand p-3"><b>Gift builder package</b><br />{pkg.packaging_style} | colours: {pkg.colors || '-'} | {pkg.package_count} packages<br />{pkg.branding_notes && <>Branding: {pkg.branding_notes}<br /></>}{pkg.personal_message && <>Message: "{pkg.personal_message}"</>}</div>}
            {attachments.map((a) => <a key={a.id} className="mt-4 inline-flex items-center gap-1 text-gold hover:underline" href={`${API_BASE}/admin/inquiries/attachments/${a.id}`}><Paperclip className="h-4 w-4" /> {a.original_name}</a>)}
          </section>

          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="text-2xl md:text-2xl">Quotations</h2><button className="btn btn-primary btn-sm" onClick={() => setModal(true)}><Plus className="h-3 w-3" /> New quotation</button></div>
            {quotations.length === 0 ? <p className="text-sm">No quotation yet.</p> : (
              <ul className="divide-y divide-navy/10">
                {quotations.map((q) => (
                  <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div><b className="text-navy">{q.reference}</b> <StatusBadge value={q.status} /><br /><span className="text-xs">ETB {money(q.subtotal * (1 - q.discount_percent / 100))} {q.valid_until && `| valid until ${fmtDate(q.valid_until)}`}</span></div>
                    <div className="flex flex-wrap gap-2">
                      <a className="btn btn-outline btn-sm" href={`${API_BASE}/admin/quotations/${q.id}/pdf`}><Download className="h-3 w-3" /> PDF</a>
                      {q.status === 'DRAFT' && <button className="btn btn-outline btn-sm" onClick={() => run(() => api.patch(`/admin/quotations/${q.id}/status`, { status: 'SENT' }))}>Mark sent (emails customer)</button>}
                      {q.status === 'SENT' && <><button className="btn btn-gold btn-sm" onClick={() => run(() => api.patch(`/admin/quotations/${q.id}/status`, { status: 'ACCEPTED' }))}>Customer accepted</button><button className="btn btn-outline btn-sm" onClick={() => run(() => api.patch(`/admin/quotations/${q.id}/status`, { status: 'REJECTED' }))}>Rejected</button></>}
                      {q.status === 'ACCEPTED' && !q.order_id && <button className="btn btn-primary btn-sm" onClick={() => run(() => api.post(`/admin/quotations/${q.id}/order`))}>Create order</button>}
                      {q.order_id && <span className="badge">Order created</span>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5">
            <h2 className="mb-3 text-2xl md:text-2xl">Notes</h2>
            <textarea className="input" rows="3" placeholder="Internal note or lead qualification" value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="mt-2 flex items-center justify-between"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={qual} onChange={(e) => setQual(e.target.checked)} /> Lead qualification note</label>
              <button className="btn btn-primary btn-sm" disabled={!note.trim()} onClick={() => run(async () => { await api.post(`/admin/inquiries/${id}/notes`, { note, isQualification: qual }); setNote(''); setQual(false); })}>Add note</button></div>
            <ul className="mt-4 space-y-3">{notes.map((n) => <li key={n.id} className="rounded-sm bg-ivory p-3 text-sm"><p>{n.note}</p><p className="mt-1 text-xs text-ink/60">{n.author || 'Admin'} | {fmtDate(n.created_at)} {n.is_qualification && <span className="badge ml-1">Qualification</span>}</p></li>)}</ul>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-5 text-sm">
            <h2 className="mb-3 text-2xl md:text-2xl">Customer</h2>
            <p className="font-semibold text-navy">{i.contact_name}</p><p>{i.company_name} ({i.company_type})</p>
            <a className="mt-3 flex items-center gap-2 text-gold hover:underline" href={`mailto:${i.email}?subject=${encodeURIComponent('Your inquiry ' + i.reference)}`}><Mail className="h-4 w-4" />{i.email}</a>
            <a className="mt-1 flex items-center gap-2 text-gold hover:underline" href={`tel:${i.phone}`}><Phone className="h-4 w-4" />{i.phone}</a>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 text-2xl md:text-2xl">Status</h2>
            <select className="input" value={i.status} onChange={(e) => run(() => api.patch(`/admin/inquiries/${id}/status`, { status: e.target.value }))} aria-label="Inquiry status">{STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 text-2xl md:text-2xl">History</h2>
            <ul className="space-y-2 text-sm">{history.map((h, x) => <li key={x}><span className="text-navy">{pretty(h.action)}</span>{h.details?.to && <> to {pretty(h.details.to)}</>}<br /><span className="text-xs text-ink/60">{h.author || 'Customer'} | {fmtDate(h.created_at)}</span></li>)}</ul>
          </section>
        </div>
      </div>
      {modal && <QuotationModal inquiry={i} items={items} multiplier={pkg?.package_count || 1} onClose={() => setModal(false)} onSaved={() => { setModal(false); load(); }} />}
    </div>
  );
}
