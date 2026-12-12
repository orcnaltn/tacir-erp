# Contributing to tacir-erp

Thank you for looking. The project is young, so a small contribution changes a lot.

## The most useful thing you can send

**A description of your trading day.** If you quote, buy, ship or count stock for a living and something
here does not match how you do it, open an issue with the "How we work" template. No code needed.

## Ways to help

- **Report a wrong result.** A price, total, weight or availability that is off is the most serious kind of bug here.
- **Translate document labels.** Add one object to [`src/i18n.js`](src/i18n.js). The tests check that it has every key.
- **Share a surcharge table from your industry**, with made-up numbers, for `examples/`.
- **Pick something from the [roadmap](docs/roadmap.md).** Open an issue first so we can agree on the shape.
- **Improve the docs.** If a step confused you, it will confuse the next person.

## Setup

```sh
git clone https://github.com/orcnaltn/tacir-erp
cd tacir-erp
npm test
```

Node.js 18 or newer. There is nothing to install.

## Rules for code

These keep the project small and trustworthy. Pull requests are reviewed against them.

1. **No dependencies.** Not for the core, not for tests. If you believe one is truly needed, open an issue first.
2. **The core stays pure.** Functions in `src/` (except `store.js`) do not read files, the clock, the network
   or the environment. Dates and data come in as arguments.
3. **Do not change the input.** Return a new book, list or ledger.
4. **Never guess.** If something is missing or ambiguous, throw `TacirError(code, message)`.
   The message is one plain sentence a trader can act on.
5. **Money in whole cents, quantities in thousandths.** Do not add floating point numbers directly.
6. **Test the refusals.** Every new error code needs a test that triggers it. Run `npm test` before you push.
7. **Escape everything that reaches a document.** Use `escapeHtml`.
8. **Keep it readable.** Plain names, short functions, a comment where the *reason* is not obvious.

## Rules for data

**Never put real business data in this repository**, not in examples, tests, issues or screenshots:
no real customer or supplier names, prices, margins, bank details or documents. Use obviously made-up
values (`Example Metals Ltd.`, `Sample Fabrication Co.`, round numbers).

## Pull requests

- One topic per pull request.
- Say what changed and why, and how you checked it.
- Add a line to `CHANGELOG.md` under "Unreleased".
- Update `docs/reference.md` if you added or changed a function or an error code.

## Commit messages

One short line in the imperative ("Add landed cost per lot"), a blank line, then details if needed.

## Licence

By contributing you agree that your contribution is released under the [MIT licence](LICENSE).
