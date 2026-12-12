'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { emptyLedger, addLot, moveLot, reserve, release, availability, valuation } = require('../src');

const code = fn => { try { fn(); } catch (e) { return e.code; } return null; };

function sampleLedger() {
  let ledger = emptyLedger();
  ({ ledger } = addLot(ledger, { sku: 'ss304-2b-1.5', quantity: 20, status: 'in_stock', location: 'Example Warehouse', costPerUnit: 1900 }));
  ({ ledger } = addLot(ledger, { sku: 'SS304-2B-1.5', quantity: 50, status: 'in_transit', eta: '2027-03-10', costPerUnit: 1850 }));
  ({ ledger } = addLot(ledger, { sku: 'SS304-2B-1.5', quantity: 25, status: 'in_transit', eta: '2027-02-15', costPerUnit: 1870 }));
  ({ ledger } = addLot(ledger, { sku: 'SS304-2B-1.5', quantity: 100, status: 'ordered' }));
  return ledger;
}

test('availability counts each stage and what is still free', () => {
  const [row] = availability(sampleLedger());
  assert.deepEqual(row, { sku: 'SS304-2B-1.5', unit: 'MT', ordered: 100, inTransit: 75, inStock: 20, reserved: 0, available: 95, nextEta: '2027-02-15' });
});

test('reserving takes warehouse first, then the ship that arrives soonest', () => {
  const r = reserve(sampleLedger(), { sku: 'ss304-2b-1.5', quantity: 30, ref: 'PI-310127' });
  assert.deepEqual(r.taken.map(t => [t.lotId, t.quantity, t.eta]), [['L-0001', 20, ''], ['L-0003', 10, '2027-02-15']]);
  assert.equal(availability(r.ledger)[0].available, 65);
});

test('nothing is promised twice, and a short reservation reserves nothing', () => {
  let { ledger } = reserve(sampleLedger(), { sku: 'SS304-2B-1.5', quantity: 90, ref: 'A' });
  assert.equal(code(() => reserve(ledger, { sku: 'SS304-2B-1.5', quantity: 5.001, ref: 'B' })), 'STOCK_SHORT');
  assert.equal(availability(ledger)[0].reserved, 90);
  ({ ledger } = reserve(ledger, { sku: 'SS304-2B-1.5', quantity: 5, ref: 'B' }));
  assert.equal(availability(ledger)[0].available, 0);
  assert.equal(reserve(ledger, { sku: 'SS304-2B-1.5', quantity: 40, ref: 'C', allowOrdered: true }).taken[0].status, 'ordered');
});

test('release gives the quantity back', () => {
  let { ledger } = reserve(sampleLedger(), { sku: 'SS304-2B-1.5', quantity: 30, ref: 'PI-1' });
  ({ ledger } = release(ledger, 'PI-1'));
  assert.equal(availability(ledger)[0].reserved, 0);
  assert.equal(code(() => release(ledger, 'PI-1')), 'RESERVATION_NOT_FOUND');
});

test('lots only move forward and keep their reservations', () => {
  let { ledger } = reserve(sampleLedger(), { sku: 'SS304-2B-1.5', quantity: 40, ref: 'PI-1' });
  ({ ledger } = moveLot(ledger, 'L-0003', 'in_stock', { location: 'Example Warehouse', quantity: 24.8 }));
  assert.equal(availability(ledger)[0].inStock, 44.8);
  assert.equal(code(() => moveLot(ledger, 'L-0003', 'in_transit')), 'LOT_MOVE_BACKWARDS');
  assert.equal(code(() => moveLot(ledger, 'L-0003', 'in_stock', { quantity: 10 })), 'QUANTITY_BELOW_RESERVED');
  assert.equal(code(() => moveLot(ledger, 'L-0004', 'in_transit')), 'ETA_MISSING');
  assert.equal(moveLot(ledger, 'L-0004', 'in_transit', { eta: '2027-04-01' }).lot.eta, '2027-04-01');
});

test('quantities have no floating point dust', () => {
  let { ledger } = addLot(emptyLedger(), { sku: 'x', quantity: 10.5, status: 'in_stock' });
  ({ ledger } = reserve(ledger, { sku: 'X', quantity: 0.1, ref: 'a' }));
  ({ ledger } = reserve(ledger, { sku: 'X', quantity: 0.2, ref: 'b' }));
  assert.equal(availability(ledger)[0].available, 10.2);
});

test('valuation adds owned goods at cost and reports lots without a cost', () => {
  let ledger = sampleLedger();
  assert.deepEqual(valuation(ledger), { totals: { USD: 177250 }, lotsWithoutCost: 0 });
  ({ ledger } = addLot(ledger, { sku: 'y', quantity: 1, status: 'in_stock' }));
  assert.equal(valuation(ledger).lotsWithoutCost, 1);
});

test('bad lots are refused', () => {
  assert.equal(code(() => addLot(emptyLedger(), { quantity: 1 })), 'SKU_MISSING');
  assert.equal(code(() => addLot(emptyLedger(), { sku: 'x', quantity: 0 })), 'QUANTITY_INVALID');
  assert.equal(code(() => addLot(emptyLedger(), { sku: 'x', quantity: 1, status: 'in_transit' })), 'ETA_MISSING');
  assert.equal(code(() => addLot(emptyLedger(), { sku: 'x', quantity: 1, status: 'lost' })), 'LOT_STATUS_INVALID');
});
