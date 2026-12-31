# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two equally weighted audiences:

- People dreaming up a custom mirror-tiled disco piece who want to explain their idea and get a response.
- Shoppers looking for a ready-made spinning dreidel or disco shape who want to buy through Etsy.

## Product Purpose

Mazel Top makes handcrafted, mirror-tiled disco shapes — spinning dreidels and custom pieces. The
public site shows the work, sends ready buyers to Etsy, invites custom-piece requests, and collects
notification signups for the 2027 batch.

The site's most reliable conversion goal is a **2027 batch notification signup**. Custom-piece
inquiries and Etsy purchases remain equally available paths and must not be obscured.

## Positioning

Custom mirror-tiled disco sculptures, made by hand — from spinning dreidels to a shape the customer
imagines. Custom work and the direct maker relationship are the distinction; ready-made pieces are
sold through Etsy.

## Operating Context

- Public site: <https://mazeltop.party>, a single-page static marketing site.
- Source: `rickycatto2/mazeltop-party`; GitHub Pages publishes `public/` after pushes to `main`.
- Etsy is the shopping and checkout surface. Product prices and availability are intentionally left
  to Etsy rather than copied into the page.
- Custom-piece inquiries post to FormBee at `https://forms.pixelwood.co/formbee/mazeltop`, with a
  `mailto:` fallback at `hello@mazeltop.party`.
- The 2027 batch notification form uses EmailOctopus. Its copy promises one notification when the
  2027 batch is available and no ongoing newsletter.
- The footer links to the Etsy store, Facebook, and Instagram.

## Capabilities and Constraints

- Static HTML, CSS, and vanilla JavaScript with no framework or build step; the site should remain
  lightweight and deploy from GitHub Pages.
- Homepage order: hero, “Two ways to disco.” (The Hanging Dreidel and The Tabletop Dreidel), 2027
  batch signup, custom-piece inquiry, and the public sales map.
- The hero pairs a muted looping clip of the hanging dreidel with the primary custom-project
  action and a secondary Etsy link. Motion pauses off-screen and for reduced-motion visitors.
- The inquiry form depends on the home-server FormBee endpoint; without it, visitors are directed to
  email `hello@mazeltop.party`.
- The public sales map combines Etsy shipped-order counts with offline sales entered in the local
  Server Guide. Only aggregated city-level counts are published; notes, dates, buyer names, street
  addresses, and raw order data are excluded.
- `public/sales-map.json` is a build-time export from the Guide and is refreshed by
  `node scripts/export-sales-map.mjs`; it is not live data.
- The page avoids obsolete Caddy/tunnel deployment files; those remain only as local history.

## Brand Commitments

- Keep the **Mazel Top** name, round logo, product photography, and handmade mirror-tiled disco
  identity.
- The established voice is playful, concise, and literal about the product: “Disco in any shape.”,
  “Shop the dreidels.”, “What shape are you imagining?”
- Do not invent testimonials, customer logos, sales claims, certifications, or reviews. Use only the
  real shop content and aggregate sales data already on hand.

## Evidence on Hand

- `public/index.html` — live copy, Etsy links, inquiry form, batch signup, and sales-map mounting.
- `public/mazel-top.png` (logo master), `public/mazel-top-logo.webp`, the two product photos, and
  the hero clip/poster, plus the approved `public/social-preview.jpg` link-preview artwork.
- `public/sales-map.json`, `public/sales-map.js` — aggregate public sales-map data and renderer.
- Real Etsy shop and product links in the page; no testimonials, press mentions, or externally
  verified review counts are currently supplied.

## Product Principles

1. Make the handmade mirror-tiled pieces and the range of possible shapes immediately tangible.
2. Make the 2027 batch notification the clearest conversion without hiding Etsy shopping or custom
   inquiries.
3. Keep commerce facts with Etsy; do not duplicate prices or stock as if they were stable.
4. Stay fast, static, and easy to edit.
5. Show only aggregate, privacy-preserving sales context when public proof is needed.
