'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const cli = path.join(__dirname, '..', 'bin', 'cli.js');
const ex = name => path.join(__dirname, '..', 'examples', name);

function run(dir, ...args) {
  const r = spawnSync(process.execPath, [cli, ...args, '--data', path.join(dir, 'data')], { encoding: 'utf8' });
  return { ok: r.status === 0, out: r.stdout, err: r.stderr };
}

test('a trading day from the command line', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tacir-cli-'));
  try {
    assert.match(run(dir, 'party', 'add', '--type', 'customer', '--name', 'Sample Fabrication Co.', '--country', 'Demoland').out, /Saved C-0001/);
    assert.match(run(dir, 'party', 'list').out, /Sample Fabrication Co\./);

    assert.match(run(dir, 'stock', 'add', '--sku', 'SS304-2B-1.5', '--quantity', '20', '--status', 'in_stock').out, /L-0001/);
    assert.match(run(dir, 'stock', 'add', '--sku', 'SS304-2B-1.5', '--quantity', '25', '--status', 'in_transit', '--eta', '2027-02-15').out, /L-0002/);

    assert.match(run(dir, 'quote', 'new', ex('quote.json'), '--date', '2027-01-31').out, /Saved PI-310127 as a draft/);
    assert.match(run(dir, 'quote', 'send', 'PI-310127', '--date', '2027-01-31').out, /is sent/);
    assert.match(run(dir, 'stock', 'reserve', '--sku', 'SS304-2B-1.5', '--quantity', '25', '--ref', 'PI-310127').out, /L-0002\s+5\s+in_transit\s+2027-02-15/);
    assert.match(run(dir, 'stock', 'status').out, /SS304-2B-1.5\s+MT\s+20\s+25\s+0\s+25\s+20\s+2027-02-15/);

    const late = run(dir, 'quote', 'accept', 'PI-310127', '--date', '2027-02-10');
    assert.equal(late.ok, false);
    assert.match(late.err, /valid until 2027-02-07/);
    assert.match(run(dir, 'quote', 'accept', 'PI-310127', '--date', '2027-02-05').out, /is accepted/);
    assert.match(run(dir, 'quote', 'list').out, /PI-310127\s+1\s+accepted\s+2027-01-31\s+2027-02-07\s+Sample Fabrication Co\.\s+USD 63,677\.75/);
    assert.match(run(dir, 'quote', 'show', 'PI-310127', '--lang', 'tr').out, /PROFORMA FATURA/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('documents and helpers need no data folder', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tacir-cli-'));
  try {
    assert.match(run(dir, 'packing-list', ex('packing-list.json')).out, /PACKING LIST/);
    assert.match(run(dir, 'invoice', ex('quote.json')).out, /COMMERCIAL INVOICE/);
    assert.match(run(dir, 'convert', '1000', 'USD', 'EUR', ex('rates.json')).out, /EUR 900\.00/);
    assert.match(run(dir, 'incoterm', 'CIF', 'Example', 'Port').out, /Cargo insurance/);
    assert.equal(fs.existsSync(path.join(dir, 'data')), false);
    const bad = run(dir, 'incoterm', 'XYZ', 'Somewhere');
    assert.equal(bad.ok, false);
    assert.match(bad.err, /Incoterms 2020/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
