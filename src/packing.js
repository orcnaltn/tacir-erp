'use strict';
// Packing list: what is physically in the shipment. Same page style as the proforma.
//
// list: { number, date, reference?, seller:{name,...}, buyer:{name,...},
//         packages: [{ marks?, description, count?, kind?, netKg, grossKg, dimensions? }],
//         shipment?: { vessel, portOfLoading, portOfDischarge, container, seal, blNumber }, notes? }

const { TacirError, isNum, text } = require('./errors');
const { labels } = require('./i18n');
const { escapeHtml, party, pairs, page } = require('./proforma');

const SHIP_KEYS = { vessel: 'vessel', portOfLoading: 'portOfLoading', portOfDischarge: 'portOfDischarge', container: 'container', seal: 'seal', blNumber: 'blNumber' };
const toGrams = v => Math.round(v * 1000);
const kg = v => v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 3 });

function buildPackingList(list) {
  if (!list || typeof list !== 'object') throw new TacirError('PACKING_INVALID', 'Packing list is missing.');
  if (!text(list.number)) throw new TacirError('NUMBER_MISSING', 'Packing list number is missing.');
  if (!list.seller || !text(list.seller.name)) throw new TacirError('SELLER_MISSING', 'Seller name is missing.');
  if (!list.buyer || !text(list.buyer.name)) throw new TacirError('BUYER_MISSING', 'Buyer name is missing.');
  if (!Array.isArray(list.packages) || !list.packages.length) throw new TacirError('PACKAGES_MISSING', 'Packing list has no packages.');
  let count = 0, net = 0, gross = 0;
  const packages = list.packages.map((p, i) => {
    if (!p || !text(p.description)) throw new TacirError('PACKAGE_INVALID', `Package line ${i + 1} has no description.`);
    const n = p.count == null ? 1 : p.count;
    if (!Number.isInteger(n) || n <= 0) throw new TacirError('PACKAGE_INVALID', `Package line ${i + 1} needs a whole number of packages.`);
    if (!isNum(p.netKg) || p.netKg <= 0 || !isNum(p.grossKg) || p.grossKg <= 0) throw new TacirError('PACKAGE_INVALID', `Package line ${i + 1} needs net and gross weight in kg.`);
    if (toGrams(p.grossKg) < toGrams(p.netKg)) throw new TacirError('WEIGHT_INVALID', `Package line ${i + 1}: gross weight is below net weight.`);
    count += n; net += toGrams(p.netKg); gross += toGrams(p.grossKg);
    return { no: i + 1, marks: text(p.marks), description: text(p.description), count: n, kind: text(p.kind), netKg: p.netKg, grossKg: p.grossKg, dimensions: text(p.dimensions) };
  });
  return {
    number: text(list.number), date: list.date || '', reference: list.reference || '', seller: list.seller, buyer: list.buyer,
    packages, totalPackages: count, totalNetKg: net / 1000, totalGrossKg: gross / 1000,
    shipment: list.shipment || {}, notes: list.notes || ''
  };
}

function renderPackingListHtml(list, options = {}) {
  const p = list.totalPackages != null ? list : buildPackingList(list);
  const lang = String(options.lang || 'en').toLowerCase();
  const L = labels(lang);
  const rows = p.packages.map(k => `<tr><td>${k.no}</td><td>${escapeHtml(k.marks)}</td><td>${escapeHtml(k.description)}${k.dimensions ? `<br><span class="cap">${escapeHtml(L.dimensions)}: ${escapeHtml(k.dimensions)}</span>` : ''}</td><td class="r">${k.count}${k.kind ? ' ' + escapeHtml(k.kind) : ''}</td><td class="r">${escapeHtml(kg(k.netKg))}</td><td class="r">${escapeHtml(kg(k.grossKg))}</td></tr>`).join('');
  const shipment = pairs(p.shipment, SHIP_KEYS, L);
  return page(`${L.packingList} ${p.number}`, lang, `<h1>${escapeHtml(L.packingList)}</h1>
<table class="meta"><tr>
<td><div class="cap">${escapeHtml(L.no)}</div>${escapeHtml(p.number)}</td>
<td><div class="cap">${escapeHtml(L.date)}</div>${escapeHtml(p.date)}</td>
<td><div class="cap">${escapeHtml(L.reference)}</div>${escapeHtml(p.reference || '-')}</td>
</tr></table>
<table><tr>${party(L.seller, p.seller, L)}${party(L.buyer, p.buyer, L)}</tr></table>
<table class="items"><thead><tr><th>#</th><th>${escapeHtml(L.marks)}</th><th>${escapeHtml(L.description)}</th><th class="r">${escapeHtml(L.packages)}</th><th class="r">${escapeHtml(L.netWeight)}</th><th class="r">${escapeHtml(L.grossWeight)}</th></tr></thead>
<tbody>${rows}<tr class="total"><td colspan="3" class="r">${escapeHtml(L.total)}</td><td class="r">${p.totalPackages}</td><td class="r">${escapeHtml(kg(p.totalNetKg))}</td><td class="r">${escapeHtml(kg(p.totalGrossKg))}</td></tr></tbody></table>
${shipment ? `<h2>${escapeHtml(L.shipment)}</h2><table class="kv">${shipment}</table>` : ''}
${p.notes ? `<h2>${escapeHtml(L.notes)}</h2><div class="notes">${escapeHtml(p.notes)}</div>` : ''}
<div class="sign">${escapeHtml(L.signature)}, ${escapeHtml(p.seller.name)}</div>`);
}

module.exports = { buildPackingList, renderPackingListHtml };
