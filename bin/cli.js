#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const { priceItem, buildProforma, renderHtml } = require('../src');

const HELP = `metal-proforma

  metal-proforma price <table.json> <bases.json> --grade 304 --surface 2B --thickness 1.5 --width 1250
                       [--option slit --option pe-film] [--freight 40] [--markup-percent 3] [--markup-per-ton 25]
  metal-proforma proforma <quote.json> [-o proforma.html]

Open the HTML in a browser and choose Print > Save as PDF.`;

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { throw new Error(`Cannot read ${file}: ${e.message}`); }
}

function flags(args) {
  const out = { option: [] };
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith('-')) continue;
    const name = args[i].replace(/^-+/, '');
    const value = args[++i];
    if (value == null) throw new Error(`Flag --${name} needs a value.`);
    if (name === 'option') out.option.push(value); else out[name] = value;
  }
  return out;
}
const num = (v, name) => { if (v == null) return undefined; const n = Number(v); if (!Number.isFinite(n)) throw new Error(`--${name} must be a number.`); return n; };

function main(argv) {
  const [cmd, ...rest] = argv;
  if (cmd === 'price') {
    const [tableFile, basesFile] = rest;
    if (!tableFile || !basesFile) throw new Error(HELP);
    const f = flags(rest.slice(2));
    const result = priceItem(
      { grade: f.grade, surface: f.surface, thickness: num(f.thickness, 'thickness'), width: num(f.width, 'width'), options: f.option, freightPerTon: num(f.freight, 'freight') },
      readJson(basesFile), readJson(tableFile),
      { markupPercent: num(f['markup-percent'], 'markup-percent'), markupPerTon: num(f['markup-per-ton'], 'markup-per-ton') });
    for (const l of result.lines) console.log(`${l.label.padEnd(24)} ${l.amount.toFixed(2).padStart(10)}`);
    console.log(`${'Cost'.padEnd(24)} ${result.cost.toFixed(2).padStart(10)}`);
    console.log(`${'Price'.padEnd(24)} ${result.price.toFixed(2).padStart(10)} ${result.currency}/${result.unit}`);
    return;
  }
  if (cmd === 'proforma') {
    const [quoteFile] = rest;
    if (!quoteFile) throw new Error(HELP);
    const f = flags(rest.slice(1));
    const html = renderHtml(buildProforma(readJson(quoteFile)));
    if (f.o) { fs.writeFileSync(f.o, html); console.log(`Wrote ${f.o}`); } else process.stdout.write(html);
    return;
  }
  console.log(HELP);
}

try { main(process.argv.slice(2)); }
catch (e) { console.error(e.message); process.exit(1); }
