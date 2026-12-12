# Why I built this

*A note from the maintainer.*

I am a trader, not a career software engineer. I run a small metals trading company: stainless steel,
aluminium and whatever else a customer asks me to source. I buy in one country and sell in another.
tacir-erp exists because of how that work actually goes, so here it is first-hand.

## What my day looks like

A customer asks for a price. To answer, I need today's base price, the right row of the supplier's
surcharge sheet for that grade, surface, thickness and width, the freight, and my margin. Then the answer
has to become a proforma with a number, a validity date, delivery terms and bank details. Then I have to
remember that I sent it, at what price, and until when it holds. If the customer says yes, the goods I
promised have to really exist, in a warehouse or on a ship, and not already be promised to someone else.
At the end there is a commercial invoice and a packing list, and they must agree with the proforma to the
kilo and to the cent.

None of that is complicated. All of it is easy to get wrong when it lives in spreadsheets, document
templates and chat messages, and every mistake is paid for in money or in trust.

## What I did about it

General ERPs are built for factories and shops. The ones made for trading are closed, and priced and
sized for companies far bigger than mine.

So in October 2026 I started building my own system for my own company, around my own workflow: pricing from the surcharge
table, proformas that number themselves, and the rest of the deal after that. That in-house system is
private and stays private, because it holds my company's commercial data.

**tacir-erp is the open version of what that work taught me**, opened up in December 2026. It is written fresh, with made-up sample
data, and it carries the rules I learned the hard way at the desk:

- A price must never be a guess. If the table does not list it, the answer is an error.
- Show every line of the sum, because the customer will ask.
- A quote number is forever. An edit is a revision, not a new story.
- A quote that has run out cannot be accepted as if nothing happened. Prices move.
- Goods on the water are stock too, with a date attached.
- Nothing gets promised twice.
- The papers come from the same data, so they can only agree.

## What it has done so far

The in-house system has earned its place at my desk. I use it for stock control, for calculating prices
and for printing proformas, then for the packing list and the commercial invoice, and for keeping track
of the documents of each deal. A full order cycle, from the first price to the last shipping paper, has
been completed on it three times: three real orders, taken and carried through while working with it.
We are a two-person trading company. Both of us run our orders on this system, and I am the one who
builds it. My partner at the desk uses it every bit as much as I do, and is happy with it.

To be exact about where things stand: that track record belongs to the in-house system, not to the code
in this repository. tacir-erp is the open version, written fresh, and it is not yet the system that runs
my company day to day. It grows out of that system and that workflow, one module at a time, and my aim
is for the open project to become the one I use myself. I would rather say that plainly than have anyone
assume more.

## Why open source

Because I am not the only one. There are a great many small trading companies doing exactly what I do
with exactly the same toolkit, and none of us has a software department. If the rules of a trader's desk
are written once, tested and free, every one of us starts from a better place than a blank spreadsheet.

I also want other traders to tell me where I am wrong. My desk is metals. Yours may be paper, chemicals
or machine parts, and you will quote and ship differently. That is what the "How we work" issue template
is for.

## How it gets built

I build with AI coding tools, and I review every rule against how the trade really works. That is also
why the project is strict about tests and about refusing to guess: I want every behaviour written down
and checked, not taken on faith, mine included.

If you trade for a living, try the [two-minute tour](../README.md#a-trading-day-in-two-minutes)
and tell me what does not match your day.
