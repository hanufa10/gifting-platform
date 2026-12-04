import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gem, Palette, ShieldCheck, Truck, ArrowRight } from 'lucide-react';
import { api, priceRange } from '../services/api.js';
import { ProductImage, CtaLink } from '../components/ui.jsx';
import { brand } from '../config/brand.config.js';

function HeroArt() {
  return (
    <svg viewBox="0 0 400 360" className="w-full max-w-md" role="img" aria-label="An illustrated gift box with ribbon and tag">
      <ellipse cx="200" cy="330" rx="150" ry="14" fill="rgb(var(--c-navy) / .08)" />
      <rect x="70" y="170" width="260" height="150" fill="rgb(var(--c-navy))" />
      <rect x="55" y="130" width="290" height="50" fill="rgb(var(--c-ink))" />
      <rect x="182" y="130" width="36" height="190" fill="rgb(var(--c-gold))" />
      <path d="M200 130c-30-50-85-45-70-10 12 25 70 10 70 10zM200 130c30-50 85-45 70-10-12 25-70 10-70 10z" fill="none" stroke="rgb(var(--c-gold))" strokeWidth="9" strokeLinejoin="round" />
      <g transform="rotate(-8 300 235)"><rect x="262" y="212" width="70" height="46" rx="3" fill="rgb(var(--c-ivory))" stroke="rgb(var(--c-gold))" /><circle cx="272" cy="222" r="3" fill="rgb(var(--c-gold))" /><path d="M280 238h42M280 246h30" stroke="rgb(var(--c-ink))" strokeWidth="2" /></g>
    </svg>
  );
}

const why = [
  [Palette, 'Made personal', 'Your logo, colours, message and packaging, applied with care.'],
  [Gem, 'Carefully curated', 'Products chosen for quality, usefulness and presentation.'],
  [ShieldCheck, 'Checked before delivery', 'Every order goes through quality control before it reaches you.'],
  [Truck, 'Reliable delivery', 'Planned around your date, with clear communication throughout.'],
];
const process = [
  ['Tell us your needs', 'Share the occasion, quantity and budget through our quote form or gift builder.'],
  ['Receive a quotation', 'We review your request and send a clear written quotation.'],
  ['Approve and customise', 'After approval and advance payment, we source and personalise your gifts.'],
  ['Delivered with care', 'We quality-check and deliver to your office or event.'],
];
const occasions = ['Employee recognition', 'New employee welcome', 'Client appreciation', 'Executive gifting', 'Conferences and events', 'Ethiopian New Year and holidays'];

export default function Home() {
  const [cats, setCats] = useState([]);
  const [products, setProducts] = useState([]);
  useEffect(() => {
    api.get('/categories').then(setCats).catch(() => {});
    api.get('/products?limit=4').then(setProducts).catch(() => {});
  }, []);

  return (
    <div>
      <section className="container-page grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
        <div>
          <h1>Thoughtful gifting. Meaningful business relationships.</h1>
          <p className="mt-6 max-w-lg text-lg">We help businesses create memorable experiences through thoughtfully curated, personalised and professionally presented corporate gifts.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaLink to="/quote?source=HOMEPAGE" variant="primary">Request a corporate quote</CtaLink>
            <CtaLink to="/collections" variant="outline">Explore collections</CtaLink>
          </div>
        </div>
        <div className="flex justify-center"><HeroArt /></div>
      </section>

      <section className="bg-sand section">
        <div className="container-page">
          <h2>Gifting for every business purpose</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cats.map((c) => (
              <Link key={c.id} to={`/collections?category=${c.slug}`} className="card group p-5 transition-colors hover:border-gold">
                <h3 className="text-xl">{c.name}</h3>
                <p className="mt-2 text-sm">{c.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page section">
        <h2>Why businesses choose us</h2>
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {why.map(([Icon, t, d]) => (
            <div key={t}><Icon className="h-7 w-7 text-gold" /><h3 className="mt-3 text-xl">{t}</h3><p className="mt-1 text-sm">{d}</p></div>
          ))}
        </div>
      </section>

      <section className="bg-navy py-16 text-ivory md:py-24">
        <div className="container-page">
          <h2 className="text-ivory">How it works</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-4">
            {process.map(([t, d], i) => (
              <li key={t}><span className="font-serif text-4xl text-gold">{i + 1}</span><h3 className="mt-2 text-xl text-ivory">{t}</h3><p className="mt-1 text-sm text-ivory/75">{d}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page section">
        <div className="flex items-end justify-between gap-4"><h2>Featured gifts</h2><Link to="/collections" className="flex items-center gap-1 text-sm font-semibold text-navy hover:text-gold">All collections <ArrowRight className="h-4 w-4" /></Link></div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
            <Link key={p.id} to={`/collections/${p.slug}`} className="card group overflow-hidden">
              <ProductImage src={p.image_url} alt={p.name} className="aspect-[4/3] w-full" />
              <div className="p-4"><h3 className="text-lg">{p.name}</h3><p className="mt-1 text-sm">{priceRange(p)}</p></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-sand section">
        <div className="container-page grid gap-10 md:grid-cols-2">
          <div>
            <h2>Occasions we gift for</h2>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">{occasions.map((o) => <li key={o} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-gold" />{o}</li>)}</ul>
          </div>
          <div className="card p-8">
            <h2 className="text-3xl">Make it yours</h2>
            <p className="mt-3">Choose a box, select products, add your logo and a personal message. Our gift builder turns your ideas into a quotation request in a few steps.</p>
            <CtaLink to="/gift-builder" variant="gold" style={{ marginTop: 20 }}>Build a custom gift</CtaLink>
          </div>
        </div>
      </section>

      <section className="container-page section text-center">
        <h2>Planning gifts for your team or clients?</h2>
        <p className="mx-auto mt-3 max-w-xl">Tell us a little about your plans and we will come back with a personalised quotation. {brand.contact.location}.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3"><CtaLink to="/quote?source=HOMEPAGE">Request a corporate quote</CtaLink><CtaLink to="/contact" variant="outline">Contact us</CtaLink></div>
      </section>
    </div>
  );
}
