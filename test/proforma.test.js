'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { buildProforma, renderHtml, nextNumber, ProformaError } = require('../src');
const quote = require('../examples/quote.json');

test('totals', () => {
  const p = buildProforma(quote);
  assert.equal(p.lines[0].amount, 51500);
  assert.equal(p.lines[1].amount, 12027.75);
  assert.equal(p.subtotal, 63527.75);
  assert.equal(p.total, 63677.75);
});

test('numbering never repeats', () => {
  assert.equal(nextNumber('pi', '2027-01-31'), 'PI-310127');
  assert.equal(nextNumber('PI', '2027-01-31', ['PI-310127']), 'PI-310127-2');
  assert.equal(nextNumber('PI', '2027-01-31', ['PI-310127', 'PI-310127-2']), 'PI-310127-3');
  assert.throws(() => nextNumber('PI', '31.01.2027'), ProformaError);
});

test('html is self-contained and escapes user text', () => {
  const html = renderHtml(buildProforma({ ...quote, buyer: { name: '<script>alert(1)</script> & Sons' }, notes: '"quoted" <b>' }));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp; Sons'));
  assert.ok(!/<script|<img|<link|src=|href=|url\(/i.test(html));
  assert.ok(html.includes('USD 63,677.75'));
  assert.ok(html.includes('PI-310127'));
});

test('bad quotes are refused with a reason', () => {
  const codeOf = q => { try { buildProforma(q); } catch (e) { return e.code; } };
  assert.equal(codeOf({ ...quote, lines: [] }), 'LINES_MISSING');
  assert.equal(codeOf({ ...quote, buyer: {} }), 'BUYER_MISSING');
  assert.equal(codeOf({ ...quote, lines: [{ description: 'x', quantity: 0, unitPrice: 1 }] }), 'LINE_INVALID');
});

test('cli', () => {
  const cli = path.join(__dirname, '..', 'bin', 'cli.js');
  const ex = f => path.join(__dirname, '..', 'examples', f);
  const out = execFileSync(process.execPath, [cli, 'price', ex('surcharges.json'), ex('bases.json'), '--grade', '304', '--surface', '2B', '--thickness', '1.5', '--width', '1250', '--markup-percent', '3'], { encoding: 'utf8' });
  assert.match(out, /Price\s+2060\.00 USD\/MT/);
  const html = execFileSync(process.execPath, [cli, 'proforma', ex('quote.json')], { encoding: 'utf8' });
  assert.match(html, /PROFORMA INVOICE/);
});
