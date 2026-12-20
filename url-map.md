# URL map (Phase 0)

The site has never been deployed, so there are no live URLs or redirects.

| Old URL | Status | Planned |
|---|---|---|
| `/` (`/index.html`) | 200, the only route | Keep: becomes the intro page linking to both visualizers |
| (JS tab, client state) | no URL | New: `/browser/` |
| (Node.js tab, client state) | no URL | New: `/node/` |
| `/engine.js`, `/examples.js` | 200, assets loaded by index.html | Replaced by bundled assets; no redirect needed (never public) |
| `/test.js` | dev file | Excluded from the build |
| `/robots.txt`, `/sitemap.xml`, `/favicon.ico`, `/404` | 404 | Create |

No old non-English slugs exist, so no slug redirects are needed.
