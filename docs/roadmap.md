# Roadmap

This is a plan, not a promise of dates. "Done" means written, tested and in the repository.
"Planned" means not started unless an issue says otherwise.

## Done

### 0.1: Quote
- Pricing from a surcharge table: bands, width extras, options, freight, markup
- Proforma invoice as self-contained HTML
- Proforma numbers that never repeat

### 0.2: Remember and promise
- Quote history with revisions and a status path; expiry by valid-until date
- Customers and suppliers
- Stock in lots: ordered, in transit, in stock; reservations; availability; valuation at cost
- Commercial invoice and packing list
- Currency conversion from a supplied rate sheet
- Incoterms 2020 as data
- Document labels in English and Turkish
- JSON file storage with safe writes
- Command line for all of the above

### 0.3: See
- A local web screen on the same functions: quote desk, quotes, stock, customers and suppliers, price table
- One command starts it with invented sample data: `node bin/cli.js demo`
- No account and no cloud: it runs on the company's own computer

## Planned

### 0.4: Order
- **Sales order** created from an accepted quote, carrying its lines and reservation
- **Purchase order** to a supplier, creating the `ordered` lot automatically
- **Landed cost**: spread freight, insurance, duty and local charges over a lot, by weight or by value,
  so margin per deal is real and not a guess
- Quote lines priced directly from the surcharge table (today the price is worked out first, then typed into the quote)
- Link parties to quotes by id instead of copying their details

### 0.5: Ship
- **Shipment** record: vessel, containers, seals, bill of lading, ETD/ETA, status
- ETA changes that update the lots on board and show which customer promises are affected
- One command to print the full document set for a shipment, all from the same data
- Quantity tolerance handling (ordered 25 MT ±10%, shipped 26.3 MT)
- Certificate of origin and mill test certificate attachments listed per shipment

### 0.6: Collect
- Payment schedule from the terms on a quote (for example 30% advance, 70% before loading)
- Record payments against a deal; what is due this week, what is overdue
- Supplier side: what you owe and when
- Export of deals and payments as CSV for the accountant

### 0.7: See more
- The web screen arrived early, in 0.3: quote desk, quotes, stock, customers and suppliers, price table
- Each stage above adds its page to the screen: orders, shipments, payments
- Editing a quote (a new revision) from the screen; today that is done from the command line
- Sign-in for a small team. Until then the screen is for this computer only

### Later
- More document languages (contributions welcome: it is one object in `src/i18n.js`)
- PDF output without a browser
- Import of existing price lists and customer lists from spreadsheets
- Several users with roles (who may change a price, who may only read)
- Surcharge-table examples for more industries

## How priorities are set

1. Follow the deal: quote, promise, order, ship, collect.
2. Prefer what removes a daily manual step over what looks impressive.
3. Anything a real trading desk reports as "this does not match how we work" jumps the queue.

If you need something on this list, open an issue and say how you do it today.
