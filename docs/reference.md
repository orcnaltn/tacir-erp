# Reference

```js
const tacir = require('tacir-erp');
```

All functions are pure unless marked otherwise: they take plain objects and return new ones,
and they never change what you passed in. Functions that "change" a book, list or ledger return the new one.

## Pricing (`src/pricing.js`)

| Function | Returns |
| --- | --- |
| `priceItem(item, bases, table, opts?)` | `{ productKey, standardWidth, lines: [{label, amount}], cost, price, currency, unit }` |
| `roundWidth(width, standards)` | nearest standard width; a tie goes to the larger |
| `findBand(bands, thickness)` | the band covering that thickness, or an error |
| `validateTable(table)` | the table, or an error describing what is wrong with it |

`item`: `{ grade, surface, thickness, width, options?: string[], freightPerTon? }`
`opts`: `{ markupPercent?, markupPerTon? }`. Percent is applied first, then the fixed amount.

## Documents (`src/proforma.js`, `src/packing.js`)

| Function | Returns |
| --- | --- |
| `buildProforma(quote)` | the quote with line amounts, `subtotal` and `total` worked out |
| `renderHtml(quote, { lang?, kind? })` | HTML page. `kind`: `'proforma'` (default) or `'invoice'`. `lang`: `'en'` (default) or `'tr'` |
| `nextNumber(prefix, date, taken)` | `PREFIX-DDMMYY`, then `-2`, `-3`... if already taken |
| `buildPackingList(list)` | the list with `totalPackages`, `totalNetKg`, `totalGrossKg` |
| `renderPackingListHtml(list, { lang? })` | HTML page |
| `escapeHtml(text)` | text safe to place in HTML |

Everything a user typed is escaped before it reaches the page.

## Quote history (`src/quotes.js`)

| Function | Returns |
| --- | --- |
| `emptyBook()` | `{ quotes: [] }` |
| `createQuote(book, data, { date, prefix? })` | `{ book, quote }`. New draft with a number never used in this book |
| `reviseQuote(book, number, changes, { date })` | `{ book, quote }`. Same number, revision + 1, status back to draft |
| `setStatus(book, number, status, { date })` | `{ book, quote }` |
| `expireQuotes(book, today)` | `{ book, expired: [numbers] }` |
| `listQuotes(book, { status?, buyer?, from?, to? })` | rows with `number, revision, status, date, validUntil, buyer, currency, total` |
| `getQuote(book, number, revision?)` | the quote, or an older revision of it |

Allowed status moves: `draft → sent`, `sent → accepted | rejected | expired`. Revising a sent quote makes it a draft again.
Accepted, rejected and expired quotes are closed.

## Customers and suppliers (`src/parties.js`)

| Function | Returns |
| --- | --- |
| `addParty(list, party)` | `{ list, party }`. Ids are `C-0001`, `S-0001`, ... |
| `updateParty(list, id, changes)` | `{ list, party }`. An empty value removes the field |
| `findParties(list, query?, type?)` | every match by id or by words in the name |
| `getParty(list, query, type?)` | exactly one match, or an error |

## Stock (`src/stock.js`)

| Function | Returns |
| --- | --- |
| `emptyLedger()` | `{ lots: [] }` |
| `addLot(ledger, lot)` | `{ ledger, lot }`. Ids are `L-0001`, ... |
| `moveLot(ledger, id, status, { eta?, location?, quantity? })` | `{ ledger, lot }`. Forward only |
| `reserve(ledger, { sku, quantity, ref, allowOrdered? })` | `{ ledger, taken: [{ lotId, quantity, status, eta }] }`. All or nothing |
| `release(ledger, ref)` | `{ ledger }` |
| `availability(ledger, sku?)` | rows with `sku, unit, ordered, inTransit, inStock, reserved, available, nextEta` |
| `valuation(ledger)` | `{ totals: { USD: ... }, lotsWithoutCost }`. Owned goods (in stock and in transit) at cost |

`available` = in stock + in transit − reserved. Ordered lots are not counted as available.

## Currencies (`src/currency.js`)

| Function | Returns |
| --- | --- |
| `convert(amount, from, to, sheet)` | `{ amount, currency, rate, rateDate }`, rounded to cents |
| `rate(from, to, sheet)` | units of `to` per one unit of `from` |
| `validateSheet(sheet)` | the sheet, or an error |

## Incoterms (`src/incoterms.js`)

| Function | Returns |
| --- | --- |
| `parseIncoterm('CIF Example Port')` | `{ code, place, name, seaOnly, sellerFreight, sellerInsures, sellerImport, placeMeans }` |
| `sellerDuties('CIF Example Port')` | a short list of what the seller arranges |
| `INCOTERMS` | the eleven Incoterms 2020 codes |

This is a plain-language summary to help prepare documents. It is not legal advice; the rules themselves are published by the ICC.

## Languages (`src/i18n.js`)

`labels(lang)` returns the words printed on documents. `LANGUAGES` lists what is available.

## Storage (`src/store.js`), not pure

`openStore(dir)` returns `{ read(name, fallback), write(name, data) }`. It reads and writes `dir/name.json`.
Writes go to a temporary file and are renamed into place.

## Errors

Every error is an `Error` with a `code`. Pricing and proforma errors are also instances of
`PricingError` / `ProformaError`; everything else is a `TacirError`.

| Area | Codes |
| --- | --- |
| Pricing | `TABLE_INVALID` `PRODUCT_NOT_LISTED` `BASE_MISSING` `THICKNESS_INVALID` `THICKNESS_NOT_LISTED` `WIDTH_INVALID` `OPTION_NOT_LISTED` `FREIGHT_INVALID` `MARKUP_INVALID` |
| Proforma and invoice | `QUOTE_INVALID` `NUMBER_MISSING` `NUMBER_EXHAUSTED` `SELLER_MISSING` `BUYER_MISSING` `LINES_MISSING` `LINE_INVALID` `CHARGE_INVALID` `DATE_INVALID` |
| Packing list | `PACKING_INVALID` `PACKAGES_MISSING` `PACKAGE_INVALID` `WEIGHT_INVALID` |
| Quote history | `QUOTE_NOT_FOUND` `QUOTE_CLOSED` `QUOTE_EXPIRED` `STATUS_NOT_ALLOWED` `REVISION_NOT_FOUND` |
| Parties | `PARTY_TYPE_INVALID` `PARTY_NAME_MISSING` `PARTY_EMAIL_INVALID` `PARTY_DUPLICATE` `PARTY_NOT_FOUND` `PARTY_AMBIGUOUS` |
| Stock | `SKU_MISSING` `QUANTITY_INVALID` `QUANTITY_BELOW_RESERVED` `LOT_STATUS_INVALID` `LOT_NOT_FOUND` `LOT_MOVE_BACKWARDS` `ETA_MISSING` `COST_INVALID` `REF_MISSING` `STOCK_SHORT` `RESERVATION_NOT_FOUND` |
| Currencies | `RATES_INVALID` `RATE_MISSING` `CURRENCY_MISSING` `AMOUNT_INVALID` |
| Incoterms | `INCOTERM_UNKNOWN` `INCOTERM_PLACE_MISSING` |
| Languages | `LANGUAGE_UNKNOWN` |
| Storage | `STORE_DIR_MISSING` `STORE_NAME_INVALID` `STORE_CORRUPT` |
