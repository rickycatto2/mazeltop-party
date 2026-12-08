# Mazel Top

Static marketing site for [mazeltop.party](https://mazeltop.party) — the whole site is
`public/index.html` plus three images. No build step, no framework.

Served by GitHub Pages from `public/` (see `.github/workflows/pages.yml`). It used to be
served by Caddy on the home server behind a Cloudflare tunnel; `DEPLOY.md` and
`docker-compose.yml` in this folder are the old server setup, kept locally and not published.

## The inquiry form

`#email-form` posts to FormBee at
`https://forms.pixelwood.co/formbee/mazeltop`, which emails `hello@mazeltop.party`
(Cloudflare Email Routing forwards that to the shop inbox). The endpoint lives on the home
server; the site does not. Without JavaScript the form degrades to the `mailto:` fallback.

## Deploying

Push to `main`. The workflow publishes `public/` to Pages and the custom domain
`mazeltop.party` (CNAME file in `public/`). DNS is a CNAME to `rickycatto2.github.io`,
unproxied so GitHub can renew its certificate.