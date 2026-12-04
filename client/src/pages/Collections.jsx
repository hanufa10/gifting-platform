import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api, priceRange } from '../services/api.js';
import { ProductImage, Spinner, Empty, Alert } from '../components/ui.jsx';

const STATUS = { AVAILABLE: 'Available', MADE_TO_ORDER: 'Made to order', UNAVAILABLE: 'Currently unavailable' };

export default function Collections() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const q = params.get('q') || '';
  const [cats, setCats] = useState([]);
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [text, setText] = useState(q);

  useEffect(() => { api.get('/categories').then(setCats).catch(() => {}); }, []);
  useEffect(() => {
    setProducts(null);
    const qs = new URLSearchParams();
    if (category) qs.set('category', category);
    if (q) qs.set('q', q);
    api.get('/products?' + qs).then(setProducts).catch((e) => { setError(e.message); setProducts([]); });
  }, [category, q]);

  const update = (next) => { const p = new URLSearchParams(params); Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k))); setParams(p); };

  return (
    <div className="container-page section">
      <h1 className="text-4xl md:text-5xl">Gift collections</h1>
      <p className="mt-3 max-w-2xl">Prices are indicative per gift and depend on quantity and customisation. The final price is confirmed in your written quotation.</p>
      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          <button onClick={() => update({ category: '' })} className={`badge ${!category ? '!bg-navy !text-ivory' : ''}`}>All</button>
          {cats.map((c) => <button key={c.id} onClick={() => update({ category: c.slug })} className={`badge ${category === c.slug ? '!bg-navy !text-ivory' : ''}`}>{c.name}</button>)}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); update({ q: text.trim() }); }} className="relative md:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-ink/50" />
          <input className="input pl-9" placeholder="Search gifts" value={text} onChange={(e) => setText(e.target.value)} aria-label="Search gifts" />
        </form>
      </div>
      <Alert>{error}</Alert>
      {products === null ? <Spinner /> : products.length === 0 ? <Empty title="No gifts found">Try another category or search. You can also request something bespoke.</Empty> : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <Link key={p.id} to={`/collections/${p.slug}`} className="card overflow-hidden transition-colors hover:border-gold">
              <ProductImage src={p.image_url} alt={p.name} className="aspect-[4/3] w-full" />
              <div className="p-5">
                <p className="text-xs text-gold">{p.category_name}</p>
                <h3 className="mt-1 text-xl">{p.name}</h3>
                <p className="mt-1 line-clamp-2 text-sm">{p.description}</p>
                <div className="mt-3 flex items-center justify-between text-sm"><span className="font-semibold text-navy">{priceRange(p)}</span><span className="text-xs">Min. order {p.moq}</span></div>
                <p className="mt-2 text-xs text-ink/70">{STATUS[p.status]}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
