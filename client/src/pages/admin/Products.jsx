import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Archive, Upload } from 'lucide-react';
import { api, money } from '../../services/api.js';
import { Spinner, Alert, Modal, Field, StatusBadge, Empty } from '../../components/ui.jsx';

const blank = { name: '', categoryId: '', description: '', featuresText: '', indicativeMin: '', indicativeMax: '', moq: 1, status: 'MADE_TO_ORDER', optionsText: '', imageUrls: [] };
const STATUSES = ['AVAILABLE', 'MADE_TO_ORDER', 'UNAVAILABLE', 'ARCHIVED'];

function ProductForm({ id, categories, onClose, onSaved }) {
  const [f, setF] = useState(id ? null : blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.get(`/admin/products/${id}`).then((p) => setF({
      name: p.name, categoryId: p.category_id, description: p.description, featuresText: (p.features || []).join('\n'),
      indicativeMin: p.indicative_min ?? '', indicativeMax: p.indicative_max ?? '', moq: p.moq, status: p.status,
      optionsText: p.customizationOptions.map((o) => (o.description ? `${o.name} | ${o.description}` : o.name)).join('\n'), imageUrls: p.imageUrls,
    })).catch((e) => setError(e.message));
  }, [id]);
  if (!f) return <Modal title="Edit product" onClose={onClose}>{error ? <Alert>{error}</Alert> : <Spinner />}</Modal>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const lines = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean);

  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData(); fd.append('image', file);
    try { const r = await api.postForm('/admin/products/upload-image', fd); setF((p) => ({ ...p, imageUrls: [...p.imageUrls, r.url] })); }
    catch (x) { setError(x.message); }
    e.target.value = '';
  }

  async function save() {
    setBusy(true); setError('');
    const body = {
      name: f.name, categoryId: f.categoryId, description: f.description, features: lines(f.featuresText),
      indicativeMin: f.indicativeMin === '' ? null : Number(f.indicativeMin), indicativeMax: f.indicativeMax === '' ? null : Number(f.indicativeMax),
      moq: Number(f.moq) || 1, status: f.status, imageUrls: f.imageUrls,
      customizationOptions: lines(f.optionsText).map((l) => { const [name, ...rest] = l.split('|'); return { name: name.trim(), description: rest.join('|').trim() || null }; }),
    };
    try { id ? await api.put(`/admin/products/${id}`, body) : await api.post('/admin/products', body); onSaved(); }
    catch (x) { setError(x.details ? Object.entries(x.details).map(([k, v]) => `${k}: ${v}`).join('; ') : x.message); }
    finally { setBusy(false); }
  }

  return (
    <Modal title={id ? 'Edit product' : 'New product'} onClose={onClose} wide>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" required><input className="input" value={f.name} onChange={set('name')} /></Field>
        <Field label="Category" required><select className="input" value={f.categoryId} onChange={set('categoryId')}><option value="">Select...</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Indicative price from (ETB)"><input className="input" type="number" min="0" value={f.indicativeMin} onChange={set('indicativeMin')} /></Field>
        <Field label="Indicative price to (ETB)"><input className="input" type="number" min="0" value={f.indicativeMax} onChange={set('indicativeMax')} /></Field>
        <Field label="Minimum order quantity"><input className="input" type="number" min="1" value={f.moq} onChange={set('moq')} /></Field>
        <Field label="Availability"><select className="input" value={f.status} onChange={set('status')}>{STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ').toLowerCase()}</option>)}</select></Field>
      </div>
      <div className="mt-3 space-y-3">
        <Field label="Description"><textarea className="input" rows="3" value={f.description} onChange={set('description')} /></Field>
        <Field label="Features (one per line)"><textarea className="input" rows="3" value={f.featuresText} onChange={set('featuresText')} /></Field>
        <Field label="Customisation options (one per line, optional: name | description)"><textarea className="input" rows="3" value={f.optionsText} onChange={set('optionsText')} /></Field>
        <Field label="Images" hint="The first image is the cover. Upload files or use a URL path.">
          <ul className="mb-2 space-y-1 text-xs">{f.imageUrls.map((u, i) => <li key={u + i} className="flex justify-between gap-2"><span className="truncate">{u}</span><button className="text-red-700" onClick={() => setF({ ...f, imageUrls: f.imageUrls.filter((_, x) => x !== i) })}>Remove</button></li>)}</ul>
          <div className="flex gap-2"><label className="btn btn-outline btn-sm cursor-pointer"><Upload className="h-3 w-3" /> Upload<input type="file" className="sr-only" accept=".png,.jpg,.jpeg,.webp" onChange={upload} /></label>
            <input className="input" placeholder="/images/products/example.jpg" onKeyDown={(e) => { if (e.key === 'Enter' && e.target.value.trim()) { e.preventDefault(); setF({ ...f, imageUrls: [...f.imageUrls, e.target.value.trim()] }); e.target.value = ''; } }} /></div>
        </Field>
      </div>
      <div className="mt-3"><Alert>{error}</Alert></div>
      <div className="mt-4 flex justify-end gap-2"><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving...' : 'Save product'}</button></div>
    </Modal>
  );
}

function Categories({ categories, onChanged }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  async function add() { try { await api.post('/admin/categories', { name, description: '' }); setName(''); onChanged(); } catch (x) { setError(x.message); } }
  async function toggle(c) { try { await api.put(`/admin/categories/${c.id}`, { name: c.name, description: c.description, sortOrder: c.sort_order, isActive: !c.is_active }); onChanged(); } catch (x) { setError(x.message); } }
  return (
    <section className="card p-5">
      <h2 className="mb-3 text-2xl md:text-2xl">Categories</h2>
      <Alert>{error}</Alert>
      <ul className="my-3 flex flex-wrap gap-2">{categories.map((c) => <li key={c.id}><button onClick={() => toggle(c)} className={`badge ${c.is_active ? '' : 'line-through opacity-60'}`} title="Click to show or hide on the website">{c.name}</button></li>)}</ul>
      <div className="flex gap-2"><input className="input max-w-xs" placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn btn-outline btn-sm" disabled={name.trim().length < 2} onClick={add}>Add category</button></div>
    </section>
  );
}

export default function Products() {
  const [rows, setRows] = useState(null);
  const [cats, setCats] = useState([]);
  const [edit, setEdit] = useState(null); // null | 'new' | id
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api.get('/admin/products').then(setRows).catch((e) => setError(e.message));
    api.get('/admin/categories').then(setCats).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  async function archive(p) {
    if (!window.confirm(`Archive "${p.name}"? It will be hidden from the website but kept in past inquiries.`)) return;
    try { await api.del(`/admin/products/${p.id}`); load(); } catch (x) { setError(x.message); }
  }
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><h1 className="text-4xl md:text-4xl">Products</h1><button className="btn btn-primary btn-sm" onClick={() => setEdit('new')}><Plus className="h-3 w-3" /> New product</button></div>
      <Alert>{error}</Alert>
      <Categories categories={cats} onChanged={load} />
      {!rows ? <Spinner /> : rows.length === 0 ? <Empty title="No products yet">Add your first product to show it on the website.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-sand text-navy"><tr>{['Name', 'Category', 'Indicative price', 'MOQ', 'Status', ''].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-navy/10">{rows.map((p) => (
              <tr key={p.id} className={p.status === 'ARCHIVED' ? 'opacity-50' : ''}>
                <td className="px-3 py-2 font-medium text-navy">{p.name}</td><td className="px-3 py-2">{p.category_name}</td>
                <td className="px-3 py-2">{p.indicative_min != null ? `${money(p.indicative_min)} to ${money(p.indicative_max ?? p.indicative_min)}` : '-'}</td><td className="px-3 py-2">{p.moq}</td>
                <td className="px-3 py-2"><StatusBadge value={p.status} /></td>
                <td className="whitespace-nowrap px-3 py-2 text-right"><button className="btn btn-outline btn-sm mr-1" onClick={() => setEdit(p.id)}><Pencil className="h-3 w-3" /> Edit</button>{p.status !== 'ARCHIVED' && <button className="btn btn-outline btn-sm" onClick={() => archive(p)}><Archive className="h-3 w-3" /> Archive</button>}</td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
      {edit && <ProductForm id={edit === 'new' ? null : edit} categories={cats} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
    </div>
  );
}
