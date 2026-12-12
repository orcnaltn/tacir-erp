# Architecture

tacir-erp is small on purpose. The whole core is a few hundred lines per module and has no dependencies,
so a trader's developer, or a careful trader, can read all of it before trusting it with a quote.

## Layers

```
bin/cli.js          the command line: reads flags and files, prints tables
   │
src/store.js        the only module that touches the disk (JSON files in one folder)
   │
src/*.js            the core: pure functions on plain objects
                    pricing · proforma · packing · quotes · parties · stock · currency · incoterms · i18n
```

- **The core is pure.** No function in the core reads a file, the clock, the network or an environment variable.
  A date is always an argument. Given the same input, a function gives the same output, on any machine, forever.
  That is what makes the tests short and the behaviour explainable.
- **State is a plain object you pass in and get back.** `createQuote(book, ...)` returns a new `book`.
  The old one is untouched, so "undo" is keeping the old value, and two steps can be checked before anything is saved.
- **The edges are thin.** The command line and the store are the only places where files and today's date exist.
  The web screen (`src/web/`) is a third edge on the same functions, not a rewrite: every button calls the function
  the command line calls. Pages are plain HTML forms with no scripts, served on this computer only (127.0.0.1).

## Decisions and their reasons

**Never guess.** A lookup that fails throws an error with a `code`. There are no defaults that invent a price,
a rate or a customer. In trade, a plausible wrong number is the most expensive bug there is.

**Whole cents and thousandths.** JavaScript numbers are floating point: `0.1 + 0.2` is not `0.3`.
Money is rounded to integer cents before it is added; quantities are integer thousandths inside the stock ledger.
Results are converted back only at the end.

**Numbers are identities.** A proforma number is assigned once and never reused, including after edits.
An edit creates a revision and keeps the old one. A customer holding revision 1 can always be answered.

**All-or-nothing reservations.** `reserve` either takes the full quantity or changes nothing.
There is no state in which half an order is promised.

**JSON files, not a database.** A 5-person trading company has thousands of records, not millions.
Readable files are easier to back up, inspect, version and migrate than any database, and they let a
user leave. If scale ever demands it, `store.js` is the single place to swap.

**HTML documents, printed by the browser.** A self-contained HTML page with print CSS gives an exact A4 PDF
from any browser with zero dependencies, and the same file can be emailed or archived.

**CommonJS, Node 18+, no build step.** Clone and run. Nothing to compile, nothing to install.

## Adding a module

1. One file in `src/`, exporting pure functions. Take state in, return new state.
2. Throw `TacirError(code, message)` for every refusal. Messages are for people; codes are for programs.
3. Tests in `test/<module>.test.js` using `node:test`. Test the refusals, not only the happy path.
4. Export it from `src/index.js`, add commands to `bin/cli.js` if it needs them.
5. Document it in `docs/reference.md` and add a line to `CHANGELOG.md`.

## What is deliberately not here

- No accounting ledger. tacir-erp will track what is owed and paid on a deal (planned for 0.5), and will
  export to accounting software rather than replace it.
- No tax engine. Tax rules differ by country and change often.
- No user accounts yet. Today it is one company, one data folder.
