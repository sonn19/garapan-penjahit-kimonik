Run the app-shell integration checks with Node.js and Playwright:

```sh
npm install --no-save playwright
npx playwright install chromium
node --test tests/app-shell.test.cjs
```

The tests start a local server automatically. `KIMONIK_TEST_URL` can point to a different local test server. Set
`KIMONIK_TEST_CHROMIUM` to use an installed Chromium executable and
`KIMONIK_TEST_SDK` to use a local copy of the Supabase UMD SDK.

Backend calls are intercepted. The checks use fixture identities for owner,
admin, and penjahit; no real account credentials or production data are used.
They cover module navigation, links inside modules, retained form inputs,
legacy links, browser history, role restrictions, mobile navigation, and logout.
Unchanged XLSX/JsBarcode libraries and transaction mutations require separate
end-to-end validation with authorized test data.

The shell retains the existing feature documents in same-origin frames, loaded
on demand and kept alive while navigating. This preserves each module's globals,
forms, file inputs, exports and print popups without rewriting business logic.
Only the outer app changes menu history. The original Supabase checks and RLS
remain authoritative. Per-module refresh is explicit and warns before discarding
its inputs. Reloading the whole browser still discards unsaved inputs.
