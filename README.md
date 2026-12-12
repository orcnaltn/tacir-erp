# tacir-erp

[![test](https://github.com/orcnaltn/tacir-erp/actions/workflows/test.yml/badge.svg)](https://github.com/orcnaltn/tacir-erp/actions/workflows/test.yml)
![license: MIT](https://img.shields.io/badge/license-MIT-blue)
![dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen)
![node >= 18](https://img.shields.io/badge/node-%3E%3D18-informational)

**An open-source ERP for small trading companies**: the ones that buy in one country, sell in another,
and run the whole business from spreadsheets, chat messages and hand-typed proformas.

*Tacir* (pronounced *tah-jeer*) is the Turkish word for merchant.

> **Status: early, and honest about it.** This open repository was published in December 2026 and grows out of an in-house
> system in the making since October 2026. The core described under
> [What works today](#what-works-today) is written, tested and usable from the command line or as a library.
> Everything under [Roadmap](#roadmap) is planned, not built. The web screen is new in 0.3 and covers quoting,
> quotes, stock, customers and the price table; orders, shipments and payments are not built yet.

---

## See it

Everything below is real output of the code in this repository, made from the invented sample data in
[`examples/`](examples). No picture shows a feature that is not built.

**The quote desk: price several lines for one customer, see the margin, and see what stock covers each line.**
Start it yourself with `node bin/cli.js demo` and open the address it prints.

<a href="docs/images/screen-desk.png"><img src="docs/images/screen-desk.png" alt="tacir-erp quote desk: customer, markup and freight on top, five summary tiles, three priced lines with base, surcharges, cost, offer, line total and a stock badge per line" width="900"></a>

**A quote with its stock reserved: 20 tons from the warehouse, the rest from two ships, each with its ETA.**

<a href="docs/images/screen-quote.png"><img src="docs/images/screen-quote.png" alt="tacir-erp quote page: accepted quote with two lines, document buttons and the lots reserved for it" width="900"></a>

**Stock: in the warehouse, on the water, ordered, promised, and what is still free to sell.**

<a href="docs/images/screen-stock.png"><img src="docs/images/screen-stock.png" alt="tacir-erp stock page: availability per SKU and the list of lots with status, ETA and reservations" width="900"></a>

The three screen pictures are renders of the pages the server sends for the sample data, made without a
browser window. The screen is plain HTML forms with no scripts, so what you see in your browser is the same page.

**One command, one price, every line of the sum shown:**

<img src="docs/images/terminal-price.png" alt="Terminal: tacir price prints base, thickness surcharge, film, freight, cost and price per ton" width="560">

**The documents of one deal, all from the same data:**

| Proforma invoice | Commercial invoice | Packing list |
| :---: | :---: | :---: |
| <a href="docs/images/proforma.png"><img src="docs/images/proforma.png" alt="Sample proforma invoice" width="260"></a> | <a href="docs/images/commercial-invoice.png"><img src="docs/images/commercial-invoice.png" alt="Sample commercial invoice" width="260"></a> | <a href="docs/images/packing-list.png"><img src="docs/images/packing-list.png" alt="Sample packing list" width="260"></a> |

The same proforma in Turkish: [picture](docs/images/proforma-tr.png). The pictures are PDF renders of the
HTML files in [`docs/samples/`](docs/samples); open those in a browser to see the documents themselves.

**A deal at the desk: stock comes in, a quote goes out, goods get reserved, a late acceptance is refused:**

<img src="docs/images/terminal-deal.png" alt="Terminal session: stock lots added, quote created and sent, 25 tons reserved across warehouse and goods in transit, expired quote refused" width="760">

**The order cycle, and how much of it exists today:**

```mermaid
flowchart LR
    A[Price request] --> B[Price from<br>surcharge table]
    B --> C[Quote and<br>proforma]
    C --> D[Stock check and<br>reservation]
    D --> E[Sales and<br>purchase orders]
    E --> F[Shipment<br>tracking]
    F --> G[Commercial invoice<br>and packing list]
    G --> H[Payments]
    classDef built fill:#d8f3dc,stroke:#2d6a4f,color:#1b4332
    classDef planned fill:#f1f1f1,stroke:#999,color:#555,stroke-dasharray: 4 3
    class A,B,C,D,G built
    class E,F,H planned
```

Green boxes work today. Dashed grey boxes are planned, see the [Roadmap](#roadmap).

---

## Why this exists

A small trading company lives on four questions:

1. **What do I quote?** A base price that moves every day, a surcharge sheet from the supplier, freight, margin.
2. **What did I already quote, to whom, and is it still valid?**
3. **What can I actually promise?** Some goods are in the warehouse, some are on a ship, some are already promised.
4. **Where are the papers?** Proforma, commercial invoice, packing list, all saying the same thing.

General ERPs are built for factories and shops. They do not know what a thickness band, an Incoterm,
a "valid until" date or a lot on the water is. The trade-specific ones are closed and priced for large companies.
So the small trader stays in spreadsheets, where one wrong cell makes a wrong quote and nobody notices
that the same 20 tons were promised to two customers.

tacir-erp starts from the trader's desk and works outward: **quote, proforma, stock on the way, shipment.**

### From the maintainer

> I am a trader, not a career software engineer. I run a small metals trading company, and my day is
> quotes, proformas, stock on the way and shipping papers. Software built for a company my size is hard
> to find, so in October 2026 I began building my own system around my own workflow. That system is private, because it
> holds my company's data. It has carried three real orders end to end, from stock check and price to
> proforma, packing list and commercial invoice. We are a two-person company: both of us work on it,
> and I am the one who builds it. tacir-erp is the open
> version of what that work taught me: written fresh, with made-up sample data, one tested module at a
> time. It is not yet what runs my company day to day; the aim is that it becomes exactly that, for me
> and for every small trader like me.

The full story: [Why I built this](docs/why-i-built-this.md).

## What works today

| Module | What it does | Code |
| --- | --- | --- |
| **Pricing** | Price = base + surcharges from your own table + freight, then markup. Shows every step of the sum. Never guesses: anything missing from your table is an error, not a price. | [`src/pricing.js`](src/pricing.js) |
| **Proforma invoice** | One self-contained HTML page (no scripts, no remote files) that prints to PDF from any browser. Numbers never repeat. | [`src/proforma.js`](src/proforma.js) |
| **Quote history** | Every quote keeps its number for life. Editing makes a new revision and keeps the old one. Draft, sent, accepted, rejected, expired. A quote cannot be accepted after its valid-until date. | [`src/quotes.js`](src/quotes.js) |
| **Customers and suppliers** | A clean list with ids, duplicate protection and exact-match lookup before a name goes on a document. | [`src/parties.js`](src/parties.js) |
| **Stock, including goods on the water** | Lots move ordered, in transit, in stock. Reservations take warehouse first, then the ship that arrives soonest. Nothing is promised twice. | [`src/stock.js`](src/stock.js) |
| **Commercial invoice and packing list** | Same page style as the proforma. The packing list adds up packages, net and gross weight and refuses impossible weights. | [`src/packing.js`](src/packing.js) |
| **Currencies** | Conversion from a rate sheet *you* supply and date. No silent rate lookups. | [`src/currency.js`](src/currency.js) |
| **Incoterms 2020** | All eleven rules as data: checks the delivery term on a quote and lists what the seller has to arrange. | [`src/incoterms.js`](src/incoterms.js) |
| **Document languages** | English and Turkish today. A language is one object in one file. | [`src/i18n.js`](src/i18n.js) |
| **Web screen** | A local screen on the same functions: quote desk with live stock check, quotes with status and reservations, stock, customers and suppliers, base prices. No scripts, no accounts, this computer only. | [`src/web/`](src/web), [`src/desk.js`](src/desk.js) |
| **Your data, your files** | Everything is stored as readable JSON in a folder you choose. Back it up, diff it, leave any time. | [`src/store.js`](src/store.js) |

No dependencies. Runs anywhere Node.js 18+ runs. 56 tests, run on Node 18, 20 and 22 on every push.

All names, prices, weights, rates and bank details in `examples/` and `docs/samples/` are made up.

## Try the screen in one line

```sh
git clone https://github.com/orcnaltn/tacir-erp && cd tacir-erp && node bin/cli.js demo
```

Then open `http://127.0.0.1:8321`. The demo writes made-up sample data into `./tacir-demo` and serves the
screen from this computer only. Nothing is installed and nothing leaves your machine.

## A trading day in two minutes

```sh
git clone https://github.com/orcnaltn/tacir-erp
cd tacir-erp
npm link        # optional: gives you the `tacir` command. Or use `node bin/cli.js` instead.
```

**Price it.** Every step of the sum is shown, so you can explain the number to a customer.

```text
$ tacir price examples/surcharges.json examples/bases.json --grade 430 --surface BA --thickness 0.6 --width 1250 --option pe-film --freight 40 --markup-percent 3
Base 430                    1000.00
Thickness 0.6 mm              90.00
PE film                       25.00
Freight                       40.00
Cost                        1155.00
Price                       1189.65 USD/MT
```

**Record what you have and what is coming.**

```text
$ tacir stock add --sku SS304-2B-1.5 --quantity 20 --status in_stock --cost 1900
$ tacir stock add --sku SS304-2B-1.5 --quantity 25 --status in_transit --eta 2027-02-15 --cost 1870
$ tacir stock add --sku SS304-2B-1.5 --quantity 100
```

**Save the quote, send it, and promise the goods.**

```text
$ tacir quote new examples/quote.json --date 2027-01-31
Saved PI-310127 as a draft.
$ tacir quote send PI-310127 --date 2027-01-31
PI-310127 is sent.

$ tacir stock reserve --sku SS304-2B-1.5 --quantity 25 --ref PI-310127
LOT     QUANTITY  STATUS      ETA
L-0001  20        in_stock    -
L-0002  5         in_transit  2027-02-15

$ tacir stock status
SKU           UNIT  IN STOCK  ON THE WATER  ORDERED  RESERVED  AVAILABLE  NEXT ETA
SS304-2B-1.5  MT    20        25            100      25        20         2027-02-15
```

**The system holds the line when a person would not.**

```text
$ tacir quote accept PI-310127 --date 2027-02-10
Quote PI-310127 was valid until 2027-02-07. Revise it before accepting.
```

**Print the papers.** Open the HTML in a browser and choose Print > Save as PDF.

```sh
tacir quote show PI-310127 -o proforma.html
tacir quote show PI-310127 --lang tr -o proforma.tr.html
tacir invoice examples/quote.json -o invoice.html
tacir packing-list examples/packing-list.json -o packing-list.html
```

Ready-made samples: [proforma](docs/samples/proforma.html), [proforma in Turkish](docs/samples/proforma.tr.html),
[commercial invoice](docs/samples/commercial-invoice.html), [packing list](docs/samples/packing-list.html),
and the [full session above](docs/samples/session.txt). (GitHub shows HTML files as source; download one and open it to see the page.)

## Use it as a library

Everything the command line does is a plain function. Functions do not read files, the clock or the network;
they take objects and return new objects.

```js
const tacir = require('tacir-erp');

// 1. Price
const result = tacir.priceItem(
  { grade: '430', surface: 'BA', thickness: 0.6, width: 1250, options: ['pe-film'], freightPerTon: 40 },
  { '304': 2000, '430': 1000 },          // today's base prices
  require('./examples/surcharges.json'), // your surcharge table
  { markupPercent: 3 }
);
// result.lines -> every step of the sum    result.cost -> before markup    result.price -> what you quote

// 2. Quote history
let book = tacir.emptyBook();
let quote;
({ book, quote } = tacir.createQuote(book, quoteData, { date: '2027-01-31' }));   // PI-310127, draft
({ book } = tacir.setStatus(book, quote.number, 'sent', { date: '2027-01-31' }));
({ book } = tacir.reviseQuote(book, quote.number, { validUntil: '2027-02-20' }, { date: '2027-02-02' })); // revision 2

// 3. Stock
let ledger = tacir.emptyLedger();
({ ledger } = tacir.addLot(ledger, { sku: 'SS304-2B-1.5', quantity: 25, status: 'in_transit', eta: '2027-02-15' }));
const { taken } = tacir.reserve(ledger, { sku: 'SS304-2B-1.5', quantity: 10, ref: quote.number });

// 4. Documents
const html = tacir.renderHtml(quote.data, { lang: 'tr' });
```

Errors carry a `code` you can check, for example `PRODUCT_NOT_LISTED`, `THICKNESS_NOT_LISTED`, `BASE_MISSING`,
`QUOTE_EXPIRED`, `STATUS_NOT_ALLOWED`, `STOCK_SHORT`, `RATE_MISSING`, `INCOTERM_PLACE_MISSING`.
The full list is in [docs/reference.md](docs/reference.md).

## Design rules

These are short, and they are the reason the project is worth trusting with a quote.

1. **Never guess.** A size, product, rate or party that is not in your data gives a clear error. A wrong price is worse than no price.
2. **Money in whole cents, quantities in thousandths.** No rounding dust in totals.
3. **Show the work.** A price comes with every line that made it.
4. **Numbers are forever.** A quote number is never reused; an edit is a revision.
5. **Nothing is promised twice.** A reservation either fully succeeds or changes nothing.
6. **Your data is plain files.** Readable JSON, no lock-in, no account, no server.
7. **No dependencies.** Small enough to read in an afternoon and audit before you rely on it.

More in [docs/architecture.md](docs/architecture.md).

## Roadmap

The goal is a complete, open ERP for a 1 to 20 person trading company. Planned, in order:

| Stage | What | State |
| --- | --- | --- |
| 0.1 | Pricing from a surcharge table, proforma invoice | done |
| 0.2 | Quote history, customers and suppliers, stock with goods in transit, commercial invoice, packing list, currencies, Incoterms, Turkish documents | done |
| 0.3 | A local web screen: quote desk, quotes, stock, customers and suppliers, price table | done |
| 0.4 | Sales orders made from an accepted quote; purchase orders to suppliers; landed cost per lot (freight, duty, insurance spread over the goods) | planned |
| 0.5 | Shipments: container and bill of lading tracking, document set per shipment, ETA changes flowing to reservations | planned |
| 0.6 | Receivables and payables: advance and balance payments against a proforma, what is due this week | planned |
| 0.7 | The web screen grows with each stage: orders, shipments and payments get their pages; sign-in for a small team | planned |
| later | More document languages, PDF output without a browser, import from spreadsheets, multi-user with roles | planned |

Details and the reasoning behind the order: [docs/roadmap.md](docs/roadmap.md). The longer view: [docs/vision.md](docs/vision.md).

## Documentation

- [Getting started](docs/getting-started.md): install, first quote, first shipment
- [Data formats](docs/data-formats.md): the surcharge table, quote, packing list and rate sheet files
- [Reference](docs/reference.md): every function and every error code
- [Architecture](docs/architecture.md): how the code is laid out and why
- [Why I built this](docs/why-i-built-this.md), [Vision](docs/vision.md) and [Roadmap](docs/roadmap.md)
- [FAQ](docs/faq.md)
- [Changelog](CHANGELOG.md)

## Contributing

If you run a trading desk and something here does not match how you quote, ship or count stock,
that is exactly the feedback this project needs: open an issue and describe your day.
Code, translations of document labels and surcharge-table examples from other industries are all welcome.
Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## Tests

```sh
npm test
```

## License

[MIT](LICENSE). Use it, change it, build your business on it.
