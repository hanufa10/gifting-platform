import { useState } from 'react';
import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { Field, Alert } from '../components/ui.jsx';
import { brand } from '../config/brand.config.js';

const empty = { fullName: '', companyName: '', email: '', phone: '', subject: '', message: '' };

export default function Contact() {
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState({ kind: '', text: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const er = {};
    if (f.fullName.trim().length < 2) er.fullName = 'Name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) er.email = 'Enter a valid email';
    if (f.phone && !/^[+\d\s()-]{7,30}$/.test(f.phone)) er.phone = 'Enter a valid phone number';
    if (f.subject.trim().length < 2) er.subject = 'Subject is required';
    if (f.message.trim().length < 10) er.message = 'Please write at least 10 characters';
    setErrors(er);
    if (Object.keys(er).length) return setMsg({ kind: 'error', text: 'Please fix the highlighted fields.' });
    setBusy(true);
    try {
      await api.post('/contact', f);
      setMsg({ kind: 'success', text: 'Thank you. Your message has been sent and we will reply soon.' });
      setF(empty);
    } catch (x) {
      setErrors(x.details || {});
      setMsg({ kind: 'error', text: x.message });
    } finally {
      setBusy(false);
    }
  }
  const c = (k) => `input ${errors[k] ? 'input-error' : ''}`;
  return (
    <div className="container-page section grid gap-12 md:grid-cols-5">
      <div className="md:col-span-2">
        <h1 className="text-4xl md:text-5xl">Contact us</h1>
        <p className="mt-4">Questions about gifting for your team, clients or event? We would be glad to help.</p>
        <ul className="mt-8 space-y-4 text-sm">
          <li className="flex gap-3"><Mail className="h-5 w-5 text-gold" /> {brand.contact.email}</li>
          <li className="flex gap-3"><Phone className="h-5 w-5 text-gold" /> {brand.contact.phone}</li>
          <li className="flex gap-3"><MapPin className="h-5 w-5 text-gold" /> {brand.contact.location}</li>
          <li className="flex gap-3"><Clock className="h-5 w-5 text-gold" /> {brand.contact.hours}</li>
        </ul>
        <div className="card mt-8 p-5">
          <p className="font-serif text-xl text-navy">Ready for a price?</p>
          <p className="mt-1 text-sm">For a corporate order, a quotation request is the fastest route.</p>
          <Link to="/quote" className="btn btn-gold mt-4">Request a corporate quote</Link>
        </div>
      </div>
      <form onSubmit={submit} noValidate className="space-y-4 md:col-span-3">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Full name" required error={errors.fullName}><input className={c('fullName')} value={f.fullName} onChange={set('fullName')} /></Field>
          <Field label="Company name"><input className="input" value={f.companyName} onChange={set('companyName')} /></Field>
          <Field label="Email" required error={errors.email}><input type="email" className={c('email')} value={f.email} onChange={set('email')} /></Field>
          <Field label="Telephone" error={errors.phone}><input type="tel" className={c('phone')} value={f.phone} onChange={set('phone')} /></Field>
        </div>
        <Field label="Subject" required error={errors.subject}><input className={c('subject')} value={f.subject} onChange={set('subject')} /></Field>
        <Field label="Message" required error={errors.message}><textarea rows="6" className={c('message')} value={f.message} onChange={set('message')} /></Field>
        <Alert kind={msg.kind}>{msg.text}</Alert>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending...' : 'Send message'}</button>
      </form>
    </div>
  );
}
