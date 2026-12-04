// Pure helpers (no env/db imports so they can be unit tested).
export function slugify(s) {
  return (
    String(s)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'item'
  );
}

export const BUDGET_RANGES = ['Under 1,000 ETB', '1,000 - 2,999 ETB', '3,000 - 4,999 ETB', '5,000 - 9,999 ETB', '10,000+ ETB', 'Not specified'];

export function budgetRange(perPackage) {
  const n = Number(perPackage);
  if (!perPackage || !Number.isFinite(n) || n <= 0) return 'Not specified';
  if (n < 1000) return BUDGET_RANGES[0];
  if (n < 3000) return BUDGET_RANGES[1];
  if (n < 5000) return BUDGET_RANGES[2];
  if (n < 10000) return BUDGET_RANGES[3];
  return BUDGET_RANGES[4];
}

export function quoteTotals(items, discountPercent = 0) {
  const subtotal = items.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price ?? i.unitPrice ?? 0), 0);
  const pct = Math.min(Math.max(Number(discountPercent) || 0, 0), 100);
  const discount = Math.round(subtotal * pct) / 100;
  return { subtotal, discount, total: subtotal - discount };
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
