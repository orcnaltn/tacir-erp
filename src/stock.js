'use strict';
// Stock for a trader: what is in the warehouse, what is on the water, and what is already promised.
// Goods come in lots. A lot moves ordered -> in_transit -> in_stock. Customers' orders reserve quantity
// from lots, warehouse first, then the ship that arrives soonest. Nothing can be promised twice.
// Quantities are kept in thousandths inside, so 10.5 MT minus 0.1 MT is exactly 10.4 MT.
// Pure functions: each one returns a new ledger.
//
// ledger: { lots: [{ id, sku, description, unit, quantity, status, eta, location, costPerUnit, currency, reservations: [{ref, quantity}] }] }

const { TacirError, isNum, isDate, text, requireDate } = require('./errors');

const STATUSES = ['ordered', 'in_transit', 'in_stock'];
const toMilli = v => Math.round(v * 1000);
const fromMilli = v => v / 1000;
const sku = v => text(v).toUpperCase();
const emptyLedger = () => ({ lots: [] });
const reservedMilli = lot => lot.reservations.reduce((s, r) => s + toMilli(r.quantity), 0);
const freeMilli = lot => toMilli(lot.quantity) - reservedMilli(lot);

function findLot(ledger, id) {
  const i = ((ledger && ledger.lots) || []).findIndex(l => l.id === id);
  if (i < 0) throw new TacirError('LOT_NOT_FOUND', `No lot with id ${id}.`);
  return i;
}

// lot: { sku, description?, quantity, unit?, status?, eta?, location?, costPerUnit?, currency? }
function addLot(ledger, lot) {
  ledger = ledger || emptyLedger();
  lot = lot || {};
  if (!sku(lot.sku)) throw new TacirError('SKU_MISSING', 'Lot needs a SKU.');
  if (!isNum(lot.quantity) || lot.quantity <= 0) throw new TacirError('QUANTITY_INVALID', 'Quantity must be above zero.');
  const status = lot.status || 'ordered';
  if (!STATUSES.includes(status)) throw new TacirError('LOT_STATUS_INVALID', `Status must be one of: ${STATUSES.join(', ')}.`);
  if (lot.eta != null && !isDate(lot.eta)) throw new TacirError('DATE_INVALID', 'ETA must look like 2027-01-31.');
  if (status === 'in_transit' && !lot.eta) throw new TacirError('ETA_MISSING', 'A lot in transit needs an ETA.');
  if (lot.costPerUnit != null && (!isNum(lot.costPerUnit) || lot.costPerUnit < 0)) throw new TacirError('COST_INVALID', 'Cost per unit must be zero or more.');
  const max = ledger.lots.reduce((m, l) => Math.max(m, Number(String(l.id).slice(2)) || 0), 0);
  const saved = {
    id: `L-${String(max + 1).padStart(4, '0')}`, sku: sku(lot.sku), description: text(lot.description), unit: text(lot.unit) || 'MT',
    quantity: fromMilli(toMilli(lot.quantity)), status, eta: lot.eta || '', location: text(lot.location),
    costPerUnit: lot.costPerUnit == null ? null : lot.costPerUnit, currency: text(lot.currency) || 'USD', reservations: []
  };
  return { ledger: { ...ledger, lots: [...ledger.lots, saved] }, lot: saved };
}

// Moves a lot one or more steps forward. A lot never moves backwards.
// changes: { eta?, location?, quantity? }  quantity is for the weighed quantity on arrival; it cannot go below what is reserved.
function moveLot(ledger, id, status, changes = {}) {
  const i = findLot(ledger, id);
  const old = ledger.lots[i];
  if (!STATUSES.includes(status)) throw new TacirError('LOT_STATUS_INVALID', `Status must be one of: ${STATUSES.join(', ')}.`);
  if (STATUSES.indexOf(status) < STATUSES.indexOf(old.status)) throw new TacirError('LOT_MOVE_BACKWARDS', `Lot ${id} is ${old.status}; it cannot go back to ${status}.`);
  const next = { ...old, status };
  if (changes.eta != null) next.eta = requireDate(changes.eta, 'ETA');
  if (changes.location != null) next.location = text(changes.location);
  if (changes.quantity != null) {
    if (!isNum(changes.quantity) || changes.quantity <= 0) throw new TacirError('QUANTITY_INVALID', 'Quantity must be above zero.');
    if (toMilli(changes.quantity) < reservedMilli(old)) throw new TacirError('QUANTITY_BELOW_RESERVED', `Lot ${id} has ${fromMilli(reservedMilli(old))} ${old.unit} reserved; the new quantity cannot be lower.`);
    next.quantity = fromMilli(toMilli(changes.quantity));
  }
  if (status === 'in_transit' && !next.eta) throw new TacirError('ETA_MISSING', 'A lot in transit needs an ETA.');
  const lots = ledger.lots.slice();
  lots[i] = next;
  return { ledger: { ...ledger, lots }, lot: next };
}

// Reserves quantity of one SKU for an order. Takes from the warehouse first, then from ships by ETA.
// Lots that are only ordered are not promised unless allowOrdered is true.
// Returns where the quantity came from, so the customer can be told a real delivery date.
function reserve(ledger, { sku: wanted, quantity, ref, allowOrdered = false } = {}) {
  if (!sku(wanted)) throw new TacirError('SKU_MISSING', 'Reservation needs a SKU.');
  if (!text(ref)) throw new TacirError('REF_MISSING', 'Reservation needs a reference, for example the quote number.');
  if (!isNum(quantity) || quantity <= 0) throw new TacirError('QUANTITY_INVALID', 'Quantity must be above zero.');
  const order = l => [STATUSES.length - STATUSES.indexOf(l.status), l.eta || '9999-12-31', l.id];
  const candidates = ((ledger && ledger.lots) || [])
    .filter(l => l.sku === sku(wanted) && (allowOrdered || l.status !== 'ordered') && freeMilli(l) > 0)
    .sort((a, b) => { const x = order(a), y = order(b); return x[0] - y[0] || x[1].localeCompare(y[1]) || x[2].localeCompare(y[2]); });
  let left = toMilli(quantity);
  const taken = [];
  for (const lot of candidates) {
    if (!left) break;
    const take = Math.min(left, freeMilli(lot));
    taken.push({ lotId: lot.id, quantity: fromMilli(take), status: lot.status, eta: lot.eta });
    left -= take;
  }
  if (left) {
    const free = fromMilli(toMilli(quantity) - left);
    throw new TacirError('STOCK_SHORT', `Only ${free} of ${quantity} available for ${sku(wanted)}. Nothing was reserved.`);
  }
  const lots = ledger.lots.map(l => {
    const t = taken.find(x => x.lotId === l.id);
    return t ? { ...l, reservations: [...l.reservations, { ref: text(ref), quantity: t.quantity }] } : l;
  });
  return { ledger: { ...ledger, lots }, taken };
}

// Gives back everything reserved under a reference, for example when a quote is rejected.
function release(ledger, ref) {
  let released = 0;
  const lots = ((ledger && ledger.lots) || []).map(l => {
    const keep = l.reservations.filter(r => r.ref !== text(ref));
    released += l.reservations.length - keep.length;
    return keep.length === l.reservations.length ? l : { ...l, reservations: keep };
  });
  if (!released) throw new TacirError('RESERVATION_NOT_FOUND', `Nothing is reserved under "${ref}".`);
  return { ledger: { ...ledger, lots } };
}

// One line per SKU: what exists at each stage, what is promised, and what can still be sold.
function availability(ledger, onlySku) {
  const out = new Map();
  for (const l of (ledger && ledger.lots) || []) {
    if (onlySku && l.sku !== sku(onlySku)) continue;
    const row = out.get(l.sku) || { sku: l.sku, unit: l.unit, ordered: 0, inTransit: 0, inStock: 0, reserved: 0, nextEta: '' };
    const field = { ordered: 'ordered', in_transit: 'inTransit', in_stock: 'inStock' }[l.status];
    row[field] += toMilli(l.quantity);
    row.reserved += reservedMilli(l);
    if (l.status === 'in_transit' && (!row.nextEta || l.eta < row.nextEta)) row.nextEta = l.eta;
    out.set(l.sku, row);
  }
  return [...out.values()].sort((a, b) => a.sku.localeCompare(b.sku)).map(r => ({
    sku: r.sku, unit: r.unit, ordered: fromMilli(r.ordered), inTransit: fromMilli(r.inTransit), inStock: fromMilli(r.inStock),
    reserved: fromMilli(r.reserved), available: fromMilli(r.inStock + r.inTransit - r.reserved), nextEta: r.nextEta
  }));
}

// Value of the goods you own (in stock and on the water) at cost, per currency. Lots without a cost are counted separately.
function valuation(ledger) {
  const totals = {};
  let unpriced = 0;
  for (const l of (ledger && ledger.lots) || []) {
    if (l.status === 'ordered') continue;
    if (l.costPerUnit == null) { unpriced++; continue; }
    totals[l.currency] = (totals[l.currency] || 0) + Math.round(l.quantity * Math.round(l.costPerUnit * 100));
  }
  for (const c of Object.keys(totals)) totals[c] /= 100;
  return { totals, lotsWithoutCost: unpriced };
}

module.exports = { emptyLedger, addLot, moveLot, reserve, release, availability, valuation, LOT_STATUSES: Object.freeze(STATUSES.slice()) };
