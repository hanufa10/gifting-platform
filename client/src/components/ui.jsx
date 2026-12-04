import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, PackageOpen, AlertCircle, CheckCircle2, X } from 'lucide-react';

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-ink/70" role="status">
      <Loader2 className="h-5 w-5 animate-spin" /> <span className="text-sm">{label}</span>
    </div>
  );
}

export function Empty({ title, children }) {
  return (
    <div className="py-16 text-center">
      <PackageOpen className="mx-auto h-10 w-10 text-gold" />
      <p className="mt-3 font-serif text-xl text-navy">{title}</p>
      {children && <p className="mt-1 text-sm text-ink/70">{children}</p>}
    </div>
  );
}

export function Alert({ kind = 'error', children }) {
  if (!children) return null;
  const ok = kind === 'success';
  const Icon = ok ? CheckCircle2 : AlertCircle;
  return (
    <div role={ok ? 'status' : 'alert'} className={`flex gap-2 rounded-sm border px-3 py-2.5 text-sm ${ok ? 'border-green-300 bg-green-50 text-green-900' : 'border-red-300 bg-red-50 text-red-900'}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" /> <div>{children}</div>
    </div>
  );
}

export function Field({ label, error, hint, required, children }) {
  return (
    <div>
      <label className="label">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink/60">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/50 p-4" role="dialog" aria-modal="true" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`my-8 w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-sm bg-ivory p-6 shadow-xl`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3>{title}</h3>
          <button onClick={onClose} aria-label="Close" className="text-ink/60 hover:text-navy"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Product image with graceful fallback when the file is missing.
export function ProductImage({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(!src);
  useEffect(() => {setFailed(!src)}, [src]);
  if (failed)
    return (
      <div className={`flex items-center justify-center bg-sand ${className}`} role="img" aria-label={alt}>
        <svg viewBox="0 0 64 64" className="h-1/3 w-1/3 max-w-[72px] text-gold" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="10" y="26" width="44" height="28" /> <rect x="6" y="18" width="52" height="10" />
          <path d="M32 18v36M32 18c-6-10-18-8-14 0 3 5 14 0 14 0zm0 0c6-10 18-8 14 0-3 5-14 0-14 0z" />
        </svg>
      </div>
    );
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}

export function StatusBadge({ value }) {
  const tone = {
    NEW: 'bg-blue-100 text-blue-900', UNDER_REVIEW: 'bg-amber-100 text-amber-900', QUOTATION_PREPARATION: 'bg-amber-100 text-amber-900',
    QUOTATION_SENT: 'bg-indigo-100 text-indigo-900', NEGOTIATION: 'bg-purple-100 text-purple-900', APPROVED: 'bg-green-100 text-green-900',
    ACCEPTED: 'bg-green-100 text-green-900', COMPLETED: 'bg-green-100 text-green-900', REJECTED: 'bg-red-100 text-red-900',
    CANCELLED: 'bg-red-100 text-red-900', CLOSED: 'bg-gray-200 text-gray-800', DRAFT: 'bg-gray-100 text-gray-800', SENT: 'bg-indigo-100 text-indigo-900',
  }[value] || 'bg-sand text-navy';
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{String(value).replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</span>;
}

export const CtaLink = ({ to, children, variant = 'primary', ...rest }) => (
  <Link to={to} className={`btn btn-${variant}`} {...rest}>{children}</Link>
);
