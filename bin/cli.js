#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const t = require('../src');

const HELP = `tacir-erp - open-source ERP for small trading companies

Pricing and documents (no data folder needed)
  tacir price <table.json> <bases.json> --grade 304 --surface 2B --thickness 1.5 --width 1250
              [--option slit --option pe-film] [--freight 40] [--markup-percent 3] [--markup-per-ton 25]
  tacir proforma <quote.json> [-o file.html] [--lang en|tr]
  tacir invoice <quote.json> [-o file.html] [--lang en|tr]
  tacir packing-list <packing.json> [-o file.html] [--lang en|tr]
  tacir convert <amount> <from> <to> <rates.json>
  tacir incoterm "CIF Example Port"

Quote history (kept in the data folder)
  tacir quote new <quote.json> [--prefix PI]
  tacir quote list [--status sent] [--buyer name]
  tacir quote show <number> [--revision 1] [-o file.html] [--lang en|tr]
  tacir quote revise <number> <changes.json>
  tacir quote send|accept|reject <number>
  tacir quote expire

Customers and suppliers
  tacir party add --type customer --name "Sample Co." [--country X] [--email a@b.c] [--tax-id 1] [--phone 1] [--address "..."]
  tacir party list [--type supplier] [--find word]

Stock, including goods on the water
  tacir stock add --sku SS304-2B-1.5 --quantity 25 [--status ordered|in_transit|in_stock] [--eta 2027-02-15]
                  [--unit MT] [--cost 1870] [--currency USD] [--location "..."] [--description "..."]
  tacir stock move <lot> <status> [--eta 2027-02-20] [--quantity 24.8] [--location "..."]
  tacir stock reserve --sku SS304-2B-1.5 --quantity 30 --ref PI-310127 [--allow-ordered yes]
  tacir stock release <ref>
  tacir stock status [--sku SS304-2B-1.5]

Web screen (this computer only)
  tacir demo  [--port 8321] [--data ./tacir-demo]   start the screen with made-up sample data
  tacir serve [--port 8321]                         start the screen on your own data folder

Common flags
  --data <folder>   where quotes, parties and stock are kept (default ./tacir-data, or TACIR_DATA)
  --date YYYY-MM-DD the business date to record (default today)

HTML documents: open in a browser and choose Print > Save as PDF.`;

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { throw new Error(`Cannot read ${file}: ${e.message}`); }
}

function parse(args) {
  const flags = { option: [] };
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    if (!/^--?[a-z]/i.test(args[i])) { rest.push(args[i]); continue; }
    const name = args[i].replace(/^-+/, '');
    const value = args[++i];
    if (value == null) throw new Error(`Flag --${name} needs a value.`);
    if (name === 'option') flags.option.push(value); else flags[name] = value;
  }
  return { flags, rest };
}

const num = (v, name) => { if (v == null) return undefined; const n = Number(v); if (!Number.isFinite(n)) throw new Error(`--${name} must be a number.`); return n; };
const need = (v, what) => { if (v == null || v === '') throw new Error(`${what} is missing. Run "tacir help".`); return v; };
const today = () => new Date().toISOString().slice(0, 10);
const out = (flags, html) => { if (flags.o) { fs.writeFileSync(flags.o, html); console.log(`Wrote ${flags.o}`); } else process.stdout.write(html); };
const amount = v => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function table(rows, columns) {
  if (!rows.length) { console.log('Nothing to show.'); return; }
  const cells = [columns.map(c => c[0]), ...rows.map(r => columns.map(c => String(r[c[1]] == null ? '' : r[c[1]])))];
  const widths = columns.map((_, i) => Math.max(...cells.map(r => r[i].length)));
  for (const r of cells) console.log(r.map((c, i) => c.padEnd(widths[i])).join('  ').trimEnd());
}

function quoteCommand(sub, rest, flags, store, date) {
  const book = store.read('quotes', t.emptyBook());
  const save = (r, message) => { store.write('quotes', r.book); console.log(message); };
  if (sub === 'new') {
    const { number, ...data } = readJson(need(rest[0], 'Quote file'));
    const r = t.createQuote(book, data, { date, prefix: flags.prefix });
    return save(r, `Saved ${r.quote.number} as a draft.`);
  }
  if (sub === 'list') {
    return table(t.listQuotes(book, { status: flags.status, buyer: flags.buyer }).map(q => ({ ...q, total: `${q.currency} ${amount(q.total)}` })),
      [['NUMBER', 'number'], ['REV', 'revision'], ['STATUS', 'status'], ['DATE', 'date'], ['VALID UNTIL', 'validUntil'], ['BUYER', 'buyer'], ['TOTAL', 'total']]);
  }
  if (sub === 'show') {
    const q = t.getQuote(book, need(rest[0], 'Quote number'), num(flags.revision, 'revision'));
    return out(flags, t.renderHtml(q.data, { lang: flags.lang }));
  }
  if (sub === 'revise') {
    const r = t.reviseQuote(book, need(rest[0], 'Quote number'), readJson(need(rest[1], 'Changes file')), { date });
    return save(r, `${r.quote.number} is now revision ${r.quote.revision} (draft).`);
  }
  const status = { send: 'sent', accept: 'accepted', reject: 'rejected' }[sub];
  if (status) {
    const r = t.setStatus(book, need(rest[0], 'Quote number'), status, { date });
    return save(r, `${r.quote.number} is ${status}.`);
  }
  if (sub === 'expire') {
    const r = t.expireQuotes(book, date);
    return save(r, r.expired.length ? `Expired: ${r.expired.join(', ')}` : 'No quote has run out.');
  }
  throw new Error(HELP);
}

function partyCommand(sub, rest, flags, store) {
  const list = store.read('parties', []);
  if (sub === 'add') {
    const r = t.addParty(list, { type: flags.type, name: flags.name, address: flags.address, country: flags.country, taxId: flags['tax-id'], phone: flags.phone, email: flags.email, contact: flags.contact, notes: flags.notes });
    store.write('parties', r.list);
    return console.log(`Saved ${r.party.id}: ${r.party.name}`);
  }
  if (sub === 'list') return table(t.findParties(list, flags.find, flags.type), [['ID', 'id'], ['TYPE', 'type'], ['NAME', 'name'], ['COUNTRY', 'country'], ['EMAIL', 'email']]);
  throw new Error(HELP);
}

function stockCommand(sub, rest, flags, store) {
  const ledger = store.read('stock', t.emptyLedger());
  if (sub === 'add') {
    const r = t.addLot(ledger, { sku: flags.sku, description: flags.description, quantity: num(flags.quantity, 'quantity'), unit: flags.unit, status: flags.status, eta: flags.eta, location: flags.location, costPerUnit: num(flags.cost, 'cost'), currency: flags.currency });
    store.write('stock', r.ledger);
    return console.log(`Saved lot ${r.lot.id}: ${r.lot.quantity} ${r.lot.unit} ${r.lot.sku}, ${r.lot.status}.`);
  }
  if (sub === 'move') {
    const r = t.moveLot(ledger, need(rest[0], 'Lot id'), need(rest[1], 'New status'), { eta: flags.eta, location: flags.location, quantity: num(flags.quantity, 'quantity') });
    store.write('stock', r.ledger);
    return console.log(`Lot ${r.lot.id} is ${r.lot.status}.`);
  }
  if (sub === 'reserve') {
    const r = t.reserve(ledger, { sku: flags.sku, quantity: num(flags.quantity, 'quantity'), ref: flags.ref, allowOrdered: flags['allow-ordered'] === 'yes' });
    store.write('stock', r.ledger);
    return table(r.taken.map(x => ({ ...x, eta: x.eta || '-' })), [['LOT', 'lotId'], ['QUANTITY', 'quantity'], ['STATUS', 'status'], ['ETA', 'eta']]);
  }
  if (sub === 'release') {
    const r = t.release(ledger, need(rest[0], 'Reference'));
    store.write('stock', r.ledger);
    return console.log(`Released everything reserved under ${rest[0]}.`);
  }
  if (sub === 'status') {
    return table(t.availability(ledger, flags.sku).map(r => ({ ...r, nextEta: r.nextEta || '-' })),
      [['SKU', 'sku'], ['UNIT', 'unit'], ['IN STOCK', 'inStock'], ['ON THE WATER', 'inTransit'], ['ORDERED', 'ordered'], ['RESERVED', 'reserved'], ['AVAILABLE', 'available'], ['NEXT ETA', 'nextEta']]);
  }
  throw new Error(HELP);
}

function main(argv) {
  const [cmd, ...args] = argv;
  const { flags, rest } = parse(args);
  const date = flags.date || today();
  const store = () => t.openStore(flags.data || process.env.TACIR_DATA || './tacir-data');

  if (cmd === 'price') {
    const [tableFile, basesFile] = rest;
    if (!tableFile || !basesFile) throw new Error(HELP);
    const result = t.priceItem(
      { grade: flags.grade, surface: flags.surface, thickness: num(flags.thickness, 'thickness'), width: num(flags.width, 'width'), options: flags.option, freightPerTon: num(flags.freight, 'freight') },
      readJson(basesFile), readJson(tableFile),
      { markupPercent: num(flags['markup-percent'], 'markup-percent'), markupPerTon: num(flags['markup-per-ton'], 'markup-per-ton') });
    for (const l of result.lines) console.log(`${l.label.padEnd(24)} ${l.amount.toFixed(2).padStart(10)}`);
    console.log(`${'Cost'.padEnd(24)} ${result.cost.toFixed(2).padStart(10)}`);
    console.log(`${'Price'.padEnd(24)} ${result.price.toFixed(2).padStart(10)} ${result.currency}/${result.unit}`);
    return;
  }
  if (cmd === 'proforma' || cmd === 'invoice') {
    const quote = readJson(need(rest[0], 'Quote file'));
    return out(flags, t.renderHtml(t.buildProforma(quote), { lang: flags.lang, kind: cmd }));
  }
  if (cmd === 'packing-list') return out(flags, t.renderPackingListHtml(readJson(need(rest[0], 'Packing list file')), { lang: flags.lang }));
  if (cmd === 'convert') {
    const r = t.convert(num(need(rest[0], 'Amount'), 'amount'), need(rest[1], 'From currency'), need(rest[2], 'To currency'), readJson(need(rest[3], 'Rates file')));
    return console.log(`${r.currency} ${amount(r.amount)}  (rate ${r.rate}${r.rateDate ? `, sheet of ${r.rateDate}` : ''})`);
  }
  if (cmd === 'incoterm') {
    const term = t.parseIncoterm(need(rest.join(' '), 'Incoterm'));
    console.log(`${term.code} ${term.place} - ${term.name}${term.seaOnly ? ' (sea and inland waterway only)' : ''}`);
    console.log('Seller arranges:');
    for (const d of t.sellerDuties(rest.join(' '))) console.log(`  - ${d}`);
    return;
  }
  if (cmd === 'serve' || cmd === 'demo') {
    const { serve } = require('../src/web/server');
    const st = cmd === 'demo' ? t.openStore(flags.data || './tacir-demo') : store();
    if (cmd === 'demo' && require('../src/demo').seedDemo(st, { date })) console.log(`Sample data written to ${st.dir} (all of it made up).`);
    const port = flags.port == null ? 8321 : num(flags.port, 'port');
    return serve({ store: st, port, today: flags.date ? () => flags.date : undefined })
      .then(() => console.log(`tacir-erp is running at http://127.0.0.1:${port}  (data: ${st.dir}, stop with Ctrl+C)`))
      .catch(e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Try --port ${port + 1}.` : e.message); process.exit(1); });
  }
  if (cmd === 'quote') return quoteCommand(rest[0], rest.slice(1), flags, store(), date);
  if (cmd === 'party') return partyCommand(rest[0], rest.slice(1), flags, store());
  if (cmd === 'stock') return stockCommand(rest[0], rest.slice(1), flags, store());
  console.log(HELP);
}

try { main(process.argv.slice(2)); }
catch (e) { console.error(e.message); process.exit(1); }
