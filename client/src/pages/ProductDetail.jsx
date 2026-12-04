import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Minus, Plus } from 'lucide-react';
import { api, priceRange } from '../services/api.js';
import { ProductImage, Spinner, Alert } from '../components/ui.jsx';
import QuoteForm from '../components/QuoteForm.jsx';

export default function ProductDetail() {
  const { slug } = useParams();
  const [p, setP] = useState(null);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    setP(null); setError(''); setActive(0); setShowForm(false);
    api.get(`/products/${slug}`).then((d) => { setP(d); setQty(d.moq); }).catch((e) => setError(e.message));
  }, [slug]);

  if (error) return <div className="container-page section"><Alert>{error}</Alert><Link to="/collections" className="btn btn-outline mt-4">Back to collections</Link></div>;
  if (!p) return <Spinner />;
  const features = Array.isArray(p.features) ? p.features : [];
  const unavailable = p.status === 'UNAVAILABLE';

  return (
    <div className="container-page section">
      <nav className="mb-6 text-sm"><Link to="/collections" className="hover:text-gold">Collections</Link> / <Link to={`/collections?category=${p.category_slug}`} className="hover:text-gold">{p.category_name}</Link></nav>
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <ProductImage src={p.images[active]?.url} alt={p.images[active]?.alt || p.name} className="aspect-square w-full" />
          {p.images.length > 1 && <div className="mt-3 flex gap-2">{p.images.map((im, i) => <button key={i} onClick={() => setActive(i)} className={`h-16 w-16 overflow-hidden border ${i === active ? 'border-gold' : 'border-transparent'}`}><ProductImage src={im.url} alt="" className="h-full w-full" /></button>)}</div>}
        </div>
        <div>
          <h1 className="text-4xl md:text-5xl">{p.name}</h1>
          <p className="mt-3 text-xl font-semibold text-navy">{priceRange(p)} <span className="text-sm font-normal text-ink/70">per gift, indicative</span></p>
          <p className="mt-4">{p.description}</p>
          <p className="mt-3 text-sm">Minimum order: <b>{p.moq}</b> &nbsp;|&nbsp; {p.status === 'AVAILABLE' ? 'Available' : p.status === 'MADE_TO_ORDER' ? 'Made to order' : 'Currently unavailable'}</p>
          {features.length > 0 && <ul className="mt-5 space-y-1.5">{features.map((f) => <li key={f} className="flex gap-2 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{f}</li>)}</ul>}
          {p.options.length > 0 && <div className="mt-6"><h3 className="text-xl">Customisation options</h3><ul className="mt-2 flex flex-wrap gap-2">{p.options.map((o) => <li key={o.name} className="badge">{o.name}</li>)}</ul></div>}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="flex items-center border border-navy/20 bg-white">
              <button className="p-3" aria-label="Decrease quantity" onClick={() => setQty(Math.max(p.moq, qty - 10))}><Minus className="h-4 w-4" /></button>
              <input aria-label="Quantity" type="number" min={p.moq} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="w-20 border-x border-navy/20 py-2 text-center text-sm" />
              <button className="p-3" aria-label="Increase quantity" onClick={() => setQty(qty + 10)}><Plus className="h-4 w-4" /></button>
            </div>
            <button className="btn btn-primary" disabled={unavailable} onClick={() => setShowForm(true)}>Request a quote</button>
          </div>
          {qty < p.moq && <p className="mt-2 text-xs text-red-700">The minimum order for this item is {p.moq}.</p>}
        </div>
      </div>

      {showForm && (
        <div className="mx-auto mt-14 max-w-3xl border-t border-navy/10 pt-10" id="quote">
          <h2>Quote request: {p.name}</h2>
          <p className="mb-8 mt-2 text-sm">Quantity: {qty}. Changing the quantity above will reset this form.</p>
          <QuoteForm key={qty} source="PRODUCT" categories={[]} items={[{ productId: p.id, quantity: Math.max(qty, 1) }]} initial={{ estimatedQuantity: qty, categoryId: '' }} />
        </div>
      )}

      {p.related.length > 0 && (
        <div className="mt-20">
          <h2>You may also like</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {p.related.map((r) => <Link key={r.id} to={`/collections/${r.slug}`} className="card overflow-hidden hover:border-gold"><ProductImage src={r.image_url} alt={r.name} className="aspect-[4/3] w-full" /><div className="p-4"><h3 className="text-lg">{r.name}</h3><p className="text-sm">{priceRange(r)}</p></div></Link>)}
          </div>
        </div>
      )}
    </div>
  );
}
