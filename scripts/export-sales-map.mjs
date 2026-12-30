// Build the public, aggregate-only sales map from the local Guide's data.
// Run from the repo root: node scripts/export-sales-map.mjs
// Then commit public/sales-map.json and push to deploy through GitHub Pages.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const guideRoot = process.env.MAZELTOP_GUIDE_ROOT || 'D:\\Projects\\Guide';
const guideModules = path.join(guideRoot, 'lib', 'mazeltop-shipments.mjs');
const { getShipmentOverview, loadWorldGeometry } = await import(pathToFileURL(guideModules).href);

const overview = await getShipmentOverview();
const world = await loadWorldGeometry();

// Public payload: aggregate place counts only. Manual notes, dates, and raw Etsy receipts
// never enter this file.
const payload = {
  version: 1,
  generatedAt: new Date().toISOString(),
  summary: {
    totalSales: overview.totals.totalSales,
    mappedSales: overview.totals.mappedSales,
    unmappedSales: overview.totals.unmappedSales,
    destinationCount: overview.totals.destinationCount,
    countries: overview.totals.countryCount,
    etsyShipped: overview.totals.etsyShipped,
    offlineSales: overview.totals.offlineSales
  },
  groups: overview.groups.map((group) => ({
    id: group.id,
    label: group.label,
    shortLabel: group.shortLabel,
    precision: group.precision,
    approximate: Boolean(group.approximate),
    lat: group.lat,
    lon: group.lon,
    etsyCount: group.etsyCount,
    offlineCount: group.offlineCount,
    totalCount: group.totalCount
  })),
  world: {
    viewBox: world.viewBox,
    projection: world.projection,
    sphere: world.sphere,
    graticule: world.graticule,
    countries: world.countries
  }
};

const target = path.join(root, 'public', 'sales-map.json');
await fs.mkdir(path.dirname(target), { recursive: true });
await fs.writeFile(target, JSON.stringify(payload), 'utf8');
console.log(`Wrote ${target}`);
console.log(
  `Public aggregate: ${payload.summary.totalSales} sales, ${payload.summary.destinationCount} destinations, ` +
    `${payload.groups.length} markers`
);
