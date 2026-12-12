# FAQ

**Is this ready to run my company on?**
The parts listed as working are tested and usable today, from the command line or the local web screen. It is an early project
with one maintainer, and the screen is new. Try it next to your current spreadsheets before relying on it,
and keep backups of the data folder.

**I do not sell steel. Is this for me?**
The example data is stainless steel coil because the project started on a metals desk. The code does not
know about steel. If your price is "a base that moves, plus extras from a sheet", the pricing module fits.
Quotes, stock, documents, currencies and Incoterms are the same for any traded goods.

**Why no database?**
A small trading company has thousands of records. Readable JSON files are simpler to back up, inspect and move.
See [architecture](architecture.md).

**Why the command line first?**
Because the rules matter more than the screen. Once pricing, numbering and reservations are right and tested,
a web screen is a thin layer on top. The first version of that screen is in 0.3: start it with `tacir demo`.

**Does it fetch exchange rates or metal prices?**
No, on purpose. The rate and the base price on a quote are business decisions. You supply them, dated,
and they stay what they were.

**Where does my data go?**
Nowhere. It stays in the folder you chose, on your machine. tacir-erp makes no network requests.

**Can I use it commercially or change it?**
Yes. The licence is MIT.

**How do I get a PDF?**
Open the HTML document in a browser, Print, Save as PDF.

**Is the Incoterms module legal advice?**
No. It is a plain-language summary to help prepare documents. The rules are published by the ICC.

**How can I help without writing code?**
Describe how your desk quotes, ships or counts stock, and where this project does not match. Translate
the document labels to your language. Share a (made-up) surcharge table from your industry.
