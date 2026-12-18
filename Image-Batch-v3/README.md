# Image Batch
## Quick start

Install Node.js 24. Extract the entire ZIP into a writable folder. On Windows, double-click `START.cmd`. On any platform run `node dev.mjs` from this folder and open http://127.0.0.1:4173 in a browser. No npm dependencies are required. Keep the terminal open and press Ctrl+C when finished.

The application code in `src/` is from Image Batch v3, revision `13ed672`. The local launcher binds to the loopback address. The private deploy ID has been removed. Configure your own project ID in `.openai/hosting.json` before deploying to a compatible host. The included build script uses Bash. Local development requires only Node.

Run `node scripts/test.mjs` for offline tests. The server reassembles the app at startup. Restart it after editing source files. An example list is included in `example.json`.

## Source guide

- `src/index.html`, `src/ui.css` and `src/controls.js` define the picker and filters.
- `src/connection.js`, `src/catalog.js` and `src/open-images.js` handle live searches, cached results and fallback providers.
- `src/server.js` handles backend requests. `src/shared.js` parses input and normalizes results.
- `src/restore.js` processes previews. `src/output.js` and `src/base.js` handle export and ZIP creation.
- `scripts/assemble.mjs` builds the runnable worker from these source files.

## Search

Paste an array of terms, one term per line, or an object like this.
```json
{"filters":{"limit":6},"images":["Mountains",{"query":"Cats","filters":{"types":["illustration"],"orientation":["horizontal"],"ai":"exclude"}}]}
```
Use 1–50 terms. Individual filter overrides take precedence. Search closes the sidebar. Picks are deduplicated by ID and kept across searches until cleared or the tab reloads. Open the corner preview to inspect a reconstructed file. Download ZIP adds images.json with dimensions, source IDs, methods and failures. Keep each archive below 450 MB.

Search terms and filter choices go to Adobe's public catalog. Availability and advanced ranking depend on the region, current page markup and metadata. Save a results page as HTML to import it if live results are unavailable. The app reads only the page's image-detail-json block. The embedded example thumbnails come from Adobe Stock. Every preview remains subject to the provider's terms.

Public previews use a matching small image as a guide for reconstructing repeating overlay regions. The server processes decoded pixels, with an in-browser fallback. The layout assumes a standard uncropped Adobe preview. Fine detail can soften, some text may remain, and the output is limited to preview dimensions. Vectors from previews are rasterized. The app asks before including smaller fallbacks. For native quality attach licensed originals with the numeric asset ID in the filename. Attached originals stay in the tab and are packaged unmodified. Dropping an unrenamed 1000_F_ proof requests its matching public thumbnail and processes the file locally. The app never buys or licenses assets.

Only export files you have permission to use. Data and selections are held in memory. No account tokens are bundled.

## Live search in v2
The private hosted page opens with a dated snapshot from src/saved.json. This catalog is owner-specific. Remove its contents before sharing the project. It includes the owner's current search list plus a corrected spelling as a separate group. Live searches never fall back to demo data. Only exact matching searches with locally checkable filters can use a snapshot after a network error. The current tab caches at most 50 additional searches in memory. Saved entries are always labeled. The example button shows a separate, explicitly labeled demo.

The Live search control can pair with the v2 Windows web app on 127.0.0.1 port 49447. The browser may request local network permission. Only the private site's origin and the local app are accepted by that server. The host receives no Adobe API key in this mode. Alternatively, an approved Adobe Stock client ID can be held in tab memory for REST searches. No client secret is used. The REST API has fewer filter options than the Adobe site. Unsupported filter combinations are reported in the UI. Users can also import their own search pages into individual groups if Adobe is unavailable.

## Web search v3
Each term requests Adobe independently. A denial cannot disable later searches. When the checkbox is on and an unsaved search cannot reach Adobe, the search term goes to Openverse and, if needed, Wikimedia Commons. Both are marked by name. The app can retry these public APIs directly in the browser if the hosted server cannot reach them. Turn the checkbox off for Adobe-only batches. Adobe-specific filters, API credentials and the Windows connection keep the search on Adobe. The ZIP includes source and license information for open images. Verify usage terms on each source page.
