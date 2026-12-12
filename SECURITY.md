# Security

tacir-erp runs on your own machine, makes no network requests and has no dependencies.
The places where a security problem could still live:

- **Documents.** Text from quotes and packing lists is escaped before it is placed in HTML.
  A way to get unescaped markup or script into a rendered document is a vulnerability.
- **Storage.** `src/store.js` only reads and writes `<name>.json` inside the data folder you chose.
  A way to make it read or write elsewhere is a vulnerability.
- **Wrong money.** A way to make a total, price or conversion come out wrong without an error
  is treated with the same seriousness as a security bug.

## Reporting

Please report privately first, using **Security > Report a vulnerability** on the GitHub repository page.
If that option is not available to you, open an issue that says only "security report, please contact me"
without the details.

You will get an answer as soon as the maintainer can give one; this is a one-maintainer project,
so please allow a few days.

## Your data

Your data folder contains your prices and your customers. Treat it like your accounting files:
keep it out of public repositories and include it in your backups.

## Supported versions

Only the latest release is maintained.
