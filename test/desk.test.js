'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const t = require('../src');

const example = n => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'examples', n), 'utf8'));
const table = example('surcharges.json'), bases = example('bases.json');
const ledger = () => {
  let l = t.emptyLedger();
  l = t.addLot(l, { sku: 'SS304-2B-1.5', quantity: 20, status: 'in_stock' }).ledger;
  l = t.addLot(l, { sku: 'SS304-2B-1.5', quantity: 25, status: 'in_transit', eta: '2027-02-15' }).ledger;
  return l;
};
const line = (quantity, extra = {}) => ({ grade: '304', surface: '2B', thickness: 1.5, width: 1250, quantity, ...extra });

test('desk totals add up in whole cents', () => {
  const d = t.buildDesk({ markupPercent: 3, freightPerTon: 40, lines: [line(18), { grade: '430', surface: 'BA', thickness: 0.6, width: 1240, quantity: 1.5, options: ['pe-film'] }] }, bases, table, ledger());
  assert.equal(d.ready, true);
  assert.deepEqual(d.lines.map(l => l.price), [2101.2, 1189.65]);
  assert.deepEqual(d.lines.map(l => l.total), [37821.6, 1784.48]);
  assert.equal(d.lines[1].extras, 115);
  assert.equal(d.totals.quantity, 19.5);
  assert.equal(d.totals.cost, 38452.5);
  assert.equal(d.totals.offer, 39606.08);
  assert.equal(d.totals.margin, 1153.58);
  assert.equal(d.totals.averagePrice, 2031.08);
});

test('each line says how stock covers it', () => {
  const state = q => t.buildDesk({ lines: [line(q)] }, bases, table, ledger()).lines[0].stock;
  assert.equal(state(20).state, 'stock');
  assert.deepEqual(state(21), { state: 'transit', available: 45, nextEta: '2027-02-15' });
  assert.equal(state(46).state, 'short');
  assert.equal(t.buildDesk({ lines: [line(1, { thickness: 2 })] }, bases, table, ledger()).lines[0].stock.state, 'none');
});

test('a line that cannot be priced is reported and never guessed', () => {
  const d = t.buildDesk({ lines: [line(5), line(5, { thickness: 9 }), line(0)] }, bases, table, ledger());
  assert.equal(d.ready, false);
  assert.deepEqual(d.lines.map(l => l.ok), [true, false, false]);
  assert.equal(d.lines[1].code, 'THICKNESS_NOT_LISTED');
  assert.equal(d.lines[2].code, 'QUANTITY_INVALID');
  assert.equal(d.totals.quantity, 5);
  assert.throws(() => t.deskToQuote(d, { company: { seller: { name: 'X' } }, buyer: { name: 'Y' }, date: '2027-01-31' }), { code: 'DESK_NOT_READY' });
});

test('a priced desk becomes quote data that createQuote accepts', () => {
  const d = t.buildDesk({ markupPercent: 3, lines: [line(10, { options: ['slit'] })] }, bases, table, ledger());
  const data = t.deskToQuote(d, { company: { seller: { name: 'Example Metals Ltd.' }, validDays: 10 }, buyer: { id: 'C-0001', type: 'customer', name: 'Sample Fabrication Co.', country: 'Demoland' }, date: '2027-01-31' });
  assert.equal(data.validUntil, '2027-02-10');
  assert.deepEqual(data.buyer, { name: 'Sample Fabrication Co.', country: 'Demoland' });
  assert.equal(data.lines[0].description, 'Stainless steel coil 304 2B, 1.5 x 1250 mm, Slit edge');
  assert.equal(data.lines[0].sku, 'SS304-2B-1.5');
  const { quote } = t.createQuote(t.emptyBook(), data, { date: '2027-01-31' });
  assert.equal(quote.number, 'PI-310127');
  assert.throws(() => t.deskToQuote(d, { company: {}, buyer: { name: 'Y' }, date: '2027-01-31' }), { code: 'COMPANY_MISSING' });
  assert.throws(() => t.deskToQuote(d, { company: { seller: { name: 'X' } }, buyer: null, date: '2027-01-31' }), { code: 'BUYER_MISSING' });
});
