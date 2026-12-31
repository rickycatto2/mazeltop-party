# Mazel Top

Static marketing site for [mazeltop.party](https://mazeltop.party) — a small static `public/`
folder with the homepage, product photos, the hero video and poster, and the local sales-map
data/script. No build step, no framework.

Served by GitHub Pages from `public/` (see `.github/workflows/pages.yml`). It used to be
served by Caddy on the home server behind a Cloudflare tunnel; `DEPLOY.md` and
`docker-compose.yml` in this folder are the old server setup, kept locally and not published.

## The inquiry form

`#email-form` posts to FormBee at
`https://forms.pixelwood.co/formbee/mazeltop`, which emails `hello@mazeltop.party`
(Cloudflare Email Routing forwards that to the shop inbox). The endpoint lives on the home
server; the site does not. Without JavaScript the form degrades to the `mailto:` fallback.

## Homepage media

The hero is a muted, looping square video (`public/hero-dreidel-spin.mp4`) with
`public/hero-dreidel-poster.jpg` as its poster. It was made from the shop’s portrait HDR
`IMG_9127 (1).MOV` clip: cropped to a 1080×1080 square around the full hanging dreidel, converted
from HLG HDR to standard web color, scaled to 600×600, stripped of audio, and encoded as H.264
(CRF 26) — about 2 MB instead of the original 14.8 MB. Autoplay is paused off-screen and for
visitors with reduced-motion enabled. `mazel-top.png` remains the original logo master;
`mazel-top-logo.webp` is the transparent 256px header copy. `favicon.ico`, `favicon-32.png`, and
`favicon-192.png` are transparent browser icons made from the same logo master with the white
backdrop removed.

## Link previews

`public/social-preview.jpg` is the 1200×920 artwork used for link unfurls, including iMessage. It
is cropped from the approved blue-and-pink “Mazel Top” preview mockup, with only the artwork area
kept and its screenshot-rounded corners repaired. The head in `public/index.html` supplies the
matching title (“Mazel Top | Custom Disco Sculptures”), description, canonical URL, and absolute
Open Graph/Twitter image metadata. iMessage caches previews per URL; an already-delivered message
doesn’t update retroactively, and a fresh test may need a new query string or a little time before
the new artwork is fetched.

## Sales map

The bottom of the page (`#sales-map`) is a public, privacy-preserving map of where pieces have
shipped and sold. It combines the Etsy shipped-order snapshot with the offline sales entered on
the local Server Guide. Only aggregate city-level counts are published — no buyer names, street
addresses, notes, order IDs, or receipt details.

- `public/sales-map.json` is the published aggregate data + bundled world geometry.
- `public/sales-map.js` draws the SVG map, fits the view to the current sales, and handles
  hover/tap details, zoom, pan, and the “See all places” list. Markers are channel-coded dreidel
  icons (yellow = Etsy, cream = in person, two-tone = both) sized by total sales. No third-party map
  tiles are loaded.
- `scripts/export-sales-map.mjs` rebuilds the JSON from the local Guide data. Run it after a new
  Etsy sync or after adding offline sales, then commit/push the refreshed JSON to deploy:
  `node scripts/export-sales-map.mjs`
- The default path for the Guide is `D:\Projects\Guide`; set `MAZELTOP_GUIDE_ROOT` to override it.
- Tests: `node --test tests/sales-map.test.mjs`.

## Deploying

Push to `main`. The workflow publishes `public/` to Pages and the custom domain
`mazeltop.party` (CNAME file in `public/`). DNS is a CNAME to `rickycatto2.github.io`,
unproxied so GitHub can renew its certificate.
