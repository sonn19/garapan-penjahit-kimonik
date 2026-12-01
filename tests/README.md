Run the integration checks:

```sh
npm ci
npx playwright install chromium
npm test
```

The tests start a local server automatically. Optional settings:

- `KIMONIK_TEST_URL`: use an existing local server.
- `KIMONIK_TEST_CHROMIUM`: path to an installed Chromium executable.
- `KIMONIK_TEST_SDK`: local copy of the Supabase UMD SDK.
- `KIMONIK_TEST_SCREENSHOTS`: directory for desktop/mobile test screenshots.

All backend requests are intercepted. Fixture accounts cover owner, admin and
penjahit. No production credentials, transactions or database writes are used.
The actual Supabase SDK, Excel reader and barcode renderer run in the browser.

Coverage includes a single document and SDK client, lazy module loading, retained
forms and file selections, history, role restrictions/revalidation, mobile menu,
CSV export, order notes/status/payment/shipping payloads, label popup/barcode,
versioned HPP, expenses, sewing assignments and weekly sewing payment payloads.
Real email delivery, database triggers/RLS and physical label printing still need
validation with an authorized staging backend and printer.
