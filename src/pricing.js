'use strict';
// Price per metric ton = base price + surcharges from a table + freight, then a markup.
// Pure functions: no files, no network, no dates. Money is kept in whole cents inside.

const EPS = 1e-9;

class PricingError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'PricingError';
    this.code = code;
  }
}

const norm = v => String(v == null ? '' : v).trim().toUpperCase();
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const toCents = v => Math.round(v * 100);

// Nearest standard width. A tie goes to the wider one, because a narrower coil cannot be cut wider.
function roundWidth(width, standards) {
  if (!isNum(width) || width <= 0) throw new PricingError('WIDTH_INVALID', 'Width must be a positive number.');
  if (!Array.isArray(standards) || !standards.length) return width;
  let best = standards[0];
  for (const s of standards) {
    const d = Math.abs(width - s);
    const bd = Math.abs(width - best);
    if (d < bd - EPS || (Math.abs(d - bd) <= EPS && s > best)) best = s;
  }
  return best;
}

// A band covers thicknesses above `over` up to and including `upTo`. Gaps are never filled by guessing.
function findBand(bands, thickness) {
  if (!isNum(thickness) || thickness <= 0) throw new PricingError('THICKNESS_INVALID', 'Thickness must be a positive number.');
  const band = (bands || []).find(b => thickness > b.over + EPS && thickness <= b.upTo + EPS);
  if (!band) throw new PricingError('THICKNESS_NOT_LISTED', `Thickness ${thickness} mm is not in the surcharge table.`);
  return band;
}

function validateTable(table) {
  if (!table || typeof table !== 'object' || !table.products || typeof table.products !== 'object') {
    throw new PricingError('TABLE_INVALID', 'Surcharge table is missing or has no products.');
  }
  for (const [key, p] of Object.entries(table.products)) {
    if (!p || typeof p.base !== 'string' || !Array.isArray(p.bands) || !p.bands.length) {
      throw new PricingError('TABLE_INVALID', `Product "${key}" needs a base name and at least one thickness band.`);
    }
    let last = -Infinity;
    for (const b of p.bands) {
      if (!isNum(b.over) || !isNum(b.upTo) || !isNum(b.extra) || b.upTo <= b.over) {
        throw new PricingError('TABLE_INVALID', `Product "${key}" has a band with missing or reversed numbers.`);
      }
      if (b.over < last - EPS) throw new PricingError('TABLE_INVALID', `Product "${key}" has overlapping bands.`);
      last = b.upTo;
    }
  }
  return table;
}

// item:   { grade, surface, thickness, width, options?: string[], freightPerTon? }
// bases:  { [baseName]: price per ton }
// table:  see examples/surcharges.json
// opts:   { markupPercent?, markupPerTon? }  (percent is applied first, then the fixed amount)
// returns { productKey, standardWidth, lines: [{label, amount}], cost, price, currency, unit }
function priceItem(item, bases, table, opts = {}) {
  validateTable(table);
  item = item || {};
  const key = `${norm(item.grade)}_${norm(item.surface)}`;
  const product = table.products[key];
  if (!product) throw new PricingError('PRODUCT_NOT_LISTED', `${norm(item.grade) || '?'} ${norm(item.surface) || '?'} is not in the surcharge table.`);

  const base = bases ? bases[product.base] : undefined;
  if (!isNum(base) || base <= 0) throw new PricingError('BASE_MISSING', `Base price "${product.base}" is missing, zero or not a number.`);

  const band = findBand(product.bands, item.thickness);
  const standardWidth = roundWidth(item.width, table.standardWidths);
  const lines = [{ label: `Base ${product.base}`, amount: base }];
  if (band.extra) lines.push({ label: `Thickness ${item.thickness} mm`, amount: band.extra });

  const widthExtra = product.widthExtras && product.widthExtras[String(standardWidth)];
  if (widthExtra != null) {
    if (!isNum(widthExtra)) throw new PricingError('TABLE_INVALID', `Width extra for ${key} ${standardWidth} is not a number.`);
    if (widthExtra) lines.push({ label: `Width ${standardWidth} mm`, amount: widthExtra });
  }

  for (const raw of item.options || []) {
    const name = norm(raw);
    const opt = Object.entries(table.options || {}).find(([k]) => norm(k) === name);
    if (!opt || !isNum(opt[1].extra)) throw new PricingError('OPTION_NOT_LISTED', `Option "${raw}" is not in the surcharge table.`);
    lines.push({ label: opt[1].label || opt[0], amount: opt[1].extra });
  }

  if (item.freightPerTon != null) {
    if (!isNum(item.freightPerTon) || item.freightPerTon < 0) throw new PricingError('FREIGHT_INVALID', 'Freight per ton must be zero or more.');
    if (item.freightPerTon) lines.push({ label: 'Freight', amount: item.freightPerTon });
  }

  const costCents = lines.reduce((sum, l) => sum + toCents(l.amount), 0);
  const pct = opts.markupPercent == null ? 0 : opts.markupPercent;
  const flat = opts.markupPerTon == null ? 0 : opts.markupPerTon;
  if (!isNum(pct) || !isNum(flat)) throw new PricingError('MARKUP_INVALID', 'Markup must be a number.');
  const priceCents = Math.round(costCents * (1 + pct / 100)) + toCents(flat);

  return {
    productKey: key,
    standardWidth,
    lines,
    cost: costCents / 100,
    price: priceCents / 100,
    currency: table.currency || 'USD',
    unit: table.unit || 'MT'
  };
}

module.exports = { priceItem, roundWidth, findBand, validateTable, PricingError };
