# tacir-erp

An open-source ERP for small trading companies: the ones that buy in one country, sell in another,
and run the whole business from spreadsheets and hand-typed proformas.

*Tacir* is the Turkish word for merchant.

**Status: early.** The first module works today: pricing from a surcharge table, and the proforma invoice.
The rest of the roadmap below is being built in the open.

## Why

A small trading company quotes from a base price that moves every day, a surcharge sheet from the supplier,
freight, and a margin. Then someone types a proforma by hand. One wrong cell and the quote is wrong.

General ERPs are built for factories and shops. They do not know what a thickness band, an Incoterm
or a "valid until" date on a quote is, and the trade-specific ones are closed and priced for large companies.
tacir-erp starts from the trader's desk: quote, proforma, stock on the way, shipment.

## What works today

**Price per unit = base price + surcharges from a table + freight, then your markup.**

- The surcharge table is a plain JSON file you own: bands, size extras, options.
  The example prices stainless steel coil, but the table can describe any product priced as "base plus extras".
- Sizes round to the nearest standard size. A tie goes to the larger one.
- It never guesses. A size, product or option that is not in your table gives a clear error, not a price.
- Money is added in whole cents, so totals have no rounding dust.
- The proforma is one self-contained HTML page (no scripts, no remote files). Open it and choose Print > Save as PDF.
- Proforma numbers never repeat.
- No dependencies. Runs anywhere Node.js 18+ runs.

All names, prices and bank details in `examples/` are made up.

## Try it

```sh
git clone https://github.com/orcnaltn/tacir-erp
cd tacir-erp

node bin/cli.js price examples/surcharges.json examples/bases.json \
  --grade 304 --surface 2B --thickness 1.5 --width 1250 --markup-percent 3

node bin/cli.js proforma examples/quote.json -o proforma.html
```

```
Base 304                    2000.00
Cost                        2000.00
Price                       2060.00 USD/MT
```

## Use it in code

```js
const { priceItem, buildProforma, renderHtml, nextNumber } = require('tacir-erp');

const result = priceItem(
  { grade: '430', surface: 'BA', thickness: 0.6, width: 1250, options: ['pe-film'], freightPerTon: 40 },
  { '304': 2000, '430': 1000 },          // today's base prices
  require('./examples/surcharges.json'), // your surcharge table
  { markupPercent: 3 }
);
// result.lines  -> every step of the sum, for showing your work
// result.cost   -> before markup
// result.price  -> what you quote

const number = nextNumber('PI', '2027-01-31', alreadyUsedNumbers);
const html = renderHtml(buildProforma({ number, date: '2027-01-31', seller, buyer, lines }));
```

## The surcharge table

```json
{
  "currency": "USD",
  "unit": "MT",
  "standardWidths": [1000, 1250, 1500],
  "products": {
    "304_2B": {
      "base": "304",
      "bands": [{ "over": 0.3, "upTo": 0.5, "extra": 120 }],
      "widthExtras": { "1000": 15 }
    }
  },
  "options": { "slit": { "label": "Slit edge", "extra": 20 } }
}
```

A band covers sizes above `over`, up to and including `upTo`.
The product key is `GRADE_SURFACE`. `base` names which base price the product starts from.

Errors carry a `code` you can check, for example `PRODUCT_NOT_LISTED`, `THICKNESS_NOT_LISTED`,
`BASE_MISSING`, `OPTION_NOT_LISTED`, `LINES_MISSING`, `LINE_INVALID`.

## Roadmap

- quote history, and proforma numbering that survives edits
- customers and suppliers
- stock, including goods still on the water
- orders, packing list and commercial invoice
- multi-currency and more languages on documents
- a small web screen on top of the same functions

Issues and pull requests are welcome. If you run a trading desk and something here does not match
how you quote, that is exactly the feedback this project needs.

## Tests

```sh
npm test
```

## License

MIT
