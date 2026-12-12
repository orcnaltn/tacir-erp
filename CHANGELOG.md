# Changelog

All notable changes are listed here. Versions follow [semantic versioning](https://semver.org);
before 1.0, a minor version may change function signatures.

## 0.3.0 (2026-12-12)

Added
- Web screen: `tacir demo` and `tacir serve`. Quote desk, quotes, stock, customers and suppliers, price table.
  Plain HTML forms, no scripts, no dependencies, 127.0.0.1 only. Forms posted from other sites are refused.
- `buildDesk`, `deskToQuote`, `skuFor`: several lines priced together with totals and a stock check per line.
- `seedDemo`: made-up sample data for an empty data folder.
- Docs: screen pictures on the home page; getting started with the screen.
- Docs: pictures of real output on the home page (price calculation, a deal in the terminal, proforma,
  commercial invoice, packing list) and an order cycle diagram that marks what is built and what is planned.
- Docs: "Why I built this", a first-hand note from the maintainer, with the track record of the
  in-house system the project comes from.

## 0.2.0 (2026-12-12)

Added
- Quote history: `createQuote`, `reviseQuote`, `setStatus`, `expireQuotes`, `listQuotes`, `getQuote`.
  Quotes keep their number across revisions; a quote cannot be accepted after its valid-until date.
- Customers and suppliers: `addParty`, `updateParty`, `findParties`, `getParty`.
- Stock in lots with goods in transit: `addLot`, `moveLot`, `reserve`, `release`, `availability`, `valuation`.
- Packing list: `buildPackingList`, `renderPackingListHtml`.
- Commercial invoice: `renderHtml(quote, { kind: 'invoice' })`.
- Document languages: English and Turkish, `renderHtml(quote, { lang: 'tr' })`.
- Currency conversion from a supplied rate sheet: `convert`, `rate`.
- Incoterms 2020 as data: `parseIncoterm`, `sellerDuties`.
- JSON file storage with write-then-rename: `openStore`.
- Command line: `quote`, `party`, `stock`, `invoice`, `packing-list`, `convert`, `incoterm`.
- Documentation: getting started, data formats, reference, architecture, vision, roadmap, FAQ.
- Contributing guide, code of conduct, security policy, issue and pull request templates.

Changed
- `renderHtml` takes an options object as its second argument.
- The quote object accepts an optional `reference`.

## 0.1.0 (2026-12-12)

First public version.
- Pricing from a surcharge table: `priceItem`.
- Proforma invoice as self-contained HTML: `buildProforma`, `renderHtml`, `nextNumber`.
- Command line: `price`, `proforma`.
