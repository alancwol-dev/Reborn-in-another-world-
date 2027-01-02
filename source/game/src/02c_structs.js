// ============================================================================
//  WORLD STRUCTURES — bandit camps, abandoned camps, ruins, watchtowers,
//  world-boss lairs and the farm fields outside each city. Placed once from a
//  fixed seed, so every player (and every co-op guest) sees the same world.
// ============================================================================
// fast static collider grid (cities + structures)
const staticGrid = new Map(), SGC = 16; let _sgq = 0;
const sgKey = (gx, gz) => gx * 4096 + gz;
let _noStatic = false; // set while re-baking a site whose colliders already exist
function addStatic(o) {
  if (_noStatic) return;
  const r = o.r || 1;
  for (let gx = Math.floor((o.x - r) / SGC); gx <= Math.floor((o.x + r) / SGC); gx++) for (let gz = Math.floor((o.z - r) / SGC); gz <= Math.floor((o.z + r) / SGC); gz++) {
    const k = sgKey(gx, gz); let l = staticGrid.get(k); if (!l) staticGrid.set(k, l = []); l.push(o);
  }
}
function staticNear(x, z, out) {
  const q = ++_sgq, gx0 = Math.floor(x / SGC), gz0 = Math.floor(z / SGC);
  for (let gx = gx0 - 1; gx <= gx0 + 1; gx++) for (let gz = gz0 - 1; gz <= gz0 + 1; gz++) { const l = staticGrid.get(sgKey(gx, gz)); if (l) for (const o of l) if (o._q !== q) { o._q = q; out.push(o); } }
}

// ---- placement ----
const STRUCT_DEF = {
  bandit: { r: 15, name: 'Bandit Camp', icon: '⛺' },
  camp: { r: 9, name: 'Abandoned Camp', icon: '🏕️' },
  ruins: { r: 13, name: 'Ancient Ruins', icon: '🏛️' },
  tower: { r: 7, name: 'Ruined Watchtower', icon: '🗼' },
  lair: { r: 16, name: 'Boss Lair', icon: '💀' },
  fields: { r: 15, name: 'Farm Fields', icon: '🌾' },
  dungeon: { r: 9, name: 'Dungeon Entrance', icon: '🕳️' },
};
const _sGrid = new Map();
function structAt(x, z, pad = 0) {
  const gx = Math.floor(x / 64), gz = Math.floor(z / 64);
  for (let a = gx - 1; a <= gx + 1; a++) for (let b = gz - 1; b <= gz + 1; b++) { const l = _sGrid.get(a * 4096 + b); if (l) for (const s of l) { const R = s.r + pad; if (dist2(x, z, s.x, s.z) < R * R) return s; } }
  return null;
}
function genStructs() {
  const rnd = mulberry(90210), out = [];
  const ok = (x, z, r, minGap = 40, maxH = 19, slope = 5) => {
    if (Math.abs(x) > WORLD_HALF - 40 || Math.abs(z) > WORLD_HALF - 40) return false;
    if (x * x + z * z < 105 * 105) return false;
    if (nearTownSite(x, z, CITY_R + 30 + r)) return false;
    if (roadDist0(x, z) < r + 6) return false;
    const h = rawHeight(x, z); if (h < 1.2 || h > maxH) return false;
    for (const dx of [-r, r]) for (const dz of [-r, r]) { const hh = rawHeight(x + dx, z + dz); if (hh < 0.8 || Math.abs(hh - h) > slope) return false; }
    for (const s of out) if (dist2(x, z, s.x, s.z) < (s.r + r + minGap) ** 2) return false;
    return true;
  };
  // farm fields beside each city's south road
  for (const c of CITIES) {
    const x = c.x + 24, z = c.z + (c.R || CITY_R) + 22;
    const s = { id: 'f_' + c.id, type: 'fields', x, z, r: STRUCT_DEF.fields.r, city: c, plots: [] };
    for (let i = 0; i < 6; i++) { const px = x - 4.2 + (i % 3) * 4.2, pz = z - 2.4 + Math.floor(i / 3) * 4.8; s.plots.push({ id: `${c.id}-p${i}`, x: px, z: pz }); }
    out.push(s);
  }
  // world-boss lairs, searched around the biome centres
  const bossTaken = [];
  for (const B of BOSSES) {
    const centres = BIOME_CENTERS.filter(c => c[0] === B.biome); let placed = null;
    for (let tries = 0; tries < 400 && !placed; tries++) {
      const c = centres[tries % centres.length], a = rnd() * 6.28, rr = 20 + rnd() * 215, x = c[1] + Math.cos(a) * rr, z = c[2] + Math.sin(a) * rr;
      if (biomeAt(x, z) !== B.biome || !ok(x, z, 16, 60, B.biome === 'mountain' || B.biome === 'snow' ? 34 : 19, B.biome === 'mountain' ? 10 : 6)) continue;
      if (bossTaken.some(p => dist2(p[0], p[1], x, z) < 155 * 155)) continue;
      placed = [x, z];
    }
    if (!placed) continue;
    B.x = placed[0]; B.z = placed[1]; bossTaken.push(placed);
    out.push({ id: 'l_' + B.id, type: 'lair', x: B.x, z: B.z, r: STRUCT_DEF.lair.r, boss: B });
  }
  // scattered sites
  const want = { bandit: 20, camp: 22, ruins: 22, tower: 14, dungeon: 16 };
  for (const type in want) {
    let n = 0;
    for (let tries = 0; tries < 3000 && n < want[type]; tries++) {
      const x = (rnd() * 2 - 1) * (WORLD_HALF - 50), z = (rnd() * 2 - 1) * (WORLD_HALF - 50), r = STRUCT_DEF[type].r;
      const b = biomeAt(x, z);
      if (type === 'bandit' && b === 'snow' && rnd() < 0.6) continue;
      if (type === 'dungeon' && out.some(o => o.type === 'dungeon' && dist2(o.x, o.z, x, z) < 235 * 235)) continue; // spread them out
      if (!ok(x, z, r)) continue;
      out.push({ id: `${type[0]}${n}`, type, x, z, r, biome: b, seed: (rnd() * 1e6) | 0 }); n++;
    }
  }
  for (const s of out) {
    s.y = Math.max(1.2, terrainHeight(s.x, s.z));
    const gx = Math.floor(s.x / 64), gz = Math.floor(s.z / 64), k = gx * 4096 + gz; let l = _sGrid.get(k); if (!l) _sGrid.set(k, l = []); l.push(s);
  }
  return out;
}
STRUCTS = genStructs();

// terrain: structures sit on flattened pads
function structFlatten(x, z, h) {
  const s = structAt(x, z, 10); if (!s) return h;
  const d = Math.sqrt(dist2(x, z, s.x, s.z)), t = clamp((d - s.r) / 10, 0, 1), k = t * t * (3 - 2 * t);
  return lerp(s.y, h, k);
}

// ---- meshes ----
function bakeTent(mb, x, y, z, rot, col, torn, rnd) {
  const m = M4.trs(x, y, z, 0, rot, 0, 1, 1, 1); mb.setM(m);
  const w = 3.2, d = 3.6, h = 2.4;
  mb.mat(0);
  if (!torn) { mb.roof(0, 0, 0, w, d, h, col); }
  else { mb.quad([-w / 2, 0, -d / 2], [0, h, -d / 2], [0, h, d / 2 * 0.3], [-w / 2, 0, d / 2 * 0.3], col); mb.quad([0, h * 0.7, -d / 2], [w / 2, 0.2, -d / 2], [w / 2, 0.1, -0.4], [0, h * 0.6, 0.2], col.map(v => v * 0.85)); }
  mb.mat(8); mb.box(0, 0, d / 2 - 0.05, 0.1, h, 0.1, hexRGB(0x5a3a22)); mb.box(0, 0, -d / 2 + 0.05, 0.1, h, 0.1, hexRGB(0x5a3a22)); mb.box(0, h - 0.05, 0, 0.08, 0.08, d, hexRGB(0x5a3a22));
  if (!torn) mb.mat(0).tri([-0.6, 0, d / 2 + 0.01], [0.6, 0, d / 2 + 0.01], [0, h * 0.75, d / 2 + 0.01], col.map(v => v * 0.55));
  mb.box(-1.1, 0, 0.6, 0.9, 0.18, 1.8, hexRGB(0x6a5a44)); // bedroll
  mb.setM(null);
}
function bakeFirepit(mb, x, y, z, lit, rnd) {
  mb.mat(9); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; mb.sphere(x + Math.cos(a) * 0.8, y + 0.08, z + Math.sin(a) * 0.8, 0.22, 0.16, 0.2, 6, hexRGB(0x7a7470), 0.2, rnd, 0.5); }
  mb.mat(8); for (let k = 0; k < 4; k++) { mb.setM(M4.trs(x, y + 0.12, z, 0, k * 0.8, 0.35, 1, 1, 1)); mb.cyl(0, -0.4, 0, 0.08, 0.07, 0.9, 6, hexRGB(lit ? 0x4a2e1a : 0x2a2420)); } mb.setM(null);
  mb.mat(0); if (!lit) mb.cyl(x, y + 0.02, z, 0.5, 0.45, 0.06, 10, hexRGB(0x3a3a3a));
  else { mb.glow(2.2).sphere(x, y + 0.25, z, 0.3, 0.2, 0.3, 7, hexRGB(0xff8a30)).glow(0); }
}
function bakeChest(mb, x, y, z, rot, rich) {
  mb.setM(M4.trs(x, y, z, 0, rot, 0, 1, 1, 1)); mb.mat(8);
  mb.bbox(0, 0, 0, 1.1, 0.6, 0.7, hexRGB(rich ? 0x7a3a2a : 0x6a4a2a), 0.04); mb.bbox(0, 0.6, 0, 1.12, 0.25, 0.72, hexRGB(rich ? 0x8a4a3a : 0x7a5530), 0.06);
  mb.mat(10); for (const sx of [-0.4, 0.4]) mb.box(sx, 0, 0, 0.08, 0.86, 0.74, hexRGB(0xc0a040)); mb.box(0, 0.45, 0.36, 0.14, 0.18, 0.04, hexRGB(0xd8b04a)); mb.mat(0);
  mb.setM(null);
}
function bakeStruct(s) {
  const mb = new MB(), rnd = mulberry(s.seed || s.x * 13 + s.z), y = s.y, lights = [], cols = [], chests = [], fires = [];
  const stone = hexRGB(0x8a847c), moss = hexRGB(0x5a7a3a), wood = hexRGB(0x6a4a2a), dark = hexRGB(0x4a3a2a);
  const col = (x, z, r) => cols.push({ x, z, r });
  if (s.type === 'bandit') {
    // palisade with a gap facing the nearest road
    const gapA = Math.atan2(-s.z, -s.x);
    s.variant = (s.seed || 0) % 3;
    for (let k = 0; k < (s.variant === 0 ? 44 : 0); k++) {
      const a = k / 44 * 6.28; if (Math.abs(angDiff(a, gapA)) < 0.32) continue;
      const px = s.x + Math.cos(a) * (s.r - 1), pz = s.z + Math.sin(a) * (s.r - 1), hh = 2.6 + rnd() * 0.8;
      mb.mat(8).cyl(px, y - 0.3, pz, 0.24, 0.22, hh, 6, wood.map(v => v * (0.85 + rnd() * 0.25))); mb.mat(0).cyl(px, y - 0.3 + hh, pz, 0.22, 0, 0.45, 6, wood.map(v => v * 0.8));
      col(px, pz, 0.6);
    }
    if (s.variant === 0) for (const sd of [-1, 1]) { const a = gapA + sd * 0.38, px = s.x + Math.cos(a) * (s.r - 1), pz = s.z + Math.sin(a) * (s.r - 1); mb.mat(8).cyl(px, y - 0.3, pz, 0.3, 0.3, 4.2, 6, dark); mb.mat(0).sphere(px, y + 4.1, pz, 0.22, 0.26, 0.22, 6, [0.92, 0.9, 0.84]); lights.push({ x: px, y: y + 3.3, z: pz, r: 8, c: [1, 0.55, 0.25], i: 1 }); mb.glow(2.4).box(px, y + 3.1, pz, 0.25, 0.35, 0.25, hexRGB(0xff9a40)).glow(0); }
    const tentCols = [hexRGB(0x7a5a3a), hexRGB(0x6a3a2a), hexRGB(0x5a5a3a)];
    for (let k = 0; k < 4; k++) { const a = gapA + Math.PI + (k - 1.5) * 0.9, tx = s.x + Math.cos(a) * 8.2, tz = s.z + Math.sin(a) * 8.2; bakeTent(mb, tx, y, tz, -a + Math.PI / 2, tentCols[k % 3], false, rnd); col(tx, tz, 1.6); }
    bakeFirepit(mb, s.x, y, s.z, true, rnd); fires.push([s.x, y, s.z]); lights.push({ x: s.x, y: y + 1.2, z: s.z, r: 11, c: [1, 0.6, 0.28], i: 1.6 }); col(s.x, s.z, 1.0);
    mb.mat(8); for (let k = 0; k < 3; k++) { const a = gapA + 0.9 + k * 0.5, bx = s.x + Math.cos(a) * 4.6, bz = s.z + Math.sin(a) * 4.6; mb.setM(M4.trs(bx, y, bz, 0, a, 0, 1, 1, 1)); mb.box(0, 0.35, 0, 1.6, 0.12, 0.4, wood); mb.box(-0.6, 0, 0, 0.12, 0.35, 0.35, wood); mb.box(0.6, 0, 0, 0.12, 0.35, 0.35, wood); mb.setM(null); }
    // weapon rack and crates
    { const a = gapA + Math.PI * 0.55, rx = s.x + Math.cos(a) * 10.5, rz = s.z + Math.sin(a) * 10.5; mb.setM(M4.trs(rx, y, rz, 0, -a, 0, 1, 1, 1)); mb.box(-1, 0, 0, 0.12, 1.6, 0.12, dark); mb.box(1, 0, 0, 0.12, 1.6, 0.12, dark); mb.box(0, 1.3, 0, 2.2, 0.1, 0.12, dark); mb.mat(10); for (let k = 0; k < 4; k++) mb.box(-0.7 + k * 0.45, 0.25, 0.1, 0.06, 1.2, 0.03, hexRGB(0xc0c4ca)); mb.mat(8); mb.setM(null); col(rx, rz, 1.0); }
    for (let k = 0; k < 4; k++) { const a = gapA - 0.9 - k * 0.35, cx = s.x + Math.cos(a) * 10.8, cz = s.z + Math.sin(a) * 10.8; mb.bbox(cx, y, cz, 0.9, 0.85, 0.9, hexRGB(0xa07a4a), 0.05); if (k % 2) mb.bbox(cx, y + 0.85, cz, 0.7, 0.65, 0.7, hexRGB(0x9a7040), 0.05); col(cx, cz, 0.6); }
    mb.mat(0);
    // banner
    { const bx = s.x + Math.cos(gapA + Math.PI) * 3.5, bz = s.z + Math.sin(gapA + Math.PI) * 3.5; mb.cyl(bx, y, bz, 0.07, 0.06, 4.6, 6, dark); mb.swayW(0.8); mb.quad([bx, y + 4.4, bz], [bx + 1.3, y + 4.3, bz], [bx + 1.3, y + 3.3, bz], [bx, y + 3.4, bz], hexRGB(0x8a2020)); mb.swayW(0); mb.glow(0).box(bx + 0.62, y + 3.75, bz + 0.01, 0.32, 0.32, 0.02, [0.92, 0.9, 0.84]); col(bx, bz, 0.2); }
    chests.push({ x: s.x + Math.cos(gapA + Math.PI) * 6, z: s.z + Math.sin(gapA + Math.PI) * 6, rot: -gapA - Math.PI / 2, rich: true, camp: true });
  }
  if (s.type === 'camp') {
    const tc = hexRGB(0x7a6a50);
    bakeTent(mb, s.x - 3.2, y, s.z - 1.5, 0.4, tc.map(v => v * 0.8), true, rnd); col(s.x - 3.2, s.z - 1.5, 1.4);
    if (rnd() < 0.6) { bakeTent(mb, s.x + 3.4, y, s.z - 2.2, -0.5, tc, true, rnd); col(s.x + 3.4, s.z - 2.2, 1.4); }
    bakeFirepit(mb, s.x, y, s.z + 1.2, false, rnd);
    mb.mat(8); for (let k = 0; k < 3; k++) { const bx = s.x + 2.5 + k * 0.5, bz = s.z + 3 + (k % 2) * 0.6; if (k === 1) { mb.setM(M4.trs(bx, y + 0.35, bz, Math.PI / 2, 0.4, 0, 1, 1, 1)); mb.cyl(0, -0.45, 0, 0.36, 0.36, 0.9, 8, hexRGB(0x7a5030)); mb.setM(null); } else mb.cyl(bx, y, bz, 0.36, 0.36, 0.9, 8, hexRGB(0x7a5030)); }
    mb.mat(0); for (let k = 0; k < 5; k++) mb.sphere(s.x - 1.5 + rnd() * 3, y + 0.05, s.z + 3 + rnd() * 2, 0.12, 0.05, 0.3, 5, [0.9, 0.88, 0.8]); // old bones
    mb.sphere(s.x - 1.2, y + 0.18, s.z + 3.6, 0.18, 0.16, 0.2, 6, [0.92, 0.9, 0.82]);
    chests.push({ x: s.x - 0.6, z: s.z - 3.4, rot: 0.2, rich: false });
  }
  if (s.type === 'ruins') {
    // broken walls of an old keep, columns, rubble
    const W = 9 + rnd() * 3, rot = rnd() * 6.28, m = M4.trs(s.x, y, s.z, 0, rot, 0, 1, 1, 1);
    mb.setM(m); mb.mat(9);
    const wallSeg = (x0, z0, x1, z1, h0) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.2); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, wx = lerp(x0, x1, t), wz = lerp(z0, z1, t), hh = h0 * (0.3 + rnd() * 0.9) * (rnd() < 0.15 ? 0.2 : 1); mb.bbox(wx, -0.3, wz, 1.25, hh + 0.3, 1.25, stone.map(v => v * (0.82 + rnd() * 0.22)), 0.08); if (rnd() < 0.5) mb.mat(0).box(wx, hh - 0.02, wz, 1.27, 0.08, 1.27, moss).mat(9); const p = M4.pt(m, wx, 0, wz); col(p[0], p[2], 0.85); } };
    wallSeg(-W / 2, -W / 2, W / 2, -W / 2, 4.2); wallSeg(-W / 2, -W / 2, -W / 2, W / 2, 3.6); wallSeg(W / 2, -W / 2, W / 2, -W / 2 + 3, 2.6); wallSeg(-W / 2, W / 2, -1.2, W / 2, 2.4);
    for (let k = 0; k < 4; k++) { const cx = -W / 4 + (k % 2) * W / 2, cz = -W / 4 + Math.floor(k / 2) * W / 2, hh = k === 2 ? 0 : 2 + rnd() * 3; if (hh) { mb.cyl(cx, 0, cz, 0.42, 0.38, hh, 10, stone); mb.cyl(cx, 0, cz, 0.55, 0.55, 0.3, 10, stone.map(v => v * 0.85)); const p = M4.pt(m, cx, 0, cz); col(p[0], p[2], 0.6); } else { mb.setM(M4.mul(m, M4.trs(cx, 0.4, cz, 0, 0.7, Math.PI / 2, 1, 1, 1))); mb.cyl(0, -1.8, 0, 0.42, 0.42, 3.6, 10, stone); mb.setM(m); } }
    for (let k = 0; k < 14; k++) mb.sphere((rnd() - 0.5) * W * 1.3, 0.1, (rnd() - 0.5) * W * 1.3, 0.2 + rnd() * 0.35, 0.15 + rnd() * 0.2, 0.2 + rnd() * 0.35, 6, stone.map(v => v * 0.9), 0.3, rnd, 0.6);
    mb.mat(0); mb.box(0, -0.05, 0, W * 0.8, 0.1, W * 0.8, stone.map(v => v * 0.7));
    mb.setM(null);
    const cp = M4.pt(m, W / 4, 0, -W / 4 + 0.8); chests.push({ x: cp[0], z: cp[2], rot, rich: rnd() < 0.4 });
  }
  if (s.type === 'tower') {
    const rot = rnd() * 6.28, m = M4.trs(s.x, y, s.z, 0, rot, 0, 1, 1, 1); mb.setM(m); mb.mat(8);
    for (const [px, pz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) { mb.cyl(px, 0, pz, 0.22, 0.2, 7.5 - (px > 0 && pz > 0 ? 2.2 : 0), 6, dark); const p = M4.pt(m, px, 0, pz); col(p[0], p[2], 0.45); }
    for (let k = 0; k < 3; k++) { mb.setM(M4.mul(m, M4.trs(0, 1.6 + k * 2, -1.6, 0, 0, (k % 2 ? 1 : -1) * 0.95, 1, 1, 1))); mb.box(0, -0.06, 0, 4.2, 0.12, 0.12, wood); mb.setM(m); }
    mb.box(0, 5.4, 0, 3.8, 0.2, 3.8, wood);
    for (let k = 0; k < 7; k++) {
      const c = () => wood.map(v => v * (0.8 + rnd() * 0.3));
      if (k !== 3 && k !== 4) mb.box(-1.8 + k * 0.6, 5.6, 1.9, 0.5, 0.9, 0.1, c());
      mb.box(-1.8 + k * 0.6, 5.6, -1.9, 0.5, 0.9, 0.1, c()); mb.box(-1.9, 5.6, -1.8 + k * 0.6, 0.1, 0.9, 0.5, c());
      if (k < 2 || k > 4) mb.box(1.9, 5.6, -1.8 + k * 0.6, 0.1, 0.9, 0.5, c());
    }
    mb.mat(0); mb.roof(0, 7.3 - 0.5, 0, 4.6, 4.6, 1.6, hexRGB(0x5a4a3a)); mb.mat(8);
    // ladder: two rails leaning on the deck edge, rungs spanning between them
    for (const sz of [-0.28, 0.28]) mb.box(2.08, 0, sz, 0.08, 6.5, 0.08, dark);
    for (let k = 0; k < 10; k++) mb.box(2.08, 0.32 + k * 0.56, 0, 0.07, 0.07, 0.6, wood.map(v => v * 1.1));
    mb.setM(null);
    const cp = M4.pt(m, -0.6, 0, 0.5); chests.push({ x: cp[0], z: cp[2], rot, rich: false });
    const dp = M4.pt(m, -0.9, 0, -0.9); chests.push({ x: dp[0], z: dp[2], y: y + 5.5, rot: rot + Math.PI, rich: true, deck: true });
    const lb = M4.pt(m, 2.75, 0, 0), lt = M4.pt(m, 1.35, 0, 0);
    s.ladder = { bx: lb[0], bz: lb[2], tx: lt[0], tz: lt[2], y1: y + 5.5 };
    s.deck = { x: s.x, z: s.z, rot, half: 1.6, y: y + 5.5 };
  }
  if (s.type === 'lair') {
    // standing stones, skulls and braziers around a scorched arena
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28, px = s.x + Math.cos(a) * (s.r - 1.5), pz = s.z + Math.sin(a) * (s.r - 1.5), hh = 2.6 + rnd() * 2.2; mb.mat(9); mb.setM(M4.trs(px, y - 0.3, pz, (rnd() - 0.5) * 0.15, a, (rnd() - 0.5) * 0.15, 1, 1, 1)); mb.bbox(0, 0, 0, 0.7, hh, 1.3, hexRGB(0x5a5660).map(v => v * (0.8 + rnd() * 0.3)), 0.12); mb.setM(null); col(px, pz, 0.8);
      if (k % 2 === 0) { mb.mat(10).cyl(px * 0.86 + s.x * 0.14, y, pz * 0.86 + s.z * 0.14, 0.18, 0.3, 1.2, 8, hexRGB(0x3a3a40)); mb.mat(0).glow(2.8).sphere(px * 0.86 + s.x * 0.14, y + 1.3, pz * 0.86 + s.z * 0.14, 0.3, 0.32, 0.3, 7, hexRGB(0xff5a2a)).glow(0); lights.push({ x: px * 0.86 + s.x * 0.14, y: y + 1.6, z: pz * 0.86 + s.z * 0.14, r: 9, c: [1, 0.42, 0.2], i: 1.3 }); fires.push([px * 0.86 + s.x * 0.14, y + 1.2, pz * 0.86 + s.z * 0.14]); }
      else mb.mat(0).sphere(px * 0.9 + s.x * 0.1, y + 0.2, pz * 0.9 + s.z * 0.1, 0.22, 0.2, 0.24, 7, [0.9, 0.88, 0.8]);
    }
    mb.mat(0).cyl(s.x, y - 0.02, s.z, s.r - 3, s.r - 3, 0.06, 24, hexRGB(0x3a3230));
    for (let k = 0; k < 30; k++) { const a = rnd() * 6.28, r = rnd() * (s.r - 4); mb.sphere(s.x + Math.cos(a) * r, y + 0.04, s.z + Math.sin(a) * r, 0.1 + rnd() * 0.15, 0.05, 0.3, 5, [0.85, 0.82, 0.74]); }
  }
  if (s.type === 'dungeon') {
    // a sunken stone shrine: stepped plinth, pillared portal, stairs descending into darkness
    const rot = rnd() * 6.28, m = M4.trs(s.x, y, s.z, 0, rot, 0, 1, 1, 1), th = (typeof BIOME_THEME !== 'undefined' && BIOME_THEME[s.biome]) || 'crypt';
    const sc = { crypt: 0x76726c, cavern: 0x7a6650, frost: 0x8a98ac, tomb: 0xc4a676, sunken: 0x5e6e5c, grove: 0x6a6a58 }[th], st = hexRGB(sc);
    const rune = { crypt: [0.7, 0.5, 1], cavern: [1, 0.55, 0.25], frost: [0.5, 0.85, 1], tomb: [1, 0.8, 0.35], sunken: [0.4, 1, 0.7], grove: [0.6, 1, 0.4] }[th];
    mb.setM(m); mb.mat(9);
    mb.bbox(0, -0.4, 0, 9, 0.6, 9, st.map(v => v * 0.8), 0.1); mb.bbox(0, 0.2, 0.3, 7, 0.4, 7.4, st.map(v => v * 0.9), 0.08);
    // portal block with a dark opening
    mb.bbox(-1.9, 0.6, -1.2, 1.2, 3.6, 3.2, st, 0.08); mb.bbox(1.9, 0.6, -1.2, 1.2, 3.6, 3.2, st, 0.08);
    mb.bbox(0, 4.2, -1.2, 5.2, 1.0, 3.4, st.map(v => v * 1.05), 0.1); mb.bbox(0, 5.2, -1.2, 3.6, 0.5, 2.6, st.map(v => v * 0.9), 0.08);
    mb.bbox(0, 0.6, -2.6, 2.6, 3.6, 0.4, st.map(v => v * 0.85), 0.05);
    mb.mat(0); mb.box(0, 0.55, -1.1, 2.6, 3.6, 2.8, [0.015, 0.012, 0.02]);   // the dark well of the stairway
    // stairs leading down into the opening
    mb.mat(9); for (let k = 0; k < 5; k++) mb.box(0, 0.55 - k * 0.12, 1.2 - k * 0.5, 2.5, 0.12, 0.5, st.map(v => v * (0.85 - k * 0.1)));
    // carved runes glowing over the arch, flanking statues
    mb.mat(0).glow(1.6); for (let k = -2; k <= 2; k++) mb.box(k * 0.5, 4.6, 0.52, 0.22, 0.3, 0.04, rune); mb.glow(0);
    for (const sx of [-3.6, 3.6]) { mb.mat(9); mb.bbox(sx, 0.6, 1.6, 0.9, 0.8, 0.9, st.map(v => v * 0.85), 0.06); mb.cyl(sx, 1.4, 1.6, 0.28, 0.32, 1.6, 8, st); mb.sphere(sx, 3.25, 1.6, 0.38, 0.42, 0.38, 8, st.map(v => v * 1.05)); mb.mat(10); mb.cyl(sx, 1.4, 2.4, 0.1, 0.12, 1.4, 6, [0.25, 0.22, 0.2]); mb.mat(0).glow(2.4).sphere(sx, 2.95, 2.4, 0.16, 0.24, 0.16, 6, hexRGB(0xff9a40)).glow(0); }
    for (let k = 0; k < 10; k++) { mb.mat(9); mb.sphere((rnd() - 0.5) * 9, 0.2, (rnd() - 0.5) * 9, 0.25 + rnd() * 0.3, 0.2, 0.3, 6, st.map(v => v * 0.85), 0.3, rnd, 0.6); }
    mb.mat(0); mb.setM(null);
    for (const [lx, lz] of [[-2.1, -1.2], [2.1, -1.2]]) { const p = M4.pt(m, lx, 0, lz); col(p[0], p[2], 1.4); }
    { const p = M4.pt(m, 0, 0, -2.4); col(p[0], p[2], 1.2); }
    for (const sx of [-3.6, 3.6]) { const p = M4.pt(m, sx, 0, 1.6), q = M4.pt(m, sx, 0, 2.4); col(p[0], p[2], 0.6); lights.push({ x: q[0], y: y + 3.1, z: q[2], r: 9, c: [1, 0.6, 0.28], i: 1.3 }); fires.push([q[0], y + 2.95, q[2]]); }
    { const p = M4.pt(m, 0, 0, 0.5); lights.push({ x: p[0], y: y + 4.6, z: p[2], r: 6, c: rune, i: 1 }); }
    const dp = M4.pt(m, 0, 0, 1.6), op = M4.pt(m, 0, 0, 4.2); s.door = { x: dp[0], z: dp[2], rot, ox: op[0], oz: op[2] };
  }
  if (s.type === 'fields') {
    // fenced plots, a scarecrow and a shed
    mb.mat(8);
    const fx0 = s.x - 8, fx1 = s.x + 8, fz0 = s.z - 6.5, fz1 = s.z + 6.5;
    const fence = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2); for (let k = 0; k <= n; k++) { const t = k / n; mb.box(lerp(x0, x1, t), y, lerp(z0, z1, t), 0.14, 1.1, 0.14, wood); } const len = Math.hypot(x1 - x0, z1 - z0); mb.setM(M4.trs((x0 + x1) / 2, y, (z0 + z1) / 2, 0, Math.atan2(x1 - x0, z1 - z0), 0, 1, 1, 1)); mb.box(0, 0.75, 0, 0.06, 0.1, len, wood); mb.box(0, 0.4, 0, 0.06, 0.1, len, wood); mb.setM(null); };
    fence(fx0, fz0, fx1, fz0); fence(fx1, fz0, fx1, fz1); fence(fx0, fz1, fx1, fz1); fence(fx0, fz0, fx0, s.z - 1.5); fence(fx0, s.z + 1.5, fx0, fz1);
    mb.mat(5); for (const p of s.plots) { mb.box(p.x, y - 0.05, p.z, 3.2, 0.16, 3.6, hexRGB(0x4a3424)); for (let k = 0; k < 4; k++) mb.box(p.x, y + 0.1, p.z - 1.35 + k * 0.9, 3.0, 0.08, 0.35, hexRGB(0x5a4030)); }
    mb.mat(0);
    // scarecrow
    { const cx = s.x + 6.2, cz = s.z + 4.6; mb.mat(8).box(cx, y, cz, 0.12, 2.2, 0.12, wood); mb.box(cx, y + 1.5, cz, 1.5, 0.1, 0.1, wood); mb.mat(0); mb.rbox(cx, y + 1.0, cz, 0.6, 0.7, 0.3, hexRGB(0x7a5a3a), 0.6); mb.sphere(cx, y + 2.0, cz, 0.22, 0.24, 0.22, 7, hexRGB(0xd8c08a)); mb.cyl(cx, y + 2.15, cz, 0.42, 0.02, 0.35, 8, hexRGB(0xc0a050)); }
    // shed
    { const hx = s.x - 6, hz = s.z - 4.5; mb.mat(8).box(hx, y, hz, 2.4, 2.0, 1.8, wood); mb.mat(0).roof(hx, y + 2.0, hz, 2.8, 2.2, 0.8, hexRGB(0x7a3a2a)); col(hx, hz, 1.3); }
    // sign
    { const sx = s.x - 8.6, sz = s.z + 2.2; mb.mat(8).box(sx, y, sz, 0.1, 1.5, 0.1, wood); mb.box(sx, y + 1.1, sz + 0.2, 0.08, 0.5, 1.2, hexRGB(0xc8a870)); mb.mat(0); col(sx, sz, 0.2); }
  }
  if (typeof bakeStructExtra === 'function') bakeStructExtra(s, mb, rnd, y, col, chests, lights, fires);
  for (const c of chests) { bakeChest(mb, c.x, c.y ?? terrainHeight(c.x, c.z), c.z, c.rot, c.rich); if (c.y === undefined) col(c.x, c.z, 0.6); }
  s.mesh = mb.build(); s.lights = lights; s.chests = chests; s.fires = fires;
  for (const c of cols) { c.cam = s.type === 'tower' || s.type === 'ruins' ? 0 : 0; addStatic(c); }
  s.built = true;
}
function ensureStructsNear(x, z, R = 240) { for (const s of STRUCTS) if (!s.built && dist2(x, z, s.x, s.z) < R * R) bakeStruct(s); }
function drawStructs(target, rad) {
  R.detail = 0.45;
  for (const s of STRUCTS) { if (!s.built || !s.mesh || dist2(s.x, s.z, target[0], target[2]) > (rad + s.r) ** 2) continue; R.drawMesh(s.mesh, M4.ident()); }
}

// ---------------- climbing watchtower ladders ----------------
function deckLocal(d, x, z) { const dx = x - d.x, dz = z - d.z, c = Math.cos(d.rot), s = Math.sin(d.rot); return [dx * c - dz * s, dx * s + dz * c]; }
function deckWorld(d, lx, lz) { const c = Math.cos(d.rot), s = Math.sin(d.rot); return [d.x + lx * c + lz * s, d.z - lx * s + lz * c]; }
function deckClamp(nx, nz) { const d = P.deck.deck, [lx, lz] = deckLocal(d, nx, nz); return deckWorld(d, clamp(lx, -d.half, d.half), clamp(lz, -d.half, d.half)); }
function startClimb(s, up) {
  const L = s.ladder; if (!L || P.climb) return;
  P.climb = { s, up, t: 0, dur: 1.9, y0: up ? groundY(L.bx, L.bz) : L.y1, y1: up ? L.y1 : groundY(L.bx, L.bz), y: P.y };
  P.deck = null; P.dash = null; AUDIO.sfx('step_wood', 0.7);
}
function climbTick(dt) {
  const c = P.climb, L = c.s.ladder; c.t += dt;
  const k = Math.min(1, c.t / c.dur), e = k * k * (3 - 2 * k);
  // stand at the foot of the ladder, rise, then step onto the deck (or the reverse)
  const ladX = L.bx * 0.72 + L.tx * 0.28, ladZ = L.bz * 0.72 + L.tz * 0.28;
  const [ax, az, bx, bz] = c.up ? [L.bx, L.bz, L.tx, L.tz] : [L.tx, L.tz, L.bx, L.bz];
  const hk = c.up ? clamp((k - 0.85) / 0.15, 0, 1) : clamp(k / 0.15, 0, 1);
  const lx = c.up ? (k < 0.15 ? lerp(ax, ladX, k / 0.15) : lerp(ladX, bx, hk)) : (k < 0.15 ? lerp(ax, ladX, hk) : lerp(ladX, bx, clamp((k - 0.85) / 0.15, 0, 1)));
  const lz = c.up ? (k < 0.15 ? lerp(az, ladZ, k / 0.15) : lerp(ladZ, bz, hk)) : (k < 0.15 ? lerp(az, ladZ, hk) : lerp(ladZ, bz, clamp((k - 0.85) / 0.15, 0, 1)));
  P.x = lx; P.z = lz; c.y = lerp(c.y0, c.y1, e);
  P.rot = Math.atan2(L.tx - L.bx, L.tz - L.bz); P.walk = 0.6; P.phase += dt * 6;
  if (Math.random() < dt * 3) AUDIO.sfx('step_wood', 0.5, null, { gap: 200 });
  if (k >= 1) { P.climb = null; P.deck = c.up ? c.s : null; if (c.up) UI.msg('🗼 You climbed the watchtower. Look out over the land!', '#ffd34a'); }
}
