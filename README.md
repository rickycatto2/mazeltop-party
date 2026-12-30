# Mazel Top

Static marketing site for [mazeltop.party](https://mazeltop.party) — the whole site is a small
static `public/` folder: `index.html`, three images, and the local sales-map data/script. No build
step, no framework.

Served by GitHub Pages from `public/` (see `.github/workflows/pages.yml`). It used to be
served by Caddy on the home server behind a Cloudflare tunnel; `DEPLOY.md` and
`docker-compose.yml` in this folder are the old server setup, kept locally and not published.

## The inquiry form

`#email-form` posts to FormBee at
`https://forms.pixelwood.co/formbee/mazeltop`, which emails `hello@mazeltop.party`
(Cloudflare Email Routing forwards that to the shop inbox). The endpoint lives on the home
server; the site does not. Without JavaScript the form degrades to the `mailto:` fallback.

## Sales map

The bottom of the page (`#sales-map`) is a public, privacy-preserving map of where pieces have
shipped and sold. It combines the Etsy shipped-order snapshot with the offline sales entered on
the local Server Guide. Only aggregate city-level counts are published — no buyer names, street
addresses, notes, order IDs, or receipt details.

- `public/sales-map.json` is the published aggregate data + bundled world geometry.
- `public/sales-map.js` draws the SVG map, fits the view to the current sales, and handles
  hover/tap details, zoom, pan, and the “See all places” list. No third-party map tiles are loaded.
- `scripts/export-sales-map.mjs` rebuilds the JSON from the local Guide data. Run it after a new
  Etsy sync or after adding offline sales, then commit/push the refreshed JSON to deploy:
  `node scripts/export-sales-map.mjs`
- The default path for the Guide is `D:\Projects\Guide`; set `MAZELTOP_GUIDE_ROOT` to override it.
- Tests: `node --test tests/sales-map.test.mjs`.

## Deploying

Push to `main`. The workflow publishes `public/` to Pages and the custom domain
`mazeltop.party` (CNAME file in `public/`). DNS is a CNAME to `rickycatto2.github.io`,
unproxied so GitHub can renew its certificate.