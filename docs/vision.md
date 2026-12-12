# Vision

## Who this is for

A trading company of one to twenty people. It buys from mills, factories or wholesalers in one country
and sells to manufacturers, distributors or projects in another. It owns little or no production.
Its assets are relationships, timing and getting the numbers right.

There are a great many companies like this, and most of them run on the same toolkit:
a spreadsheet for prices, a word-processor template for proformas, a chat app for everything else,
and one person's memory for what is on which ship.

## What goes wrong

- A quote is built from yesterday's base price, or with a surcharge read from the wrong row.
- A proforma is typed by copying the last one, and the old customer's bank terms stay in.
- Nobody can say which quotes are still open, or which price the customer is actually holding.
- The same goods are promised to two buyers, because "available" lived in someone's head.
- The proforma, the invoice and the packing list disagree by a few kilos or a few dollars,
  and the bank or the customs office notices.

None of these are exotic. They are the ordinary, daily cost of running a trade on tools that
do not know what a trade is.

## What tacir-erp should be

**The system a small trader would have built for themselves if they had a software team.**

- It speaks the trader's language: base price, surcharge, Incoterm, validity, lot, ETA, tolerance.
- It follows one deal from the first price to the last document, so the numbers can only agree.
- It refuses instead of guessing.
- It is free and open, so a company can check what it does with their prices, adapt it to their product,
  and never be locked out of their own records.
- It stays small enough that one developer can understand all of it.

## Where it is going

The order follows the deal itself:

1. **Quote**: pricing, proforma, quote history. *(working)*
2. **Promise**: customers, suppliers, stock and goods in transit, reservations. *(working)*
3. **Order**: sales orders from accepted quotes, purchase orders, landed cost.
4. **Ship**: shipments, containers, bills of lading, the full document set.
5. **Collect**: advances, balances, what is due and overdue.
6. **See**: a simple local web screen for the people who will never open a terminal. Its first version exists since 0.3.

Each stage is useful by itself. A company can adopt stage 1 on a Monday and still be on its spreadsheets
for everything else.

## What it will not become

- Not a general ERP with manufacturing, payroll and HR.
- Not a hosted service you must pay for to reach your own data.
- Not a black box. If a number cannot be explained line by line, it is a bug.

## How it is built

In the open, in small steps, each one tested. The project is at the beginning: one maintainer,
a working core, and a clear path. Traders who describe how their day really works will shape it more than any plan.
