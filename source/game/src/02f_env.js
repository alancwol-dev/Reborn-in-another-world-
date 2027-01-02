// ============================================================================
//  LIVING ENVIRONMENTS — rivers that wind through the land (with shallow fords
//  where roads cross), desert oases, icy ravines, snowy peaks, spider groves
//  with webbed trees, cocoons, egg sacs and a spider cave, plus far richer props
//  for every biome. Existing towns, camps, lairs and dungeons never move:
//  new terrain is routed around them.
// ============================================================================
var ENV_ON = false;
const ENV = { rivers: [], segGrid: new Map(), oases: [], ravines: [], groves: [] };
const ENV_SG = 32, envKey = (gx, gz) => gx * 4096 + gz;

// ---------------- river routing (A* over a coarse cost grid) ----------------
function envRoute(from, to) {
  const G = 8, H0 = -WORLD_HALF, N = Math.floor(WORLD_HALF * 2 / G) + 1, cost = ENV._cost || (ENV._cost = new Float32Array(N * N).fill(-1));
  const C = (i, j) => {
    const id = j * N + i; if (cost[id] >= 0) return cost[id];
    const x = H0 + i * G, z = H0 + j * G; let c = 1;
    if (x * x + z * z < 90 * 90) c = 1e6;
    else if (CITIES.some(cc => dist2(x, z, cc.x, cc.z) < ((cc.R || CITY_R) + 34) ** 2)) c = 1e6;
    else if (structAt(x, z, 18)) c = 1e6;
    else { const h = rawHeight(x, z); c = 1 + Math.max(0, h) * 0.35 + (roadDist0(x, z) < 8 ? 25 : 0); const b = biomeAt(x, z); if (b === 'desert' || b === 'volcanic' || b === 'badlands') c += 6; if (h < -0.5) c = 0.4; }
    return cost[id] = c;
  };
  const gi = p => [clamp(Math.round((p[0] - H0) / G), 0, N - 1), clamp(Math.round((p[1] - H0) / G), 0, N - 1)];
  const [si, sj] = gi(from), [ti, tj] = gi(to), S = sj * N + si, T = tj * N + ti;
  const gs = new Float32Array(N * N).fill(1e12), came = new Int32Array(N * N).fill(-1), closed = new Uint8Array(N * N);
  const heap = []; const push = (f, id) => { heap.push([f, id]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  gs[S] = 0; push(0, S); let found = false, guard = 0;
  while (heap.length && guard++ < N * N * 2) {
    const [, id] = pop(); if (closed[id]) continue; closed[id] = 1; if (id === T) { found = true; break; }
    const i = id % N, j = (id / N) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
      const nid = nj * N + ni; if (closed[nid]) continue; const c = C(ni, nj); if (c >= 1e6) continue;
      const g = gs[id] + c * (di && dj ? 1.414 : 1); if (g < gs[nid]) { gs[nid] = g; came[nid] = id; push(g + Math.hypot(ni - ti, nj - tj) * 0.9, nid); }
    }
  }
  if (!found) return null;
  let pts = []; for (let id = T; id >= 0; id = came[id]) pts.push([H0 + (id % N) * G, H0 + ((id / N) | 0) * G]);
  pts.reverse();
  for (let k = 0; k < 3; k++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(pts[pts.length - 1]); pts = o; }
  // gentle meander
  return pts.map(([x, z], i) => [x + (vnoise(x * 0.02, z * 0.02, 301) - 0.5) * 7, z + (vnoise(x * 0.02, z * 0.02, 302) - 0.5) * 7]);
}
function envAddRiver(name, from, to, w0, w1) {
  const pts = envRoute(from, to); if (!pts || pts.length < 4) return;
  const R = { name, pts, segs: [] }; ENV.rivers.push(R);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], t = i / (pts.length - 1), s = { ax: a[0], az: a[1], bx: b[0], bz: b[1], w: w0 + (w1 - w0) * t, r: R };
    R.segs.push(s);
    for (let gx = Math.floor((Math.min(a[0], b[0]) - 40) / ENV_SG); gx <= Math.floor((Math.max(a[0], b[0]) + 40) / ENV_SG); gx++) for (let gz = Math.floor((Math.min(a[1], b[1]) - 40) / ENV_SG); gz <= Math.floor((Math.max(a[1], b[1]) + 40) / ENV_SG); gz++) {
      const k = envKey(gx, gz); let l = ENV.segGrid.get(k); if (!l) ENV.segGrid.set(k, l = []); l.push(s);
    }
  }
}
// nearest river: { d, w, dx, dz } (dx/dz = flow direction)
function riverAt(x, z) {
  const l = ENV.segGrid.get(envKey(Math.floor(x / ENV_SG), Math.floor(z / ENV_SG))); if (!l) return null;
  let best = null, bd = 1e9;
  for (const s of l) { const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1, t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / L2, 0, 1), px = s.ax + dx * t, pz = s.az + dz * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = s; } }
  if (!best) return null; const L = Math.hypot(best.bx - best.ax, best.bz - best.az) || 1;
  return { d: bd, w: best.w, dx: (best.bx - best.ax) / L, dz: (best.bz - best.az) / L };
}
function segDist(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
const smooth01 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function groveAt(x, z) { for (const g of ENV.groves) { const d = Math.sqrt(dist2(x, z, g.x, g.z)); if (d < g.r) return { g, k: 1 - smooth01((d - g.r * 0.35) / (g.r * 0.65)) }; } return null; }

// ---------------- terrain shaping (hooked into rawHeight) ----------------
function envHeight(x, z, h, w) {
  if (!ENV_ON) return h;
  let out = h;
  // rivers: a channel below the waterline, banks easing up to the land
  const r = riverAt(x, z);
  if (r && r.d < r.w + 30) {
    const bank = 6 + Math.max(0, h) * 1.3, inner = r.d < r.w ? -0.3 - 0.9 * (1 - (r.d / r.w) ** 2) : -0.3;
    const carved = lerp(inner, h, smooth01((r.d - r.w) / bank));
    if (carved < out) { out = carved; if (r.d < r.w + 3 && roadDist(x, z) < 6) out = Math.max(out, -0.32); } // shallow ford under roads
  }
  // desert oases: a sunken pool ringed by a green bank
  for (const o of ENV.oases) { const d = Math.sqrt(dist2(x, z, o.x, o.z)); if (d < o.r + 10) out = Math.min(out, lerp(-0.8 + (d / o.r) ** 2 * 0.6, h, smooth01((d - o.r * 0.8) / 10))); }
  // frozen ravines: deep, narrow, steep-walled cuts with a level floor
  for (const v of ENV.ravines) {
    const d = segDist(x, z, v.a, v.b); if (d > v.fw + v.ww) continue;
    const along = clamp(((x - v.a[0]) * (v.b[0] - v.a[0]) + (z - v.a[1]) * (v.b[1] - v.a[1])) / v.L2, 0, 1), endK = smooth01(Math.min(along, 1 - along) * 8);
    const floor = Math.max(0.9, h - v.depth * endK), wob = (vnoise(x * 0.3, z * 0.3, 411) - 0.5) * 1.2;
    out = Math.min(out, lerp(floor, h, smooth01((d - v.fw + wob) / v.ww)));
  }
  // chilly peaks rising out of the tundra, kept clear of towns, roads and sites
  if ((w.snow || 0) > 0.45) {
    let k = smooth01(((w.snow || 0) - 0.45) / 0.35);
    if (k > 0) { const rd = roadDist0(x, z); k *= smooth01((rd - 22) / 30); }
    if (k > 0 && CITIES.some(c => dist2(x, z, c.x, c.z) < ((c.R || CITY_R) + 70) ** 2)) k = 0;
    if (k > 0 && structAt(x, z, 30)) k *= structAt(x, z, 12) ? 0 : 0.35;
    if (k > 0) { const rr = 1 - Math.abs(fbm(x * 0.011, z * 0.011, 4, 404) * 2 - 1); out += rr * rr * rr * 30 * k; }
  }
  return out;
}

// ---------------- placing features (once, deterministically) ----------------
function envFind(n, test, seed, minGap = 120) {
  const rnd = mulberry(seed), out = [];
  for (let t = 0; t < 4000 && out.length < n; t++) {
    const x = (rnd() * 2 - 1) * (WORLD_HALF - 70), z = (rnd() * 2 - 1) * (WORLD_HALF - 70);
    if (out.some(o => dist2(o.x, o.z, x, z) < minGap * minGap)) continue;
    if (CITIES.some(c => dist2(x, z, c.x, c.z) < ((c.R || CITY_R) + 45) ** 2) || x * x + z * z < 150 * 150) continue;
    const o = test(x, z, rnd); if (o) out.push(o);
  }
  return out;
}
(function envSetup() {
  try {
    envAddRiver('Silverrun', [-300, -470], [-200, 585], 2.2, 5.2);
    envAddRiver('Amberflow', [60, -330], [590, -60], 2.0, 4.6);
    envAddRiver('Mossbrook', [-470, 250], [-300, 590], 2.0, 4.4);
    envAddRiver('Reedwater', [150, 200], [250, 590], 2.0, 4.8);
    ENV.oases = envFind(5, (x, z) => { const w = biomeWeights(x, z); if ((w.desert || 0) < 0.6 || structAt(x, z, 20) || roadDist0(x, z) < 14) return null; return { x, z, r: 9 }; }, 515, 110);
    ENV.ravines = envFind(4, (x, z, rnd) => {
      const w = biomeWeights(x, z); if ((w.snow || 0) < 0.62 || structAt(x, z, 40) || roadDist0(x, z) < 32) return null;
      const a = rnd() * 3.14, L = 70 + rnd() * 30, A = [x - Math.cos(a) * L / 2, z - Math.sin(a) * L / 2], B = [x + Math.cos(a) * L / 2, z + Math.sin(a) * L / 2];
      for (const p of [A, B]) { if (structAt(p[0], p[1], 22) || roadDist0(p[0], p[1]) < 22 || (biomeWeights(p[0], p[1]).snow || 0) < 0.45) return null; }
      return { x, z, a: A, b: B, L2: L * L, fw: 2.6, ww: 4.5, depth: 11 };
    }, 616, 120);
    ENV.groves = envFind(4, (x, z) => { const w = biomeWeights(x, z); if ((w.forest || 0) + (w.jungle || 0) + (w.swamp || 0) * 0.6 < 0.6 || structAt(x, z, 20) || roadDist0(x, z) < 20) return null; const r = riverAt(x, z); if (r && r.d < 22) return null; let R = 30; for (const s of STRUCTS) { const d = Math.sqrt(dist2(x, z, s.x, s.z)) - s.r - 4; if (d < R) R = d; } if (R < 18) return null; return { x, z, r: R }; }, 717, 130);
  } catch (e) { console.warn('env setup', e); }
  ENV_ON = true;
  // the spider caves at the heart of each grove are dungeons of their own
  ENV.groves.forEach((g, i) => {
    const s = { id: 'sc' + i, type: 'dungeon', nest: true, x: g.x, z: g.z, r: 9, biome: 'forest', seed: 7700 + i };
    s.y = Math.max(1.2, terrainHeight(s.x, s.z)); g.cave = s;
    STRUCTS.push(s); const k = Math.floor(s.x / 64) * 4096 + Math.floor(s.z / 64); let l = _sGrid.get(k); if (!l) _sGrid.set(k, l = []); l.push(s);
  });
})();

// ---------------- terrain colours (hooked into the chunk vertex colours) ----------------
var ENV_MAT = -1;
function envVCol(x, z, h, col, inf, slope) {
  ENV_MAT = -1; if (!ENV_ON) return col;
  const r = riverAt(x, z);
  if (r && r.d < r.w + 4 && h < 0.9) { // pebbly, muddy banks and a dark bed
    const peb = vnoise(x * 2.1, z * 2.1, 9), c = h < -0.2 ? [0.24, 0.22, 0.18] : mixRGB([0.42, 0.36, 0.28], [0.58, 0.55, 0.5], peb);
    col = mixRGB(col, c, clamp(1 - (r.d - r.w) / 4, 0.3, 0.85)); ENV_MAT = 5;
  }
  for (const o of ENV.oases) { const d = Math.sqrt(dist2(x, z, o.x, o.z)); if (d < o.r + 9 && h > -0.2) { col = mixRGB(col, [0.32, 0.55, 0.22], clamp(1 - (d - o.r) / 9, 0, 0.85)); ENV_MAT = 6; } }
  for (const v of ENV.ravines) { const d = segDist(x, z, v.a, v.b); if (d < v.fw + v.ww + 1) {
    if (d < v.fw * 0.6) col = mixRGB([0.72, 0.86, 0.96], [0.9, 0.96, 1], vnoise(x, z, 3)), ENV_MAT = 3;          // frozen stream
    else if (slope > 0.6) col = mixRGB([0.46, 0.52, 0.6], [0.6, 0.68, 0.78], vnoise(x * 0.5, z * 0.5, 4)), ENV_MAT = 4; // blue-grey rock walls
  } }
  const g = groveAt(x, z);
  if (g) { const web = vnoise(x * 0.8, z * 0.8, 71) > 0.72; col = mixRGB(col, web ? [0.78, 0.78, 0.8] : mixRGB(col, [0.16, 0.16, 0.14], 0.65), g.k * (web ? 0.6 : 0.8)); }
  return col;
}

// ---------------- props ----------------
const ENVC = { web: [0.86, 0.86, 0.9], webD: [0.7, 0.7, 0.74], bark: [0.36, 0.26, 0.18], barkD: [0.24, 0.17, 0.12], moss: [0.3, 0.5, 0.22], sand: [0.82, 0.68, 0.46], cactus: [0.36, 0.5, 0.32], ice: [0.72, 0.88, 1], snow: [0.92, 0.95, 0.99] };
const envTube = (mb, pts, r, col, sides = 3) => HD.tube(mb, pts, r, col, sides, 1, false);
function envWeb(mb, A, B, y0, y1, rnd) { // a radial orb web stretched between two anchor points
  const cx = (A[0] + B[0]) / 2, cz = (A[2] + B[2]) / 2, cy = (y0 + y1) / 2, hw = Math.hypot(B[0] - A[0], B[2] - A[2]) / 2 * 0.92, hh = (y1 - y0) / 2, ux = (B[0] - A[0]) / (hw * 2 / 0.92), uz = (B[2] - A[2]) / (hw * 2 / 0.92);
  const P = (a, r) => [cx + ux * Math.cos(a) * hw * r, cy + Math.sin(a) * hh * r, cz + uz * Math.cos(a) * hw * r], sp = 9;
  for (let k = 0; k < sp; k++) { const a = k / sp * 6.2832 + rnd() * 0.2; envTube(mb, [P(a, 0.02), P(a, 1)], 0.008, ENVC.web); }
  for (let ring = 1; ring <= 6; ring++) { const rr = ring / 6.4, pts = []; for (let k = 0; k <= sp; k++) { const a = k / sp * 6.2832, sag = 1 - 0.06 * Math.sin(k * 1.7 + ring); pts.push(P(a, rr * sag)); } envTube(mb, pts, 0.006, ring % 2 ? ENVC.web : ENVC.webD); }
  envTube(mb, [P(0.2, 1), A.map((v, i) => i === 1 ? y1 + 0.2 : v)], 0.01, ENVC.webD); envTube(mb, [P(3.3, 1), B.map((v, i) => i === 1 ? y0 + 0.2 : v)], 0.01, ENVC.webD);
}
function envCocoon(mb, x, y, z, s, rnd) {
  mb.sphere(x, y, z, 0.22 * s, 0.45 * s, 0.22 * s, 9, [0.88, 0.87, 0.84], 0.15, rnd);
  for (let k = 0; k < 6; k++) { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, a = t * 9 + k; pts.push([x + Math.cos(a) * 0.23 * s * Math.sin(t * 3.14 + 0.2), y - 0.42 * s + t * 0.84 * s, z + Math.sin(a) * 0.23 * s * Math.sin(t * 3.14 + 0.2)]); } envTube(mb, pts, 0.008, ENVC.webD); }
  envTube(mb, [[x, y + 0.43 * s, z], [x, y + 1.6, z]], 0.008, ENVC.web);
}
function envEggs(mb, x, y, z, rnd) { mb.glow(0.25); for (let k = 0; k < 7; k++) { const a = rnd() * 6.28, r = rnd() * 0.35; mb.sphere(x + Math.cos(a) * r, y + 0.12 + rnd() * 0.1, z + Math.sin(a) * r, 0.11, 0.1, 0.11, 7, [0.92, 0.9, 0.76]); } mb.glow(0); for (let k = 0; k < 6; k++) { const a = k * 1.05; envTube(mb, [[x, y + 0.25, z], [x + Math.cos(a) * 0.7, y + 0.01, z + Math.sin(a) * 0.7]], 0.007, ENVC.web); } }
function envLog(mb, x, y, z, rnd, L, r) {
  const a = rnd() * 3.14, dx = Math.cos(a) * L / 2, dz = Math.sin(a) * L / 2;
  HD.tube(mb, [[x - dx, y + r * 0.8, z - dz], [x, y + r * 0.85, z], [x + dx, y + r * 0.75, z + dz]], [r, r * 1.02, r * 0.9], t => HD.mix(ENVC.bark, ENVC.barkD, Math.abs(Math.sin(t * 17)) * 0.6), 9);
  for (const s of [-1, 1]) mb.sphere(x + s * dx, y + r * 0.8, z + s * dz, r * 0.92, r * 0.92, r * 0.92, 8, [0.68, 0.52, 0.34]); // pale cut ends
  for (let k = 0; k < 4; k++) { const t = rnd() - 0.5; mb.sphere(x + dx * t * 2, y + r * 1.6, z + dz * t * 2, r * 0.5, r * 0.18, r * 0.5, 6, ENVC.moss); }
  for (let k = 0; k < 3; k++) { const t = rnd() - 0.5, px = x + dx * t * 2 + Math.sin(a) * r, pz = z + dz * t * 2 - Math.cos(a) * r; mb.sphere(px, y + r * 0.9, pz, 0.12, 0.04, 0.12, 6, [0.82, 0.62, 0.38]); }  // shelf fungus
}
function envMushrooms(mb, x, y, z, rnd) { const red = rnd() < 0.5; for (let k = 0; k < 3 + ((rnd() * 4) | 0); k++) { const a = rnd() * 6.28, r = rnd() * 0.5, h = 0.12 + rnd() * 0.2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; mb.cyl(px, y, pz, 0.03, 0.025, h, 5, [0.92, 0.9, 0.82]); mb.sphere(px, y + h, pz, 0.09 + h * 0.3, 0.05 + h * 0.15, 0.09 + h * 0.3, 7, red ? [0.78, 0.16, 0.12] : [0.6, 0.42, 0.26]); if (red) mb.sphere(px + 0.03, y + h + 0.05, pz, 0.015, 0.01, 0.015, 4, [1, 1, 1]); } }
function envSaguaro(mb, x, y, z, s, rnd) {
  const c = ENVC.cactus, rib = (pt, u) => (((u * 12) | 0) % 2 ? c : HD.sh(c, 0.82));
  HD.part(mb, [[y, 0.2 * s, 0.2 * s, 0.2 * s, x, z], [y + 3.4 * s, 0.17 * s, 0.17 * s, 0.17 * s, x, z]], { nu: 12, dens: 4, capB: true, paint: rib });
  for (let k = 0; k < 1 + ((rnd() * 2.5) | 0); k++) { const sd = k % 2 ? 1 : -1, a = rnd() * 6.28, hy = y + (1.2 + rnd() * 1.2) * s, ox = Math.cos(a) * sd, oz = Math.sin(a) * sd;
    HD.tube(mb, [[x, hy, z], [x + ox * 0.45 * s, hy + 0.05, z + oz * 0.45 * s], [x + ox * 0.55 * s, hy + 0.5 * s, z + oz * 0.55 * s], [x + ox * 0.55 * s, hy + 1.2 * s, z + oz * 0.55 * s]], 0.13 * s, c, 8); }
  if (rnd() < 0.4) { mb.glow(0.2); mb.sphere(x, y + 3.45 * s, z, 0.08, 0.06, 0.08, 5, [1, 0.95, 0.75]); mb.glow(0); }
}
function envBarrel(mb, x, y, z, rnd) { for (let k = 0; k < 1 + ((rnd() * 3) | 0); k++) { const a = rnd() * 6.28, r = rnd() * 0.5, s = 0.18 + rnd() * 0.16, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; mb.sphere(px, y + s * 0.8, pz, s, s * 1.1, s, 10, ENVC.cactus.map(v => v * (0.9 + rnd() * 0.2))); mb.sphere(px, y + s * 1.9, pz, s * 0.35, s * 0.15, s * 0.35, 6, rnd() < 0.5 ? [0.95, 0.4, 0.5] : [1, 0.85, 0.3]); } }
function envPricklyPear(mb, x, y, z, rnd) { const pad = (px, py, pz, a, s) => { mb.setM(M4.trs(px, py, pz, 0, a, (rnd() - 0.5) * 0.6, 1, 1, 1)); mb.sphere(0, 0, 0, 0.22 * s, 0.28 * s, 0.05, 8, [0.36, 0.56, 0.3]); mb.setM(null); }; for (let k = 0; k < 5; k++) { const a = rnd() * 6.28; pad(x + Math.cos(a) * 0.2, y + 0.25 + (k > 2 ? 0.4 : 0), z + Math.sin(a) * 0.2, a, 1 + rnd() * 0.3); } mb.sphere(x, y + 0.9, z, 0.06, 0.06, 0.06, 5, [0.75, 0.2, 0.4]); }
function envOcotillo(mb, x, y, z, rnd) { for (let k = 0; k < 7; k++) { const a = rnd() * 6.28, l = 1.6 + rnd() * 1.2; HD.tube(mb, HD.path([x, y, z], [Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35], l, 4, -0.05), t => 0.035 * (1 - t * 0.7), t => t > 0.85 ? [0.9, 0.3, 0.2] : [0.38, 0.32, 0.22], 4); } }
function envTumble(mb, x, y, z, rnd) { const s = 0.35 + rnd() * 0.2; for (let k = 0; k < 10; k++) { const a = rnd() * 6.28, b = rnd() * 3.14; envTube(mb, [[x + Math.cos(a) * s, y + s + Math.cos(b) * s, z + Math.sin(a) * s], [x - Math.cos(a) * s, y + s - Math.cos(b) * s, z - Math.sin(a) * s]], 0.012, [0.68, 0.55, 0.36]); } }
function envHoodoo(mb, x, y, z, rnd, cols) { const s = 1 + rnd() * 1.2, c = [0.78, 0.55, 0.36]; let yy = y; for (let k = 0; k < 4; k++) { const r = (1.1 - k * 0.18 + rnd() * 0.2) * s, h = (1 + rnd() * 0.8) * s; mb.mat(4); mb.sphere(x, yy + h * 0.5, z, r, h * 0.62, r, 9, HD.mix(c, [0.92, 0.75, 0.55], k % 2 * 0.5), 0.2, rnd); yy += h * 0.9; } mb.sphere(x, yy + 0.25 * s, z, 0.9 * s, 0.35 * s, 0.9 * s, 9, [0.5, 0.36, 0.26], 0.15, rnd); mb.mat(0); cols.push({ x, z, r: 1.2 * s }); }
function envArch(mb, x, y, z, rnd, cols) { const a = rnd() * 3.14, s = 1.3 + rnd() * 0.6, c = [0.8, 0.5, 0.32], pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10, an = t * 3.14; pts.push([x + Math.cos(a) * Math.cos(an) * 4 * s, y + Math.sin(an) * 4.5 * s - 0.3, z + Math.sin(a) * Math.cos(an) * 4 * s]); } mb.mat(4); HD.tube(mb, pts, t => (1.1 - Math.sin(t * 3.14) * 0.45) * s, t => HD.mix(c, [0.95, 0.72, 0.5], Math.abs(Math.sin(t * 9)) * 0.4), 8); mb.mat(0); for (const sd of [-1, 1]) cols.push({ x: x + Math.cos(a) * 4 * s * sd, z: z + Math.sin(a) * 4 * s * sd, r: 1.2 * s }); }
function envIcicles(mb, x, y, z, n, spread, rnd, len = 0.6) { mb.glow(0.12); for (let k = 0; k < n; k++) { const px = x + (rnd() - 0.5) * spread, pz = z + (rnd() - 0.5) * spread, l = len * (0.4 + rnd()); mb.cyl(px, y - l, pz, 0, 0.05 + l * 0.05, l, 5, ENVC.ice.map(v => v * (0.92 + rnd() * 0.1))); } mb.glow(0); }
function envIceRock(mb, x, y, z, s, rnd, cols) { mb.mat(4); mb.sphere(x, y + s * 0.4, z, s, s * 0.7, s * 0.9, 9, [0.58, 0.66, 0.76], 0.25, rnd); mb.mat(3); mb.sphere(x, y + s * 0.85, z, s * 0.85, s * 0.3, s * 0.75, 8, ENVC.snow, 0.15, rnd); mb.mat(0); envIcicles(mb, x, y + s * 0.55, z, 5, s * 1.4, rnd, 0.4); if (s > 0.8) cols.push({ x, z, r: s * 0.9 }); }
function envDrift(mb, x, y, z, rnd) { mb.mat(3); mb.sphere(x, y - 0.15, z, 1.5 + rnd() * 1.5, 0.45 + rnd() * 0.3, 1 + rnd(), 9, ENVC.snow, 0.1, rnd); mb.mat(0); }
function envRiverStones(mb, x, y, z, rnd) { mb.mat(4); for (let k = 0; k < 4; k++) { const a = rnd() * 6.28, r = rnd() * 0.9, s = 0.12 + rnd() * 0.3; mb.sphere(x + Math.cos(a) * r, y + s * 0.3, z + Math.sin(a) * r, s * 1.2, s * 0.6, s, 7, [0.5, 0.5, 0.48].map(v => v * (0.85 + rnd() * 0.3)), 0.2, rnd); } mb.mat(0); }

function envChunk(mb, C) {
  if (!ENV_ON || typeof HD === 'undefined') return;
  const { ox, oz, sampleH, colliders, props } = C, rnd = mulberry((C.cx * 92837111) ^ (C.cz * 689287499) ^ 4242);
  const ok = (x, z, pad = 2) => !nearCity(x, z, CITY_R + 6) && roadDist(x, z) > pad && !structAt(x, z, 2) && x * x + z * z > 140;
  const _ps = MB.autoSmooth; MB.autoSmooth = true;
  try {
    // --- per-biome extra life ---
    for (let q = 0; q < 14; q++) {
      const x = ox + rnd() * CHUNK, z = oz + rnd() * CHUNK, h = sampleH(x, z), b = biomeAt(x, z), r = rnd();
      if (h < 0.35 || !ok(x, z)) continue;
      if (b === 'forest' || b === 'blossom' || b === 'jungle') {
        if (r < 0.12) { envLog(mb, x, h, z, rnd, 3 + rnd() * 2.5, 0.28 + rnd() * 0.12); colliders.push({ x, z, r: 0.9 }); }
        else if (r < 0.4) envMushrooms(mb, x, h, z, rnd);
        else if (r < 0.48) { mb.mat(4); for (let k = 0; k < 3; k++) { const a = rnd() * 6.28, s = 0.5 + rnd() * 0.9; mb.sphere(x + Math.cos(a) * 1.2, h + s * 0.3, z + Math.sin(a) * 1.2, s, s * 0.7, s * 0.9, 8, [0.5, 0.5, 0.47], 0.25, rnd); mb.sphere(x + Math.cos(a) * 1.2, h + s * 0.75, z + Math.sin(a) * 1.2, s * 0.8, s * 0.25, s * 0.7, 7, ENVC.moss, 0.2, rnd); } mb.mat(0); colliders.push({ x, z, r: 1.6 }); }
      } else if (b === 'desert' || b === 'badlands') {
        if (r < 0.2) { const s = 0.8 + rnd() * 0.6; envSaguaro(mb, x, h, z, s, rnd); colliders.push({ x, z, r: 0.35 }); }
        else if (r < 0.38) envBarrel(mb, x, h, z, rnd);
        else if (r < 0.5) envPricklyPear(mb, x, h, z, rnd);
        else if (r < 0.58) envOcotillo(mb, x, h, z, rnd);
        else if (r < 0.7) envTumble(mb, x, h, z, rnd);
        else if (r < 0.76 && q < 4) envHoodoo(mb, x, h, z, rnd, colliders);
        else if (r < 0.775 && q < 2) envArch(mb, x, h, z, rnd, colliders);
        else if (r < 0.85) { for (let k = 0; k < 4; k++) { const a = rnd() * 6.28; mb.sphere(x + Math.cos(a) * 0.4, h + 0.15, z + Math.sin(a) * 0.4, 0.06, 0.06, 0.06, 5, [[1, 0.6, 0.2], [0.95, 0.3, 0.5], [1, 0.95, 0.4]][k % 3]); envTube(mb, [[x + Math.cos(a) * 0.4, h, z + Math.sin(a) * 0.4], [x + Math.cos(a) * 0.4, h + 0.15, z + Math.sin(a) * 0.4]], 0.01, [0.4, 0.5, 0.3]); } }
      } else if (b === 'snow') {
        if (r < 0.25) envDrift(mb, x, h, z, rnd);
        else if (r < 0.4) envIceRock(mb, x, h, z, 0.6 + rnd() * 0.9, rnd, colliders);
        else if (r < 0.5) { for (let k = 0; k < 6; k++) { const a = rnd() * 6.28; envTube(mb, HD.path([x, h, z], [Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5], 0.5 + rnd() * 0.4, 3, 0.2), 0.02, [0.42, 0.36, 0.32]); } mb.mat(3); mb.sphere(x, h + 0.05, z, 0.4, 0.15, 0.4, 7, ENVC.snow); mb.mat(0); }
      } else if (b === 'mountain') {
        if (r < 0.3) { const s = 1 + rnd() * 1.6; mb.mat(4); mb.sphere(x, h + s * 0.4, z, s, s * 0.8, s * 0.9, 9, [0.52, 0.5, 0.48], 0.3, rnd); mb.mat(0); colliders.push({ x, z, r: s * 0.9 }); }
      } else if (b === 'swamp') {
        if (r < 0.2) { envLog(mb, x, h, z, rnd, 2.5 + rnd() * 2, 0.25); colliders.push({ x, z, r: 0.8 }); }
        else if (r < 0.45) envMushrooms(mb, x, h, z, rnd);
      } else if (b === 'plains') {
        if (r < 0.06 && q < 2) { mb.mat(4); for (let k = 0; k < 3; k++) { const a = k * 2.1 + rnd(); mb.bbox(x + Math.cos(a) * 1.5, h - 0.2, z + Math.sin(a) * 1.5, 0.8, 2 + rnd() * 1.2, 0.5, [0.55, 0.55, 0.52], 0.1); } mb.mat(0); colliders.push({ x, z, r: 2 }); }
      }
    }
    // --- river banks: smooth stones, driftwood, lily pads in the slow bends ---
    for (let q = 0; q < 18; q++) {
      const x = ox + rnd() * CHUNK, z = oz + rnd() * CHUNK, rv = riverAt(x, z); if (!rv || rv.d > rv.w + 4 || !ok(x, z, 1)) continue;
      const h = sampleH(x, z);
      if (rv.d > rv.w * 0.85 && h > -0.4) { if (rnd() < 0.65) envRiverStones(mb, x, Math.max(h, -0.35), z, rnd); else if (h > -0.1) { envLog(mb, x, h - 0.2, z, rnd, 1.6, 0.14); } }
      else if (rv.d < rv.w * 0.7 && rnd() < 0.25 && biomeAt(x, z) !== 'snow') bakeLilypad(mb, x, z, rnd);
      else if (rv.d < rv.w * 0.5 && rnd() < 0.35) { mb.mat(4); const s = 0.3 + rnd() * 0.4; mb.sphere(x, -0.4, z, s * 1.3, s, s, 7, [0.45, 0.45, 0.42], 0.2, rnd); mb.mat(0); } // mid-stream boulders
    }
    // --- oases: palms, reeds and flowers round the pool ---
    for (const o of ENV.oases) if (o.x > ox - 14 && o.x < ox + CHUNK + 14 && o.z > oz - 14 && o.z < oz + CHUNK + 14) {
      const or = mulberry(((o.x * 13) | 0) ^ ((o.z * 7) | 0));
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28 + or() * 0.4, d = o.r + 1.5 + or() * 3, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; if (x < ox || x >= ox + CHUNK || z < oz || z >= oz + CHUNK) continue; const h = sampleH(x, z); if (k % 3 === 0) bakeReeds(mb, x, h, z, rnd); else { bakeTreeTinted(mb, 'palm', x, h, z, 0.9 + or() * 0.4, rnd, false); colliders.push({ x, z, r: 0.4 }); } }
    }
    // --- ravines: icicles along the rims, ice crystals and frozen boulders below ---
    for (const v of ENV.ravines) {
      const dx = v.b[0] - v.a[0], dz = v.b[1] - v.a[1], L = Math.sqrt(v.L2), nx = -dz / L, nz = dx / L;
      for (let t = 0.06; t < 0.94; t += 2.2 / L) for (const sd of [-1, 1]) {
        const x = v.a[0] + dx * t + nx * sd * (v.fw + v.ww * 0.5), z = v.a[1] + dz * t + nz * sd * (v.fw + v.ww * 0.5);
        if (x < ox || x >= ox + CHUNK || z < oz || z >= oz + CHUNK) continue;
        const top = sampleH(x + nx * sd * v.ww * 0.45, z + nz * sd * v.ww * 0.45); envIcicles(mb, x, top - 0.3, z, 6, 1.2, rnd, 1.8);
        if (rnd() < 0.3) { const fx = v.a[0] + dx * t + nx * sd * (rnd() * v.fw), fz = v.a[1] + dz * t + nz * sd * (rnd() * v.fw), fh = sampleH(fx, fz); if (rnd() < 0.5) { bakeCrystal(mb, fx, fh, fz, rnd, [0.6, 0.88, 1]); } else { mb.mat(4); mb.cyl(fx, fh, fz, 0.35, 0, 1.2 + rnd() * 1.4, 6, ENVC.ice); mb.mat(0); colliders.push({ x: fx, z: fz, r: 0.4 }); } }
      }
    }
    // --- spider groves: webs strung between trunks, cocoons, egg sacs, bones ---
    for (const g of ENV.groves) {
      if (g.x + g.r < ox || g.x - g.r > ox + CHUNK || g.z + g.r < oz || g.z - g.r > oz + CHUNK) continue;
      const trees = props.filter(p => p.kind && dist2(p.x, p.z, g.x, g.z) < (g.r * 0.95) ** 2 && dist2(p.x, p.z, g.x, g.z) > 100);
      for (let i = 0; i < trees.length; i++) {
        const A = trees[i]; let B = null, bd = 64; for (let j = 0; j < trees.length; j++) if (j !== i) { const d = dist2(A.x, A.z, trees[j].x, trees[j].z); if (d < bd && d > 4) { bd = d; B = trees[j]; } }
        if (B && i < trees.indexOf(B) + 99 && rnd() < 0.8) { const y0 = Math.min(A.h, B.h) + 0.5, y1 = y0 + 2.2 + rnd() * 1.6; envWeb(mb, [A.x, y0, A.z], [B.x, y0, B.z], y0, y1, rnd); }
        // sheets of silk wrapped round the trunk + a hanging cocoon
        for (let k = 0; k < 10; k++) { const a = k * 0.63; envTube(mb, [[A.x + Math.cos(a) * 0.3, A.h + 0.2, A.z + Math.sin(a) * 0.3], [A.x + Math.cos(a + 0.8) * 0.35, A.h + 2.6, A.z + Math.sin(a + 0.8) * 0.35]], 0.012, ENVC.web); }
        if (rnd() < 0.5) envCocoon(mb, A.x + 1.0, A.h + 2.2, A.z + 0.4, 0.8 + rnd() * 0.5, rnd);
      }
      for (let k = 0; k < 8; k++) { const a = rnd() * 6.28, d = 6 + rnd() * (g.r - 8), x = g.x + Math.cos(a) * d, z = g.z + Math.sin(a) * d; if (x < ox || x >= ox + CHUNK || z < oz || z >= oz + CHUNK) continue; const h = sampleH(x, z); if (rnd() < 0.5) envEggs(mb, x, h, z, rnd); else bakeBones(mb, x, h, z, rnd); }
      // silk sheets spilling from the cave mouth
      if (g.cave && g.x >= ox && g.x < ox + CHUNK && g.z >= oz && g.z < oz + CHUNK) { const h = g.cave.y; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.28; envTube(mb, [[g.x + Math.cos(a) * 3.4, h + 3.5 + Math.sin(k) * 0.6, g.z + Math.sin(a) * 3.4], [g.x + Math.cos(a) * (6 + (k % 3)), h + 0.05, g.z + Math.sin(a) * (6 + (k % 3))]], 0.012, k % 2 ? ENVC.web : ENVC.webD); } for (let k = 0; k < 3; k++) envCocoon(mb, g.x + (k - 1) * 2.2, h + 3.2, g.z + 4.5, 1, rnd); }
    }
    // the grove's treasure cocoons (they glint so you can spot them)
    for (const c of envCaches()) if (c.x >= ox && c.x < ox + CHUNK && c.z >= oz && c.z < oz + CHUNK) { const h = sampleH(c.x, c.z); envCocoon(mb, c.x, h + 0.5, c.z, 1.2, rnd); mb.glow(0.9).sphere(c.x + 0.12, h + 0.55, c.z + 0.2, 0.05, 0.05, 0.05, 5, [1, 0.85, 0.3]).glow(0); colliders.push({ x: c.x, z: c.z, r: 0.4 }); }
  } catch (e) { console.warn('env chunk', e); }
  finally { MB.autoSmooth = _ps; }
}

// ---------------- spider groves: darker air, more spiders, treasure cocoons ----------------
function envCaches() { if (ENV._caches) return ENV._caches; const out = []; ENV.groves.forEach((g, gi) => { const r = mulberry(990 + gi); for (let k = 0; k < 3; k++) { const a = r() * 6.28, d = 12 + r() * 12; out.push({ id: `gc${gi}_${k}`, x: g.x + Math.cos(a) * d, z: g.z + Math.sin(a) * d, g }); } }); return ENV._caches = out; }
function envSpawnTable(x, z, b) { const g = groveAt(x, z); if (g && g.k > 0.3) return SPAWN_TABLE.grove && SPAWN_TABLE.grove.length ? SPAWN_TABLE.grove : [['spider', 1]]; return null; }
function envAirEnv() { // darker, eerier air inside the groves
  if (G.scene !== 'world' || G.dun || !P) return null; const g = groveAt(P.x, P.z); if (!g || g.k <= 0) return null;
  return { k: g.k, fog: [0.05, 0.055, 0.06], grade: [0.9, 0.93, 1.0], exposure: 0.66, dim: 0.5 };
}
// grove spiders: broodlings swarm, weavers lurk; plus a desert tarantula and the frost wyvern
wmob('grove', 3, 'broodling', 'spider', 'Broodling', 0x3a3430, 0.6, [0.5, 0.8, 0.6, 1.25], 'dark', [['spider_silk', 0.4]], { pack: [3, 5] });
wmob('grove', 1.5, 'web_weaver', 'spider', 'Web Weaver', 0x26222a, 1.45, [1.6, 1.3, 1.3], 'dark', [['spider_silk', 0.7, 1, 3], ['chitin', 0.4]], { adorn: ['eyes'], emis: [0.06, 0.0, 0.08] });
wmob('desert', 1.2, 'tarantula', 'spider', 'Giant Tarantula', 0x5a3220, 1.25, [1.3, 1.25, 1.15], 'earth', [['spider_silk', 0.4], ['chitin', 0.4]], { adorn: ['spikes'] });
wmob('snow', 0.7, 'frost_wyvern', 'drake', 'Frost Wyvern', 0xa8d4f0, 1.4, [1.9, 1.4, 1.3, 1.1], 'water', [['frost_wing', 0.5], ['wyrm_meat', 0.5], ['ice_fang', 0.3]], { emis: [0.03, 0.07, 0.11] });
WILD_BY_BIOME.grove.push(['spider', 2.5]);
// grove treasure cocoons: cut one open once a day for silk, gold and the odd gem
{
  const _fi = findInteract;
  findInteract = function () {
    if (G.scene === 'world' && !G.dun && P && ENV.groves.length) for (const c of envCaches()) if (dist2(c.x, c.z, P.x, P.z) < 2.2 * 2.2) {
      const opened = (P.groveLoot || {})[c.id] === Math.floor(Date.now() / 86400000);
      return { type: 'gcache', c, label: opened ? '🕸️ An emptied cocoon' : '🕸️ Cut open the glinting cocoon' };
    }
    return _fi.apply(this, arguments);
  };
  const _di = doInteract;
  doInteract = function () {
    const it = G.interact;
    if (it && it.type === 'gcache') {
      const day = Math.floor(Date.now() / 86400000), L = P.groveLoot || (P.groveLoot = {});
      if (L[it.c.id] === day) { UI.msg('Only old silk is left inside. Another will be spun by tomorrow.', '#dddddd'); return; }
      L[it.c.id] = day; const g = 60 + P.lv * 30; P.gold += g; addItem(P, 'spider_silk', 3 + ((Math.random() * 4) | 0));
      let extra = '';
      if (Math.random() < 0.6 && typeof GEM_KINDS !== 'undefined') { const gk = Object.keys(GEM_KINDS)[(Math.random() * Object.keys(GEM_KINDS).length) | 0], id = `gem_${gk}_${Math.random() < 0.3 ? 3 : 2}`; if (ITEMS[id]) { addItem(P, id, 1); extra = ` and ${ITEMS[id].name}`; } }
      if (Math.random() < 0.35 && ITEMS.grand_hp_potion) addItem(P, 'grand_hp_potion', 1);
      UI.toast(`🕸️ Hidden treasure! ${fmtNum(g)} gold, spider silk${extra}`, '#ffd34a'); AUDIO.sfx('coin', 0.7);
      emit(it.c.x, P.y + 0.8, it.c.z, 24, [0.95, 0.95, 0.9], { speed: 2, up: 1.5 });
      // disturbing a cocoon wakes the nest
      if (Math.random() < 0.6) for (let k = 0; k < 3; k++) spawnMonster('broodling', it.c.x + (Math.random() - 0.5) * 6, it.c.z + (Math.random() - 0.5) * 6, Math.max(1, scaledLevel(it.c.x, it.c.z)), 'dark');
      return;
    }
    return _di.apply(this, arguments);
  };
}
