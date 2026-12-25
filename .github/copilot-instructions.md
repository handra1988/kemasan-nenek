# Repository Instructions

- This is a plain HTML, CSS, and JavaScript PWA. Do not add a build system or framework.
- Use relative paths so the app works under a GitHub Pages repository subpath.
- Preserve `kemasan-nenek-db` in IndexedDB and the `products`, `sales`, and `meta` stores.
- Store all currency values as integer rupiah.
- Use local calendar dates (YYYY-MM-DD), never `toISOString()` for `localDate`.
- Keep transactions immutable except for cancellation with status `cancelled`.
- Do not send or store sales data outside the user's browser.
- Increment the service worker cache version on every release.
