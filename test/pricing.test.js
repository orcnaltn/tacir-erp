'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { priceItem, roundWidth, PricingError } = require('../src');
const table = require('../examples/surcharges.json');
const bases = require('../examples/bases.json');

const code = fn => { try { fn(); } catch (e) { assert.ok(e instanceof PricingError); return e.code; } return null; };

test('base plus thickness band', () => {
  const r = priceItem({ grade: '304', surface: '2B', thickness: 0.5, width: 1250 }, bases, table);
  assert.equal(r.cost, 2120);
  assert.equal(r.price, 2120);
  assert.equal(r.standardWidth, 1250);
});

test('band edges: upper edge belongs to the band, lower edge does not', () => {
  assert.equal(priceItem({ grade: '304', surface: '2B', thickness: 0.8, width: 1250 }, bases, table).cost, 2070);
  assert.equal(priceItem({ grade: '304', surface: '2B', thickness: 0.81, width: 1250 }, bases, table).cost, 2030);
  assert.equal(code(() => priceItem({ grade: '304', surface: '2B', thickness: 0.3, width: 1250 }, bases, table)), 'THICKNESS_NOT_LISTED');
});

test('width rounds to the nearest standard and a tie goes wider', () => {
  assert.equal(roundWidth(1010, [1000, 1250, 1500]), 1000);
  assert.equal(roundWidth(1125, [1000, 1250, 1500]), 1250);
  assert.equal(roundWidth(1400, [1000, 1250, 1500]), 1500);
  const r = priceItem({ grade: '304', surface: '2B', thickness: 2, width: 1005 }, bases, table);
  assert.equal(r.cost, 2015);
});

test('options, freight and markup add up, percent first', () => {
  const r = priceItem({ grade: '430', surface: 'ba', thickness: 0.6, width: 1250, options: ['PE-Film', 'slit'], freightPerTon: 40 },
    bases, table, { markupPercent: 3, markupPerTon: 10 });
  assert.equal(r.cost, 1175);
  assert.equal(r.price, 1220.25);
  assert.deepEqual(r.lines.map(l => l.label), ['Base 430', 'Thickness 0.6 mm', 'PE film', 'Slit edge', 'Freight']);
});

test('refuses to guess', () => {
  assert.equal(code(() => priceItem({ grade: '316', surface: '2B', thickness: 1, width: 1250 }, bases, table)), 'PRODUCT_NOT_LISTED');
  assert.equal(code(() => priceItem({ grade: '304', surface: '2B', thickness: 1, width: 1250 }, { 304: 0 }, table)), 'BASE_MISSING');
  assert.equal(code(() => priceItem({ grade: '304', surface: '2B', thickness: 1, width: 'wide' }, bases, table)), 'WIDTH_INVALID');
  assert.equal(code(() => priceItem({ grade: '304', surface: '2B', thickness: 1, width: 1250, options: ['gold'] }, bases, table)), 'OPTION_NOT_LISTED');
  assert.equal(code(() => priceItem({ grade: '304', surface: '2B', thickness: 1, width: 1250 }, bases, { products: { X_Y: { base: 'x', bands: [{ over: 2, upTo: 1, extra: 0 }] } } })), 'TABLE_INVALID');
});

test('no floating point dust', () => {
  const r = priceItem({ grade: '304', surface: '2B', thickness: 1, width: 1250, freightPerTon: 0.1 }, { 304: 2000.2 }, table);
  assert.equal(r.cost, 2030.3);
});
