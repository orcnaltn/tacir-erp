'use strict';
// Quote history. Every quote keeps its number for life: editing it makes a new revision,
// and the old revisions stay readable. A quote moves draft -> sent -> accepted / rejected / expired.
// Pure functions: each one returns a new book and never changes the one you passed in.
//
// book: { quotes: [{ number, revision, status, createdOn, updatedOn, data, history: [...] }] }

const { TacirError, requireDate } = require('./errors');
const { buildProforma, nextNumber } = require('./proforma');

const NEXT = {
  draft: ['sent'],
  sent: ['accepted', 'rejected', 'expired'],
  accepted: [],
  rejected: [],
  expired: []
};

const clone = v => JSON.parse(JSON.stringify(v));
const emptyBook = () => ({ quotes: [] });

function find(book, number) {
  const i = ((book && book.quotes) || []).findIndex(q => q.number === number);
  if (i < 0) throw new TacirError('QUOTE_NOT_FOUND', `No quote with number ${number}.`);
  return i;
}

function replace(book, i, quote) {
  const quotes = book.quotes.slice();
  quotes[i] = quote;
  return { ...book, quotes };
}

// Saves a new quote as a draft and gives it a number that was never used in this book.
// data is the same object buildProforma takes, without `number`.
function createQuote(book, data, { date, prefix = 'PI' } = {}) {
  book = book || emptyBook();
  requireDate(date, 'Quote date');
  const number = nextNumber(prefix, date, book.quotes.map(q => q.number));
  const full = { ...clone(data || {}), number, date: (data && data.date) || date };
  buildProforma(full); // refuses a quote that could not be printed
  const quote = { number, revision: 1, status: 'draft', createdOn: date, updatedOn: date, data: full, history: [] };
  return { book: { ...book, quotes: [...book.quotes, quote] }, quote };
}

// Changes a quote. The number stays, the revision goes up by one, the previous version goes into history.
// An accepted, rejected or expired quote is closed: make a new quote instead.
function reviseQuote(book, number, changes, { date } = {}) {
  requireDate(date, 'Revision date');
  const i = find(book, number);
  const old = book.quotes[i];
  if (!['draft', 'sent'].includes(old.status)) throw new TacirError('QUOTE_CLOSED', `Quote ${number} is ${old.status} and can no longer be changed.`);
  const data = { ...old.data, ...clone(changes || {}), number };
  buildProforma(data);
  const quote = {
    ...old, revision: old.revision + 1, status: 'draft', updatedOn: date, data,
    history: [...old.history, { revision: old.revision, status: old.status, on: old.updatedOn, data: old.data }]
  };
  return { book: replace(book, i, quote), quote };
}

function setStatus(book, number, status, { date } = {}) {
  requireDate(date, 'Status date');
  const i = find(book, number);
  const old = book.quotes[i];
  if (!(NEXT[old.status] || []).includes(status)) {
    throw new TacirError('STATUS_NOT_ALLOWED', `Quote ${number} is ${old.status}; it cannot become ${status}.`);
  }
  if (status === 'accepted' && old.data.validUntil && date > old.data.validUntil) {
    throw new TacirError('QUOTE_EXPIRED', `Quote ${number} was valid until ${old.data.validUntil}. Revise it before accepting.`);
  }
  const quote = { ...old, status, updatedOn: date };
  return { book: replace(book, i, quote), quote };
}

// Marks every sent quote whose "valid until" date has passed as expired. Returns the numbers it changed.
function expireQuotes(book, today) {
  requireDate(today, 'Today');
  const expired = [];
  const quotes = ((book && book.quotes) || []).map(q => {
    if (q.status !== 'sent' || !q.data.validUntil || q.data.validUntil >= today) return q;
    expired.push(q.number);
    return { ...q, status: 'expired', updatedOn: today };
  });
  return { book: { ...(book || {}), quotes }, expired };
}

// filter: { status?, buyer? (part of the buyer name), from?, to? (quote dates, inclusive) }
function listQuotes(book, filter = {}) {
  const buyer = String(filter.buyer || '').toLowerCase();
  return ((book && book.quotes) || []).filter(q =>
    (!filter.status || q.status === filter.status) &&
    (!buyer || String(q.data.buyer.name).toLowerCase().includes(buyer)) &&
    (!filter.from || q.data.date >= filter.from) &&
    (!filter.to || q.data.date <= filter.to)
  ).map(q => ({ number: q.number, revision: q.revision, status: q.status, date: q.data.date, validUntil: q.data.validUntil || '', buyer: q.data.buyer.name, currency: q.data.currency || 'USD', total: buildProforma(q.data).total }));
}

function getQuote(book, number, revision) {
  const q = book.quotes[find(book, number)];
  if (revision == null || revision === q.revision) return q;
  const old = q.history.find(h => h.revision === revision);
  if (!old) throw new TacirError('REVISION_NOT_FOUND', `Quote ${number} has no revision ${revision}.`);
  return { number, revision: old.revision, status: old.status, updatedOn: old.on, data: old.data };
}

module.exports = { emptyBook, createQuote, reviseQuote, setStatus, expireQuotes, listQuotes, getQuote, QUOTE_STATUSES: Object.freeze(Object.keys(NEXT)) };
