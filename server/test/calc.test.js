import test from 'node:test';
import assert from 'node:assert/strict';
import { budgetRange, quoteTotals, slugify, escapeHtml } from '../src/utils/calc.js';

test('budgetRange buckets', () => {
  assert.equal(budgetRange(500), 'Under 1,000 ETB');
  assert.equal(budgetRange(1000), '1,000 - 2,999 ETB');
  assert.equal(budgetRange(10000), '10,000+ ETB');
  assert.equal(budgetRange(null), 'Not specified');
});
test('quoteTotals applies discount', () => {
  const t = quoteTotals([{ quantity: 10, unit_price: 100 }, { quantity: 5, unitPrice: 200 }], 10);
  assert.deepEqual(t, { subtotal: 2000, discount: 200, total: 1800 });
});
test('slugify and escapeHtml', () => {
  assert.equal(slugify('Executive Leather Folio!'), 'executive-leather-folio');
  assert.equal(escapeHtml('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
});
