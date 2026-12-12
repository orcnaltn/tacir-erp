'use strict';
// Currency conversion from a rate sheet you supply. tacir-erp never fetches rates by itself:
// the rate on a quote is a business decision, and it must be the same tomorrow as it was today.
//
// sheet: { date: '2027-01-31', base: 'USD', rates: { EUR: 0.92, TRY: 43.1 } }
//        meaning 1 USD = 0.92 EUR = 43.1 TRY on that date.

const { TacirError, isNum } = require('./errors');

const code = v => String(v == null ? '' : v).trim().toUpperCase();

function validateSheet(sheet) {
  if (!sheet || typeof sheet !== 'object' || !code(sheet.base) || !sheet.rates || typeof sheet.rates !== 'object') {
    throw new TacirError('RATES_INVALID', 'Rate sheet needs a base currency and a rates object.');
  }
  for (const [cur, rate] of Object.entries(sheet.rates)) {
    if (!isNum(rate) || rate <= 0) throw new TacirError('RATES_INVALID', `Rate for ${cur} must be a number above zero.`);
  }
  return sheet;
}

// How many units of `to` one unit of `from` buys.
function rate(from, to, sheet) {
  validateSheet(sheet);
  const base = code(sheet.base);
  const f = code(from);
  const t = code(to);
  if (!f || !t) throw new TacirError('CURRENCY_MISSING', 'Both currencies are required.');
  if (f === t) return 1;
  const perBase = c => {
    if (c === base) return 1;
    const found = Object.entries(sheet.rates).find(([k]) => code(k) === c);
    if (!found) throw new TacirError('RATE_MISSING', `No rate for ${c} in the rate sheet${sheet.date ? ` of ${sheet.date}` : ''}.`);
    return found[1];
  };
  return perBase(t) / perBase(f);
}

// Converts an amount and rounds to whole cents. Returns the rate used, so a document can print it.
function convert(amount, from, to, sheet) {
  if (!isNum(amount)) throw new TacirError('AMOUNT_INVALID', 'Amount must be a number.');
  const used = rate(from, to, sheet);
  return { amount: Math.round(amount * used * 100) / 100, currency: code(to), rate: used, rateDate: sheet.date || '' };
}

module.exports = { convert, rate, validateSheet };
