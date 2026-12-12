# metal-proforma

Price flat metal products (stainless steel, aluminium coil and sheet) the way traders do it,
and print a proforma invoice. Small, readable, no dependencies.

**Price per ton = base price + surcharges from a table + freight, then your markup.**

- The surcharge table is a plain JSON file you own: thickness bands, width extras, options such as slit edge or PE film.
- Widths round to the nearest standard width. A tie goes to the wider one.
- It never guesses. A thickness, product or option that is not in your table gives a clear error, not a price.
- Money is added in whole cents, so totals have no rounding dust.
- The proforma is one self-contained HTML page (no scripts, no remote files). Open it and choose Print > Save as PDF.

All names, prices and bank details in `examples/` are made up.

## Try it

Needs Node.js 18 or newer.

```sh
git clone https://github.com/orcnaltn/metal-proforma
cd metal-proforma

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
const { priceItem, buildProforma, renderHtml, nextNumber } = require('metal-proforma');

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

A band covers thicknesses above `over`, up to and including `upTo`.
The product key is `GRADE_SURFACE`. `base` names which base price the product starts from.

## Errors

Both parts throw an error with a `code` you can check:
`PRODUCT_NOT_LISTED`, `THICKNESS_NOT_LISTED`, `BASE_MISSING`, `WIDTH_INVALID`, `OPTION_NOT_LISTED`,
`TABLE_INVALID`, `LINES_MISSING`, `LINE_INVALID`, `BUYER_MISSING`, `SELLER_MISSING`, `NUMBER_MISSING`.

## Tests

```sh
npm test
```

## Why

Small metal traders quote from spreadsheets: a base price that moves every day, a surcharge sheet from the mill,
and a proforma typed by hand. One wrong cell and the quote is wrong. General ERPs do not know what a thickness band
or a slit-edge extra is, and the ones that do are closed and priced for large mills.

## Roadmap

This is the first piece of an open-source ERP for metal traders. It is early: today it covers pricing and the proforma invoice.
Planned next, in the open:

- quote history and proforma numbering that survives edits
- customers and suppliers
- stock and incoming vessels
- orders, packing list and commercial invoice
- a small web screen on top of the same functions

Issues and pull requests are welcome.

## Türkçe

Paslanmaz ve alüminyum gibi yassı metal ürünlerde ton fiyatını hesaplar (baz fiyat + ek ücret tablosu + navlun + kâr)
ve tek sayfalık proforma fatura üretir. Ek ücret tablosu sizin JSON dosyanızdır. Örneklerdeki tüm isim, fiyat ve banka bilgileri uydurmadır.

## License

MIT
