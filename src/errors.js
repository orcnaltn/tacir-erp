'use strict';
// One error type for the whole project. Every error carries a short `code` that programs can check,
// and a message a person can read. Nothing in tacir-erp fails silently or guesses.

class TacirError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'TacirError';
    this.code = code;
  }
}

const isNum = v => typeof v === 'number' && Number.isFinite(v);
const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + 'T00:00:00Z'));
const text = v => String(v == null ? '' : v).trim();

function requireDate(value, what) {
  if (!isDate(value)) throw new TacirError('DATE_INVALID', `${what} must look like 2027-01-31.`);
  return value;
}

module.exports = { TacirError, isNum, isDate, text, requireDate };
