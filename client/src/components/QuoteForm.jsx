import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api.js';
import { Field, Alert } from './ui.jsx';
import { COMPANY_TYPES, OCCASIONS } from '../config/brand.config.js';

const MAX_FILE = 5 * 1024 * 1024;
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Shared by the quote page, product pages, homepage CTA and the gift builder.
export default function QuoteForm({ source = 'QUOTE_PAGE', categories = [], items = [], pkg = null, presetLogo = null, initial = {}, summary = null }) {
  const [f, setF] = useState({
    companyName: '', contactName: '', email: '', phone: '', companyType: '', categoryId: '', occasion: pkg?.occasion || '',
    estimatedQuantity: pkg?.packageCount || '', budgetPerPackage: '', totalBudget: '', customizationRequirements: '',
    deliveryLocation: '', preferredDeliveryDate: '', notes: '', ...initial,
  });
  const [logo, setLogo] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const key = useRef(crypto.randomUUID()); // duplicate-submission protection

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const err = (k) => errors[k];
  const cls = (k) => `input ${errors[k] ? 'input-error' : ''}`;
  const file = presetLogo || logo;

  function validate() {
    const e = {};
    if (f.companyName.trim().length < 2) e.companyName = 'Company name is required';
    if (f.contactName.trim().length < 2) e.contactName = 'Contact name is required';
    if (!emailRe.test(f.email.trim())) e.email = 'Enter a valid business email';
    if (!/^[+\d\s()-]{7,30}$/.test(f.phone.trim())) e.phone = 'Enter a valid phone number';
    if (!f.companyType) e.companyType = 'Select a company type';
    if (!(Number(f.estimatedQuantity) >= 1)) e.estimatedQuantity = 'Enter the estimated quantity';
    if (f.deliveryLocation.trim().length < 2) e.deliveryLocation = 'Delivery location is required';
    if (f.preferredDeliveryDate && new Date(f.preferredDeliveryDate) < new Date(new Date().toDateString())) e.preferredDeliveryDate = 'Choose today or a later date';
    if (file && !presetLogo && (!TYPES.includes(file.type) || file.size > MAX_FILE)) e.logo = 'Use a PNG, JPG, WEBP or PDF up to 5 MB';
    return e;
  }

  async function submit(ev) {
    ev.preventDefault();
    if (busy) return;
    setFormError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setFormError('Please fix the highlighted fields.');
      setTimeout(() => document.querySelector('.input-error')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
      return;
    }
    const fd = new FormData();
    Object.entries({ ...f, source, idempotencyKey: key.current }).forEach(([k, v]) => v !== '' && v != null && fd.append(k, v));
    fd.append('items', JSON.stringify(items.map((i) => ({ productId: i.productId, quantity: i.quantity }))));
    if (pkg) fd.append('package', JSON.stringify(pkg));
    if (file) fd.append('logo', file);
    setBusy(true);
    try {
      const res = await api.postForm('/inquiries', fd);
      setDone(res.reference);
    } catch (x) {
      setErrors(x.details || {});
      setFormError(x.message);
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-gold" />
        <h3 className="mt-4">Thank you. Your inquiry has been received.</h3>
        <p className="mt-2">Your reference number is <b className="text-navy">{done}</b>.</p>
        <p className="mx-auto mt-3 max-w-md text-sm">We will review your requirements and contact you with next steps. This is an acknowledgment only: it is not an order confirmation, a price quotation or a guarantee of availability. A confirmation email has been sent to {f.email}.</p>
        <Link to="/collections" className="btn btn-outline mt-6">Continue exploring</Link>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      {summary}
      <fieldset className="space-y-4">
        <legend className="mb-2 font-serif text-xl text-navy">Your company</legend>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Company name" required error={err('companyName')}><input className={cls('companyName')} value={f.companyName} onChange={set('companyName')} autoComplete="organization" /></Field>
          <Field label="Contact person" required error={err('contactName')}><input className={cls('contactName')} value={f.contactName} onChange={set('contactName')} autoComplete="name" /></Field>
          <Field label="Business email" required error={err('email')}><input type="email" className={cls('email')} value={f.email} onChange={set('email')} autoComplete="email" /></Field>
          <Field label="Telephone" required error={err('phone')}><input type="tel" className={cls('phone')} value={f.phone} onChange={set('phone')} autoComplete="tel" placeholder="+251 ..." /></Field>
          <Field label="Company type" required error={err('companyType')}>
            <select className={cls('companyType')} value={f.companyType} onChange={set('companyType')}>
              <option value="">Select...</option>{COMPANY_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 font-serif text-xl text-navy">Your requirements</legend>
        <div className="grid gap-4 md:grid-cols-2">
          {!pkg && !items.length && (
            <Field label="Gift category">
              <select className="input" value={f.categoryId} onChange={set('categoryId')}>
                <option value="">Not sure yet</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
          )}
          {!pkg && (
            <Field label="Occasion">
              <select className="input" value={f.occasion} onChange={set('occasion')}>
                <option value="">Select...</option>{OCCASIONS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </Field>
          )}
          <Field label="Estimated quantity" required error={err('estimatedQuantity')}><input type="number" min="1" className={cls('estimatedQuantity')} value={f.estimatedQuantity} onChange={set('estimatedQuantity')} /></Field>
          <Field label="Budget per gift package (ETB)" hint="An estimate helps us recommend the right options."><input type="number" min="0" className="input" value={f.budgetPerPackage} onChange={set('budgetPerPackage')} /></Field>
          <Field label="Total estimated budget (ETB)"><input type="number" min="0" className="input" value={f.totalBudget} onChange={set('totalBudget')} /></Field>
          <Field label="Delivery location" required error={err('deliveryLocation')}><input className={cls('deliveryLocation')} value={f.deliveryLocation} onChange={set('deliveryLocation')} placeholder="e.g. Bole, Addis Ababa" /></Field>
          <Field label="Preferred delivery date" error={err('preferredDeliveryDate')}><input type="date" className={cls('preferredDeliveryDate')} value={f.preferredDeliveryDate} onChange={set('preferredDeliveryDate')} /></Field>
          {!presetLogo && (
            <Field label="Company logo" hint="PNG, JPG, WEBP or PDF, up to 5 MB." error={err('logo')}>
              <input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf" className="input" onChange={(e) => setLogo(e.target.files[0] || null)} />
            </Field>
          )}
        </div>
        <Field label="Customisation requirements" hint="Logo placement, personalisation, colours, packaging ideas."><textarea rows="3" className="input" value={f.customizationRequirements} onChange={set('customizationRequirements')} /></Field>
        <Field label="Additional notes"><textarea rows="3" className="input" value={f.notes} onChange={set('notes')} /></Field>
      </fieldset>

      <Alert>{formError}</Alert>
      <button className="btn btn-primary w-full md:w-auto" disabled={busy}>
        <Send className="h-4 w-4" /> {busy ? 'Sending...' : 'Send quotation request'}
      </button>
      <p className="text-xs text-ink/60">Submitting a request does not place an order. We will review it and reply with a quotation.</p>
    </form>
  );
}
