'use strict';
// Fills an empty data folder with the made-up sample company, so the web screen has something to show.
// Every name, price and quantity here is invented. Nothing is written if the folder already has data.

const fs = require('node:fs');
const path = require('node:path');
const { emptyBook, createQuote, setStatus } = require('./quotes');
const { addParty } = require('./parties');
const { emptyLedger, addLot } = require('./stock');

const example = name => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'examples', name), 'utf8'));

function seedDemo(store, { date }) {
  if (store.read('quotes') || store.read('parties') || store.read('stock') || store.read('company')) return false;
  const sample = example('quote.json');

  store.write('company', { seller: sample.seller, bank: sample.bank, terms: sample.terms, validDays: 7 });
  store.write('pricing', example('surcharges.json'));
  store.write('bases', example('bases.json'));
  store.write('rates', example('rates.json'));

  let parties = [];
  for (const p of [
    { type: 'customer', ...sample.buyer, contact: 'A. Buyer', email: 'buying@example.com' },
    { type: 'customer', name: 'Demo Kitchenware Ltd.', address: '12 Placeholder Road, Samplebury', country: 'Demoland', email: 'orders@example.org' },
    { type: 'customer', name: 'Testville Tube Works', address: '5 Invented Lane, Testville', country: 'Demoland' },
    { type: 'supplier', name: 'Example Steel Mill', country: 'Exampleland', email: 'export@example.net' }
  ]) parties = addParty(parties, p).list;
  store.write('parties', parties);

  let ledger = emptyLedger();
  for (const lot of [
    { sku: 'SS304-2B-1.5', description: 'Coil 304 2B 1.5 x 1250', quantity: 20, status: 'in_stock', location: 'Example Port warehouse', costPerUnit: 1900 },
    { sku: 'SS304-2B-1.5', description: 'Coil 304 2B 1.5 x 1250', quantity: 25, status: 'in_transit', eta: '2027-02-15', costPerUnit: 1870 },
    { sku: 'SS304-2B-1.5', description: 'Coil 304 2B 1.5 x 1250', quantity: 100, status: 'ordered' },
    { sku: 'SS430-BA-0.6', description: 'Coil 430 BA 0.6 x 1250', quantity: 12, status: 'in_transit', eta: '2027-02-22', costPerUnit: 1020 },
    { sku: 'SS304-BA-0.8', description: 'Coil 304 BA 0.8 x 1000', quantity: 12.5, status: 'in_stock', location: 'Example Port warehouse', costPerUnit: 2080 }
  ]) ledger = addLot(ledger, lot).ledger;
  store.write('stock', ledger);

  const { number, ...data } = sample;
  data.lines[0].sku = 'SS304-2B-1.5';
  data.lines[1].sku = 'SS430-BA-0.6';
  data.date = date;
  data.validUntil = new Date(Date.parse(date + 'T00:00:00Z') + 7 * 86400000).toISOString().slice(0, 10);
  let book = createQuote(emptyBook(), data, { date }).book;
  book = setStatus(book, book.quotes[0].number, 'sent', { date }).book;
  store.write('quotes', book);
  return true;
}

module.exports = { seedDemo };
