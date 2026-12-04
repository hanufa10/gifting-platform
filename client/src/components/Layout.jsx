import { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, Mail, Phone, MapPin } from 'lucide-react';
import { brand } from '../config/brand.config.js';

export function Logo({ light }) {
  return (
    <Link to="/" className={`font-serif text-2xl font-semibold ${light ? 'text-ivory' : 'text-navy'}`}>
      {brand.shortName}
      <span className="ml-1 text-gold">Gifting</span>
    </Link>
  );
}

const links = [
  ['/collections', 'Collections'],
  ['/gift-builder', 'Gift builder'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
];

function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {setOpen(false)}, [pathname]);
  const cls = ({ isActive }) => `text-sm font-medium ${isActive ? 'text-gold' : 'text-navy hover:text-gold'}`;
  return (
    <header className="sticky top-0 z-40 border-b border-navy/10 bg-ivory/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between">
        <Logo />
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {links.map(([to, label]) => <NavLink key={to} to={to} className={cls}>{label}</NavLink>)}
          <Link to="/quote?source=HOMEPAGE" className="btn btn-primary btn-sm">Request a quote</Link>
        </nav>
        <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav className="border-t border-navy/10 bg-ivory px-5 py-4 md:hidden" aria-label="Mobile">
          <div className="flex flex-col gap-4">
            {links.map(([to, label]) => <NavLink key={to} to={to} className={cls}>{label}</NavLink>)}
            <Link to="/quote?source=HOMEPAGE" className="btn btn-primary">Request a quote</Link>
          </div>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="bg-navy text-ivory/80">
      <div className="container-page grid gap-10 py-14 md:grid-cols-3">
        <div>
          <Logo light />
          <p className="mt-3 max-w-xs text-sm">{brand.tagline}</p>
        </div>
        <div className="text-sm">
          <h4 className="mb-3 text-lg text-ivory">Explore</h4>
          <ul className="space-y-2">
            {[...links, ['/quote', 'Request a quote']].map(([to, l]) => <li key={to}><Link className="hover:text-gold" to={to}>{l}</Link></li>)}
          </ul>
        </div>
        <div className="space-y-2 text-sm">
          <h4 className="mb-3 text-lg text-ivory">Get in touch</h4>
          <p className="flex gap-2"><Mail className="h-4 w-4 text-gold" /> {brand.contact.email}</p>
          <p className="flex gap-2"><Phone className="h-4 w-4 text-gold" /> {brand.contact.phone}</p>
          <p className="flex gap-2"><MapPin className="h-4 w-4 text-gold" /> {brand.contact.location}</p>
        </div>
      </div>
      <div className="border-t border-ivory/10 py-4 text-center text-xs">
        {new Date().getFullYear()} {brand.name}. Prices shown on this site are indicative and are confirmed only by written quotation.
      </div>
    </footer>
  );
}

export function PublicLayout() {
  const { pathname } = useLocation();
  useEffect(() => {window.scrollTo(0, 0)}, [pathname]);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">Skip to content</a>
      <Header />
      <main id="main" className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}
