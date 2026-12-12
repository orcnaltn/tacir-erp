'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const t = require('../src');
const { serve } = require('../src/web/server');
const { seedDemo } = require('../src/demo');

const DATE = '2027-01-31';
const DESK = 'buyer=C-0002&markup=3&freight=40&n=2&g0=304&s0=2B&t0=1.5&w0=1250&q0=18&g1=430&s1=BA&t1=0.6&w1=1240&q1=1.5&o1=pe-film';

async function start(seed = true) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tacir-web-'));
  const store = t.openStore(dir);
  if (seed) seedDemo(store, { date: DATE });
  const server = await serve({ store, port: 0, today: () => DATE });
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = p => fetch(base + p, { redirect: 'manual' });
  const post = (p, body = '', headers = {}) => fetch(base + p, { method: 'POST', body, redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers } });
  return { store, base, get, post, close: () => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
}

test('demo data is only written into an empty folder', async () => {
  const app = await start();
  try {
    assert.equal(seedDemo(app.store, { date: DATE }), false);
    assert.equal(app.store.read('quotes').quotes.length, 1);
    assert.equal(app.store.read('stock').lots.length, 5);
  } finally { app.close(); }
});

test('every page answers and the home address leads to the quote desk', async () => {
  const app = await start();
  try {
    const home = await app.get('/');
    assert.equal(home.status, 303);
    assert.equal(home.headers.get('location'), '/desk');
    for (const p of ['/desk', '/quotes', '/quotes/PI-310127', '/stock', '/parties', '/pricing', '/app.css']) {
      const r = await app.get(p);
      assert.equal(r.status, 200, p);
    }
    assert.equal((await app.get('/nothing-here')).status, 404);
    assert.equal((await app.get('/quotes/PI-000000')).status, 400);
  } finally { app.close(); }
});

test('the quote desk prices lines with the same numbers as priceItem', async () => {
  const app = await start();
  try {
    const html = await (await app.get(`/desk?${DESK}`)).text();
    const table = app.store.read('pricing'), bases = app.store.read('bases');
    const one = t.priceItem({ grade: '304', surface: '2B', thickness: 1.5, width: 1250, freightPerTon: 40 }, bases, table, { markupPercent: 3 });
    assert.ok(html.includes(one.price.toLocaleString('en-US', { minimumFractionDigits: 2 })));
    assert.ok(html.includes('priced as 1250'));
    assert.ok(html.includes('In stock'));
    assert.ok(html.includes('On the water, ETA 2027-02-22'));
    assert.ok(!html.includes('<script'));
  } finally { app.close(); }
});

test('a line that is not in the table shows its error and the quote cannot be saved', async () => {
  const app = await start();
  try {
    const bad = 'buyer=C-0001&n=1&g0=304&s0=BA&t0=0.2&w0=1000&q0=5';
    const html = await (await app.get(`/desk?${bad}`)).text();
    assert.ok(html.includes('Thickness 0.2 mm is not in the surcharge table.'));
    assert.ok(/formaction="\/desk\/save" disabled/.test(html));
    const r = await app.post('/desk/save', bad);
    assert.equal(r.status, 303);
    assert.ok(decodeURIComponent(r.headers.get('location')).includes('Every line must be priced'));
    assert.equal(app.store.read('quotes').quotes.length, 1);
  } finally { app.close(); }
});

test('saving the desk makes a draft quote that prints as a proforma', async () => {
  const app = await start();
  try {
    const r = await app.post('/desk/save', DESK);
    assert.equal(r.status, 303);
    const book = app.store.read('quotes');
    assert.equal(book.quotes.length, 2);
    const q = book.quotes[1];
    assert.equal(q.status, 'draft');
    assert.equal(q.number, 'PI-310127-2');
    assert.equal(q.data.buyer.name, 'Demo Kitchenware Ltd.');
    assert.equal(q.data.validUntil, '2027-02-07');
    assert.deepEqual(q.data.lines.map(l => l.sku), ['SS304-2B-1.5', 'SS430-BA-0.6']);
    const doc = await (await app.get(`/quotes/${q.number}/proforma?lang=tr`)).text();
    assert.ok(doc.includes('PROFORMA FATURA'));
    assert.ok(doc.includes('Demo Kitchenware Ltd.'));
  } finally { app.close(); }
});

test('saving without a customer is refused', async () => {
  const app = await start();
  try {
    const r = await app.post('/desk/save', DESK.replace('buyer=C-0002', 'buyer='));
    assert.ok(decodeURIComponent(r.headers.get('location')).includes('Choose a customer first.'));
  } finally { app.close(); }
});

test('a quote moves through its statuses and reserves stock all or nothing', async () => {
  const app = await start();
  try {
    assert.equal((await app.post('/quotes/PI-310127/reserve')).status, 303);
    let ledger = app.store.read('stock');
    assert.deepEqual(ledger.lots.flatMap(l => l.reservations.map(r => [l.id, r.quantity])), [['L-0001', 20], ['L-0002', 5], ['L-0004', 10.5]]);
    const twice = await app.post('/quotes/PI-310127/reserve');
    assert.ok(decodeURIComponent(twice.headers.get('location')).includes('already reserved'));
    await app.post('/quotes/PI-310127/accept');
    assert.equal(app.store.read('quotes').quotes[0].status, 'accepted');
    const again = await app.post('/quotes/PI-310127/reject');
    assert.ok(decodeURIComponent(again.headers.get('location')).includes('cannot become rejected'));
    await app.post('/quotes/PI-310127/release');
    ledger = app.store.read('stock');
    assert.equal(ledger.lots.every(l => l.reservations.length === 0), true);

    // A second quote that asks for more than is free reserves nothing at all.
    await app.post('/desk/save', 'buyer=C-0001&n=2&g0=304&s0=2B&t0=1.5&w0=1250&q0=10&g1=304&s1=BA&t1=0.8&w1=1000&q1=50');
    const short = await app.post('/quotes/PI-310127-2/reserve');
    assert.ok(decodeURIComponent(short.headers.get('location')).includes('Nothing was reserved'));
    assert.equal(app.store.read('stock').lots.every(l => l.reservations.length === 0), true);
  } finally { app.close(); }
});

test('stock, customers and base prices can be changed from the screen', async () => {
  const app = await start();
  try {
    await app.post('/stock/add', 'sku=ss430-ba-0.6&quantity=4,5&status=in_stock');
    assert.equal(app.store.read('stock').lots[5].quantity, 4.5);
    await app.post('/stock/L-0003/move', 'status=in_transit&eta=2027-03-01');
    assert.equal(app.store.read('stock').lots[2].status, 'in_transit');
    const noEta = await app.post('/stock/add', 'sku=X&quantity=1&status=in_transit');
    assert.ok(decodeURIComponent(noEta.headers.get('location')).includes('needs an ETA'));

    await app.post('/parties/add', 'type=customer&name=New+Buyer+Co.');
    assert.equal(app.store.read('parties').length, 5);
    const dup = await app.post('/parties/add', 'type=customer&name=new+buyer+co');
    assert.ok(decodeURIComponent(dup.headers.get('location')).includes('already exists'));

    await app.post('/pricing/bases', 'base_304=2100&base_430=');
    assert.deepEqual(app.store.read('bases'), { 304: 2100, 430: 1000 });
    const zero = await app.post('/pricing/bases', 'base_304=0');
    assert.ok(decodeURIComponent(zero.headers.get('location')).includes('above zero'));
  } finally { app.close(); }
});

test('text typed by a user is escaped and forms from other sites are refused', async () => {
  const app = await start();
  try {
    await app.post('/parties/add', 'type=customer&name=' + encodeURIComponent('<b>Bold & Sons</b>'));
    const html = await (await app.get('/parties')).text();
    assert.ok(html.includes('&lt;b&gt;Bold &amp; Sons&lt;/b&gt;'));
    assert.ok(!html.includes('<b>Bold'));
    const msg = await (await app.get('/quotes?msg=' + encodeURIComponent('<img src=x>'))).text();
    assert.ok(!msg.includes('<img src=x>'));
    const foreign = await app.post('/stock/add', 'sku=X&quantity=1', { origin: 'https://elsewhere.example' });
    assert.equal(foreign.status, 403);
    assert.equal(app.store.read('stock').lots.length, 5);
  } finally { app.close(); }
});

test('an empty data folder gets a plain message instead of a crash', async () => {
  const app = await start(false);
  try {
    const r = await app.get('/desk');
    assert.equal(r.status, 400);
    assert.ok((await r.text()).includes('tacir demo'));
    assert.equal((await app.get('/quotes')).status, 200);
    assert.equal((await app.get('/stock')).status, 200);
  } finally { app.close(); }
});
