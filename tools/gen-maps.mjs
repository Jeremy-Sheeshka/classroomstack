#!/usr/bin/env node
// Makes the map tools' drawings from Natural Earth (public domain, naturalearthdata.com):
//   node tools/gen-maps.mjs <folder> [canada] [world] [europe]   (all three when none is named)
// The folder holds ne_50m_admin_1_states_provinces.geojson (Canada), ne_110m_admin_0_countries.geojson
// (the world) and ne_10m_admin_0_countries_usa.geojson (Europe), from github.com/nvkelso/natural-earth-vector
// (geojson/). Canada is drawn with a Lambert conformal conic projection (the one Statistics Canada uses),
// the world with Equal Earth, Europe with Lambert azimuthal equal-area (the one the EU's maps use); all
// are simplified (Douglas-Peucker) to keep the files small. Writes apps/web/src/kit/data/maps/.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, ...only] = process.argv.slice(2);
if (!dir) { console.error('usage: node tools/gen-maps.mjs <natural-earth folder> [canada] [world] [europe]'); process.exit(1); }
const want = (map) => !only.length || only.includes(map);
const OUT = new URL('../apps/web/src/kit/data/maps/', import.meta.url);
const rad = (d) => (d * Math.PI) / 180;

// ---- projections
function lambert({ lat1, lat2, lat0, lon0 }) {
  const [p1, p2, p0] = [lat1, lat2, lat0].map(rad);
  const n = Math.log(Math.cos(p1) / Math.cos(p2)) / Math.log(Math.tan(Math.PI / 4 + p2 / 2) / Math.tan(Math.PI / 4 + p1 / 2));
  const F = (Math.cos(p1) * Math.tan(Math.PI / 4 + p1 / 2) ** n) / n;
  const rho0 = F / Math.tan(Math.PI / 4 + p0 / 2) ** n;
  return ([lon, lat]) => {
    const rho = F / Math.tan(Math.PI / 4 + rad(lat) / 2) ** n;
    const th = n * rad(lon - lon0);
    return [rho * Math.sin(th), -(rho0 - rho * Math.cos(th))];
  };
}
function laea({ lat0, lon0 }) {
  const p0 = rad(lat0);
  return ([lon, lat]) => {
    const p = rad(lat), l = rad(lon - lon0);
    const k = Math.sqrt(2 / (1 + Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l)));
    return [k * Math.cos(p) * Math.sin(l), -k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l))];
  };
}
function equalEarth([lon, lat]) {
  const [A1, A2, A3, A4] = [1.340264, -0.081106, 0.000893, 0.003796];
  const th = Math.asin((Math.sqrt(3) / 2) * Math.sin(rad(lat)));
  const t2 = th * th, t6 = t2 * t2 * t2;
  const x = (2 * Math.sqrt(3) * rad(lon) * Math.cos(th)) / (3 * (9 * A4 * t6 * t2 + 7 * A3 * t6 + 3 * A2 * t2 + A1));
  const y = A4 * t6 * t2 * th + A3 * t6 * th + A2 * t2 * th + A1 * th;
  return [x, -y];
}

// ---- simplifying and measuring
function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    let far = -1, dist = 0;
    for (let i = a + 1; i < b; i++) {
      // distance from the segment's line, or from its point when it has no length (a closed ring's ends)
      const d = len < 1e-9 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
      if (d > dist) { dist = d; far = i; }
    }
    if (dist > tol && far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const area = (r) => r.reduce((s, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return s + x * y2 - x2 * y; }, 0) / 2;
function centroid(r) {
  let a = 0, cx = 0, cy = 0;
  r.forEach(([x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; const f = x * y2 - x2 * y; a += f; cx += (x + x2) * f; cy += (y + y2) * f; });
  return [cx / (3 * a), cy / (3 * a)];
}
const inside = ([x, y], r) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};
function edgeDistance([x, y], r) {
  let d = Infinity;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[j], [bx, by] = r[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    d = Math.min(d, Math.hypot(x - (ax + t * dx), y - (ay + t * dy)));
  }
  return d;
}
/** The point deepest inside a ring (where a label has the most room), and how much room: a coarse grid, then a fine one. */
function roomiest(r) {
  const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]);
  let best = centroid(r), room = inside(best, r) ? edgeDistance(best, r) : 0;
  const look = (x0, x1, y0, y1, step) => {
    for (let x = x0; x <= x1; x += step) for (let y = y0; y <= y1; y += step) {
      if (!inside([x, y], r)) continue;
      const d = edgeDistance([x, y], r);
      if (d > room) { room = d; best = [x, y]; }
    }
  };
  const step = Math.max(0.5, Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 30);
  look(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), step);
  const [bx, by] = best;
  look(bx - step, bx + step, by - step, by + step, step / 6);
  return { at: best, room };
}
/** A ring cut to a rectangle [x0, y0, x1, y1] (Sutherland-Hodgman). */
function clipTo(ring, [x0, y0, x1, y1]) {
  const sides = [
    [(p) => p[0] >= x0, (a, b) => [x0, a[1] + ((x0 - a[0]) / (b[0] - a[0])) * (b[1] - a[1])]],
    [(p) => p[0] <= x1, (a, b) => [x1, a[1] + ((x1 - a[0]) / (b[0] - a[0])) * (b[1] - a[1])]],
    [(p) => p[1] >= y0, (a, b) => [a[0] + ((y0 - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), y0]],
    [(p) => p[1] <= y1, (a, b) => [a[0] + ((y1 - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), y1]],
  ];
  let out = ring;
  for (const [keep, cut] of sides) {
    const pts = out;
    out = [];
    pts.forEach((b, i) => {
      const a = pts[(i + pts.length - 1) % pts.length];
      if (keep(b)) { if (!keep(a)) out.push(cut(a, b)); out.push(b); } else if (keep(a)) out.push(cut(a, b));
    });
    if (!out.length) break;
  }
  return out;
}
const polygonsOf = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []);

/** Project every ring, fit them all into a box `width` wide (with a margin), and return a transform. */
function fit(rings, width, margin) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const r of rings) for (const [x, y] of r) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  const k = (width - 2 * margin) / (maxX - minX);
  return { k, height: Math.round((maxY - minY) * k + 2 * margin), at: ([x, y]) => [margin + (x - minX) * k, margin + (y - minY) * k] };
}
const pathOf = (rings) => rings.map((r) => 'M' + r.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z').join('');
const round = ([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10];

// ---- Canada: provinces and territories
const CODES = { 'CA-BC': 'BC', 'CA-AB': 'AB', 'CA-SK': 'SK', 'CA-MB': 'MB', 'CA-ON': 'ON', 'CA-QC': 'QC', 'CA-NB': 'NB', 'CA-NS': 'NS', 'CA-PE': 'PE', 'CA-NL': 'NL', 'CA-YT': 'YT', 'CA-NT': 'NT', 'CA-NU': 'NU' };
const CAPITALS = [ // [province, lon, lat]; Ottawa is Canada's capital
  ['BC', -123.3656, 48.4284], ['AB', -113.4938, 53.5461], ['SK', -104.6189, 50.4452], ['MB', -97.1384, 49.8951], ['ON', -79.3832, 43.6532],
  ['QC', -71.208, 46.8139], ['NB', -66.6431, 45.9636], ['NS', -63.5752, 44.6488], ['PE', -63.1311, 46.2382], ['NL', -52.7126, 47.5615],
  ['YT', -135.0568, 60.7212], ['NT', -114.3718, 62.454], ['NU', -68.517, 63.7467], ['CA', -75.6972, 45.4215],
];
if (want('canada')) {
  const geo = JSON.parse(readFileSync(join(dir, 'ne_50m_admin_1_states_provinces.geojson'), 'utf8'));
  const proj = lambert({ lat1: 49, lat2: 77, lat0: 63.390675, lon0: -91.866667 });
  const feats = geo.features.filter((f) => CODES[f.properties.iso_3166_2]);
  const raw = feats.map((f) => ({ id: CODES[f.properties.iso_3166_2], rings: polygonsOf(f.geometry).map((p) => p[0].map(proj)) }));
  const box = fit(raw.flatMap((r) => r.rings), 1000, 12);
  const regions = raw.map(({ id, rings }) => {
    const placed = rings.map((r) => r.map(box.at));
    const big = Math.max(...placed.map((r) => Math.abs(area(r))));
    // keep the big pieces and the islands that matter (small provinces keep everything)
    const kept = placed.filter((r) => Math.abs(area(r)) > Math.min(30, big * 0.02)).map((r) => simplify(r, 0.9)).filter((r) => r.length > 3);
    const main = placed.reduce((a, r) => (Math.abs(area(r)) > Math.abs(area(a)) ? r : a));
    return { id, path: pathOf(kept), label: round(centroid(main)) };
  }).sort((a, b) => Object.values(CODES).indexOf(a.id) - Object.values(CODES).indexOf(b.id));
  const capitals = CAPITALS.map(([of, lon, lat]) => ({ of, at: round(box.at(proj([lon, lat]))) }));
  const src = `// Canada's provinces and territories, drawn from Natural Earth (public domain) by tools/gen-maps.mjs.\n// Do not edit by hand: run the script again. Lambert conformal conic projection.\nexport const CANADA = ${JSON.stringify({ width: 1000, height: box.height, regions, capitals })};\n`;
  writeFileSync(new URL('canada.js', OUT), src);
  console.log('canada.js', src.length, 'bytes');
}

// ---- the world: continents (countries joined by continent)
if (want('world')) {
  const geo = JSON.parse(readFileSync(join(dir, 'ne_110m_admin_0_countries.geojson'), 'utf8'));
  const CONT = { 'North America': 'na', 'South America': 'sa', Europe: 'eu', Africa: 'af', Asia: 'as', Oceania: 'oc', Antarctica: 'an' };
  const byCont = {};
  for (const f of geo.features) {
    const c = CONT[f.properties.CONTINENT];
    if (!c) continue;
    for (const p of polygonsOf(f.geometry)) {
      // a European country's land across the Atlantic is in South America (France's French Guiana)
      const lon = p[0].reduce((n, [x]) => n + x, 0) / p[0].length;
      const where = c === 'eu' && lon < -30 ? 'sa' : c;
      (byCont[where] ||= []).push(p[0].map(equalEarth));
    }
  }
  // the outline of the whole map (the edge of the Equal Earth projection)
  const edge = [];
  for (let lat = -90; lat <= 90; lat += 2) edge.push(equalEarth([180, lat]));
  for (let lat = 90; lat >= -90; lat -= 2) edge.push(equalEarth([-180, lat]));
  const box = fit([edge], 1000, 6);
  const continents = Object.entries(byCont).map(([id, rings]) => ({ id, path: pathOf(rings.map((r) => simplify(r.map(box.at), 0.6)).filter((r) => r.length > 3 && Math.abs(area(r)) > 1.5)) }));
  const at = (lon, lat) => round(box.at(equalEarth([lon, lat])));
  const labels = { na: at(-100, 45), sa: at(-58, -14), eu: at(18, 52), af: at(20, 6), as: at(92, 46), oc: at(134, -25), an: at(0, -80) };
  const oceans = [{ id: 'pacific', at: at(-145, 5) }, { id: 'pacific', at: at(165, 12) }, { id: 'atlantic', at: at(-38, 20) }, { id: 'atlantic', at: at(-15, -25) }, { id: 'indian', at: at(78, -22) }, { id: 'arctic', at: at(-160, 76) }, { id: 'southern', at: at(-120, -62) }];
  const src = `// The continents, drawn from Natural Earth (public domain) by tools/gen-maps.mjs. Do not edit by\n// hand: run the script again. Equal Earth projection.\nexport const WORLD = ${JSON.stringify({ width: 1000, height: box.height, outline: pathOf([edge.map(box.at)]), continents: continents.map((c) => ({ ...c, label: labels[c.id] })), oceans })};\n`;
  writeFileSync(new URL('world.js', OUT), src);
  console.log('world.js', src.length, 'bytes');
}

// ---- Europe: its countries, with Türkiye and Cyprus. From the 1:10m countries in Natural Earth's United
// States point-of-view edition, whose borders in Europe are the ones Canada recognises (Crimea in Ukraine,
// Kosovo a country, Cyprus whole); a country's islands and dependencies go with it (Åland, the Faroes,
// Jersey). The land around is drawn too, without borders, so the coasts make sense.
const EU = { ALB: 'AL', AND: 'AD', AUT: 'AT', BLR: 'BY', BEL: 'BE', BIH: 'BA', BGR: 'BG', HRV: 'HR', CYP: 'CY', CZE: 'CZ', DN1: 'DK', EST: 'EE',
  FI1: 'FI', FR1: 'FR', DEU: 'DE', GRC: 'GR', HUN: 'HU', ISL: 'IS', IRL: 'IE', ITA: 'IT', KOS: 'XK', LVA: 'LV', LIE: 'LI', LTU: 'LT', LUX: 'LU',
  MLT: 'MT', MDA: 'MD', MCO: 'MC', MNE: 'ME', NL1: 'NL', MKD: 'MK', NOR: 'NO', POL: 'PL', PRT: 'PT', ROU: 'RO', RUS: 'RU', SMR: 'SM', SRB: 'RS',
  SVK: 'SK', SVN: 'SI', ESP: 'ES', SWE: 'SE', CHE: 'CH', TUR: 'TR', UKR: 'UA', GB1: 'GB', VAT: 'VA' };
const EU_CAPITALS = [ // [country, lon, lat]
  ['AL', 19.8187, 41.3275], ['AD', 1.5218, 42.5063], ['AT', 16.3738, 48.2082], ['BY', 27.5615, 53.9045], ['BE', 4.3517, 50.8503], ['BA', 18.4131, 43.8563],
  ['BG', 23.3219, 42.6977], ['HR', 15.9819, 45.815], ['CY', 33.3823, 35.1856], ['CZ', 14.4378, 50.0755], ['DK', 12.5683, 55.6761], ['EE', 24.7536, 59.437],
  ['FI', 24.9384, 60.1699], ['FR', 2.3522, 48.8566], ['DE', 13.405, 52.52], ['GR', 23.7275, 37.9838], ['HU', 19.0402, 47.4979], ['IS', -21.9426, 64.1466],
  ['IE', -6.2603, 53.3498], ['IT', 12.4964, 41.9028], ['XK', 21.1655, 42.6629], ['LV', 24.1052, 56.9496], ['LI', 9.5209, 47.141], ['LT', 25.2797, 54.6872],
  ['LU', 6.1296, 49.6116], ['MT', 14.5146, 35.8989], ['MD', 28.8638, 47.0105], ['MC', 7.4246, 43.7384], ['ME', 19.2594, 42.4304], ['NL', 4.9041, 52.3676],
  ['MK', 21.4254, 41.9981], ['NO', 10.7522, 59.9139], ['PL', 21.0122, 52.2297], ['PT', -9.1393, 38.7223], ['RO', 26.1025, 44.4268], ['RU', 37.6173, 55.7558],
  ['SM', 12.4578, 43.9424], ['RS', 20.4489, 44.7866], ['SK', 17.1077, 48.1486], ['SI', 14.5058, 46.0569], ['ES', -3.7038, 40.4168], ['SE', 18.0686, 59.3293],
  ['CH', 7.4474, 46.948], ['TR', 32.8597, 39.9334], ['UA', 30.5234, 50.4501], ['GB', -0.1276, 51.5072], ['VA', 12.4534, 41.9029],
];
const SEAS = [['atlantic', -14.5, 47], ['north', 3.4, 56.4], ['baltic', 19.2, 57.6], ['mediterranean', 5.6, 38.4], ['black', 34.2, 43.4]];
if (want('europe')) {
  const geo = JSON.parse(readFileSync(join(dir, 'ne_10m_admin_0_countries_usa.geojson'), 'utf8'));
  const proj = laea({ lat0: 52, lon0: 10 });
  // the frame: Iceland and some Atlantic to the Caspian's edge, the North Cape to Crete
  const corners = [[-25, 65.5], [-17, 44], [-11, 35.5], [12, 33.5], [41, 36], [49, 47], [42, 62], [28, 71.6], [6, 71.6]].map(proj);
  const rect = [Math.min(...corners.map((p) => p[0])), Math.min(...corners.map((p) => p[1])), Math.max(...corners.map((p) => p[0])), Math.max(...corners.map((p) => p[1]))];
  const box = fit([[[rect[0], rect[1]], [rect[2], rect[3]]]], 1000, 0);
  const pieces = (f) => polygonsOf(f.geometry).map((p) => clipTo(p[0].map(proj), rect)).filter((r) => r.length > 2).map((r) => r.map(box.at));
  const byId = {}, land = [];
  for (const f of geo.features) {
    const { CONTINENT, SOV_A3, ADM0_A3 } = f.properties;
    const id = (CONTINENT === 'Europe' || ADM0_A3 === 'TUR' || ADM0_A3 === 'CYP') && EU[SOV_A3];
    if (id) (byId[id] ||= []).push(...pieces(f)); else land.push(...pieces(f));
  }
  const missing = Object.values(EU).filter((id) => !byId[id]);
  if (missing.length) throw new Error('no outline for ' + missing.join(', '));
  const regions = Object.entries(byId).map(([id, rings]) => {
    const main = rings.reduce((a, r) => (Math.abs(area(r)) > Math.abs(area(a)) ? r : a));
    const kept = rings.filter((r) => r === main || Math.abs(area(r)) > 3.5).map((r) => simplify(r, 0.85)).filter((r) => r.length > 3);
    const { at, room } = roomiest(main);
    // a country too small to tap is a dot as well (Monaco, the Vatican)
    return { id, path: pathOf(kept.length ? kept : [main]), label: round(at), room: Math.round(room * 10) / 10, ...(Math.abs(area(main)) < 60 ? { dot: round(at) } : {}) };
  }).sort((a, b) => a.id.localeCompare(b.id));
  const backdrop = pathOf(land.filter((r) => Math.abs(area(r)) > 6).map((r) => simplify(r, 1.4)).filter((r) => r.length > 3));
  const at = (lon, lat) => round(box.at(proj([lon, lat])));
  const src = `// Europe's countries, drawn from Natural Earth (public domain) by tools/gen-maps.mjs. Do not edit by\n// hand: run the script again. Lambert azimuthal equal-area projection, centred on 52° N, 10° E.\nexport const EUROPE = ${JSON.stringify({
    width: 1000, height: box.height, land: backdrop, regions,
    capitals: EU_CAPITALS.map(([of, lon, lat]) => ({ of, at: at(lon, lat) })), seas: SEAS.map(([id, lon, lat]) => ({ id, at: at(lon, lat) })),
  })};\n`;
  writeFileSync(new URL('europe.js', OUT), src);
  console.log('europe.js', src.length, 'bytes,', regions.length, 'countries,', regions.filter((r) => r.dot).map((r) => r.id).join(' '), 'as dots');
}
