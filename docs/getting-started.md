# Getting started

You need [Node.js](https://nodejs.org) 18 or newer. Nothing else is installed: tacir-erp has no dependencies.

```sh
git clone https://github.com/orcnaltn/tacir-erp
cd tacir-erp
npm test          # optional: 56 tests should pass
npm link          # optional: gives you the `tacir` command
```

Without `npm link`, write `node bin/cli.js` wherever this guide says `tacir`.

Everything in `examples/` is made up. Copy those files and replace the contents with your own.

## 0. Look around first: the web screen

```sh
tacir demo
```

This writes made-up sample data into `./tacir-demo` and starts the screen at `http://127.0.0.1:8321`.
Open that address in your browser. Stop it with Ctrl+C. Use `--port 9000` if the port is busy.

- **Quote desk**: choose a customer, type the lines, and see cost, margin, offer and stock cover per line.
  "Save as quote" makes a numbered draft.
- **Quotes**: mark a quote sent, accepted or declined, reserve stock for it, print the proforma or the invoice.
- **Stock**: what is free to sell, lot by lot; mark a lot shipped or arrived; add a lot.
- **Customers & suppliers** and **Price table**: the lists everything else reads from. Base prices are edited here.

To run the screen on your own data, use `tacir serve --data ./my-data`. The data folder then needs
`pricing.json` (your surcharge table), `bases.json` (today's base prices) and `company.json`
(your seller details, bank and default terms; copy the shape from `./tacir-demo/company.json`).
The screen listens on this computer only and has no sign-in, so do not expose it to a network.

## 1. Your surcharge table

The table is the heart of pricing. It is a JSON file you own, usually a cleaned-up copy of the
extras sheet your supplier sends. Start from [`examples/surcharges.json`](../examples/surcharges.json).

```sh
tacir price examples/surcharges.json examples/bases.json \
  --grade 304 --surface 2B --thickness 1.5 --width 1250 --markup-percent 3
```

`bases.json` holds today's base prices. It is a separate file because it changes every day
and the table does not.

If you ask for something the table does not list, you get an error and no price. That is on purpose.

## 2. Where your data lives

Quotes, customers, suppliers and stock are kept as JSON files in one folder.

- default: `./tacir-data` in the folder you run the command from
- or set it once: `export TACIR_DATA=~/trading/data`
- or per command: `--data ~/trading/data`

The folder holds `quotes.json`, `parties.json` and `stock.json`. They are readable. Put the folder
in your backups; putting it in a private git repository gives you a full history of every change.

## 3. Customers and suppliers

```sh
tacir party add --type customer --name "Sample Fabrication Co." --country Demoland --email buyer@example.com
tacir party add --type supplier --name "Example Mill Ltd." --country Exampleland
tacir party list
tacir party list --type customer --find sample
```

The same name cannot be added twice under the same type.

## 4. A quote, from draft to accepted

Write the quote as a file (see [`examples/quote.json`](../examples/quote.json)); leave out `number`, it is assigned for you.

```sh
tacir quote new my-quote.json            # saved as a draft, gets a number like PI-310127
tacir quote show PI-310127 -o proforma.html
tacir quote send PI-310127
tacir quote list --status sent
```

The customer asks for a change:

```sh
tacir quote revise PI-310127 changes.json   # same number, revision 2, back to draft
tacir quote show PI-310127 --revision 1     # the old version is still there
tacir quote send PI-310127
```

`changes.json` contains only the fields that change, for example `{ "validUntil": "2027-02-20" }`.
Changing `lines` replaces the whole list of lines.

Then one of:

```sh
tacir quote accept PI-310127
tacir quote reject PI-310127
tacir quote expire                           # closes every sent quote whose valid-until date has passed
```

A quote cannot be accepted after its valid-until date. Revise it first: prices move.

Dates are recorded as today unless you pass `--date 2027-01-31`.

## 5. Stock, including goods on the water

A lot is one batch of goods. It is `ordered`, then `in_transit`, then `in_stock`.

```sh
tacir stock add --sku SS304-2B-1.5 --quantity 100                                   # ordered from the mill
tacir stock move L-0001 in_transit --eta 2027-02-15                                 # it sailed
tacir stock move L-0001 in_transit --eta 2027-02-22                                 # the ship is late
tacir stock move L-0001 in_stock --quantity 99.84 --location "Example Warehouse"    # arrived and weighed
tacir stock status
```

Promise goods to a quote:

```sh
tacir stock reserve --sku SS304-2B-1.5 --quantity 30 --ref PI-310127
tacir stock release PI-310127       # the deal fell through
```

A reservation takes from the warehouse first, then from the ship with the nearest ETA, and tells you
which, so you can give the customer a real date. If there is not enough, nothing is reserved.
Lots that are only `ordered` are not promised unless you add `--allow-ordered yes`.

## 6. Shipping documents

```sh
tacir invoice my-quote.json -o invoice.html
tacir packing-list my-packing.json -o packing-list.html
tacir proforma my-quote.json --lang tr -o proforma.tr.html
```

Open the HTML file in any browser and choose Print > Save as PDF. The page is plain HTML with no
scripts and no remote files, so it looks the same on every machine and can be emailed as is.

## 7. Two small helpers

```sh
tacir incoterm "CIF Example Port"                    # what the seller has to arrange under this rule
tacir convert 63677.75 USD EUR examples/rates.json   # conversion with a rate sheet you supply
```

## Next

- [Data formats](data-formats.md) explains every field of the files.
- [Reference](reference.md) lists every function if you want to build on tacir-erp from code.
