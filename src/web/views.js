'use strict';
// Pages of the web screen. Each function takes plain data and returns an HTML string.
// Pages are complete without any script: every button is an ordinary form, so the screen works
// in any browser and each page can be tested by reading the HTML the server sends.

const { escapeHtml: h, money } = require('../proforma');

const num = (v, digits = 2) => Number(v).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const qty = v => Number(v).toLocaleString('en-US', { maximumFractionDigits: 3 });

const NAV = [
  ['desk', '/desk', 'Quote desk'],
  ['quotes', '/quotes', 'Quotes'],
  ['stock', '/stock', 'Stock'],
  ['parties', '/parties', 'Customers & suppliers'],
  ['pricing', '/pricing', 'Price table']
];
const PLANNED = ['Sales & purchase orders', 'Shipments', 'Payments'];

function layout(ctx, { active, title, sub, body }) {
  const rates = ctx.rates && ctx.rates.rates
    ? `Rate sheet of <b>${h(ctx.rates.date || '?')}</b>${Object.entries(ctx.rates.rates).map(([c, r]) => `<span class="pill">1 ${h(ctx.rates.base)} = ${h(r)} ${h(c)}</span>`).join('')}`
    : 'No rate sheet loaded';
  const nav = NAV.map(([key, href, label]) =>
    `<a href="${href}"${key === active ? ' class="on"' : ''}>${h(label)}${ctx.counts && ctx.counts[key] != null ? `<span class="count">${ctx.counts[key]}</span>` : ''}</a>`).join('');
  const msg = ctx.msg ? `<div class="msg good">${h(ctx.msg)}</div>` : '';
  const err = ctx.err ? `<div class="msg fail">${h(ctx.err)}</div>` : '';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${h(title)} - tacir-erp</title><link rel="stylesheet" href="/app.css"></head>
<body><div class="shell">
<nav class="side">
<div class="brand">tacir-erp<small>the trader's desk</small></div>
${nav}
<div class="later">Planned</div>
${PLANNED.map(p => `<div class="soon">${h(p)}</div>`).join('')}
<div class="foot">${h(ctx.company || 'No company set')}<br>Data folder: ${h(ctx.dataDir || '')}</div>
</nav>
<div class="main">
<div class="top"><div><h1>${h(title)}</h1>${sub ? `<div class="sub">${h(sub)}</div>` : ''}</div>
<div class="strip">Business date <b>${h(ctx.date)}</b><br>${rates}</div></div>
${msg}${err}
${body}
</div></div></body></html>
`;
}

const STOCK_TAG = {
  stock: s => `<span class="tag ok">In stock</span>`,
  transit: s => `<span class="tag wait">On the water${s.nextEta ? `, ETA ${h(s.nextEta)}` : ''}</span>`,
  short: s => `<span class="tag no">Short: ${qty(s.available)} free</span>`,
  none: () => `<span class="tag idle">Not stocked</span>`
};

// form: the raw values typed by the user, so a wrong value stays visible next to its error.
function deskPage(ctx, { form, desk, customers, table }) {
  const grades = [...new Set(Object.keys(table.products).map(k => k.split('_')[0]))];
  const surfaces = [...new Set(Object.keys(table.products).map(k => k.split('_').slice(1).join('_')))];
  const options = Object.entries(table.options || {});
  const cur = desk.currency;
  const sel = (name, list, value, cls) => `<select name="${name}" class="${cls}">${list.map(v => `<option${String(v) === String(value) ? ' selected' : ''}>${h(v)}</option>`).join('')}</select>`;
  const t = desk.totals;

  const rows = form.lines.map((f, i) => {
    const l = desk.lines[i];
    const inputs = `<td class="muted">${i + 1}</td>
<td>${sel(`g${i}`, grades, f.grade, 'g')} ${sel(`s${i}`, surfaces, f.surface, 'g')}</td>
<td><input class="s" name="t${i}" value="${h(f.thickness)}" inputmode="decimal"></td>
<td><input class="s" name="w${i}" value="${h(f.width)}" inputmode="numeric">${l && l.ok && String(l.standardWidth) !== String(f.width) ? `<div class="muted">priced as ${h(l.standardWidth)}</div>` : ''}</td>
<td><input class="s" name="q${i}" value="${h(f.quantity)}" inputmode="decimal"></td>
<td class="opts">${options.map(([k, o]) => `<label><input type="checkbox" name="o${i}" value="${h(k)}"${f.options.includes(k) ? ' checked' : ''}>${h(o.label || k)}</label>`).join('')}</td>`;
    const del = `<td><button class="quiet mini" name="del" value="${i}" title="Remove this line">Remove</button></td>`;
    if (!l || !l.ok) {
      return `<tr class="bad">${inputs}<td colspan="6" class="err">${h(l && (f.thickness || f.width || f.quantity) ? l.error : 'Fill in thickness, width and quantity.')}</td>${del}</tr>`;
    }
    return `<tr>${inputs}
<td class="r">${num(l.base)}</td><td class="r">${l.extras ? '+' + num(l.extras) : '-'}</td>
<td class="r">${num(l.cost)}</td><td class="r strong">${num(l.price)}</td><td class="r strong">${num(l.total)}</td>
<td>${STOCK_TAG[l.stock.state](l.stock)}</td>${del}</tr>`;
  }).join('');

  const body = `<form method="get" action="/desk">
<div class="card"><div class="row">
<div class="field grow"><label for="buyer">Customer</label><select id="buyer" name="buyer"><option value="">Choose a customer</option>${customers.map(c => `<option value="${h(c.id)}"${c.id === form.buyer ? ' selected' : ''}>${h(c.name)}${c.country ? ` (${h(c.country)})` : ''}</option>`).join('')}</select></div>
<div class="field"><label for="markup">Markup %</label><input id="markup" class="n" name="markup" value="${h(form.markup)}" inputmode="decimal"></div>
<div class="field"><label for="plus">Markup per ${h(desk.unit)}</label><input id="plus" class="n" name="plus" value="${h(form.plus)}" inputmode="decimal"></div>
<div class="field"><label for="freight">Freight per ${h(desk.unit)}</label><input id="freight" class="n" name="freight" value="${h(form.freight)}" inputmode="decimal"></div>
<div class="field"><button class="go" type="submit">Recalculate</button></div>
</div></div>

<div class="tiles">
<div class="tile"><span class="lab">Quantity</span><div class="big">${qty(t.quantity)} ${h(desk.unit)}</div><div class="note">${desk.lines.filter(l => l.ok).length} of ${desk.lines.length} lines priced</div></div>
<div class="tile"><span class="lab">Cost</span><div class="big">${h(money(t.cost, cur))}</div><div class="note">base, surcharges and freight</div></div>
<div class="tile"><span class="lab">Margin</span><div class="big plus">${h(money(t.margin, cur))}</div><div class="note">${num(t.marginPercent, 1)}% on cost</div></div>
<div class="tile"><span class="lab">Average price</span><div class="big">${num(t.averagePrice)}</div><div class="note">${h(cur)} per ${h(desk.unit)}</div></div>
<div class="tile key"><span class="lab">Offer total</span><div class="big">${h(money(t.offer, cur))}</div><div class="note">before document charges</div></div>
</div>

<div class="card"><h2>Lines</h2>
<input type="hidden" name="n" value="${form.lines.length}">
<div class="scroll"><table class="grid"><thead><tr><th>#</th><th>Grade / surface</th><th>Thick. mm</th><th>Width mm</th><th>Qty ${h(desk.unit)}</th><th>Extras</th>
<th class="r">Base</th><th class="r">Surcharges</th><th class="r">Cost / ${h(desk.unit)}</th><th class="r">Offer / ${h(desk.unit)}</th><th class="r">Line total</th><th>Stock</th><th></th></tr></thead>
<tbody>${rows}</tbody></table></div>
<div class="bar">
<button name="add" value="1">Add a line</button>
<span class="space"></span>
<span class="planned">Turn an accepted quote into an order: planned</span>
<button class="warm" type="submit" formmethod="post" formaction="/desk/save"${desk.ready ? '' : ' disabled'}>Save as quote</button>
</div>
<div class="hint">A line that is not in the price table shows an error instead of a guessed price. Saving makes a numbered draft quote you can print as a proforma.</div>
</div></form>`;
  return layout(ctx, { active: 'desk', title: 'Quote desk', sub: 'Price several lines for one customer and see what stock covers them', body });
}

const STATUS_TAG = { draft: 'idle', sent: 'blue', accepted: 'ok', rejected: 'no', expired: 'wait' };
const statusTag = s => `<span class="tag ${STATUS_TAG[s] || 'idle'}">${h(s)}</span>`;

function quotesPage(ctx, { quotes }) {
  const rows = quotes.map(q => `<tr><td><a href="/quotes/${encodeURIComponent(q.number)}"><b>${h(q.number)}</b></a></td><td>${q.revision}</td><td>${statusTag(q.status)}</td>
<td>${h(q.date)}</td><td>${h(q.validUntil || '-')}</td><td>${h(q.buyer)}</td><td class="r strong">${h(money(q.total, q.currency))}</td></tr>`).join('');
  const body = `<div class="card"><h2>All quotes</h2>
${quotes.length ? `<table class="grid"><thead><tr><th>Number</th><th>Rev</th><th>Status</th><th>Date</th><th>Valid until</th><th>Customer</th><th class="r">Total</th></tr></thead><tbody>${rows}</tbody></table>`
    : '<div class="hint">No quotes yet. Price one on the quote desk and save it.</div>'}
<div class="bar"><a class="btn go" href="/desk">New quote</a><span class="space"></span>
<form class="in" method="post" action="/quotes/expire"><button>Close quotes that ran out</button></form></div></div>`;
  return layout(ctx, { active: 'quotes', title: 'Quotes', sub: 'Every quote keeps its number; an edit is a new revision', body });
}

function quotePage(ctx, { quote, proforma, reservations }) {
  const n = encodeURIComponent(quote.number);
  const cur = proforma.currency;
  const post = (action, label, cls = '') => `<form class="in" method="post" action="/quotes/${n}/${action}"><button class="${cls}">${h(label)}</button></form>`;
  const actions = {
    draft: post('send', 'Mark as sent', 'go'),
    sent: post('accept', 'Customer accepted', 'go') + ' ' + post('reject', 'Customer declined'),
    accepted: '<span class="planned">Turn into a sales order: planned</span>',
    rejected: '', expired: ''
  }[quote.status] || '';
  const lines = proforma.lines.map((l, i) => `<tr><td class="muted">${l.no}</td><td>${h(l.description)}${quote.data.lines[i].sku ? `<div class="muted">${h(quote.data.lines[i].sku)}</div>` : ''}</td>
<td class="r">${qty(l.quantity)} ${h(l.unit)}</td><td class="r">${num(l.unitPrice)}</td><td class="r strong">${num(l.amount)}</td></tr>`).join('');
  const charges = proforma.charges.map(c => `<tr><td></td><td colspan="3" class="r">${h(c.label)}</td><td class="r">${num(c.amount)}</td></tr>`).join('');
  const canReserve = quote.data.lines.some(l => l.sku) && ['draft', 'sent', 'accepted'].includes(quote.status);
  const res = reservations.length
    ? `<table class="grid"><thead><tr><th>Lot</th><th>SKU</th><th class="r">Reserved</th><th>Where</th></tr></thead><tbody>${reservations.map(r => `<tr><td>${h(r.lotId)}</td><td>${h(r.sku)}</td><td class="r">${qty(r.quantity)} ${h(r.unit)}</td><td>${r.status === 'in_stock' ? '<span class="tag ok">In stock</span>' : `<span class="tag wait">On the water${r.eta ? `, ETA ${h(r.eta)}` : ''}</span>`}</td></tr>`).join('')}</tbody></table>
<div class="bar">${post('release', 'Release this stock')}</div>`
    : `<div class="hint">Nothing is reserved for this quote.</div>${canReserve ? `<div class="bar">${post('reserve', 'Reserve stock for this quote', 'go')}</div>` : ''}`;
  const history = quote.history.length ? `<div class="hint">Earlier revisions: ${quote.history.map(x => `rev ${x.revision} (${h(x.status)}, ${h(x.on)})`).join(', ')}</div>` : '';
  const body = `<div class="tiles">
<div class="tile"><span class="lab">Status</span><div class="big">${statusTag(quote.status)}</div><div class="note">revision ${quote.revision}, updated ${h(quote.updatedOn)}</div></div>
<div class="tile"><span class="lab">Customer</span><div class="big" style="font-size:17px;white-space:normal">${h(proforma.buyer.name)}</div><div class="note">${h(proforma.buyer.country || '')}</div></div>
<div class="tile"><span class="lab">Valid until</span><div class="big">${h(proforma.validUntil || '-')}</div><div class="note">quoted on ${h(proforma.date)}</div></div>
<div class="tile key"><span class="lab">Total</span><div class="big">${h(money(proforma.total, cur))}</div><div class="note">${h(proforma.terms.incoterm || '')}</div></div>
</div>
<div class="card"><h2>Lines</h2>
<table class="grid"><thead><tr><th>#</th><th>Description</th><th class="r">Quantity</th><th class="r">Unit price</th><th class="r">Amount</th></tr></thead>
<tbody>${lines}${charges}</tbody></table>
<div class="bar">${actions}<span class="space"></span>
<a class="btn" href="/quotes/${n}/proforma" target="_blank">Proforma</a>
<a class="btn" href="/quotes/${n}/proforma?lang=tr" target="_blank">Proforma (TR)</a>
<a class="btn" href="/quotes/${n}/invoice" target="_blank">Commercial invoice</a></div>
${history}</div>
<div class="card"><h2>Stock reserved for ${h(quote.number)}</h2>${res}</div>`;
  return layout(ctx, { active: 'quotes', title: `Quote ${quote.number}`, sub: 'One number for the life of the deal', body });
}

function stockPage(ctx, { rows, lots, value }) {
  const body = `<div class="card"><h2>What can be sold</h2>
${rows.length ? `<table class="grid"><thead><tr><th>SKU</th><th class="r">In stock</th><th class="r">On the water</th><th class="r">Ordered</th><th class="r">Reserved</th><th class="r">Free to sell</th><th>Next arrival</th></tr></thead>
<tbody>${rows.map(r => `<tr><td><b>${h(r.sku)}</b></td><td class="r">${qty(r.inStock)}</td><td class="r">${qty(r.inTransit)}</td><td class="r">${qty(r.ordered)}</td><td class="r">${qty(r.reserved)}</td><td class="r strong">${qty(r.available)} ${h(r.unit)}</td><td>${h(r.nextEta || '-')}</td></tr>`).join('')}</tbody></table>` : '<div class="hint">No stock yet.</div>'}
<div class="hint">Free to sell counts goods in the warehouse and on the water, minus what is promised. Goods that are only ordered are not counted.${Object.keys(value.totals).length ? ` Value at cost: ${Object.entries(value.totals).map(([c, v]) => h(money(v, c))).join(', ')}.` : ''}</div></div>
<div class="card"><h2>Lots</h2>
<table class="grid"><thead><tr><th>Lot</th><th>SKU</th><th class="r">Quantity</th><th>Status</th><th>ETA</th><th>Location</th><th>Reserved for</th><th></th></tr></thead>
<tbody>${lots.map(l => {
    const next = { ordered: ['in_transit', 'Shipped'], in_transit: ['in_stock', 'Arrived'] }[l.status];
    const move = next ? `<form class="in" method="post" action="/stock/${encodeURIComponent(l.id)}/move"><input type="hidden" name="status" value="${next[0]}">${next[0] === 'in_transit' ? `<input class="n" style="width:118px;height:28px" name="eta" placeholder="ETA 2027-03-01" value="${h(l.eta)}"> ` : ''}<button class="mini">${next[1]}</button></form>` : '';
    return `<tr><td>${h(l.id)}</td><td>${h(l.sku)}</td><td class="r">${qty(l.quantity)} ${h(l.unit)}</td><td>${{ in_stock: '<span class="tag ok">in stock</span>', in_transit: '<span class="tag wait">on the water</span>', ordered: '<span class="tag idle">ordered</span>' }[l.status]}</td><td>${h(l.eta || '-')}</td><td>${h(l.location || '-')}</td><td>${l.reservations.map(r => `${h(r.ref)} (${qty(r.quantity)})`).join(', ') || '-'}</td><td class="r">${move}</td></tr>`;
  }).join('')}</tbody></table></div>
<div class="card"><h2>Add a lot</h2><form method="post" action="/stock/add"><div class="row">
<div class="field"><label>SKU</label><input name="sku" placeholder="SS304-2B-1.5" style="width:150px"></div>
<div class="field"><label>Quantity</label><input class="n" name="quantity" inputmode="decimal"></div>
<div class="field"><label>Status</label><select class="m" name="status"><option value="ordered">ordered</option><option value="in_transit">on the water</option><option value="in_stock">in stock</option></select></div>
<div class="field"><label>ETA</label><input name="eta" placeholder="2027-03-01" style="width:120px"></div>
<div class="field"><label>Cost per unit</label><input class="n" name="cost" inputmode="decimal"></div>
<div class="field grow"><label>Location</label><input name="location"></div>
<div class="field"><button class="go">Add lot</button></div></div></form></div>`;
  return layout(ctx, { active: 'stock', title: 'Stock', sub: 'In the warehouse, on the water, and already promised', body });
}

function partiesPage(ctx, { parties }) {
  const body = `<div class="card"><h2>Customers and suppliers</h2>
${parties.length ? `<table class="grid"><thead><tr><th>ID</th><th>Type</th><th>Name</th><th>Country</th><th>Contact</th><th>Email</th></tr></thead>
<tbody>${parties.map(p => `<tr><td>${h(p.id)}</td><td><span class="tag ${p.type === 'customer' ? 'blue' : 'idle'}">${h(p.type)}</span></td><td><b>${h(p.name)}</b>${p.address ? `<div class="muted">${h(p.address)}</div>` : ''}</td><td>${h(p.country || '-')}</td><td>${h(p.contact || '-')}</td><td>${h(p.email || '-')}</td></tr>`).join('')}</tbody></table>` : '<div class="hint">Nobody here yet.</div>'}</div>
<div class="card"><h2>Add</h2><form method="post" action="/parties/add"><div class="row">
<div class="field"><label>Type</label><select class="m" name="type"><option value="customer">customer</option><option value="supplier">supplier</option></select></div>
<div class="field grow"><label>Name</label><input name="name"></div>
<div class="field"><label>Country</label><input name="country" style="width:140px"></div>
<div class="field"><label>Email</label><input name="email" style="width:200px"></div>
<div class="field grow"><label>Address</label><input name="address"></div>
<div class="field"><button class="go">Save</button></div></div></form></div>`;
  return layout(ctx, { active: 'parties', title: 'Customers & suppliers', sub: 'The same name cannot be saved twice', body });
}

function pricingPage(ctx, { table, bases }) {
  const cur = table.currency || 'USD';
  const names = [...new Set(Object.values(table.products).map(p => p.base))];
  const body = `<div class="card"><h2>Today's base prices, ${h(cur)} per ${h(table.unit || 'MT')}</h2>
<form method="post" action="/pricing/bases"><div class="row">
${names.map(b => `<div class="field"><label>Base ${h(b)}</label><input class="n" name="base_${h(b)}" value="${h(bases[b] == null ? '' : bases[b])}" inputmode="decimal"></div>`).join('')}
<div class="field"><button class="go">Save base prices</button></div></div></form>
<div class="hint">The base moves every day. Everything on the quote desk is priced from the numbers saved here.</div></div>
<div class="card"><h2>Surcharge table</h2>
<table class="grid"><thead><tr><th>Product</th><th>Base</th><th>Thickness bands (mm) and extra per ${h(table.unit || 'MT')}</th><th>Width extras</th></tr></thead>
<tbody>${Object.entries(table.products).map(([k, p]) => `<tr><td><b>${h(k.replace('_', ' '))}</b></td><td>${h(p.base)}</td><td>${p.bands.map(b => `<span class="tag idle">${h(b.over)} to ${h(b.upTo)}: ${b.extra ? '+' + h(b.extra) : '0'}</span>`).join(' ')}</td><td>${Object.entries(p.widthExtras || {}).map(([w, e]) => `${h(w)} mm: +${h(e)}`).join(', ') || '-'}</td></tr>`).join('')}</tbody></table>
<div class="hint">Standard widths: ${(table.standardWidths || []).map(h).join(', ') || '-'}. Extras: ${Object.entries(table.options || {}).map(([k, o]) => `${h(o.label || k)} +${h(o.extra)}`).join(', ') || '-'}. The table itself is pricing.json in the data folder.</div></div>`;
  return layout(ctx, { active: 'pricing', title: 'Price table', sub: 'The supplier sheet every price is read from', body });
}

function messagePage(ctx, { title, text }) {
  return layout(ctx, { active: '', title, body: `<div class="card">${h(text)}</div>` });
}

module.exports = { deskPage, quotesPage, quotePage, stockPage, partiesPage, pricingPage, messagePage };
