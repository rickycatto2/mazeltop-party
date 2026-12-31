import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const data = JSON.parse(fs.readFileSync(path.join(publicDir, 'sales-map.json'), 'utf8'));
const html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
const mapScript = fs.readFileSync(path.join(publicDir, 'sales-map.js'), 'utf8');

test('public sales-map data reconciles totals and uses aggregate-only fields', () => {
  assert.equal(data.version, 1);
  assert.ok(Array.isArray(data.groups) && data.groups.length > 0);
  assert.equal(data.groups.length, data.summary.destinationCount);
  assert.equal(
    data.groups.reduce((sum, group) => sum + group.etsyCount, 0),
    data.summary.etsyShipped
  );
  assert.equal(
    data.groups.reduce((sum, group) => sum + group.offlineCount, 0),
    data.summary.offlineSales
  );
  assert.equal(
    data.groups.reduce((sum, group) => sum + group.totalCount, 0),
    data.summary.mappedSales
  );
  assert.equal(data.summary.totalSales, data.summary.mappedSales + data.summary.unmappedSales);
  for (const group of data.groups) {
    assert.equal(group.totalCount, group.etsyCount + group.offlineCount);
    assert.deepEqual(Object.keys(group).sort(), [
      'approximate',
      'etsyCount',
      'id',
      'label',
      'lat',
      'lon',
      'offlineCount',
      'precision',
      'shortLabel',
      'totalCount'
    ]);
  }
  assert.equal('firstSale' in data.groups[0], false);
  assert.equal('note' in data.groups[0], false);
});

test('public page embeds the map with local assets and accessible controls', () => {
  assert.match(html, /<section class="landed" id="sales-map"/);
  assert.match(html, /Where the disco has landed\./);
  assert.match(html, /<script src="sales-map\.js" defer><\/script>/);
  assert.match(html, /data-sales-map-action="in"/);
  assert.match(html, /data-sales-map-action="fit"/);
  assert.match(html, /data-sales-map-action="world"/);
  assert.match(html, /id="sales-map-tooltip"/);
  assert.match(html, /<noscript><p class="landed-noscript">/);
  assert.match(html, /data-sales-map-list/);
});

test('homepage hero uses the compressed local loop and the new two-ways layout', () => {
  assert.match(html, /id="hero-video" src="hero-dreidel-spin\.mp4" autoplay muted loop playsinline/);
  assert.match(html, /poster="hero-dreidel-poster\.jpg"/);
  assert.match(html, /Two ways to disco\./);
  assert.match(html, /The Hanging Dreidel/);
  assert.match(html, /The Tabletop Dreidel/);
  assert.match(html, /id="menu-toggle"[^>]*aria-controls="site-menu"/);
  assert.match(html, /id="site-menu"[^>]*hidden/);
  for (const asset of ['hero-dreidel-spin.mp4', 'hero-dreidel-poster.jpg', 'mazel-top-logo.webp']) {
    const stat = fs.statSync(path.join(publicDir, asset));
    assert.ok(stat.size > 1000, `${asset} should be a real asset`);
  }
  assert.ok(fs.statSync(path.join(publicDir, 'hero-dreidel-spin.mp4')).size < 3_000_000);
});

test('map renderer draws channel-coded dreidel markers instead of old shapes', () => {
  assert.match(mapScript, /DREIDEL_SHAPE/);
  assert.match(mapScript, /sales-map-dreidel/);
  assert.match(mapScript, /dreidel-both-fill/);
  assert.equal(mapScript.includes('sales-map-circle'), false);
  assert.equal(mapScript.includes('sales-map-diamond'), false);
});

test('public sales-map payload includes the geometry needed to draw locally', () => {
  assert.ok(data.world.sphere.length > 100);
  assert.ok(data.world.graticule.length > 100);
  assert.ok(data.world.countries.length > 100000);
  assert.ok(Number.isFinite(data.world.projection.scale));
  assert.ok(Number.isFinite(data.world.projection.translateX));
  assert.ok(Number.isFinite(data.world.projection.translateY));
  assert.deepEqual(data.world.viewBox, [0, 0, 1000, 580]);
});

test('link previews use the approved artwork and transparent browser icons', () => {
  assert.match(html, /<title>Mazel Top \| Custom Disco Sculptures<\/title>/);
  assert.match(html, /<meta property="og:title" content="Mazel Top \| Custom Disco Sculptures">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/mazeltop\.party\/social-preview\.jpg">/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="920">/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(html, /<link rel="icon" href="favicon\.ico" sizes="any">/);
  assert.match(html, /<link rel="icon" href="favicon-32\.png" type="image\/png" sizes="32x32">/);
  for (const asset of ['social-preview.jpg', 'favicon.ico', 'favicon-32.png', 'favicon-192.png']) {
    assert.ok(fs.statSync(path.join(publicDir, asset)).size > 1000, `${asset} should exist`);
  }
  const faviconPng = fs.readFileSync(path.join(publicDir, 'favicon-32.png'));
  assert.equal(faviconPng.readUInt32BE(0), 0x89504e47, '32px favicon should be a PNG');
  assert.equal(faviconPng.readUInt8(25), 6, '32px favicon should be truecolor with alpha');
  const preview = fs.readFileSync(path.join(publicDir, 'social-preview.jpg'));
  assert.equal(preview.readUInt16BE(0), 0xffd8, 'social preview should be a JPEG');
});
