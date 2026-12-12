'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { emptyBook, createQuote, reviseQuote, setStatus, expireQuotes, listQuotes, getQuote, TacirError } = require('../src');
const sample = require('../examples/quote.json');

const data = () => { const { number, ...rest } = JSON.parse(JSON.stringify(sample)); return rest; };
const code = fn => { try { fn(); } catch (e) { assert.ok(e instanceof TacirError || e.code); return e.code; } return null; };

test('a new quote is a draft with a fresh number', () => {
  let { book, quote } = createQuote(emptyBook(), data(), { date: '2027-01-31' });
  assert.equal(quote.number, 'PI-310127');
  assert.equal(quote.status, 'draft');
  ({ book, quote } = createQuote(book, data(), { date: '2027-01-31' }));
  assert.equal(quote.number, 'PI-310127-2');
  assert.equal(book.quotes.length, 2);
});

test('revising keeps the number, raises the revision and keeps the old version', () => {
  let { book } = createQuote(emptyBook(), data(), { date: '2027-01-31' });
  ({ book } = setStatus(book, 'PI-310127', 'sent', { date: '2027-01-31' }));
  const r = reviseQuote(book, 'PI-310127', { validUntil: '2027-02-20' }, { date: '2027-02-02' });
  assert.equal(r.quote.number, 'PI-310127');
  assert.equal(r.quote.revision, 2);
  assert.equal(r.quote.status, 'draft');
  assert.equal(getQuote(r.book, 'PI-310127', 1).data.validUntil, '2027-02-07');
  assert.equal(getQuote(r.book, 'PI-310127').data.validUntil, '2027-02-20');
  assert.equal(book.quotes[0].revision, 1, 'the book passed in is not changed');
});

test('status only moves along the allowed path', () => {
  let { book } = createQuote(emptyBook(), data(), { date: '2027-01-31' });
  assert.equal(code(() => setStatus(book, 'PI-310127', 'accepted', { date: '2027-02-01' })), 'STATUS_NOT_ALLOWED');
  ({ book } = setStatus(book, 'PI-310127', 'sent', { date: '2027-02-01' }));
  ({ book } = setStatus(book, 'PI-310127', 'accepted', { date: '2027-02-05' }));
  assert.equal(code(() => reviseQuote(book, 'PI-310127', { notes: 'x' }, { date: '2027-02-06' })), 'QUOTE_CLOSED');
  assert.equal(code(() => setStatus(book, 'PI-999', 'sent', { date: '2027-02-06' })), 'QUOTE_NOT_FOUND');
});

test('a quote cannot be accepted after its valid-until date', () => {
  let { book } = createQuote(emptyBook(), data(), { date: '2027-01-31' });
  ({ book } = setStatus(book, 'PI-310127', 'sent', { date: '2027-01-31' }));
  assert.equal(code(() => setStatus(book, 'PI-310127', 'accepted', { date: '2027-02-08' })), 'QUOTE_EXPIRED');
});

test('expireQuotes closes sent quotes past their date and leaves the rest', () => {
  let { book } = createQuote(emptyBook(), data(), { date: '2027-01-31' });
  ({ book } = createQuote(book, { ...data(), validUntil: '2027-03-01' }, { date: '2027-01-31' }));
  ({ book } = setStatus(book, 'PI-310127', 'sent', { date: '2027-01-31' }));
  ({ book } = setStatus(book, 'PI-310127-2', 'sent', { date: '2027-01-31' }));
  const r = expireQuotes(book, '2027-02-08');
  assert.deepEqual(r.expired, ['PI-310127']);
  assert.deepEqual(listQuotes(r.book, { status: 'sent' }).map(q => q.number), ['PI-310127-2']);
});

test('listQuotes filters and shows totals', () => {
  const { book } = createQuote(emptyBook(), data(), { date: '2027-01-31' });
  const [row] = listQuotes(book, { buyer: 'sample fab' });
  assert.equal(row.total, 63677.75);
  assert.equal(listQuotes(book, { buyer: 'nobody' }).length, 0);
  assert.equal(listQuotes(book, { from: '2027-02-01' }).length, 0);
});

test('a quote that could not be printed is refused', () => {
  assert.equal(code(() => createQuote(emptyBook(), { ...data(), lines: [] }, { date: '2027-01-31' })), 'LINES_MISSING');
  assert.equal(code(() => createQuote(emptyBook(), data(), { date: 'tomorrow' })), 'DATE_INVALID');
});
