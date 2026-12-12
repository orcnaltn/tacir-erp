# Data formats

Every file is plain JSON. Dates are always `YYYY-MM-DD`. Money is a number with at most two decimals.
All sample values below are made up.

## Surcharge table

```json
{
  "currency": "USD",
  "unit": "MT",
  "standardWidths": [1000, 1250, 1500],
  "products": {
    "304_2B": {
      "base": "304",
      "bands": [
        { "over": 0.3, "upTo": 0.5, "extra": 120 },
        { "over": 0.5, "upTo": 0.8, "extra": 70 }
      ],
      "widthExtras": { "1000": 15 }
    }
  },
  "options": { "slit": { "label": "Slit edge", "extra": 20 } }
}
```

| Field | Meaning |
| --- | --- |
| `currency`, `unit` | What the numbers mean, for example USD per MT. Defaults: `USD`, `MT`. |
| `standardWidths` | Sizes you actually sell. A requested width rounds to the nearest; a tie goes to the larger. Leave out to use the width as given. |
| `products` | One entry per product. The key is `GRADE_SURFACE` in capitals. |
| `products.*.base` | Which base price this product starts from (a key in the base price file). |
| `products.*.bands` | Thickness bands. A band covers sizes **above** `over`, **up to and including** `upTo`. Bands must not overlap. A gap between bands is allowed and means "not sold". |
| `products.*.widthExtras` | Extra per unit for a standard width, keyed by the width. |
| `options` | Named extras that can be added to any product. |

The example is stainless steel coil, but nothing in the code knows about steel. "Grade", "surface",
"thickness" and "width" are just the two names and two sizes that pick a row. Any product priced as
*a base that moves plus extras from a sheet* fits: aluminium, copper, paper, plastics granulate.

## Base prices

```json
{ "304": 2000, "430": 1000 }
```

Keep this file separate and replace it whenever the market moves.

## Quote (also the proforma and the commercial invoice)

```json
{
  "date": "2027-01-31",
  "validUntil": "2027-02-07",
  "currency": "USD",
  "seller": { "name": "Example Metals Ltd.", "address": "...", "country": "...", "taxId": "...", "phone": "...", "email": "..." },
  "buyer": { "name": "Sample Fabrication Co.", "address": "...", "country": "..." },
  "lines": [
    { "description": "Stainless steel coil 304 2B, 1.5 x 1250 mm", "quantity": 25, "unit": "MT", "unitPrice": 2060 }
  ],
  "charges": [{ "label": "Export documents", "amount": 150 }],
  "terms": { "incoterm": "CIF Example Port", "payment": "30% advance, 70% before loading", "delivery": "45 days", "origin": "...", "packing": "...", "tolerance": "+/- 10%" },
  "bank": { "beneficiary": "...", "bank": "...", "iban": "...", "swift": "...", "currency": "USD" },
  "notes": "Free text printed at the bottom."
}
```

| Field | Required | Meaning |
| --- | --- | --- |
| `number` | for `tacir proforma` | Printed document number. `tacir quote new` assigns it for you. |
| `seller.name`, `buyer.name` | yes | Everything else about a party is optional and printed only if present. |
| `lines` | at least one | `quantity` above zero, `unitPrice` zero or more. `unit` defaults to `MT`. |
| `charges` | no | Flat amounts added after the lines. May be negative (a discount). |
| `terms`, `bank` | no | Known keys get a translated label; any other key is printed as written. |
| `reference` | no | Printed on a commercial invoice, usually the proforma number. |

## Packing list

```json
{
  "number": "PL-0001",
  "date": "2027-03-01",
  "reference": "PI-310127",
  "seller": { "name": "Example Metals Ltd." },
  "buyer": { "name": "Sample Fabrication Co." },
  "packages": [
    { "marks": "SFC / 1-5", "description": "Stainless steel coil 304 2B", "count": 5, "kind": "coils", "netKg": 25000, "grossKg": 25150, "dimensions": "ID 610 mm" }
  ],
  "shipment": { "vessel": "...", "portOfLoading": "...", "portOfDischarge": "...", "container": "...", "seal": "...", "blNumber": "..." }
}
```

`netKg` and `grossKg` are totals for the line, not per package. Gross below net is refused.

## Rate sheet

```json
{ "date": "2027-01-31", "base": "USD", "rates": { "EUR": 0.9, "TRY": 40 } }
```

Meaning: on that date, 1 USD = 0.9 EUR = 40 TRY. Any pair converts through the base.

## Files in the data folder

Written by the `tacir` command. You can read them; edit them by hand only if you know what you are doing.

| File | Content |
| --- | --- |
| `quotes.json` | `{ "quotes": [ { number, revision, status, createdOn, updatedOn, data, history } ] }` |
| `parties.json` | `[ { id, type, name, ... } ]` |
| `stock.json` | `{ "lots": [ { id, sku, quantity, unit, status, eta, location, costPerUnit, currency, reservations } ] }` |
