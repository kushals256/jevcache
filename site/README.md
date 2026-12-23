# morrowcache.vercel.app

The product site for [MorrowCache](../README.md). React and Vite, prerendered to plain HTML, with one hand-written
stylesheet and no UI libraries.

```bash
npm install
npm run dev      # http://localhost:5173
npm run lint
npm run build    # writes dist/, with every page as finished HTML
```

## Where things are

| Path | What it holds |
| --- | --- |
| `src/pages/` | One file per page. `src/pages.ts` maps addresses to files |
| `src/content/` | Questions, comparisons, links and the setup prompt, as plain data |
| `src/seo/routes.ts` | Title, description and date of every page |
| `src/world/` | Everything drawn in pixels. The flight on the home page (`path`, `shader`, `renderer`, `flight`), the picture above the four checks (`board`), the color that fills buttons (`flood`) and the game on the 404 page |
| `src/site.css` | All styling |
| `scripts/write-routes.mjs` | Runs in the build. Prerenders pages, adds structured data, writes the sitemap |
| `scripts/stills.mjs` | Redraws the still pictures of the scene, the link preview and the phone icon |
| `api/stats.js` | GitHub stars and npm downloads, cached on the server |

## Good to know

- **Add a page:** create it in `src/pages/`, then add it to `src/pages.ts` and `src/seo/routes.ts`. The build stops if
  one of them is missing.
- **After changing anything in `src/world/`** run `node scripts/stills.mjs`. People who prefer reduced motion, and
  browsers without WebGL 2, get those pictures instead of the live scene. It needs Chrome and Playwright.
- **Fonts:** the pages load the small `*-Latin.woff2` files, which hold only the letters and weights (400 to 700) this
  site uses. The full files beside them are the originals. For a new character, cut the small files again with
  fonttools: `fonttools varLib.instancer <full file> wght=400:700`, then `pyftsubset` with the characters you need.
- **First visit:** the build writes the styles and two main fonts into each page, and `src/world/prepare.worker.ts` builds the scene away from the
  page. Without that, Safari freezes for a moment the first time someone opens the site.
- **Numbers and claims** come from recorded runs, which the benchmark page describes. Don't add one without a run behind it.
- `src/content/agentPrompt.ts` must match the prompt in [AGENT_SETUP.md](../AGENT_SETUP.md).
- `node scripts/indexnow.mjs` tells search engines about new or changed pages after a release.
