import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus, Upload } from 'lucide-react';
import { api, priceRange } from '../services/api.js';
import { ProductImage, Spinner, Alert } from '../components/ui.jsx';
import QuoteForm from '../components/QuoteForm.jsx';
import { PACKAGING, BOX_COLORS, OCCASIONS } from '../config/brand.config.js';

const STEPS = ['Packaging', 'Products', 'Branding', 'Occasion', 'Review'];
const MAX_FILE = 5 * 1024 * 1024;
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];

export default function Builder() {
  const [step, setStep] = useState(0);
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [cfg, setCfg] = useState({ packagingStyle: '', selected: {}, colors: [], brandingNotes: '', personalMessage: '', occasion: '', packageCount: '' });
  const [logo, setLogo] = useState(null);
  const [logoErr, setLogoErr] = useState('');

  useEffect(() => { api.get('/products').then(setProducts).catch((e) => { setError(e.message); setProducts([]); }); }, []);
  const set = (k, v) => setCfg((c) => ({ ...c, [k]: v }));

  const items = useMemo(
    () => Object.entries(cfg.selected).filter(([, q]) => q > 0).map(([id, quantity]) => ({ productId: Number(id), quantity, product: products?.find((p) => p.id === Number(id)) })),
    [cfg.selected, products]
  );
  const setQty = (id, q) => set('selected', { ...cfg.selected, [id]: Math.max(0, Math.min(q, 999)) });
  const toggleColor = (n) => set('colors', cfg.colors.includes(n) ? cfg.colors.filter((c) => c !== n) : [...cfg.colors, n].slice(0, 3));

  function pickLogo(e) {
    const f = e.target.files[0];
    setLogoErr('');
    if (!f) return setLogo(null);
    if (!TYPES.includes(f.type) || f.size > MAX_FILE) { setLogoErr('Use a PNG, JPG, WEBP or PDF up to 5 MB.'); e.target.value = ''; return setLogo(null); }
    setLogo(f);
  }

  const problem = (() => {
    if (step === 0 && !cfg.packagingStyle) return 'Choose a packaging style to continue.';
    if (step === 1 && items.length === 0) return 'Add at least one product.';
    if (step === 3 && !(Number(cfg.packageCount) >= 1)) return 'Enter how many packages you need.';
    if (step === 3 && !cfg.occasion) return 'Select an occasion.';
    return '';
  })();
  const [showProblem, setShowProblem] = useState(false);
  const next = () => (problem ? setShowProblem(true) : (setShowProblem(false), setStep(step + 1)));

  if (!products) return <Spinner />;
  const boxHex = BOX_COLORS.find((c) => c.name === cfg.colors[0])?.hex || '#1B2440';

  const preview = (
    <aside className="card h-fit p-5 lg:sticky lg:top-24" aria-label="Package preview">
      <h3 className="text-xl">Your package</h3>
      <div className="my-4 flex h-28 items-center justify-center rounded-sm" style={{ background: boxHex }}>
        <span className="px-3 text-center font-serif text-lg" style={{ color: ['#F3ECDD', '#CDB68A'].includes(boxHex) ? '#1B2440' : '#FAF6EE' }}>{cfg.packagingStyle || 'Choose a box'}</span>
      </div>
      {cfg.colors.length > 0 && <p className="text-xs">Colours: {cfg.colors.join(', ')}</p>}
      <ul className="mt-3 space-y-1 text-sm">{items.length ? items.map((i) => <li key={i.productId} className="flex justify-between gap-2"><span>{i.product?.name}</span><span>x{i.quantity}</span></li>) : <li className="text-ink/60">No products yet</li>}</ul>
      {cfg.packageCount && <p className="mt-3 border-t border-navy/10 pt-3 text-sm">{cfg.packageCount} packages{cfg.occasion ? `, ${cfg.occasion.toLowerCase()}` : ''}</p>}
      {logo && <p className="mt-1 text-xs">Logo: {logo.name}</p>}
    </aside>
  );

  return (
    <div className="container-page section">
      <h1 className="text-4xl md:text-5xl">Gift builder</h1>
      <p className="mt-3 max-w-2xl">Design a gift package step by step. At the end you submit it as a quotation request. Nothing is ordered or charged.</p>
      <ol className="my-8 flex flex-wrap gap-2 text-sm" aria-label="Progress">
        {STEPS.map((s, i) => <li key={s} className={`rounded-full px-3 py-1 ${i === step ? 'bg-navy text-ivory' : i < step ? 'bg-gold/20 text-navy' : 'bg-sand text-ink/70'}`}>{i + 1}. {s}</li>)}
      </ol>
      <Alert>{error}</Alert>
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {PACKAGING.map((p) => (
                <button key={p.id} onClick={() => set('packagingStyle', p.id)} className={`card p-5 text-left ${cfg.packagingStyle === p.id ? '!border-gold ring-1 ring-gold' : ''}`} aria-pressed={cfg.packagingStyle === p.id}>
                  <h3 className="text-xl">{p.id}</h3><p className="mt-1 text-sm">{p.blurb}</p>
                </button>
              ))}
            </div>
          )}
          {step === 1 && (
            <div className="space-y-3">
              {products.map((p) => {
                const q = cfg.selected[p.id] || 0;
                return (
                  <div key={p.id} className={`card flex items-center gap-4 p-3 ${q ? '!border-gold' : ''}`}>
                    <ProductImage src={p.image_url} alt={p.name} className="h-16 w-16 shrink-0" />
                    <div className="min-w-0 flex-1"><p className="truncate font-semibold text-navy">{p.name}</p><p className="text-xs">{p.category_name} | {priceRange(p)}</p></div>
                    <div className="flex items-center gap-1">
                      <button className="btn btn-outline btn-sm" aria-label={`Remove one ${p.name}`} onClick={() => setQty(p.id, q - 1)}><Minus className="h-3 w-3" /></button>
                      <span className="w-8 text-center text-sm">{q}</span>
                      <button className="btn btn-outline btn-sm" aria-label={`Add one ${p.name}`} onClick={() => setQty(p.id, q + 1)} disabled={p.status === 'UNAVAILABLE'}><Plus className="h-3 w-3" /></button>
                    </div>
                  </div>
                );
              })}
              <p className="text-xs">Quantity here means items inside one package.</p>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <p className="label">Preferred colours (up to 3)</p>
                <div className="flex flex-wrap gap-3">{BOX_COLORS.map((c) => <button key={c.name} onClick={() => toggleColor(c.name)} aria-pressed={cfg.colors.includes(c.name)} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${cfg.colors.includes(c.name) ? 'border-gold bg-gold/10' : 'border-navy/20'}`}><span className="h-4 w-4 rounded-full border border-navy/20" style={{ background: c.hex }} />{c.name}</button>)}</div>
              </div>
              <div>
                <label className="label">Company logo</label>
                <label className="btn btn-outline cursor-pointer"><Upload className="h-4 w-4" /> {logo ? logo.name : 'Upload logo'}<input type="file" className="sr-only" accept=".png,.jpg,.jpeg,.webp,.pdf" onChange={pickLogo} /></label>
                <p className="mt-1 text-xs">PNG, JPG, WEBP or PDF, up to 5 MB. {logoErr && <span className="text-red-600">{logoErr}</span>}</p>
              </div>
              <div><label className="label">Branding requirements</label><textarea rows="3" className="input" maxLength="1000" value={cfg.brandingNotes} onChange={(e) => set('brandingNotes', e.target.value)} placeholder="Where should the logo go? Any brand colours or finishes?" /></div>
              <div><label className="label">Personal message (printed on a card)</label><textarea rows="3" className="input" maxLength="1000" value={cfg.personalMessage} onChange={(e) => set('personalMessage', e.target.value)} /></div>
            </div>
          )}
          {step === 3 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Occasion *</label><select className="input" value={cfg.occasion} onChange={(e) => set('occasion', e.target.value)}><option value="">Select...</option>{OCCASIONS.map((o) => <option key={o}>{o}</option>)}</select></div>
              <div><label className="label">Number of packages *</label><input type="number" min="1" className="input" value={cfg.packageCount} onChange={(e) => set('packageCount', e.target.value)} /></div>
            </div>
          )}
          {step === 4 && (
            <div>
              <h2 className="mb-6 text-3xl">Review and send</h2>
              <QuoteForm
                source="BUILDER"
                items={items}
                presetLogo={logo}
                pkg={{ packagingStyle: cfg.packagingStyle, colors: cfg.colors.join(', '), brandingNotes: cfg.brandingNotes, personalMessage: cfg.personalMessage, occasion: cfg.occasion, packageCount: Number(cfg.packageCount) }}
                initial={{ occasion: cfg.occasion, estimatedQuantity: cfg.packageCount, customizationRequirements: cfg.brandingNotes }}
                summary={<div className="card p-4 text-sm"><b className="text-navy">{cfg.packagingStyle}</b> with {items.map((i) => `${i.quantity} x ${i.product?.name}`).join(', ')}.<br />{cfg.packageCount} packages for {cfg.occasion.toLowerCase()}.{logo && <> Logo: {logo.name}.</>}{cfg.personalMessage && <> Message: "{cfg.personalMessage}"</>}</div>}
              />
            </div>
          )}
          {showProblem && problem && <div className="mt-4"><Alert>{problem}</Alert></div>}
          {step < 4 && (
            <div className="mt-8 flex justify-between">
              <button className="btn btn-outline" disabled={step === 0} onClick={() => { setShowProblem(false); setStep(step - 1); }}><ChevronLeft className="h-4 w-4" /> Back</button>
              <button className="btn btn-primary" onClick={next}>Next <ChevronRight className="h-4 w-4" /></button>
            </div>
          )}
          {step === 4 && <button className="btn btn-outline mt-6" onClick={() => setStep(3)}><ChevronLeft className="h-4 w-4" /> Back</button>}
        </div>
        {preview}
      </div>
    </div>
  );
}
