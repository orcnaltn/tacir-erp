'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { convert, rate, parseIncoterm, sellerDuties, INCOTERMS, LABELS, labels, buildPackingList, renderPackingListHtml, renderHtml, openStore } = require('../src');
const quote = require('../examples/quote.json');
const packing = require('../examples/packing-list.json');
const rates = require('../examples/rates.json');

const code = fn => { try { fn(); } catch (e) { return e.code; } return null; };

test('currency: converts through the base and rounds to cents', () => {
  const sheet = { date: '2027-01-31', base: 'USD', rates: { EUR: 0.8, TRY: 40 } };
  assert.deepEqual(convert(100, 'USD', 'EUR', sheet), { amount: 80, currency: 'EUR', rate: 0.8, rateDate: '2027-01-31' });
  assert.equal(convert(100, 'EUR', 'TRY', sheet).amount, 5000);
  assert.equal(convert(1, 'TRY', 'USD', sheet).amount, 0.03);
  assert.equal(rate('eur', 'EUR', sheet), 1);
  assert.equal(convert(63677.75, 'USD', 'EUR', rates).currency, 'EUR');
});

test('currency: a missing or broken rate is an error, never a guess', () => {
  const sheet = { base: 'USD', rates: { EUR: 0.8 } };
  assert.equal(code(() => convert(1, 'USD', 'GBP', sheet)), 'RATE_MISSING');
  assert.equal(code(() => convert(1, 'USD', 'EUR', { base: 'USD', rates: { EUR: 0 } })), 'RATES_INVALID');
  assert.equal(code(() => convert('1', 'USD', 'EUR', sheet)), 'AMOUNT_INVALID');
});

test('incoterms: all eleven 2020 rules, parsed with their place', () => {
  assert.equal(INCOTERMS.length, 11);
  const t = parseIncoterm('cif Example Port');
  assert.deepEqual([t.code, t.place, t.seaOnly, t.sellerFreight, t.sellerInsures], ['CIF', 'Example Port', true, true, true]);
  assert.equal(parseIncoterm('FCA, Example City').place, 'Example City');
  assert.equal(code(() => parseIncoterm('C&F Example Port')), 'INCOTERM_UNKNOWN');
  assert.equal(code(() => parseIncoterm('FOB')), 'INCOTERM_PLACE_MISSING');
  assert.equal(parseIncoterm(quote.terms.incoterm).code, 'CIF');
});

test('incoterms: seller duties grow from EXW to DDP', () => {
  assert.equal(sellerDuties('EXW Example City').length, 1);
  assert.deepEqual(sellerDuties('CIP Example City'), ['Export clearance', 'Main carriage to Example City', "Cargo insurance in the buyer's name"]);
  assert.ok(sellerDuties('DDP Example City').includes('Import clearance, duties and taxes'));
});

test('every document language has the same labels', () => {
  const keys = Object.keys(LABELS.en).sort();
  for (const [lang, l] of Object.entries(LABELS)) assert.deepEqual(Object.keys(l).sort(), keys, lang);
  assert.equal(code(() => labels('xx')), 'LANGUAGE_UNKNOWN');
});

test('proforma and commercial invoice print in Turkish too', () => {
  const tr = renderHtml(quote, { lang: 'tr' });
  assert.match(tr, /PROFORMA FATURA/);
  assert.match(tr, /Teslim şekli/);
  const invoice = renderHtml({ ...quote, number: 'CI-0001', reference: 'PI-310127' }, { kind: 'invoice' });
  assert.match(invoice, /COMMERCIAL INVOICE/);
  assert.match(invoice, /PI-310127/);
  assert.doesNotMatch(invoice, /Valid until/);
});

test('packing list adds packages and weights', () => {
  const p = buildPackingList(packing);
  assert.equal(p.totalPackages, 7);
  assert.equal(p.totalNetKg, 35500);
  assert.equal(p.totalGrossKg, 35745.5);
  const html = renderPackingListHtml(packing);
  assert.match(html, /PACKING LIST/);
  assert.match(html, /35,745\.5/);
  assert.doesNotMatch(html, /<script/i);
});

test('packing list refuses impossible weights and escapes text', () => {
  const bad = { ...packing, packages: [{ description: 'Coil', netKg: 100, grossKg: 90 }] };
  assert.equal(code(() => buildPackingList(bad)), 'WEIGHT_INVALID');
  assert.equal(code(() => buildPackingList({ ...packing, packages: [] })), 'PACKAGES_MISSING');
  const html = renderPackingListHtml({ ...packing, packages: [{ description: '<b>Coil</b>', marks: '"A"', netKg: 1, grossKg: 1 }] });
  assert.match(html, /&lt;b&gt;Coil&lt;\/b&gt;/);
});

test('store writes readable JSON and reads it back', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tacir-test-'));
  try {
    const store = openStore(path.join(dir, 'data'));
    assert.deepEqual(store.read('quotes', { quotes: [] }), { quotes: [] });
    store.write('quotes', { quotes: [{ number: 'PI-1' }] });
    assert.deepEqual(store.read('quotes'), { quotes: [{ number: 'PI-1' }] });
    assert.deepEqual(fs.readdirSync(store.dir), ['quotes.json']);
    assert.equal(code(() => store.read('../secrets')), 'STORE_NAME_INVALID');
    fs.writeFileSync(path.join(store.dir, 'stock.json'), '{broken');
    assert.equal(code(() => store.read('stock')), 'STORE_CORRUPT');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
