// ============================================================================
//  WORLD — biomes, terrain chunks, props, forage nodes, cities, day/night
// ============================================================================
var STRUCTS = [];
const CITY_R = 64; // base town radius (each city overrides it with its own size: see CITY_STYLES)
const CITY_STYLES = {
  elderwood: { TW: 64, TD: 80, gate: 3, R: 92, plaza: 19, rings: [46, 70], diag: false, roof: 'gable', wallKind: 'palisade', timber: true, tree: 'forest',
    walls: [0xeee2c8, 0xe8d8b8, 0xf2e8d4, 0xdcc8a4, 0xe0d4c0], roofs: [0x9a4a3a, 0x7a3a2a, 0x6a5a3a, 0xa06a3a, 0x6a4a3a, 0x4a6a5a], banner: 0x40a050, ground: 0x8a7a5a },
  sunreach: { TW: 76, TD: 92, gate: 3, R: 108, plaza: 24, rings: [56, 84], diag: true, roof: 'flat', wallKind: 'sandstone', timber: false, tree: 'palm',
    walls: [0xe6cf9e, 0xd8bc88, 0xf0dcb0, 0xc9a878, 0xf4e4c4, 0xe8c8a0], roofs: [0x3a8ac0, 0xc07a4a, 0x2a9a8a, 0xd8b04a, 0x8a4ac0], banner: 0xe0b030, ground: 0xc8aa78 },
  frosthollow: { TW: 68, TD: 84, gate: 0, R: 100, plaza: 20, rings: [50, 76], diag: false, roof: 'steep', wallKind: 'stone', timber: true, tree: 'pine',
    walls: [0xd8d0c4, 0xb8b0a4, 0xc4beb4, 0xa8a29a], roofs: [0x3a4a6a, 0x4a5a7a, 0x5a4a6a, 0x2a3a4a, 0x6a3a3a], banner: 0x2f5f8a, ground: 0x9a9aa4 },
  stonepeak: { TW: 80, TD: 98, gate: 1, R: 116, plaza: 22, rings: [56, 88], diag: true, roof: 'slate', wallKind: 'fortress', timber: false, tree: 'pine',
    walls: [0xa09a92, 0x8a847c, 0xb0aaa0, 0x9a8a7a, 0x7a7470], roofs: [0x3a4250, 0x2e3440, 0x4a3a3a, 0x3a3a44, 0x2a4a3a], banner: 0xd04040, ground: 0x7a746c },
};
const AVE_W = 3.6, PLAZA_R = 15, RING_R = 38;            // defaults (older code paths)
for (const c of CITIES) {
  Object.assign(c, CITY_STYLES[c.id] || CITY_STYLES.elderwood); c.style = c.id;
  // every town is a walled rectangle: TW and TD are half its width and depth, with the one gate on side `gate` (0 south, 1 east, 2 north, 3 west)
  c.ga = c.gate * Math.PI / 2; c.cs = Math.round(Math.cos(c.ga)); c.sn = Math.round(Math.sin(c.ga)); c.hx = c.cs ? c.TW : c.TD; c.hz = c.cs ? c.TD : c.TW; c.sqU = c.plaza; c.sqV = Math.round(c.plaza * 0.8);
}
// town plan space (u across, v towards the gate) to the world and back
const townW = (c, u, v) => [c.x + u * c.cs + v * c.sn, c.z - u * c.sn + v * c.cs], townL = (c, x, z) => [(x - c.x) * c.cs - (z - c.z) * c.sn, (x - c.x) * c.sn + (z - c.z) * c.cs];
// how far a point is outside the town wall (negative inside)
function townDist(c, x, z) { const a = Math.abs(x - c.x) - c.hx, b = Math.abs(z - c.z) - c.hz; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); }
const WORLD_K = 1.43, WORLD_V = 2; // world v2: a bigger map with cities further apart
const WORLD_HALF = 600, CHUNK = 32, CELL = 1, CN = CHUNK / CELL, WATER_Y = 0;
const BIOMES = {
  forest: { name: 'Whisperwood Forest', grass: hexRGB(0x4a8236), grass2: hexRGB(0x3c6e2c), fog: [0, 0.02, 0] },
  plains: { name: 'Verdant Plains', grass: hexRGB(0x5f9a3c), grass2: hexRGB(0x78ac44), fog: [0, 0, 0] },
  desert: { name: 'Sunscorch Desert', grass: hexRGB(0xd4b070), grass2: hexRGB(0xc49a5a), fog: [0.04, 0.02, -0.04] },
  snow: { name: 'Frostveil Tundra', grass: hexRGB(0xb8c4d2), grass2: hexRGB(0xa2b2c6), fog: [0.0, 0.02, 0.06] },
  mountain: { name: 'Greyspine Mountains', grass: hexRGB(0x7f8a6a), grass2: hexRGB(0x8a857e), fog: [0.02, 0.02, 0.03] },
  swamp: { name: 'Murkmire Swamp', grass: hexRGB(0x4f5e34), grass2: hexRGB(0x3e4a2a), fog: [-0.05, 0.0, -0.08] },
};
const BIOME_CENTERS = [
  ['forest', 0, 0], ['forest', 157, -200], ['forest', -186, -86], ['plains', 243, 29], ['plains', 86, 243], ['plains', 286, -214],
  ['desert', 458, 100], ['desert', 429, 372], ['snow', -57, -443], ['snow', 214, -472], ['snow', -329, -429],
  ['mountain', -429, 57], ['mountain', -429, 315], ['swamp', -157, 315], ['swamp', 200, 472],
];
BIOME_CENTERS.push(...BIOME_CENTERS_EXTRA);
Object.assign(BIOMES, BIOMES_EXTRA);
const SIG = 2 * 107 * 107;
const lavaAt = (x, z) => fbm(x * 0.045, z * 0.045, 2, 26);

function biomeWeights(x, z) {
  const wx = x + (fbm(x * 0.008, z * 0.008, 3, 91) - 0.5) * 90, wz = z + (fbm(x * 0.008, z * 0.008, 3, 77) - 0.5) * 90;
  const w = {}; let tot = 0;
  for (const [b, cx, cz] of BIOME_CENTERS) { const v = Math.exp(-dist2(wx, wz, cx, cz) / SIG); w[b] = (w[b] || 0) + v; tot += v; }
  if (tot < 1e-9) return { forest: 1 };
  for (const b in w) w[b] /= tot;
  return w;
}
function biomeAt(x, z) { const w = biomeWeights(x, z); let best = 'forest', bv = -1; for (const b in w) if (w[b] > bv) { bv = w[b]; best = b; } return best; }

function biomeHeight(b, x, z) {
  switch (b) {
    case 'forest': return 2 + fbm(x * 0.03, z * 0.03, 4, 1) * 7;
    case 'plains': return 1.6 + fbm(x * 0.02, z * 0.02, 3, 2) * 4;
    case 'desert': return 1.4 + Math.sin(x * 0.06 + fbm(x * 0.01, z * 0.01, 2, 3) * 6) * 1.4 + fbm(x * 0.025, z * 0.025, 3, 4) * 4;
    case 'snow': return 3 + fbm(x * 0.025, z * 0.025, 4, 5) * 11;
    case 'mountain': { const r = 1 - Math.abs(fbm(x * 0.012, z * 0.012, 5, 6) * 2 - 1); return 4 + r * r * 34 + fbm(x * 0.05, z * 0.05, 2, 7) * 3; }
    case 'swamp': return -0.2 + fbm(x * 0.04, z * 0.04, 4, 8) * 3;
    case 'jungle': return 1.4 + fbm(x * 0.035, z * 0.035, 4, 21) * 7 + Math.abs(fbm(x * 0.08, z * 0.08, 2, 22) - 0.5) * 3;
    case 'volcanic': { const r = 1 - Math.abs(fbm(x * 0.018, z * 0.018, 4, 23) * 2 - 1), lv = lavaAt(x, z); return 3 + r * r * 16 - Math.max(0, lv - 0.6) * 9; }
    case 'crystal': return 3 + fbm(x * 0.028, z * 0.028, 4, 24) * 9;
    case 'badlands': { const b = fbm(x * 0.022, z * 0.022, 4, 25) * 34, st = 4.5, f = b / st, t = f - Math.floor(f); return 1.6 + (Math.floor(f) + Math.min(1, t * t * t * 3)) * st * 0.85; }
    case 'blossom': return 2.2 + fbm(x * 0.022, z * 0.022, 4, 27) * 7;
  }
  return 2;
}
function rawHeight(x, z) {
  const w = biomeWeights(x, z); let h = 0;
  for (const b in w) if (w[b] > 0.004) h += biomeHeight(b, x, z) * w[b];
  // lakes
  const lake = fbm(x * 0.006 + 40, z * 0.006 - 20, 3, 33);
  if (lake > 0.68) h -= (lake - 0.68) * 40;
  if (typeof envHeight === 'function') h = envHeight(x, z, h, w);
  // ocean at edge
  const e = Math.max(Math.abs(x), Math.abs(z));
  if (e > WORLD_HALF - 50) h = lerp(h, -6, clamp((e - (WORLD_HALF - 50)) / 40, 0, 1));
  return h;
}
const cityHeights = {};
function terrainHeight(x, z) {
  let h = rawHeight(x, z);
  for (const c of CITIES) {
    const d = townDist(c, x, z);
    if (d < 26) {
      if (cityHeights[c.id] === undefined) cityHeights[c.id] = Math.max(2, rawHeight(c.x, c.z));
      const t = clamp((d - 6) / 20, 0, 1), s = t * t * (3 - 2 * t);
      h = lerp(cityHeights[c.id], h, s);
    }
  }
  // spawn clearing
  const ds = Math.sqrt(x * x + z * z);
  if (ds < 14) h = lerp(Math.max(2.5, rawHeight(0, 0)), h, clamp((ds - 6) / 8, 0, 1));
  if (STRUCTS.length) h = structFlatten(x, z, h);
  return h;
}
// r is given relative to the base radius (CITY_R + pad); every town applies the same pad outside its own walls
function nearCity(x, z, r = CITY_R + 4) { const pad = r - CITY_R; for (const c of CITIES) { const d = townDist(c, x, z); if (d < pad) return c; if (d < 24 && pad > 2) { const [u, v] = townL(c, x, z); if (v > c.TD && Math.abs(u) < 13) return c; } } return null; }   // the ground before the gate is kept clear
// the older round footprint: ruins, dungeons and rivers were laid out around it, and must stay where old saves know them
function nearTownSite(x, z, r = CITY_R + 4) { const pad = r - CITY_R; for (const c of CITIES) { const rr = (c.R || CITY_R) + pad; if (dist2(x, z, c.x, c.z) < rr * rr) return c; } return null; }

// ---------------- roads ----------------
const ROADS0 = (() => {
  const E = CITIES[0], segs = [];
  const add = (pts) => { for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]); };
  const RR = c => (CITY_STYLES[c.id] || {}).R || CITY_R, G0 = c => RR(c) + 14;
  add([[0, 0], [34, -20], [E.x - G0(E), E.z]]);                        // spawn → Elderwood west gate
  add([[E.x + G0(E), E.z], [300, 50], [CITIES[1].x - G0(CITIES[1]), CITIES[1].z]]); // → Sunreach
  add([[E.x, E.z - G0(E)], [50, -240], [CITIES[2].x, CITIES[2].z + G0(CITIES[2])]]); // → Frosthollow
  add([[-28, 16], [-115, 28], [-215, 48], [CITIES[3].x + G0(CITIES[3]), CITIES[3].z]]); // spawn → Stonepeak
  for (const c of CITIES) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add([[c.x + dx * (RR(c) + 4), c.z + dz * (RR(c) + 4)], [c.x + dx * (G0(c) + 4), c.z + dz * (G0(c) + 4)]]);
  return segs;
})();
// every town has one gate, so roads that used to reach its other sides now skirt the wall to it
const ROADS = (() => {
  const segs = [], add = pts => { for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]); };
  for (const q of ROADS0) { const spur = CITIES.some(c => Math.hypot(q[0] - c.x, q[1] - c.z) < c.R + 20 && Math.hypot(q[2] - c.x, q[3] - c.z) < c.R + 20); if (!spur) segs.push(q); }
  for (const c of CITIES) {
    const O = 11, g = townW(c, 0, c.TD - 2), G = townW(c, 0, c.TD + 22), W = c.TW + O, D = c.TD + O, at = (u, v) => townW(c, u, v); add([g, G]);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const e = [c.x + dx * (c.R + 14), c.z + dz * (c.R + 14)]; if (!ROADS0.some(q => !(Math.hypot(q[0] - c.x, q[1] - c.z) < c.R + 20 && Math.hypot(q[2] - c.x, q[3] - c.z) < c.R + 20) && (Math.hypot(q[0] - e[0], q[1] - e[1]) < 2 || Math.hypot(q[2] - e[0], q[3] - e[1]) < 2))) continue;
      const [u, v] = townL(c, e[0], e[1]), s = u >= 0 ? 1 : -1;
      if (v > c.TD) add([e, G]); else if (Math.abs(u) > c.TW) add([e, at(s * W, 0), at(s * W, D), at(0, D)]); else add([e, at(0, -D), at(W, -D), at(W, D), at(0, D)]);
    }
  }
  return segs;
})();
function roadDist(x, z, L = ROADS) {
  const wx = x + (vnoise(x * 0.03, z * 0.03, 61) - 0.5) * 10, wz = z + (vnoise(x * 0.03, z * 0.03, 62) - 0.5) * 10;
  let best = 1e9;
  for (const [ax, az, bx, bz] of L) {
    if (wx < Math.min(ax, bx) - 12 || wx > Math.max(ax, bx) + 12 || wz < Math.min(az, bz) - 12 || wz > Math.max(az, bz) + 12) continue;
    const dx = bx - ax, dz = bz - az, t = clamp(((wx - ax) * dx + (wz - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const d = Math.hypot(wx - ax - dx * t, wz - az - dz * t); if (d < best) best = d;
  }
  return best;
}

const roadDist0 = (x, z) => roadDist(x, z, ROADS0); // the road lines that old sites were placed around

// ---------------- prop meshes baked into chunks ----------------
const BARK = hexRGB(0x7a5a3e), BARK_D = hexRGB(0x5a4232);
// star-shaped cone layer for pines (jagged rim)
function starCone(mb, y, r, h, col, n = 9, sway = 0) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? r * 0.72 : r; pts.push([Math.cos(a) * rr, y - (i % 2 ? 0 : 0.12), Math.sin(a) * rr]); }
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; mb.tri(p, [0, y + h, 0], q, col.map(v => v * (i % 2 ? 0.92 : 1.05)), sway * 0.6, sway, sway * 0.6); mb.tri(q, [0, y + 0.1, 0], p, col.map(v => v * 0.6), sway * 0.6, sway * 0.4, sway * 0.6); }
}
function bakeTree(mb, kind, x, y, z, s, rnd, snowy) {
  const m = M4.trs(x, y, z, 0, rnd() * 6.28, 0, s, s, s); mb.setM(m); mb.swayW(0); mb.mat(8);
  const sub = (tx, ty, tz, rx, ry, rz) => mb.setM(M4.mul(m, M4.trs(tx, ty, tz, rx, ry, rz, 1, 1, 1)));
  if (kind === 'oak') {
    mb.cyl(0, 0, 0, 0.36, 0.24, 2.6, 7, BARK);
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + 0.4; sub(Math.cos(a) * 0.28, 0.05, Math.sin(a) * 0.28, 0, -a, 0.9); mb.cyl(0, 0, 0, 0.14, 0.04, 0.7, 4, BARK_D); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28 + rnd(); sub(0, 1.7 + i * 0.25, 0, 0, -a, 0.75); mb.cyl(0, 0, 0, 0.11, 0.05, 1.3, 5, BARK); }
    mb.setM(m); mb.mat(0);
    const g = mixRGB(hexRGB(0x3a7a2c), hexRGB(0x6aa83a), rnd()), n = 7;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28 + rnd(), r = i === 0 ? 0 : 0.8 + rnd() * 0.5, cy = i === 0 ? 3.5 : 2.6 + rnd() * 1.2, sz = i === 0 ? 1.6 : 0.9 + rnd() * 0.5;
      const shade = 0.8 + (cy - 2.4) * 0.15 + rnd() * 0.1;
      mb.sphere(Math.cos(a) * r, cy, Math.sin(a) * r, sz, sz * 0.82, sz, 9, g.map(v => v * shade), 0.22, rnd, 0.7);
    }
    if (rnd() < 0.25) for (let i = 0; i < 5; i++) { const a = rnd() * 6.28, r = 1 + rnd() * 0.6; mb.glow(0).sphere(Math.cos(a) * r, 2.5 + rnd() * 1.4, Math.sin(a) * r, 0.11, 0.11, 0.11, 5, rnd() < 0.5 ? hexRGB(0xd83a3a) : hexRGB(0xf0d040), 0, rnd, 0.6); }
  } else if (kind === 'pine') {
    mb.cyl(0, 0, 0, 0.28, 0.12, 4.6, 6, BARK_D);
    mb.mat(0); const g = mixRGB(hexRGB(0x24543a), hexRGB(0x3a6e44), rnd()), L = 5;
    for (let i = 0; i < L; i++) {
      const y0 = 0.9 + i * 0.85, r = 1.9 - i * 0.34, sw = 0.25 + i * 0.15;
      starCone(mb, y0, r, 1.5, g.map(v => v * (0.85 + i * 0.06)), 9, sw);
      if (snowy) starCone(mb, y0 + 0.55, r * 0.62, 0.95, [0.9, 0.93, 0.98], 9, sw);
    }
  } else if (kind === 'birch') {
    mb.cyl(0, 0, 0, 0.2, 0.13, 3.6, 7, hexRGB(0xe8e4dc));
    for (let i = 0; i < 7; i++) { const a = rnd() * 6.28, yy = 0.3 + rnd() * 3; mb.box(Math.cos(a) * 0.17, yy, Math.sin(a) * 0.17, 0.1, 0.05, 0.1, hexRGB(0x2a2a2a)); }
    for (let i = 0; i < 2; i++) { const a = rnd() * 6.28; sub(0, 2.2 + i * 0.5, 0, 0, a, 0.7); mb.cyl(0, 0, 0, 0.06, 0.03, 1, 4, hexRGB(0xd8d4cc)); }
    mb.setM(m); mb.mat(0);
    const g = mixRGB(hexRGB(0x9ac24a), hexRGB(0xe0c040), rnd() * 0.7);
    for (let i = 0; i < 5; i++) { const a = rnd() * 6.28, r = i ? 0.6 : 0; mb.sphere(Math.cos(a) * r, 3.5 + rnd() * 0.9, Math.sin(a) * r, 0.9, 1.1, 0.9, 8, g.map(v => v * (0.85 + rnd() * 0.25)), 0.22, rnd, 0.8); }
  } else if (kind === 'willow') {
    mb.cyl(0, 0, 0, 0.4, 0.28, 2.6, 7, BARK_D);
    mb.mat(0); const g = hexRGB(0x5a7a34);
    mb.sphere(0, 3.1, 0, 1.9, 0.9, 1.9, 8, g, 0.25, rnd, 0.4);
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28, r = 1.5 + rnd() * 0.4, len = 1.4 + rnd() * 1.2, x0 = Math.cos(a) * r, z0 = Math.sin(a) * r; const c = g.map(v => v * (0.8 + rnd() * 0.3));
      mb.tri([x0 - 0.15, 3.0, z0], [x0 + 0.15, 3.0, z0], [x0, 3.0 - len, z0], c, 0.5, 0.5, 1.6); }
  } else if (kind === 'cactus') {
    mb.mat(0); const g = hexRGB(0x4a8a3a);
    mb.cyl(0, 0, 0, 0.38, 0.32, 2.8, 8, g); mb.sphere(0, 2.8, 0, 0.32, 0.25, 0.32, 8, g);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; mb.box(Math.cos(a) * 0.37, 0.1, Math.sin(a) * 0.37, 0.05, 2.6, 0.05, g.map(v => v * 0.7)); }
    for (const [ax, ay, ah] of [[0.85, 1.0, 1.0], [-0.75, 1.5, 0.7]]) { mb.box(ax / 2, ay, 0, Math.abs(ax), 0.3, 0.3, g); mb.cyl(ax, ay, 0, 0.18, 0.16, ah, 6, g); mb.sphere(ax, ay + ah, 0, 0.16, 0.12, 0.16, 6, g); }
    if (rnd() < 0.5) for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28; mb.box(Math.cos(a) * 0.15, 3.0, Math.sin(a) * 0.15, 0.12, 0.1, 0.12, hexRGB(0xf060a0)); }
  } else if (kind === 'dead') {
    mb.cyl(0, 0, 0, 0.32, 0.1, 3.2, 6, hexRGB(0x4a3a2e));
    for (let i = 0; i < 4; i++) { const a = rnd() * 6.28; sub(0, 1.4 + i * 0.4, 0, 0, a, 0.9 + rnd() * 0.3); mb.cyl(0, 0, 0, 0.09, 0.02, 1.1 + rnd() * 0.6, 4, hexRGB(0x4a3a2e)); }
  } else if (kind === 'palm') {
    let px = 0, py = 0; const segs = 7;
    for (let i = 0; i < segs; i++) { const nx = px + 0.1 + i * 0.03; mb.cyl(px, py, 0, 0.27 - i * 0.02, 0.24 - i * 0.02, 0.72, 7, BARK.map(v => v * (i % 2 ? 0.85 : 1.1))); px = nx; py += 0.7; }
    mb.mat(0); for (let i = 0; i < 3; i++) mb.sphere(px - 0.15 + i * 0.12, py - 0.15, (i - 1) * 0.12, 0.13, 0.13, 0.13, 5, hexRGB(0x6a4a2a));
    const g = hexRGB(0x4a9a3a);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.28; sub(px, py, 0, 0, a, 0); const c = g.map(v => v * (0.85 + (i % 2) * 0.2));
      for (let k = 0; k < 4; k++) { const t0 = k / 4, t1 = (k + 1) / 4, w0 = 0.35 * (1 - t0 * 0.7), w1 = 0.35 * (1 - t1 * 0.7);
        const y0 = -t0 * t0 * 1.5 + t0 * 0.6, y1 = -t1 * t1 * 1.5 + t1 * 0.6;
        mb.tri([t0 * 2.6, y0, -w0], [t1 * 2.6, y1, -w1], [t1 * 2.6, y1 + 0.12, 0], c, t0 * 1.5, t1 * 1.5, t1 * 1.5); mb.tri([t0 * 2.6, y0, w0], [t0 * 2.6, y0 + 0.12, 0], [t1 * 2.6, y1 + 0.12, 0], c.map(v => v * 0.85), t0 * 1.5, t0 * 1.5, t1 * 1.5);
        mb.tri([t0 * 2.6, y0, w0], [t1 * 2.6, y1 + 0.12, 0], [t1 * 2.6, y1, w1], c.map(v => v * 0.85), t0 * 1.5, t1 * 1.5, t1 * 1.5); mb.tri([t0 * 2.6, y0, -w0], [t0 * 2.6, y0 + 0.12, 0], [t1 * 2.6, y1 + 0.12, 0], c, t0 * 1.5, t0 * 1.5, t1 * 1.5); }
    }
  }
  mb.setM(null); mb.swayW(0); mb.glow(0);
}
function bakeRock(mb, x, y, z, s, rnd, cap) {
  const n = s > 0.9 ? 2 + (rnd() * 2 | 0) : 1;
  for (let k = 0; k < n; k++) {
    const ox = k ? (rnd() - 0.5) * s * 1.6 : 0, oz = k ? (rnd() - 0.5) * s * 1.6 : 0, ss = k ? s * (0.35 + rnd() * 0.3) : s;
    const m = M4.trs(x + ox, y - 0.15 * ss, z + oz, rnd() * 0.3, rnd() * 6, rnd() * 0.3, ss, ss * (0.6 + rnd() * 0.4), ss); mb.setM(m);
    const col = mixRGB(hexRGB(0x6e6a66), hexRGB(0x9a948c), rnd());
    mb.mat(4).sphere(0, 0.5, 0, 1, 0.85, 1, 7, col, 0.45, rnd); mb.mat(cap && cap[0] > 0.8 ? 3 : 0);
    if (cap) mb.sphere(0, 0.82, 0, 0.82, 0.38, 0.82, 7, cap, 0.3, rnd);
    mb.mat(0);
  }
  mb.setM(null);
}
function bakeFlowers(mb, x, y, z, rnd) {
  const pal = [[1, 0.85, 0.2], [1, 0.45, 0.6], [0.7, 0.55, 1], [1, 1, 1], [1, 0.55, 0.25], [0.45, 0.65, 1]], c = pal[(rnd() * pal.length) | 0];
  const n = 3 + (rnd() * 5 | 0);
  for (let i = 0; i < n; i++) {
    const fx = x + (rnd() - 0.5) * 1.4, fz = z + (rnd() - 0.5) * 1.4, h = 0.25 + rnd() * 0.3;
    mb.tri([fx - 0.02, y, fz], [fx + 0.02, y, fz], [fx, y + h, fz], hexRGB(0x3a8a3a), 0, 0, 0.5);
    for (let p = 0; p < 5; p++) { const a = p / 5 * 6.28 + rnd(); mb.tri([fx, y + h, fz], [fx + Math.cos(a) * 0.1, y + h + 0.02, fz + Math.sin(a) * 0.1], [fx + Math.cos(a + 0.6) * 0.1, y + h + 0.02, fz + Math.sin(a + 0.6) * 0.1], c, 0.5, 0.5, 0.5); }
    mb.tri([fx - 0.03, y + h + 0.03, fz], [fx + 0.03, y + h + 0.03, fz], [fx, y + h + 0.03, fz + 0.04], [1, 0.9, 0.3], 0.5, 0.5, 0.5);
  }
}
function bakeFern(mb, x, y, z, rnd, col) {
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + rnd(), l = 0.7 + rnd() * 0.4, c = col.map(v => v * (0.85 + rnd() * 0.3));
    const tip = [x + Math.cos(a) * l, y + 0.35, z + Math.sin(a) * l], mid = [x + Math.cos(a) * l * 0.5, y + 0.45, z + Math.sin(a) * l * 0.5];
    const px = -Math.sin(a) * 0.12, pz = Math.cos(a) * 0.12;
    mb.tri([x, y + 0.05, z], [mid[0] + px, mid[1], mid[2] + pz], mid, c, 0, 0.5, 0.5); mb.tri([x, y + 0.05, z], mid, [mid[0] - px, mid[1], mid[2] - pz], c.map(v => v * 0.85), 0, 0.5, 0.5);
    mb.tri([mid[0] + px, mid[1], mid[2] + pz], tip, mid, c, 0.5, 0.9, 0.5); mb.tri(mid, tip, [mid[0] - px, mid[1], mid[2] - pz], c.map(v => v * 0.85), 0.5, 0.9, 0.5); }
}
function bakeBush(mb, x, y, z, s, rnd, col) {
  for (let i = 0; i < 3; i++) { const a = rnd() * 6.28, r = i ? 0.4 * s : 0; mb.sphere(x + Math.cos(a) * r, y + 0.35 * s, z + Math.sin(a) * r, 0.6 * s, 0.5 * s, 0.6 * s, 6, col.map(v => v * (0.85 + rnd() * 0.3)), 0.35, rnd, 0.35); }
}
function bakeReeds(mb, x, y, z, rnd) {
  for (let i = 0; i < 9; i++) { const rx = x + (rnd() - 0.5) * 1.2, rz = z + (rnd() - 0.5) * 1.2, h = 0.9 + rnd() * 0.9; const c = mixRGB(hexRGB(0x5a7a3a), hexRGB(0x8a9a4a), rnd());
    mb.tri([rx - 0.04, y, rz], [rx + 0.04, y, rz], [rx + (rnd() - 0.5) * 0.2, y + h, rz], c, 0, 0, 1.2);
    if (rnd() < 0.35) mb.cyl(rx, y + h * 0.7, rz, 0.05, 0.05, 0.25, 4, hexRGB(0x5a3a22)); }
}
function bakeLilypad(mb, x, z, rnd) { const y = WATER_Y - 0.1, r = 0.4 + rnd() * 0.3, c = hexRGB(0x3a8a3a); for (let i = 0; i < 7; i++) { const a0 = i / 8 * 6.28, a1 = (i + 1) / 8 * 6.28; mb.tri([x, y, z], [x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], c.map(v => v * (0.9 + (i % 2) * 0.15))); } if (rnd() < 0.4) mb.sphere(x + 0.1, y + 0.08, z, 0.1, 0.08, 0.1, 5, [1, 0.7, 0.85]); }
function bakeStump(mb, x, y, z, rnd) { mb.mat(8); mb.cyl(x, y - 0.1, z, 0.45, 0.4, 0.55, 8, BARK); mb.cyl(x, y + 0.44, z, 0.38, 0.38, 0.02, 8, hexRGB(0xc8a070)); mb.cyl(x, y + 0.45, z, 0.2, 0.2, 0.02, 8, hexRGB(0xa07a50)); mb.mat(0); if (rnd() < 0.5) mb.sphere(x + 0.3, y + 0.15, z, 0.12, 0.08, 0.12, 5, hexRGB(0xc04030)); }
function bakeCrystal(mb, x, y, z, rnd, col) { mb.glow(1.6); for (let i = 0; i < 4; i++) { const a = rnd() * 6.28, h = 0.6 + rnd() * 1.1; mb.setM(M4.trs(x + Math.cos(a) * 0.3, y, z + Math.sin(a) * 0.3, (rnd() - 0.5) * 0.8, rnd() * 6, (rnd() - 0.5) * 0.8, 1, 1, 1)); mb.cyl(0, 0, 0, 0.16, 0.12, h, 5, col); mb.cyl(0, h, 0, 0.12, 0, 0.3, 5, col.map(v => Math.min(1, v * 1.2))); } mb.setM(null); mb.glow(0); }
function bakeBones(mb, x, y, z, rnd) { const c = [0.92, 0.88, 0.8]; mb.setM(M4.trs(x, y, z, 0, rnd() * 6, 0, 1, 1, 1)); mb.sphere(0, 0.2, 0, 0.3, 0.25, 0.35, 6, c); mb.box(-0.1, 0.12, 0.3, 0.08, 0.06, 0.08, [0.2, 0.2, 0.2]); mb.box(0.1, 0.12, 0.3, 0.08, 0.06, 0.08, [0.2, 0.2, 0.2]); for (let i = 0; i < 4; i++) mb.box(0.6 + i * 0.12, 0.05, (i - 1.5) * 0.15, 0.06, 0.06, 0.4, c); mb.setM(null); }

// ---------------- chunks ----------------
const chunks = new Map();
const chunkKey = (cx, cz) => cx + ',' + cz;
const COARSE = 2; // heights evaluated every 2 units, refined to 1-unit cells with micro-detail
function genChunk(cx, cz) {
  const ox = cx * CHUNK, oz = cz * CHUNK, rnd = mulberry((cx * 73856093) ^ (cz * 19349663) ^ 1234);
  const NC = CHUNK / COARSE + 1, HC = new Float32Array(NC * NC), CC = [];
  for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) {
    const x = ox + i * COARSE, z = oz + j * COARSE;
    HC[j * NC + i] = terrainHeight(x, z);
    const w = biomeWeights(x, z); let col = [0, 0, 0], dom = 'forest', dv = 0;
    for (const b in w) { const B = BIOMES[b]; const g = mixRGB(B.grass, B.grass2, vnoise(x * 0.12, z * 0.12, 9)); col[0] += g[0] * w[b]; col[1] += g[1] * w[b]; col[2] += g[2] * w[b]; if (w[b] > dv) { dv = w[b]; dom = b; } }
    const patch = 0.82 + fbm(x * 0.03, z * 0.03, 2, 13) * 0.32; col = col.map((v, q) => v * (q === 1 ? patch : patch * 0.97 + 0.03));
    CC.push({ col, dom, sw: w.swamp || 0, sn: w.snow || 0, de: w.desert || 0, vo: w.volcanic || 0, bd: w.badlands || 0 });
  }
  const N = CN + 1, H = new Float32Array(N * N), VC = new Array(N * N), INFO = new Array(N * N);
  const k = COARSE / CELL;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const ci = Math.min(Math.floor(i / k), NC - 2), cj = Math.min(Math.floor(j / k), NC - 2), u = i / k - ci, v = j / k - cj;
    const a = HC[cj * NC + ci], b = HC[cj * NC + ci + 1], c = HC[(cj + 1) * NC + ci], d = HC[(cj + 1) * NC + ci + 1];
    const x = ox + i * CELL, z = oz + j * CELL;
    let h = lerp(lerp(a, b, u), lerp(c, d, u), v);
    const odd = (i % k) || (j % k);
    if (odd && !nearCity(x, z, CITY_R + 3)) h += (vnoise(x * 0.9, z * 0.9, 71) - 0.5) * 0.28;
    H[j * N + i] = h;
    const A = CC[cj * NC + ci], B = CC[cj * NC + ci + 1], C = CC[(cj + 1) * NC + ci], D = CC[(cj + 1) * NC + ci + 1];
    VC[j * N + i] = [0, 1, 2].map(q => lerp(lerp(A.col[q], B.col[q], u), lerp(C.col[q], D.col[q], u), v));
    INFO[j * N + i] = u + v < 1 ? A : D;
  }
  // props placement first (so terrain can darken beneath canopies)
  const sampleH = (x, z) => { const i = clamp(Math.round((x - ox) / CELL), 0, CN), j = clamp(Math.round((z - oz) / CELL), 0, CN); return H[j * N + i]; };
  const colliders = [], forage = [], trees = [];
  const center = biomeAt(ox + CHUNK / 2, oz + CHUNK / 2);
  const dens = { forest: 24, plains: 5, desert: 4, snow: 13, mountain: 8, swamp: 10, jungle: 28, volcanic: 3, crystal: 7, badlands: 3, blossom: 14 }[center] || 6;
  const props = [];
  for (let q = 0; q < dens + 8; q++) {
    const x = ox + rnd() * CHUNK, z = oz + rnd() * CHUNK, b = biomeAt(x, z), h = sampleH(x, z);
    if (h < 0.4 || nearCity(x, z, CITY_R + 8) || x * x + z * z < 140 || roadDist(x, z) < 3.5 || structAt(x, z, 3)) continue;
    const r = rnd(); let kind = null;
    if (b === 'forest') kind = r < 0.55 ? 'oak' : r < 0.82 ? 'pine' : 'birch';
    else if (b === 'plains') kind = r < 0.5 ? 'oak' : r < 0.8 ? 'birch' : null;
    else if (b === 'desert') kind = r < 0.55 ? 'cactus' : r < 0.8 ? 'palm' : null;
    else if (b === 'snow') kind = r < 0.88 ? 'pine' : 'dead';
    else if (b === 'mountain') kind = h > 20 ? null : r < 0.75 ? 'pine' : null;
    else if (b === 'swamp') kind = r < 0.45 ? 'willow' : r < 0.75 ? 'dead' : 'oak';
    else if (b === 'jungle') kind = r < 0.38 ? 'palm' : r < 0.78 ? 'oak:jungle' : 'willow:jungle';
    else if (b === 'volcanic') kind = r < 0.5 ? 'dead:ash' : null;
    else if (b === 'crystal') kind = r < 0.5 ? 'birch:prism' : r < 0.85 ? 'birch:prism2' : null;
    else if (b === 'badlands') kind = r < 0.45 ? 'cactus' : r < 0.7 ? 'dead' : null;
    else if (b === 'blossom') kind = r < 0.6 ? 'oak:sakura' : r < 0.85 ? 'birch:sakura2' : 'pine';
    if (q >= dens) kind = null;
    const s = kind ? 0.8 + rnd() * 0.6 : 0.4 + rnd() * (b === 'mountain' ? 1.6 : 0.8);
    props.push({ kind, x, z, h, s, b });
    if (kind) trees.push([x, z, (/^(oak|willow)/.test(kind) ? 2.6 : kind === 'pine' ? 2.0 : 1.4) * s]);
  }
  // terrain mesh with vertex AO, canopy shade, roads, shoreline
  const mb = new MB();
  const sand = hexRGB(0xd8c48a), wetSand = hexRGB(0xa89060), rock = hexRGB(0x7a746e), rock2 = hexRGB(0x8e8880), cobble = hexRGB(0x857c72), mud = hexRGB(0x5a4a34), snowc = [0.88, 0.91, 0.96], dirt = hexRGB(0x9a7a52);
  const VMAT = new Uint8Array(N * N);
  const vcol = (i, j) => {
    const id = j * N + i, x = ox + i * CELL, z = oz + j * CELL, h = H[id], inf = INFO[id];
    let col = VC[id].slice();
    let mat = inf.de > 0.5 ? 2 : inf.sn > 0.5 ? 3 : 6;
    const hl = H[j * N + Math.max(0, i - 1)], hr = H[j * N + Math.min(CN, i + 1)], hd = H[Math.max(0, j - 1) * N + i], hu = H[Math.min(CN, j + 1) * N + i];
    const slope = Math.max(Math.abs(hr - hl), Math.abs(hu - hd)) / (2 * CELL);
    if (h < 0.75 && inf.sw < 0.5) { col = mixRGB(col, sand, clamp((0.75 - h) / 0.5, 0, 1)); mat = 2; }
    if (h < 0.15 && h > -0.6 && inf.sw < 0.5) col = mixRGB(col, wetSand, 0.6);
    if (inf.sw > 0.5 && h < 0.5) { col = mixRGB(col, mud, 0.6); mat = 5; }
    if (slope > 0.7) { col = mixRGB(col, mixRGB(rock, rock2, vnoise(x * 0.3, z * 0.3, 5)), clamp((slope - 0.7) * 1.4, 0, 0.9)); if (slope > 1.0) mat = 4; }
    if (inf.vo > 0.25) col = mixRGB(col, mixRGB(hexRGB(0x2e2a28), hexRGB(0x3e3430), vnoise(x * 0.2, z * 0.2, 3)), clamp((inf.vo - 0.25) * 3, 0, 0.85));
    if (inf.bd > 0.25) { col = mixRGB(col, mixRGB(hexRGB(0x962e16), hexRGB(0xb24a24), vnoise(x * 0.15, z * 0.15, 3)), clamp((inf.bd - 0.25) * 3, 0, 0.9)); if (mat === 2) mat = 6; }
    if (inf.vo > 0.5) { if (slope > 0.5) col = mixRGB(col, hexRGB(0x1a1716), 0.6); const lv = lavaAt(x, z); if (lv > 0.62 && h < 3.4) { col = mixRGB(hexRGB(0xff5a10), hexRGB(0xffb030), vnoise(x * 0.4, z * 0.4, 7)); mat = 20; } else if (lv > 0.58) col = mixRGB(col, hexRGB(0x5a1a0a), 0.6); }
    if (inf.bd > 0.5 && slope > 0.35) { const band = [hexRGB(0xa04a2a), hexRGB(0xd08a54), hexRGB(0x8a3a22), hexRGB(0xe0a870)][Math.abs(Math.floor(h * 1.6)) % 4]; col = mixRGB(col, band, clamp((slope - 0.35) * 2, 0, 0.85)); if (mat === 4) mat = 4; }
    if (h > 21 && inf.vo < 0.5 && inf.bd < 0.5) { col = mixRGB(col, snowc, clamp((h - 21) / 4, 0, 1)); if (h > 22.5) mat = 3; }
    const rd = roadDist(x, z); if (rd < 2.2) { col = mixRGB(col, inf.sn > 0.5 ? mixRGB(dirt, snowc, 0.4) : dirt, clamp((2.2 - rd) / 1.2, 0, 0.85)); if (rd < 1.7) mat = 5; }
    { const st = structAt(x, z, 2); if (st) { const d = Math.sqrt(dist2(x, z, st.x, st.z)), k = clamp((st.r + 2 - d) / 4, 0, 1) * (st.type === 'ruins' ? 0.5 : st.type === 'fields' ? 0.35 : st.type === 'tower' ? 0.4 : 0.8); col = mixRGB(col, st.type === 'lair' ? hexRGB(0x4a4038) : dirt, k); if (k > 0.5) mat = 5; } }
    const ic = insideCity(x, z, 3); if (ic) { col = mixRGB(col, inf.sn > 0.5 ? [0.82, 0.84, 0.88] : inf.de > 0.5 ? hexRGB(0xc8a874) : hexRGB(0x6a8a44), 0.45); const cs = cityStreet(x, z); if (cs > 0) { col = mixRGB(col, cobble.map(v => v * (0.9 + vnoise(x * 1.3, z * 1.3, 4) * 0.2)), cs); if (cs > 0.8) mat = 1; } else if (cityBuilt(x, z)) { col = mixRGB(col, dirt, 0.6); mat = 5; } }
    if (typeof envVCol === 'function') { col = envVCol(x, z, h, col, inf, slope); if (ENV_MAT >= 0) mat = ENV_MAT; }
    VMAT[id] = mat;
    // concavity AO
    const avg = (hl + hr + hd + hu) / 4, ao = clamp(1 - (avg - h) * 0.35, 0.65, 1.12);
    let shade = ao;
    for (const t of trees) { const dd = dist2(x, z, t[0], t[1]); if (dd < t[2] * t[2]) shade *= 0.78 + 0.22 * Math.sqrt(dd) / t[2]; }
    return col.map(v => v * shade);
  };
  const VCOL = new Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) VCOL[j * N + i] = vcol(i, j);
  for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) {
    const x0 = ox + i * CELL, z0 = oz + j * CELL, x1 = x0 + CELL, z1 = z0 + CELL;
    const i00 = j * N + i, i10 = i00 + 1, i01 = i00 + N, i11 = i01 + 1;
    const flip = (i + j) & 1;
    const tris = flip ? [[i00, i11, i10], [i00, i01, i11]] : [[i00, i01, i10], [i10, i01, i11]];
    for (const t of tris) {
      const P = t.map(id => { const ii = id % N, jj = (id / N) | 0; return [ox + ii * CELL, H[id], oz + jj * CELL]; });
      const m0 = VMAT[t[0]], m1 = VMAT[t[1]], m2 = VMAT[t[2]], mm = m1 === m2 ? m1 : m0; if (mm === 20) mb.glow(m0 === 20 && m1 === 20 && m2 === 20 ? 1.1 : 0.5); else mb.mat(mm);
      mb.triC(P[0], P[1], P[2], VCOL[t[0]], VCOL[t[1]], VCOL[t[2]]);
    }
  }
  mb.mat(0);
  // bake props
  for (const p of props) {
    if (p.kind) { bakeTreeTinted(mb, p.kind, p.x, p.h, p.z, p.s, rnd, p.b === 'snow'); colliders.push({ x: p.x, z: p.z, r: 0.55 * p.s }); }
    else if (rnd() < 0.65) { const cap = p.b === 'snow' ? [0.9, 0.93, 0.98] : (p.b === 'forest' || p.b === 'swamp') && rnd() < 0.6 ? hexRGB(0x4a7a34) : null; bakeRock(mb, p.x, p.h, p.z, p.s, rnd, cap); if (p.s > 0.8) colliders.push({ x: p.x, z: p.z, r: p.s * 0.8 }); }
  }
  // ground detail
  const detail = { forest: 34, plains: 30, desert: 10, snow: 8, mountain: 14, swamp: 26, jungle: 38, volcanic: 14, crystal: 24, badlands: 10, blossom: 30 }[center] || 10;
  for (let q = 0; q < detail; q++) {
    const x = ox + rnd() * CHUNK, z = oz + rnd() * CHUNK, h = sampleH(x, z), b = biomeAt(x, z);
    if (nearCity(x, z, CITY_R + 3) || roadDist(x, z) < 2 || structAt(x, z, 1)) continue;
    if (h < 0.2) { if (b === 'swamp' && h < -0.25 && rnd() < 0.8) bakeLilypad(mb, x, z, rnd); else if (h > -0.4 && (b === 'swamp' || b === 'forest' || b === 'plains')) bakeReeds(mb, x, h, z, rnd); continue; }
    const r = rnd();
    if (b === 'plains') { if (r < 0.6) bakeFlowers(mb, x, h, z, rnd); else bakeBush(mb, x, h, z, 0.8 + rnd() * 0.5, rnd, hexRGB(0x5a9a3a)); }
    else if (b === 'forest') { if (r < 0.4) bakeFern(mb, x, h, z, rnd, hexRGB(0x3f8a34)); else if (r < 0.65) bakeFlowers(mb, x, h, z, rnd); else if (r < 0.85) bakeBush(mb, x, h, z, 0.8 + rnd() * 0.5, rnd, hexRGB(0x3a7a30)); else if (r < 0.93) bakeStump(mb, x, h, z, rnd); else bakeRock(mb, x, h, z, 0.3, rnd, hexRGB(0x4a7a34)); }
    else if (b === 'swamp') { if (r < 0.45) bakeReeds(mb, x, h, z, rnd); else if (r < 0.75) bakeFern(mb, x, h, z, rnd, hexRGB(0x4a6a30)); else bakeStump(mb, x, h, z, rnd); }
    else if (b === 'desert') { if (r < 0.4) bakeBush(mb, x, h, z, 0.5, rnd, hexRGB(0x8a7a40)); else if (r < 0.55) bakeBones(mb, x, h, z, rnd); else bakeRock(mb, x, h, z, 0.25 + rnd() * 0.3, rnd, null); }
    else if (b === 'snow') { if (r < 0.15) bakeCrystal(mb, x, h, z, rnd, hexRGB(0x9adfff)); else bakeRock(mb, x, h, z, 0.3 + rnd() * 0.4, rnd, [0.9, 0.93, 0.98]); }
    else if (b === 'jungle') { if (r < 0.45) bakeFern(mb, x, h, z, rnd, hexRGB(0x2e7a26)); else if (r < 0.75) bakeBush(mb, x, h, z, 1 + rnd() * 0.6, rnd, hexRGB(0x2a6a22)); else if (r < 0.88) bakeFlowers(mb, x, h, z, rnd); else bakeStump(mb, x, h, z, rnd); }
    else if (b === 'volcanic') { if (r < 0.3) bakeCrystal(mb, x, h, z, rnd, rnd() < 0.5 ? hexRGB(0xff5a20) : hexRGB(0xffa030)); else if (r < 0.4) bakeBones(mb, x, h, z, rnd); else bakeRock(mb, x, h, z, 0.3 + rnd() * 0.5, rnd, [0.12, 0.1, 0.1]); }
    else if (b === 'crystal') { if (r < 0.5) bakeCrystal(mb, x, h, z, rnd, [hexRGB(0x9adfff), hexRGB(0xd09aff), hexRGB(0xff9ad8), hexRGB(0x9affd8)][(rnd() * 4) | 0]); else if (r < 0.75) bakeFlowers(mb, x, h, z, rnd); else bakeRock(mb, x, h, z, 0.3 + rnd() * 0.4, rnd, [0.85, 0.85, 0.95]); }
    else if (b === 'badlands') { if (r < 0.3) bakeBush(mb, x, h, z, 0.5, rnd, hexRGB(0x8a6a3a)); else if (r < 0.45) bakeBones(mb, x, h, z, rnd); else bakeRock(mb, x, h, z, 0.3 + rnd() * 0.6, rnd, hexRGB(0xb0582e)); }
    else if (b === 'blossom') { if (r < 0.55) bakeFlowers(mb, x, h, z, rnd); else if (r < 0.8) bakeBush(mb, x, h, z, 0.8 + rnd() * 0.4, rnd, hexRGB(0xe890b0)); else bakeRock(mb, x, h, z, 0.3, rnd, hexRGB(0x7aa850)); }
    else if (b === 'mountain') { if (r < 0.12) bakeCrystal(mb, x, h, z, rnd, rnd() < 0.5 ? hexRGB(0xb07aff) : hexRGB(0x7affd0)); else if (r < 0.5 && h < 18) bakeFlowers(mb, x, h, z, rnd); else bakeRock(mb, x, h, z, 0.3 + rnd() * 0.4, rnd, null); }
  }
  // instanced grass clumps
  const inst = [];
  const gdens = { forest: 1.1, plains: 1.7, desert: 0.05, snow: 0.0, mountain: 0.45, swamp: 0.8, jungle: 1.6, volcanic: 0, crystal: 0.5, badlands: 0.08, blossom: 1.4 }, GD = { low: 0, medium: 0.65, high: 1.3, ultra: 2.0 }[GFX.preset] ?? 1.1;
  for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) {
    const id = j * N + i, inf = INFO[id], h = H[id], x = ox + (i + rnd()) * CELL, z = oz + (j + rnd()) * CELL;
    let dn = (gdens[inf.dom] || 0) * GD * (1 - inf.sn) * (1 - inf.de * 0.9);
    if (insideCity(x, z, 2)) dn *= 0.55;
    if (h < 0.55 || h > 19 || cityStreet(x, z) > 0 || cityBuilt(x, z)) continue;
    { const st = structAt(x, z, 0); if (st && st.type !== 'camp' && st.type !== 'ruins' && st.type !== 'tower') continue; }
    const rd = roadDist(x, z); if (rd < 1.6) continue; if (rd < 2.6) dn *= 0.4;
    const hl = H[j * N + Math.max(0, i - 1)], hr = H[j * N + Math.min(CN, i + 1)]; if (Math.abs(hr - hl) > 1.6) continue;
    while (dn > 0) {
      if (rnd() < dn) {
        const gx = ox + (i + rnd()) * CELL, gz = oz + (j + rnd()) * CELL, gy = h - 0.05;
        const base = VCOL[id];
        const tall = inf.dom === 'plains' ? 0.7 + rnd() * 0.55 : inf.dom === 'swamp' ? 0.75 + rnd() * 0.6 : 0.5 + rnd() * 0.4;
        const v = rnd(), tint = inf.de > 0.4 ? [0.78, 0.7, 0.42] : v < 0.035 ? [0.72, 0.7, 0.36] : [base[0] * (0.85 + rnd() * 0.4), base[1] * (0.95 + rnd() * 0.3), base[2] * (0.8 + rnd() * 0.3)];
        inst.push(gx, gy, gz, rnd() * 6.28, tall * (0.85 + rnd() * 0.3), 0.075 + rnd() * 0.04, rnd(), 0, Math.min(1, tint[0]), Math.min(1, tint[1]), Math.min(1, tint[2]), 0);
      }
      dn -= 1;
    }
  }
  // forage node spawn points
  const fn = { forest: 5, plains: 4, desert: 3, snow: 3, mountain: 4, swamp: 5, jungle: 5, volcanic: 3, crystal: 4, badlands: 3, blossom: 5 }[center] || 3;
  for (let q = 0; q < fn; q++) {
    const x = ox + 2 + rnd() * (CHUNK - 4), z = oz + 2 + rnd() * (CHUNK - 4), h = sampleH(x, z);
    if (h < 0.4 || nearCity(x, z, CITY_R + 6) || structAt(x, z, 1)) continue;
    const b = biomeAt(x, z); const type = pickForage(b, rnd);
    forage.push({ id: `${cx},${cz},${q}`, type, x, z, y: h });
  }
  if (typeof envChunk === 'function') envChunk(mb, { cx, cz, ox, oz, sampleH, colliders, props });
  mb.smooth = GFX.smoothWorld !== false; const mesh = mb.build();
  const grass = uploadGrass(new Float32Array(inst));
  return { cx, cz, ox, oz, H, mesh, grass, colliders, forage, biome: center, trees };
}

function pickForage(b, rnd) {
  const r = rnd();
  const t = {
    forest: [['healing_herb', 0.3], ['mushroom', 0.2], ['berries', 0.18], ['log', 0.17], ['glowcap', 0.05], ['mana_flower', 0.1]],
    plains: [['sunbloom', 0.3], ['healing_herb', 0.3], ['berries', 0.2], ['log', 0.1], ['mana_flower', 0.1]],
    desert: [['cactus_fruit', 0.5], ['ore', 0.4], ['sunbloom', 0.1]],
    snow: [['frost_lily', 0.4], ['ore', 0.35], ['log', 0.15], ['mana_flower', 0.1]],
    mountain: [['ore', 0.6], ['healing_herb', 0.15], ['mana_flower', 0.15], ['log', 0.1]],
    swamp: [['mushroom', 0.3], ['glowcap', 0.2], ['mana_flower', 0.25], ['healing_herb', 0.25]],
    jungle: [['healing_herb', 0.3], ['berries', 0.25], ['mushroom', 0.2], ['log', 0.15], ['mana_flower', 0.1]],
    volcanic: [['ore', 0.8], ['glowcap', 0.2]],
    crystal: [['mana_flower', 0.45], ['ore', 0.35], ['glowcap', 0.2]],
    badlands: [['ore', 0.5], ['cactus_fruit', 0.4], ['sunbloom', 0.1]],
    blossom: [['sunbloom', 0.3], ['healing_herb', 0.3], ['berries', 0.25], ['mana_flower', 0.15]],
  }[b] || [['healing_herb', 1]];
  let acc = 0; for (const [k, p] of t) { acc += p; if (r < acc) return k; }
  return t[0][0];
}

function updateChunks(px, pz, radius = 4, budget = 2) {
  const pcx = Math.floor(px / CHUNK), pcz = Math.floor(pz / CHUNK);
  const want = [];
  for (let dz = -radius; dz <= radius; dz++) for (let dx = -radius; dx <= radius; dx++) {
    if (dx * dx + dz * dz > radius * radius + 2) continue;
    const cx = pcx + dx, cz = pcz + dz;
    if (Math.abs(cx * CHUNK) > WORLD_HALF + CHUNK * 2 || Math.abs(cz * CHUNK) > WORLD_HALF + CHUNK * 2) continue;
    if (!chunks.has(chunkKey(cx, cz))) want.push([dx * dx + dz * dz, cx, cz]);
  }
  want.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < Math.min(budget, want.length); i++) { const c = genChunk(want[i][1], want[i][2]); chunks.set(chunkKey(c.cx, c.cz), c); }
  for (const [k, c] of chunks) { const dx = c.cx - pcx, dz = c.cz - pcz; if (dx * dx + dz * dz > (radius + 1.5) * (radius + 1.5)) { freeMesh(c.mesh); freeMesh(c.grass); chunks.delete(k); } }
  return want.length;
}
function groundY(x, z) {
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK), c = chunks.get(chunkKey(cx, cz));
  if (!c) return terrainHeight(x, z);
  const fi = (x - c.ox) / CELL, fj = (z - c.oz) / CELL, i = clamp(Math.floor(fi), 0, CN - 1), j = clamp(Math.floor(fj), 0, CN - 1);
  const u = fi - i, v = fj - j, N = CN + 1, H = c.H;
  const h00 = H[j * N + i], h10 = H[j * N + i + 1], h01 = H[(j + 1) * N + i], h11 = H[(j + 1) * N + i + 1];
  if (u >= v) return h00 + (h10 - h00) * u + (h11 - h10) * v; // tri (00,11,10)
  return h00 + (h11 - h01) * u + (h01 - h00) * v;              // tri (00,01,11)
}
function nearbyColliders(x, z, out) {
  out.length = 0;
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const c = chunks.get(chunkKey(cx + dx, cz + dz)); if (c) for (const o of c.colliders) out.push(o); }
  staticNear(x, z, out);
  return out;
}
const _cols = [];
// push a circle (x,z,r) out of colliders, returns [x,z]
function resolveCollision(x, z, r) {
  nearbyColliders(x, z, _cols);
  for (const o of _cols) {
    if (o.w) { // AABB
      const nx = clamp(x, o.x - o.w / 2, o.x + o.w / 2), nz = clamp(z, o.z - o.d / 2, o.z + o.d / 2);
      const dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz);
      if (d < r) { if (d > 0.0001) { x = nx + dx / d * r; z = nz + dz / d * r; } else { const ex = o.w / 2 - Math.abs(x - o.x), ez = o.d / 2 - Math.abs(z - o.z); if (ex < ez) x = o.x + (x < o.x ? -1 : 1) * (o.w / 2 + r); else z = o.z + (z < o.z ? -1 : 1) * (o.d / 2 + r); } }
    } else {
      const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), m = r + o.r;
      if (d < m && d > 0.0001) { x = o.x + dx / d * m; z = o.z + dz / d * m; }
    }
  }
  const lim = WORLD_HALF - 15; if (x < 5500) { x = clamp(x, -lim, lim); z = clamp(z, -lim, lim); } // dungeons live in a sealed area beyond the map
  return [x, z];
}

// ---------------- water ----------------
let waterMesh;
function buildWater() {
  const mb = new MB(), S = 4, N = 44, c = hexRGB(0x2f78b0);
  for (let j = -N / 2; j < N / 2; j++) for (let i = -N / 2; i < N / 2; i++) {
    const x0 = i * S, z0 = j * S;
    mb.quad([x0, 0, z0], [x0, 0, z0 + S], [x0 + S, 0, z0 + S], [x0 + S, 0, z0], c.map(v => v * (0.95 + ((i + j) & 1) * 0.06)));
  }
  waterMesh = mb.build();
}

// ---------------- forage node meshes ----------------
const FORAGE = {
  healing_herb: { item: 'healing_herb', n: [1, 3], name: 'Healing Herb', respawn: 90 },
  mushroom: { item: 'mushroom', n: [1, 3], name: 'Mushrooms', respawn: 90 },
  glowcap: { item: 'glowcap', n: [1, 1], name: 'Glowcap', respawn: 200, glow: [0.3, 0.9, 1] },
  berries: { item: 'berries', n: [2, 5], name: 'Berry Bush', respawn: 120 },
  mana_flower: { item: 'mana_flower', n: [1, 2], name: 'Moonpetal', respawn: 150, glow: [0.9, 0.6, 1], night: true },
  sunbloom: { item: 'sunbloom', n: [1, 2], name: 'Sunbloom', respawn: 100 },
  cactus_fruit: { item: 'cactus_fruit', n: [1, 2], name: 'Cactus Fruit', respawn: 120 },
  frost_lily: { item: 'frost_lily', n: [1, 2], name: 'Frost Lily', respawn: 150, glow: [0.6, 0.9, 1] },
  ore: { item: 'iron_ore', n: [1, 3], name: 'Ore Deposit', respawn: 180, extra: [['stone_chunk', 0.8, 1, 3], ['silver_ore', 0.2]] },
  log: { item: 'timber', n: [2, 4], name: 'Fallen Log', respawn: 160 },
};
const forageMeshes = {};
function buildForageMeshes() {
  const rnd = mulberry(42);
  let mb = new MB(); // herb
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; mb.setM(M4.trs(0, 0, 0, 0.5, a, 0, 1, 1, 1)); mb.quad([-0.12, 0, 0], [0.12, 0, 0], [0.08, 0.6, 0.1], [-0.08, 0.6, 0.1], hexRGB(0x3aa84a)); }
  mb.setM(null); mb.box(0, 0.5, 0, 0.15, 0.15, 0.15, hexRGB(0xffffff)); forageMeshes.healing_herb = mb.build();
  mb = new MB(); for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.3, s = 0.7 + i * 0.15; mb.cyl(x, 0, i * 0.1, 0.06 * s, 0.06 * s, 0.25 * s, 5, [0.95, 0.9, 0.8]); mb.sphere(x, 0.28 * s, i * 0.1, 0.22 * s, 0.12 * s, 0.22 * s, 6, hexRGB(0xb04030)); } forageMeshes.mushroom = mb.build();
  mb = new MB(); for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.3; mb.cyl(x, 0, 0, 0.05, 0.05, 0.35, 5, [0.8, 0.95, 1]); mb.sphere(x, 0.38, 0, 0.2, 0.12, 0.2, 6, hexRGB(0x5ae0ff)); } forageMeshes.glowcap = mb.build();
  mb = new MB(); mb.sphere(0, 0.5, 0, 0.8, 0.6, 0.8, 7, hexRGB(0x2f7a34), 0.3, rnd); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = 0.6 + rnd() * 0.2; mb.box(Math.cos(a) * r, 0.3 + rnd() * 0.5, Math.sin(a) * r, 0.14, 0.14, 0.14, hexRGB(0x5a3ab0)); } forageMeshes.berries = mb.build();
  mb = new MB(); mb.cyl(0, 0, 0, 0.03, 0.03, 0.5, 4, hexRGB(0x3a8a3a)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; mb.setM(M4.trs(0, 0.5, 0, 0.9, a, 0, 1, 1, 1)); mb.quad([-0.08, 0, 0], [0.08, 0, 0], [0.1, 0.28, 0], [-0.1, 0.28, 0], hexRGB(0xd8a0ff)); } mb.setM(null); mb.box(0, 0.5, 0, 0.1, 0.1, 0.1, [1, 1, 0.8]); forageMeshes.mana_flower = mb.build();
  mb = new MB(); mb.cyl(0, 0, 0, 0.04, 0.04, 0.8, 4, hexRGB(0x3a8a3a)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; mb.setM(M4.trs(0, 0.85, 0, 1.4, a, 0, 1, 1, 1)); mb.quad([-0.08, 0, 0], [0.08, 0, 0], [0.1, 0.3, 0], [-0.1, 0.3, 0], hexRGB(0xffd23a)); } mb.setM(null); mb.cyl(0, 0.8, 0, 0.12, 0.12, 0.08, 6, hexRGB(0x6a3a1a)); forageMeshes.sunbloom = mb.build();
  mb = new MB(); mb.cyl(0, 0, 0, 0.3, 0.25, 0.9, 6, hexRGB(0x4a8a3a)); mb.sphere(0.15, 0.95, 0, 0.14, 0.14, 0.14, 5, hexRGB(0xe0306a)); mb.sphere(-0.15, 0.85, 0.1, 0.12, 0.12, 0.12, 5, hexRGB(0xe0306a)); forageMeshes.cactus_fruit = mb.build();
  mb = new MB(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; mb.setM(M4.trs(0, 0.1, 0, 1.0, a, 0, 1, 1, 1)); mb.quad([-0.1, 0, 0], [0.1, 0, 0], [0.12, 0.35, 0], [-0.12, 0.35, 0], [0.85, 0.95, 1]); } mb.setM(null); forageMeshes.frost_lily = mb.build();
  mb = new MB(); mb.sphere(0, 0.4, 0, 0.9, 0.7, 0.8, 6, hexRGB(0x6a625a), 0.35, rnd); for (let i = 0; i < 5; i++) { const a = rnd() * 6.28; mb.box(Math.cos(a) * 0.65, 0.4 + rnd() * 0.4, Math.sin(a) * 0.6, 0.22, 0.22, 0.22, i % 2 ? hexRGB(0xd0d6de) : hexRGB(0xc08050)); } forageMeshes.ore = mb.build();
  mb = new MB(); mb.setM(M4.trs(0, 0.32, 0, 0, 0, Math.PI / 2, 1, 1, 1)); mb.cyl(0, -1.2, 0, 0.32, 0.3, 2.4, 7, hexRGB(0x6b4a2e)); mb.setM(null); mb.box(0.3, 0.55, 0, 0.3, 0.3, 0.1, hexRGB(0x3a8a3a)); forageMeshes.log = mb.build();
}
const forageState = {}; // id -> respawn time remaining (persisted)

// ---------------- day / night ----------------
const SKY_KEYS = [
  { t: 0, fog: [0.03, 0.045, 0.1], sun: [0.11, 0.14, 0.28], sky: [0.11, 0.13, 0.27], gr: [0.035, 0.035, 0.065], ex: 1.3, gd: [0.85, 0.93, 1.22] },
  { t: 4.5, fog: [0.03, 0.045, 0.1], sun: [0.11, 0.14, 0.28], sky: [0.11, 0.13, 0.27], gr: [0.035, 0.035, 0.065], ex: 1.3, gd: [0.85, 0.93, 1.22] },
  { t: 6, fog: [0.85, 0.58, 0.48], sun: [1.0, 0.6, 0.38], sky: [0.42, 0.38, 0.5], gr: [0.22, 0.16, 0.15], ex: 1.25, gd: [1.08, 0.98, 0.92] },
  { t: 8, fog: [0.66, 0.79, 0.93], sun: [1.0, 0.93, 0.82], sky: [0.46, 0.53, 0.66], gr: [0.28, 0.25, 0.2], ex: 0.8, gd: [1.03, 1.0, 0.96] },
  { t: 16.5, fog: [0.66, 0.79, 0.93], sun: [1.0, 0.93, 0.82], sky: [0.46, 0.53, 0.66], gr: [0.28, 0.25, 0.2], ex: 0.8, gd: [1.03, 1.0, 0.96] },
  { t: 18.5, fog: [0.95, 0.55, 0.35], sun: [1.0, 0.55, 0.28], sky: [0.48, 0.34, 0.42], gr: [0.24, 0.15, 0.12], ex: 1.2, gd: [1.12, 0.96, 0.88] },
  { t: 20, fog: [0.06, 0.06, 0.14], sun: [0.14, 0.15, 0.3], sky: [0.14, 0.14, 0.3], gr: [0.05, 0.045, 0.08], ex: 1.25, gd: [0.9, 0.93, 1.15] },
  { t: 24, fog: [0.03, 0.045, 0.1], sun: [0.11, 0.14, 0.28], sky: [0.11, 0.13, 0.27], gr: [0.035, 0.035, 0.065], ex: 1.3, gd: [0.85, 0.93, 1.22] },
];
function isNight(t) { return t < 5.5 || t > 19.5; }
const BIOME_WATER = { swamp: [hexRGB(0x1e2e1a), hexRGB(0x4a5a2a)], snow: [hexRGB(0x1a3a5a), hexRGB(0x6ab0d0)], desert: [hexRGB(0x0e4a6a), hexRGB(0x3ac0c8)] };
function applySky(t, biome) {
  let a = SKY_KEYS[0], b = SKY_KEYS[1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) if (t >= SKY_KEYS[i].t && t <= SKY_KEYS[i + 1].t) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  const f = (t - a.t) / Math.max(0.0001, b.t - a.t);
  const e = R.env;
  e.fog = mixRGB(a.fog, b.fog, f); e.sunCol = mixRGB(a.sun, b.sun, f); e.sky = mixRGB(a.sky, b.sky, f); e.ground = mixRGB(a.gr, b.gr, f);
  e.exposure = lerp(a.ex, b.ex, f); e.grade = mixRGB(a.gd, b.gd, f);
  const bf = BIOMES[biome] ? BIOMES[biome].fog : [0, 0, 0];
  e.fog = e.fog.map((v, i) => clamp(v + bf[i] * (isNight(t) ? 0.3 : 1), 0, 1));
  const ang = (t - 6) / 12 * Math.PI;
  let sd = [Math.cos(ang) * 0.75, Math.max(Math.sin(ang), 0.28), 0.42], moon = false;
  if (t < 5.6 || t > 19.4) { sd = [-0.35, 0.8, -0.45]; moon = true; }
  const l = Math.hypot(...sd); e.sunDir = sd.map(v => v / l);
  e.night = clamp(t > 12 ? (t - 18.2) / 1.6 : (6.2 - t) / 1.4, 0, 1);
  e.shadowStr = moon ? 0.55 : 1;
  e.fogNear = 45; e.fogFar = isNight(t) ? 100 : 125;
  e.clouds = biome === 'desert' ? 0.15 : biome === 'swamp' ? 0.5 : 0.38;
  e.wind = biome === 'snow' ? 0.9 : biome === 'mountain' ? 0.8 : biome === 'plains' ? 0.6 : 0.35;
  e.sat = biome === 'swamp' ? 0.92 : 1.04;
  e.water = BIOME_WATER[biome] || [hexRGB(0x0f3a5a), hexRGB(0x3a9ab0)];
  const morning = clamp(1 - Math.abs(t - 6.6) / 2.2, 0, 1), evening = clamp(1 - Math.abs(t - 20) / 1.5, 0, 1);
  e.mist = morning * 0.38 + evening * 0.14 + (biome === 'swamp' ? 0.4 : 0) + (isNight(t) ? 0.08 : 0);
  if (biome === 'swamp') { e.fogNear = 18; e.fogFar = 85; }
  if (biome === 'snow') { e.fogNear = 50; e.fogFar = 135; e.exposure *= 0.64; }
  if (biome === 'desert') { e.exposure *= 0.72; e.fogNear = 55; e.fogFar = 140; }
  if (biome === 'plains') e.exposure *= 0.9;
  // true sky directions (unclamped) for the sky dome
  const st = [Math.cos(ang) * 0.75, Math.sin(ang), 0.42], sl = Math.hypot(...st); e.sunTrue = st.map(v => v / sl);
  const ma = ang + Math.PI, mt = [Math.cos(ma) * 0.6, Math.sin(ma) * 0.9 + 0.2, -0.5], ml = Math.hypot(...mt); e.moonTrue = mt.map(v => v / ml);
  const day = 1 - e.night;
  e.zenith = mixRGB(mixRGB([0.012, 0.02, 0.06], [0.18, 0.36, 0.78], day), e.fog, 0.18);
  if (biome === 'desert') e.zenith = mixRGB(e.zenith, [0.3, 0.45, 0.75], 0.3 * day);
  if (biome === 'swamp') e.zenith = mixRGB(e.zenith, e.fog, 0.5);
  // over-the-shoulder view sees much further
  if (typeof G !== 'undefined' && G.camMode === 'tps' && !G.scene) {
    const sw = biome === 'swamp';
    e.fogNear = sw ? 40 : 110; e.fogFar = sw ? 220 : (isNight(t) ? 380 : 520);
  }
}

// ---------------- cities ----------------
// Four walled towns, each with its own size, street plan, architecture, walls and
// landmarks: Elderwood (timber-framed forest town behind a log palisade), Sunreach
// (a sprawling sandstone desert city of flat roofs, domes and palms around an oasis),
// Frosthollow (steep-roofed stone town with a great longhouse) and Stonepeak (a dark
// fortress city with a castle keep). Gates always sit on the four compass points.
const cityR = c => c.R || CITY_R;
let _cityMeshOnly = false, _cityNoMesh = false; // set while re-baking a city's mesh after it was unloaded
const cityColliders = { push(...os) { if (_cityMeshOnly) return; for (const o of os) addStatic(o); } };
const cityData = [];
const cityGrid = new Set();             // 1 m cells covered by buildings (keeps grass out)
const cgKey = (x, z) => (Math.floor(x) + 4096) * 8192 + (Math.floor(z) + 4096);
function cityBuilt(x, z) { return cityGrid.has(cgKey(x, z)); }
// ---------------- save migration: the world grew (v2) ----------------
for (const B of BOSSES) { B.x = Math.round(B.x * WORLD_K); B.z = Math.round(B.z * WORLD_K); }
const OLD_CITY_POS = { elderwood: [118, -36], sunreach: [302, 70], frosthollow: [-40, -280], stonepeak: [-264, 40] };
function migrateWorld() {
  // older saves used the smaller map: wake up at the nearest town instead of somewhere random
  let best = CITIES[0], bd = 1e18;
  for (const c of CITIES) { const o = OLD_CITY_POS[c.id]; const d = dist2(o[0], o[1], P.x, P.z); if (d < bd) { bd = d; best = c; } }
  if (Math.hypot(P.x, P.z) < 40) { P.x *= WORLD_K; P.z *= WORLD_K; }
  else { P.x = best.x; P.z = best.z + best.R + 6; }
  for (const it of P.inv || []) if (it.cat === 'tmap') { it.x *= WORLD_K; it.z *= WORLD_K; }
  P.worldV = WORLD_V;
  setTimeout(() => UI.msg && UI.msg('🗺️ The world has grown! Cities are bigger and further apart — check your map (M). Your houses and belongings are safe.', '#ffd34a'), 1500);
}

// trees with seasonal-independent leaf colours for the new biomes: "oak:sakura", "birch:prism", "dead:ash"…
function bakeTreeTinted(mb, kind, x, y, z, s, rnd, snowy) {
  const [k, tint] = kind.split(':'); const n0 = mb.v.length;
  bakeTree(mb, k, x, y, z, s, rnd, snowy);
  const T = tint && TREE_TINTS[tint]; if (!T) return;
  const v = mb.v, lt = 0.3 * T[0] + 0.59 * T[1] + 0.11 * T[2];
  for (let i = n0; i < v.length; i += 8) {
    const r = v[i + 3], g = v[i + 4], b = v[i + 5], e = v[i + 6], leaf = (e <= -11.5 && e >= -13.5) || (g > r * 1.08 && g > b * 1.08);
    if (tint === 'ash') { if (!leaf) { v[i + 3] = r * 0.3; v[i + 4] = g * 0.28; v[i + 5] = b * 0.27; } continue; }
    if (!leaf) continue;
    const l = (0.3 * r + 0.59 * g + 0.11 * b) / lt * (tint.startsWith('sakura') ? 1.6 : 1.15);
    v[i + 3] = Math.min(1, T[0] * l); v[i + 4] = Math.min(1, T[1] * l); v[i + 5] = Math.min(1, T[2] * l);
  }
}
