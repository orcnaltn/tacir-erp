'use strict';
// The quote desk: several lines priced together for one customer, with totals and a stock check per line.
// This is the calculation behind the web screen, kept as a pure function so it can be tested without a browser.
//
// input:  { markupPercent?, markupPerTon?, freightPerTon?, lines: [{ grade, surface, thickness, width, quantity, options? }] }
// returns { lines: [...], totals: { quantity, cost, offer, margin, marginPercent, averagePrice }, currency, unit, ready }

const { priceItem } = require('./pricing');
const { availability } = require('./stock');
const { isNum } = require('./errors');

const toCents = v => Math.round(v * 100);
const up = v => String(v == null ? '' : v).trim().toUpperCase();

// The stock code a priced line is looked up under: SS304-2B-1.5 for grade 304, surface 2B, 1.5 mm.
function skuFor(item) {
  return `SS${up(item.grade)}-${up(item.surface)}-${item.thickness}`;
}

function describe(item, priced, table) {
  const options = (item.options || []).map(o => {
    const found = Object.entries((table && table.options) || {}).find(([k]) => up(k) === up(o));
    return found ? (found[1].label || found[0]) : o;
  });
  return [`Stainless steel coil ${up(item.grade)} ${up(item.surface)}, ${item.thickness} x ${priced.standardWidth} mm`, ...options].join(', ');
}

// Says in one word how a quantity is covered: 'stock', 'transit' (part or all is on the water), 'short' or 'none'.
function coverage(row, quantity) {
  if (!row) return { state: 'none', available: 0, nextEta: '' };
  const freeInStock = Math.max(0, Math.round((row.inStock - row.reserved) * 1000) / 1000);
  if (row.available + 1e-9 < quantity) return { state: 'short', available: row.available, nextEta: row.nextEta };
  if (freeInStock + 1e-9 >= quantity) return { state: 'stock', available: row.available, nextEta: '' };
  return { state: 'transit', available: row.available, nextEta: row.nextEta };
}

function buildDesk(input, bases, table, ledger) {
  input = input || {};
  const opts = { markupPercent: input.markupPercent, markupPerTon: input.markupPerTon };
  let quantityMilli = 0, costCents = 0, offerCents = 0, ready = true;
  const lines = (input.lines || []).map((item, i) => {
    const line = { no: i + 1, item };
    try {
      if (!isNum(item.quantity) || item.quantity <= 0) { const e = new Error('Quantity must be above zero.'); e.code = 'QUANTITY_INVALID'; throw e; }
      const priced = priceItem({ ...item, freightPerTon: input.freightPerTon }, bases, table, opts);
      const base = priced.lines[0].amount;
      const freight = isNum(input.freightPerTon) ? input.freightPerTon : 0;
      const lineCost = Math.round(item.quantity * toCents(priced.cost));
      const lineOffer = Math.round(item.quantity * toCents(priced.price));
      quantityMilli += Math.round(item.quantity * 1000);
      costCents += lineCost;
      offerCents += lineOffer;
      const sku = skuFor(item);
      Object.assign(line, {
        ok: true, sku, description: describe(item, priced, table), standardWidth: priced.standardWidth,
        base, extras: (toCents(priced.cost) - toCents(base) - toCents(freight)) / 100, freight,
        cost: priced.cost, price: priced.price, breakdown: priced.lines, total: lineOffer / 100,
        stock: coverage(availability(ledger, sku)[0], item.quantity)
      });
    } catch (e) {
      if (!e.code) throw e;
      ready = false;
      Object.assign(line, { ok: false, error: e.message, code: e.code });
    }
    return line;
  });
  const quantity = quantityMilli / 1000;
  return {
    lines, ready: ready && lines.length > 0,
    currency: (table && table.currency) || 'USD', unit: (table && table.unit) || 'MT',
    totals: {
      quantity, cost: costCents / 100, offer: offerCents / 100, margin: (offerCents - costCents) / 100,
      marginPercent: costCents ? Math.round((offerCents - costCents) / costCents * 1000) / 10 : 0,
      averagePrice: quantityMilli ? Math.round(offerCents / quantity) / 100 : 0
    }
  };
}

// Turns a priced desk into the data createQuote takes. Refuses a desk with a line that could not be priced.
// company: { seller, bank?, terms?, validDays? }
function deskToQuote(desk, { company, buyer, date } = {}) {
  const { TacirError, requireDate } = require('./errors');
  if (!desk || !desk.ready) throw new TacirError('DESK_NOT_READY', 'Every line must be priced before the quote can be saved.');
  if (!company || !company.seller || !company.seller.name) throw new TacirError('COMPANY_MISSING', 'Your company details are missing. Add company.json to the data folder.');
  if (!buyer || !buyer.name) throw new TacirError('BUYER_MISSING', 'Choose a customer first.');
  requireDate(date, 'Quote date');
  const days = isNum(company.validDays) ? company.validDays : 7;
  const until = new Date(Date.parse(date + 'T00:00:00Z') + days * 86400000).toISOString().slice(0, 10);
  const pick = (p, keys) => Object.fromEntries(keys.filter(k => p[k]).map(k => [k, p[k]]));
  return {
    date, validUntil: until, currency: desk.currency,
    seller: company.seller,
    buyer: pick(buyer, ['name', 'address', 'country', 'taxId', 'phone', 'email']),
    lines: desk.lines.map(l => ({ description: l.description, quantity: l.item.quantity, unit: desk.unit, unitPrice: l.price, sku: l.sku })),
    terms: company.terms || {},
    ...(company.bank ? { bank: company.bank } : {})
  };
}

module.exports = { buildDesk, deskToQuote, skuFor };
