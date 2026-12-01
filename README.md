# Kimonik

The team application is `admin.html`. The customer storefront remains `index.html`.

## Application structure

- `kimonik-app.js`: one shared Supabase client, login/session, role checks,
  hash routing and module lifecycle.
- `app/modules/`: feature controllers, views and styles loaded by dynamic import
  only when first opened. Modules render native DOM in scoped Shadow Roots in
  the same document; they do not load HTML pages or create iframes.
- `app/module-runtime.js`: scoped DOM/events, shared libraries, and cleanup.
- `kimonik-app.css` and `app/theme.js`: application layout and shared styling.
- Old admin HTML URLs are small compatibility redirects only.

The database schema, RLS, triggers and RPC/Edge Function contracts are unchanged.
Forms and file selections survive menu changes. Successful writes invalidate
other cached views; clean views reload on their next visit, while views with
inputs retain them and show a refresh notice. Logout/role changes dispose views
and their timers/listeners. Browser refresh still discards unsaved inputs.

The migration retains existing feature behavior. Owner sewing lists now render
with admin controls, account reset no longer also triggers the username prompt,
and labels render before the barcode library finishes loading.

## Development

Serve the repository with any static HTTP server, for example:

```sh
python -m http.server 8765
```

Open `http://localhost:8765/admin.html`. No production build or Node runtime is
needed for hosting. GitHub Pages serves the HTML, CSS and ES modules directly.

See `tests/README.md` for the isolated integration checks.

`scripts/migrate-admin.cjs` records the one-time extraction from the previous
release for provenance. Do not rerun it over edited modules: it regenerates their
initial contents from that historical commit. Future edits belong in `app/`.
