'use strict';
// A small local web screen on top of the same functions the command line uses.
// It listens on this computer only (127.0.0.1), has no accounts and no scripts, and keeps its data
// in the same JSON folder as the command line. It is a desk for one small team, not a public website.

const http = require('node:http');
const t = require('../index');
const { buildDesk, deskToQuote } = require('../desk');
const views = require('./views');
const CSS = require('./style');

const MAX_BODY = 64 * 1024;
const MAX_LINES = 30;

const toNum = v => {
  const s = String(v == null ? '' : v).trim().replace(',', '.');
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
};

// Reads the desk form from a query string or a posted form.
function readDeskForm(params) {
  const count = Math.min(MAX_LINES, Math.max(0, parseInt(params.get('n'), 10) || 0));
  const lines = [];
  const del = params.get('del');
  for (let i = 0; i < count; i++) {
    if (del != null && String(i) === del) continue;
    lines.push({
      grade: params.get(`g${i}`) || '', surface: params.get(`s${i}`) || '',
      thickness: params.get(`t${i}`) || '', width: params.get(`w${i}`) || '', quantity: params.get(`q${i}`) || '',
      options: params.getAll(`o${i}`)
    });
  }
  if (params.get('add') || !lines.length) lines.push({ grade: '', surface: '', thickness: '', width: '', quantity: '', options: [] });
  return { buyer: params.get('buyer') || '', markup: params.get('markup') || '', plus: params.get('plus') || '', freight: params.get('freight') || '', lines };
}

function deskInput(form) {
  return {
    markupPercent: toNum(form.markup), markupPerTon: toNum(form.plus), freightPerTon: toNum(form.freight),
    lines: form.lines.map(l => ({ grade: l.grade, surface: l.surface, thickness: toNum(l.thickness), width: toNum(l.width), quantity: toNum(l.quantity), options: l.options }))
  };
}

function createApp({ store, today = () => new Date().toISOString().slice(0, 10) }) {
  const load = () => ({
    book: store.read('quotes', t.emptyBook()), parties: store.read('parties', []), ledger: store.read('stock', t.emptyLedger()),
    table: store.read('pricing', null), bases: store.read('bases', {}), rates: store.read('rates', null), company: store.read('company', null)
  });
  const context = (d, url) => ({
    date: today(), rates: d.rates, dataDir: store.dir, company: d.company && d.company.seller ? d.company.seller.name : '',
    msg: url.searchParams.get('msg') || '', err: url.searchParams.get('err') || '',
    counts: { quotes: d.book.quotes.length, parties: d.parties.length, stock: d.ledger.lots.length }
  });
  const needTable = d => {
    if (!d.table) throw new t.TacirError('PRICING_MISSING', 'No price table yet. Put your surcharge table in the data folder as pricing.json, or start with "tacir demo".');
    return t.validateTable(d.table);
  };

  const send = (res, status, body, type = 'text/html; charset=utf-8') => {
    res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'self' 'unsafe-inline'; form-action 'self'; base-uri 'none'" });
    res.end(body);
  };
  const redirect = (res, to, key, text) => {
    res.writeHead(303, { location: text ? `${to}${to.includes('?') ? '&' : '?'}${key}=${encodeURIComponent(text)}` : to });
    res.end();
  };

  function get(url, res) {
    const d = load();
    const ctx = context(d, url);
    const path = url.pathname;
    if (path === '/') return redirect(res, '/desk');
    if (path === '/app.css') return send(res, 200, CSS, 'text/css; charset=utf-8');
    if (path === '/desk') {
      const table = needTable(d);
      const form = readDeskForm(url.searchParams);
      const desk = buildDesk(deskInput(form), d.bases, table, d.ledger);
      return send(res, 200, views.deskPage(ctx, { form, desk, table, customers: t.findParties(d.parties, '', 'customer') }));
    }
    if (path === '/quotes') return send(res, 200, views.quotesPage(ctx, { quotes: t.listQuotes(d.book).reverse() }));
    const q = /^\/quotes\/([^/]+)(?:\/(proforma|invoice))?$/.exec(path);
    if (q) {
      const quote = t.getQuote(d.book, decodeURIComponent(q[1]));
      if (q[2]) return send(res, 200, t.renderHtml(quote.data, { lang: url.searchParams.get('lang') || 'en', kind: q[2] }));
      const reservations = d.ledger.lots.flatMap(l => l.reservations.filter(r => r.ref === quote.number).map(r => ({ lotId: l.id, sku: l.sku, unit: l.unit, quantity: r.quantity, status: l.status, eta: l.eta })));
      return send(res, 200, views.quotePage(ctx, { quote, proforma: t.buildProforma(quote.data), reservations }));
    }
    if (path === '/stock') return send(res, 200, views.stockPage(ctx, { rows: t.availability(d.ledger), lots: d.ledger.lots, value: t.valuation(d.ledger) }));
    if (path === '/parties') return send(res, 200, views.partiesPage(ctx, { parties: d.parties }));
    if (path === '/pricing') return send(res, 200, views.pricingPage(ctx, { table: needTable(d), bases: d.bases }));
    return send(res, 404, views.messagePage(ctx, { title: 'Not found', text: 'There is no page at this address.' }));
  }

  // Every change goes through the same pure functions as the command line, then one file is written.
  function post(url, form, res) {
    const d = load();
    const path = url.pathname;
    const date = today();
    if (path === '/desk/save') {
      const f = readDeskForm(form);
      const back = `/desk?${form.toString()}`;
      try {
        const desk = buildDesk(deskInput(f), d.bases, needTable(d), d.ledger);
        const buyer = f.buyer ? t.getParty(d.parties, f.buyer, 'customer') : null;
        const r = t.createQuote(d.book, deskToQuote(desk, { company: d.company, buyer, date }), { date });
        store.write('quotes', r.book);
        return redirect(res, `/quotes/${encodeURIComponent(r.quote.number)}`, 'msg', `Saved ${r.quote.number} as a draft.`);
      } catch (e) { if (!e.code) throw e; return redirect(res, back, 'err', e.message); }
    }
    if (path === '/quotes/expire') {
      const r = t.expireQuotes(d.book, date);
      store.write('quotes', r.book);
      return redirect(res, '/quotes', 'msg', r.expired.length ? `Closed: ${r.expired.join(', ')}.` : 'No quote has run out.');
    }
    const q = /^\/quotes\/([^/]+)\/(send|accept|reject|reserve|release)$/.exec(path);
    if (q) {
      const number = decodeURIComponent(q[1]);
      const back = `/quotes/${encodeURIComponent(number)}`;
      try {
        const quote = t.getQuote(d.book, number);
        if (q[2] === 'reserve') {
          // All lines or none: the ledger is only saved when every line could be reserved.
          let ledger = d.ledger;
          if (ledger.lots.some(l => l.reservations.some(r => r.ref === number))) throw new t.TacirError('ALREADY_RESERVED', `Stock is already reserved for ${number}.`);
          for (const line of quote.data.lines) if (line.sku) ledger = t.reserve(ledger, { sku: line.sku, quantity: line.quantity, ref: number }).ledger;
          store.write('stock', ledger);
          return redirect(res, back, 'msg', 'Stock reserved.');
        }
        if (q[2] === 'release') {
          store.write('stock', t.release(d.ledger, number).ledger);
          return redirect(res, back, 'msg', 'Stock released.');
        }
        const status = { send: 'sent', accept: 'accepted', reject: 'rejected' }[q[2]];
        store.write('quotes', t.setStatus(d.book, number, status, { date }).book);
        return redirect(res, back, 'msg', `${number} is ${status}.`);
      } catch (e) { if (!e.code) throw e; return redirect(res, back, 'err', e.message); }
    }
    if (path === '/stock/add') {
      try {
        const r = t.addLot(d.ledger, { sku: form.get('sku'), quantity: toNum(form.get('quantity')), status: form.get('status') || 'ordered', eta: form.get('eta') || undefined, costPerUnit: toNum(form.get('cost')), location: form.get('location') });
        store.write('stock', r.ledger);
        return redirect(res, '/stock', 'msg', `Saved lot ${r.lot.id}.`);
      } catch (e) { if (!e.code) throw e; return redirect(res, '/stock', 'err', e.message); }
    }
    const m = /^\/stock\/([^/]+)\/move$/.exec(path);
    if (m) {
      try {
        const r = t.moveLot(d.ledger, decodeURIComponent(m[1]), form.get('status'), { eta: form.get('eta') || undefined });
        store.write('stock', r.ledger);
        return redirect(res, '/stock', 'msg', `Lot ${r.lot.id} is ${r.lot.status.replace('_', ' ')}.`);
      } catch (e) { if (!e.code) throw e; return redirect(res, '/stock', 'err', e.message); }
    }
    if (path === '/parties/add') {
      try {
        const r = t.addParty(d.parties, { type: form.get('type'), name: form.get('name'), country: form.get('country'), email: form.get('email'), address: form.get('address') });
        store.write('parties', r.list);
        return redirect(res, '/parties', 'msg', `Saved ${r.party.id}: ${r.party.name}`);
      } catch (e) { if (!e.code) throw e; return redirect(res, '/parties', 'err', e.message); }
    }
    if (path === '/pricing/bases') {
      const table = needTable(d);
      const bases = { ...d.bases };
      for (const name of new Set(Object.values(table.products).map(p => p.base))) {
        const v = toNum(form.get(`base_${name}`));
        if (v === undefined) continue;
        if (!(v > 0)) return redirect(res, '/pricing', 'err', `Base ${name} must be a number above zero.`);
        bases[name] = v;
      }
      store.write('bases', bases);
      return redirect(res, '/pricing', 'msg', 'Base prices saved.');
    }
    return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
  }

  return function handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const fail = e => {
      if (e && e.code && typeof e.code === 'string' && !/^E[A-Z]+$/.test(e.code)) {
        let ctx;
        try { ctx = context(load(), url); } catch { ctx = { date: today(), dataDir: store.dir }; }
        return send(res, 400, views.messagePage({ ...ctx, msg: '', err: '' }, { title: 'This cannot be done', text: e.message }));
      }
      console.error(e);
      return send(res, 500, 'Something went wrong. The details are in the terminal.', 'text/plain; charset=utf-8');
    };
    try {
      if (req.method === 'GET' || req.method === 'HEAD') return get(url, res);
      if (req.method !== 'POST') return send(res, 405, 'Method not allowed', 'text/plain; charset=utf-8');
      // A page on another website must not be able to press buttons here.
      const origin = req.headers.origin;
      if (origin && origin !== 'null' && new URL(origin).host !== req.headers.host) return send(res, 403, 'Forms from other sites are refused.', 'text/plain; charset=utf-8');
      if (origin === 'null') return send(res, 403, 'Forms from other sites are refused.', 'text/plain; charset=utf-8');
      let size = 0;
      const chunks = [];
      req.on('data', c => { size += c.length; if (size > MAX_BODY) { send(res, 413, 'Form too large', 'text/plain; charset=utf-8'); req.destroy(); } else chunks.push(c); });
      req.on('end', () => { try { post(url, new URLSearchParams(Buffer.concat(chunks).toString('utf8')), res); } catch (e) { fail(e); } });
    } catch (e) { fail(e); }
  };
}

// Starts the screen. host stays on this computer unless you change it on purpose.
function serve({ store, port = 8321, host = '127.0.0.1', today } = {}) {
  const server = http.createServer(createApp({ store, today }));
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve(server));
  });
}

module.exports = { createApp, serve, readDeskForm };
