'use strict';
// Turns a quote (seller, buyer, lines, terms) into totals and a self-contained HTML proforma invoice.
// The HTML has no scripts, no remote files and prints on one A4 page from any browser ("Save as PDF").

const isNum = v => typeof v === 'number' && Number.isFinite(v);
const toCents = v => Math.round(v * 100);

class ProformaError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ProformaError';
    this.code = code;
  }
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function money(amount, currency) {
  return `${currency} ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// PREFIX-DDMMYY, then -2, -3 ... if that number is already used. Used numbers are never handed out twice.
function nextNumber(prefix, date, taken = []) {
  const clean = String(prefix || 'PI').replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'PI';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date));
  if (!m) throw new ProformaError('DATE_INVALID', 'Date must look like 2026-01-31.');
  const used = new Set(taken);
  const base = `${clean}-${m[3]}${m[2]}${m[1].slice(2)}`;
  if (!used.has(base)) return base;
  for (let i = 2; i < 10000; i++) if (!used.has(`${base}-${i}`)) return `${base}-${i}`;
  throw new ProformaError('NUMBER_EXHAUSTED', 'No free proforma number for that day.');
}

// quote: { number, date, validUntil?, currency?, seller:{name,...}, buyer:{name,...},
//          lines:[{description, quantity, unit?, unitPrice}], charges?:[{label, amount}],
//          terms?:{incoterm, payment, delivery, ...}, bank?:{...}, notes? }
function buildProforma(quote) {
  if (!quote || typeof quote !== 'object') throw new ProformaError('QUOTE_INVALID', 'Quote is missing.');
  if (!quote.number) throw new ProformaError('NUMBER_MISSING', 'Proforma number is missing.');
  if (!quote.seller || !quote.seller.name) throw new ProformaError('SELLER_MISSING', 'Seller name is missing.');
  if (!quote.buyer || !quote.buyer.name) throw new ProformaError('BUYER_MISSING', 'Buyer name is missing.');
  if (!Array.isArray(quote.lines) || !quote.lines.length) throw new ProformaError('LINES_MISSING', 'Quote has no lines.');
  const currency = quote.currency || 'USD';

  let subtotalCents = 0;
  const lines = quote.lines.map((line, i) => {
    if (!line || !line.description) throw new ProformaError('LINE_INVALID', `Line ${i + 1} has no description.`);
    if (!isNum(line.quantity) || line.quantity <= 0) throw new ProformaError('LINE_INVALID', `Line ${i + 1} needs a quantity above zero.`);
    if (!isNum(line.unitPrice) || line.unitPrice < 0) throw new ProformaError('LINE_INVALID', `Line ${i + 1} needs a unit price.`);
    const amountCents = Math.round(line.quantity * toCents(line.unitPrice));
    subtotalCents += amountCents;
    return { no: i + 1, description: String(line.description), quantity: line.quantity, unit: line.unit || 'MT', unitPrice: line.unitPrice, amount: amountCents / 100 };
  });

  let chargesCents = 0;
  const charges = (quote.charges || []).map((c, i) => {
    if (!c || !c.label || !isNum(c.amount)) throw new ProformaError('CHARGE_INVALID', `Charge ${i + 1} needs a label and an amount.`);
    chargesCents += toCents(c.amount);
    return { label: String(c.label), amount: c.amount };
  });

  return {
    number: String(quote.number), date: quote.date || '', validUntil: quote.validUntil || '', currency,
    seller: quote.seller, buyer: quote.buyer, lines, charges,
    subtotal: subtotalCents / 100, total: (subtotalCents + chargesCents) / 100,
    terms: quote.terms || {}, bank: quote.bank || null, notes: quote.notes || ''
  };
}

const PARTY_FIELDS = [['address', ''], ['country', ''], ['taxId', 'Tax ID: '], ['phone', 'Tel: '], ['email', '']];
const TERM_LABELS = { incoterm: 'Delivery terms', payment: 'Payment', delivery: 'Delivery time', origin: 'Origin', packing: 'Packing', tolerance: 'Quantity tolerance' };
const BANK_LABELS = { beneficiary: 'Beneficiary', bank: 'Bank', iban: 'IBAN', swift: 'SWIFT', currency: 'Currency' };

function party(title, p) {
  const rows = PARTY_FIELDS.filter(([f]) => p[f]).map(([f, label]) => `<div>${escapeHtml(label + p[f])}</div>`).join('');
  return `<td class="party"><div class="cap">${title}</div><div class="name">${escapeHtml(p.name)}</div>${rows}</td>`;
}

function pairs(obj, labels) {
  return Object.entries(obj || {}).filter(([, v]) => v != null && String(v).trim())
    .map(([k, v]) => `<tr><th>${escapeHtml(labels[k] || k)}</th><td>${escapeHtml(v)}</td></tr>`).join('');
}

function renderHtml(proforma) {
  const p = proforma.lines && proforma.total != null && proforma.subtotal != null ? proforma : buildProforma(proforma);
  const cur = p.currency;
  const rows = p.lines.map(l => `<tr><td>${l.no}</td><td>${escapeHtml(l.description)}</td><td class="r">${escapeHtml(l.quantity.toLocaleString('en-US'))} ${escapeHtml(l.unit)}</td><td class="r">${escapeHtml(money(l.unitPrice, cur))}</td><td class="r">${escapeHtml(money(l.amount, cur))}</td></tr>`).join('');
  const charges = p.charges.map(c => `<tr><td colspan="4" class="r">${escapeHtml(c.label)}</td><td class="r">${escapeHtml(money(c.amount, cur))}</td></tr>`).join('');
  const subtotal = p.charges.length ? `<tr><td colspan="4" class="r">Subtotal</td><td class="r">${escapeHtml(money(p.subtotal, cur))}</td></tr>` : '';
  const terms = pairs(p.terms, TERM_LABELS);
  const bank = p.bank ? pairs(p.bank, BANK_LABELS) : '';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Proforma Invoice ${escapeHtml(p.number)}</title>
<style>
@page{size:A4;margin:16mm}
body{font:11pt/1.4 Helvetica,Arial,sans-serif;color:#111;margin:0}
h1{font-size:18pt;margin:0 0 2mm;letter-spacing:.5px}
table{border-collapse:collapse;width:100%}
.meta td{padding:0 6mm 4mm 0;vertical-align:top}
.cap{font-size:8pt;text-transform:uppercase;color:#666;letter-spacing:.6px}
.name{font-weight:bold}
.party{width:50%;vertical-align:top;padding:0 6mm 6mm 0}
.items th{font-size:8pt;text-transform:uppercase;text-align:left;border-bottom:1.5px solid #111;padding:2mm 1.5mm}
.items td{border-bottom:.5px solid #bbb;padding:2mm 1.5mm;vertical-align:top}
.items .total td{border-bottom:none;border-top:1.5px solid #111;font-weight:bold}
.r{text-align:right !important;white-space:nowrap}
.kv th{font-weight:normal;color:#555;text-align:left;width:38mm;padding:.6mm 0;vertical-align:top}
.kv td{padding:.6mm 0}
h2{font-size:9pt;text-transform:uppercase;letter-spacing:.6px;margin:7mm 0 2mm}
.notes{white-space:pre-wrap}
.sign{margin-top:16mm;width:60mm;border-top:.5px solid #111;padding-top:1.5mm;font-size:9pt;color:#555}
</style></head><body>
<h1>PROFORMA INVOICE</h1>
<table class="meta"><tr>
<td><div class="cap">No</div>${escapeHtml(p.number)}</td>
<td><div class="cap">Date</div>${escapeHtml(p.date)}</td>
<td><div class="cap">Valid until</div>${escapeHtml(p.validUntil || '-')}</td>
</tr></table>
<table><tr>${party('Seller', p.seller)}${party('Buyer', p.buyer)}</tr></table>
<table class="items"><thead><tr><th>#</th><th>Description</th><th class="r">Quantity</th><th class="r">Unit price</th><th class="r">Amount</th></tr></thead>
<tbody>${rows}${subtotal}${charges}<tr class="total"><td colspan="4" class="r">Total</td><td class="r">${escapeHtml(money(p.total, cur))}</td></tr></tbody></table>
${terms ? `<h2>Terms</h2><table class="kv">${terms}</table>` : ''}
${bank ? `<h2>Bank details</h2><table class="kv">${bank}</table>` : ''}
${p.notes ? `<h2>Notes</h2><div class="notes">${escapeHtml(p.notes)}</div>` : ''}
<div class="sign">Authorised signature, ${escapeHtml(p.seller.name)}</div>
</body></html>
`;
}

module.exports = { buildProforma, renderHtml, nextNumber, escapeHtml, ProformaError };
