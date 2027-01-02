// ============================================================================
//  TOWNS — four walled, rectangular towns, each with one guarded gate, a grid
//  of cobbled streets, a market square and a landmark at the head of the main
//  street. Every house is drawn from a family of shapes so that no two
//  neighbours match, and every trade has a shopfront of its own.
//  Plans are made in town space: u runs across the town, v runs towards the gate.
// ============================================================================
// ---------------- the plan ----------------
function townPlan(c) {
  if (c.plan) return c.plan;
  const W = c.TW, D = c.TD, um = W - 8, S = [], st = (ax, at, a, b, h) => S.push({ ax, at, a, b, h });
  st('v', 0, c.sqV - 1, D + 19, 4.2); st('v', 0, -D + 22, -c.sqV + 1, 3.6);      // the main street, gate to landmark
  const rows = [0]; let v = c.sqV + 19.5; while (v < D - 22) { rows.push(v, -v); v += 22.5; }
  const back = Math.max(...rows.map(r => -r)), front = Math.max(...rows);
  if (D - 8 - front > 12) rows.push(D - 8); if (D - 24 - back > 11) rows.push(-(D - 24));
  for (const r of rows) st('u', r, -um, um, r ? 2.7 : 3);
  const north = Math.min(...rows); for (const s of [-1, 1]) st('v', s * um, north, Math.max(...rows), 2.6);
  for (const s of [-1, 1]) st('v', s * (c.sqU + 20), north, Math.max(...rows), 2.4);
  return (c.plan = { S, rows, um, north, lmk: { u: 0, v: -D + 11 } });
}
const inStreet = (s, u, v, pad = 0) => s.ax === 'u' ? Math.abs(v - s.at) < s.h + pad && u > s.a - s.h - pad && u < s.b + s.h + pad : Math.abs(u - s.at) < s.h + pad && v > s.a - pad && v < s.b + pad;
// cobble weight (0..1) at a world point, or 0 outside streets
function cityStreetOf(c, x, z) {
  if (townDist(c, x, z) > 20) return 0;
  const [u, v] = townL(c, x, z); if (Math.abs(u) < c.sqU + 0.5 && Math.abs(v) < c.sqV + 0.5) return 1;
  let k = 0; for (const s of townPlan(c).S) if (inStreet(s, u, v, 0.3)) { if (inStreet(s, u, v, -0.3)) return 1; k = 0.6; }
  return k;
}
function cityStreet(x, z) { for (const c of CITIES) { const v = cityStreetOf(c, x, z); if (v) return v; } return 0; }
function insideCity(x, z, pad = 0) { for (const c of CITIES) if (townDist(c, x, z) < pad) return c; return null; }
// a random walkable spot on the square or a street (the number of rolls is part of who lives here: keep it)
function cityStreetPoint(c, rnd = Math.random) {
  const P0 = townPlan(c);
  if (rnd() < 0.4) { const a = rnd(), b = rnd(); return townW(c, (a < 0.5 ? -1 : 1) * (5.5 + b * (c.sqU - 7)), (((a * 2) % 1) - 0.5) * (c.sqV * 2 - 4)); }
  const s = P0.S[(rnd() * P0.S.length) | 0], t = rnd(), l = (rnd() - 0.5) * (s.h * 1.5), a = Math.max(s.a, -c.TD + 24), b = Math.min(s.b, c.TD - 6), q = a + (b - a) * (0.06 + t * 0.88);
  return s.ax === 'u' ? townW(c, q, s.at + l) : townW(c, s.at + l, q);
}
// a nearby spot that can be walked to in a straight line (along this street, or across the square)
function cityStreetNear(c, x, z) {
  const P0 = townPlan(c), [u, v] = townL(c, x, z), R1 = (a, b) => a + Math.random() * (b - a), on = P0.S.filter(s => inStreet(s, u, v, 0.4)), sq = Math.abs(u) < c.sqU && Math.abs(v) < c.sqV;
  if (sq && (!on.length || Math.random() < 0.6)) { const sd = Math.abs(u) > 5 ? Math.sign(u) : Math.random() < 0.5 ? -1 : 1, nu = sd * R1(5.5, c.sqU - 1.5); return townW(c, nu, Math.abs(u) > 5 && Math.abs(v) > 3 ? v + R1(-3, 3) : R1(-c.sqV + 2, c.sqV - 2)); }
  if (!on.length) { let best = null, bd = 1e9; for (const s of P0.S) { const q = s.ax === 'u' ? [clamp(u, s.a, s.b), s.at] : [s.at, clamp(v, s.a, Math.min(s.b, c.TD - 6))], d = Math.hypot(q[0] - u, q[1] - v); if (d < bd) { bd = d; best = q; } } return townW(c, best[0], best[1]); }
  const s = on[(Math.random() * on.length) | 0], l = R1(-0.7, 0.7) * s.h, q = clamp((s.ax === 'u' ? u : v) + R1(-15, 15), s.a + 1, Math.min(s.b, c.TD - 6) - 1);
  return s.ax === 'u' ? townW(c, q, s.at + l) : townW(c, s.at + l, q);
}
// the same plan drawn on a map: ctx is already centred on the town, one unit to the metre
function drawTownPlan(ctx, c, cd, col = {}) {
  const P0 = townPlan(c), rect = (u0, v0, u1, v1) => { const a = townW(c, u0, v0), b = townW(c, u1, v1); ctx.fillRect(Math.min(a[0], b[0]) - c.x, Math.min(a[1], b[1]) - c.z, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])); };
  ctx.fillStyle = col.ground || 'rgba(120,110,90,.55)'; ctx.fillRect(-c.hx, -c.hz, c.hx * 2, c.hz * 2);
  ctx.fillStyle = col.street || '#c8c0b0'; for (const s of P0.S) if (s.ax === 'u') rect(s.a - s.h, s.at - s.h, s.b + s.h, s.at + s.h); else rect(s.at - s.h, s.a, s.at + s.h, s.b);
  rect(-c.sqU, -c.sqV, c.sqU, c.sqV);
  ctx.fillStyle = col.mark || '#b08a3a'; rect(-8, P0.lmk.v - 5.5, 8, P0.lmk.v + 5.5);
  if (cd) for (const b of cd.buildings) { ctx.save(); ctx.translate(b.x - c.x, b.z - c.z); ctx.rotate(-b.rot); ctx.fillStyle = SHOP_TYPES[b.type] ? '#' + SHOP_TYPES[b.type].col.toString(16).padStart(6, '0') : col.home || '#8a5a44'; ctx.fillRect(-b.w / 2, -b.d / 2, b.w, b.d); ctx.restore(); }
  ctx.fillStyle = col.wall || '#4a4440'; const t = 1.3; rect(-c.TW - t, -c.TD - t, c.TW + t, -c.TD + t); for (const s of [-1, 1]) { rect(s * c.TW - t, -c.TD, s * c.TW + t, c.TD); rect(s * 5.4, c.TD - t, s * (c.TW + t), c.TD + t); }
}

// ---------------- pieces of buildings ----------------
const TOWN_ROOF = {
  // a slope between an eave and a ridge, as rows of overlapping tiles (corners in order: eave left, ridge left, ridge right, eave right, seen from outside)
  slope(mb, a, b, c, d, rows, col, tint) {
    const L = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    for (let r = 0; r < rows; r++) {
      const t0 = r / rows, t1 = Math.min(1, (r + 1.12) / rows), A = L(a, b, t0), B = L(a, b, t1), C = L(d, c, t1), D = L(d, c, t0), k = (0.88 + (r % 2) * 0.1) * (tint || 1), up = 0.055; A[1] += up; D[1] += up;
      mb.quad(A, B, C, D, col.map(v => v * k)); mb.quad([A[0], A[1] - 0.09, A[2]], A, D, [D[0], D[1] - 0.09, D[2]], col.map(v => v * 0.6));
    }
    mb.quad(d, c, b, a, col.map(v => v * 0.45));
  },
  // profile: half-depth and height from eave to ridge; the ridge runs along x
  gabled(mb, y, w, d, prof, col, rows, over, ends, tim) {
    const X = w / 2 + over, Zk = (d / 2 + over) / (d / 2), P = prof.map(([z, h]) => [z * Zk, h]);
    for (let i = 0; i < P.length - 1; i++) { const [z0, h0] = P[i], [z1, h1] = P[i + 1], n = Math.max(2, Math.round(rows * Math.hypot(z1 - z0, h1 - h0) / 4));
      this.slope(mb, [-X, y + h0, z0], [-X, y + h1, z1], [X, y + h1, z1], [X, y + h0, z0], n, col, 0.95); this.slope(mb, [X, y + h0, -z0], [X, y + h1, -z1], [-X, y + h1, -z1], [-X, y + h0, -z0], n, col, 1.06); }
    const top = P[P.length - 1][1]; mb.box(0, y + top - 0.04, 0, X * 2 + 0.1, 0.2, 0.26, col.map(v => v * 0.68));
    // close the wall up to the slope at both ends, with a barge board along the edge
    const hAt = z => { z = Math.abs(z); for (let i = 0; i < P.length - 1; i++) if (z <= P[i][0] && z >= P[i + 1][0]) return P[i][1] + (P[i + 1][1] - P[i][1]) * (P[i][0] - z) / (P[i][0] - P[i + 1][0]); return 0; };
    const zs = [d / 2, ...P.slice(1).map(p => p[0]).filter(z => z < d / 2)]; const pts = [...zs.map(z => [z, hAt(z)]), ...zs.slice(0, -1).reverse().map(z => [-z, hAt(z)])];
    for (const s of [-1, 1]) { const x = s * w / 2; if (ends) { ends.mat(); const q = pts.map(([z, h]) => [x, y + h, z]), o = [x, y - 0.02, 0], e0 = [x, y - 0.02, d / 2], e1 = [x, y - 0.02, -d / 2], L = [e0, ...q, e1]; for (let i = 0; i < L.length - 1; i++) { if (s > 0) mb.tri(o, L[i], L[i + 1], ends.col); else mb.tri(o, L[i + 1], L[i], ends.col); } }
      mb.mat(8); for (let i = 0; i < P.length - 1; i++) for (const g of [-1, 1]) { const a = [s * (X + 0.02), y + P[i][1] - 0.02, g * P[i][0]], b = [s * (X + 0.02), y + P[i + 1][1] - 0.02, g * P[i + 1][0]], n = s * 0.07, A2 = [a[0] + n, a[1], a[2]], B2 = [b[0] + n, b[1], b[2]], dn = p => [p[0], p[1] - 0.24, p[2]]; if (s * g > 0) mb.quad(dn(A2), A2, B2, dn(B2), tim); else mb.quad(dn(B2), B2, A2, dn(A2), tim); mb.quad(A2, a, b, B2, tim); mb.quad(B2, b, a, A2, tim); } mb.mat(0); }
  },
  hipped(mb, y, w, d, h, col, rows, over, r) { // r: how much of the longer side the ridge keeps (0 = a pyramid)
    const X = w / 2 + over, Z = d / 2 + over, rx = Math.max(0, w > d ? (w - d) / 2 * r : 0), rz = Math.max(0, d > w ? (d - w) / 2 * r : 0), t = y + h;
    this.slope(mb, [-X, y, Z], [-rx, t, rz], [rx, t, rz], [X, y, Z], rows, col, 0.95); this.slope(mb, [X, y, -Z], [rx, t, -rz], [-rx, t, -rz], [-X, y, -Z], rows, col, 1.06);
    this.slope(mb, [X, y, Z], [rx, t, rz], [rx, t, -rz], [X, y, -Z], rows, col, 1); this.slope(mb, [-X, y, -Z], [-rx, t, -rz], [-rx, t, rz], [-X, y, Z], rows, col, 0.9);
    mb.box(0, t - 0.06, 0, rx * 2 + 0.2, 0.18, rz * 2 + 0.2, col.map(v => v * 0.68)); if (!rx && !rz) mb.mat(10).cyl(0, t, 0, 0.05, 0.02, 0.7, 5, hexRGB(0x3a3a3a)).mat(0);
  },
};
// one building in its own space: the front is +z, the ground is y 0. s is what it should look like (see TOWN_HOMES and TOWN_SHOPS)
function townHouse(mb, m, s, rnd, E) {
  const { stone, desert, snowy, tim, gold, chimneys, lamps } = E, F = s.d / 2, w = s.w, d = s.d, n = s.floors || 1, fh = s.fh || 2.95, g0 = s.gh || 3.25, H = g0 + (n - 1) * fh, jet = s.jetty || 0;
  const wc = s.wall, gc = s.ground || wc, wm = s.wmat ?? 7, gm = s.gmat ?? wm, roofc = s.roof, trim = s.trim || tim, iron = hexRGB(0x2a2a2e), glass = hexRGB(s.glass || 0xffd890);
  const at = (x, y, z, ry = 0, rx = 0, rz = 0) => mb.setM(M4.mul(m, M4.trs(x, y, z, rx, ry, rz, 1, 1, 1))), home = () => mb.setM(m), dark = c => c.map(v => v * 0.8);
  home(); mb.mat(9).box(0, -0.9, 0, w + 0.24, 1.15, d + 0.24, stone.map(v => v * 0.82));
  // bodies: the ground floor, then what stands on it; `wing` is a part that steps forward (the rest of the front steps back)
  const wg = s.wing, back = wg ? 1.7 : 0, bodyF = F - back, bd = d - back, bz = -back / 2;
  mb.mat(gm).box(0, 0.2, bz, w, g0 - 0.2, bd, gc);
  if (n > 1) { mb.mat(wm).box(0, g0, bz + jet / 2, w + jet * 0.6, H - g0, bd + jet, wc); if (jet) { mb.mat(8); for (let k = 0; k <= Math.round(w / 1.1); k++) mb.box(-w / 2 + 0.15 + k * (w - 0.3) / Math.round(w / 1.1), g0 - 0.2, bodyF + jet * 0.5, 0.16, 0.2, jet + 0.1, trim); } }
  const Wx = wg ? wg * (w / 2 - w * 0.21) : 0, Ww = w * 0.42, wH = wg ? (n > 1 ? H - 0.35 : g0) : 0;
  if (wg) mb.mat(gm).box(Wx, 0.2, F - back / 2, Ww, g0 - 0.2, back, gc), n > 1 && mb.mat(wm).box(Wx, g0, F - back / 2, Ww, wH - g0, back, wc);
  const front = lvl => bodyF + (lvl > 0 ? jet : 0);
  // ---- frame ----
  const face = (x, z, ry, fw, y0, h, pat) => { // timbers on one wall: posts, rails and braces
    at(x, y0, z, ry); mb.mat(8); const bays = Math.max(2, Math.round(fw / 1.7)), bw = fw / bays;
    for (let k = 0; k <= bays; k++) mb.box(-fw / 2 + k * bw, 0, 0.03, k % bays ? 0.15 : 0.22, h, 0.12, trim); mb.box(0, h - 0.2, 0.04, fw + 0.1, 0.2, 0.14, trim); mb.box(0, 0, 0.04, fw + 0.1, 0.16, 0.14, trim);
    const brace = (k, a) => { const len = Math.hypot(bw, h * 0.55), an = Math.atan2(bw - 0.1, h * 0.55) * a; mb.setM(M4.mul(M4.mul(m, M4.trs(x, y0, z, 0, ry, 0, 1, 1, 1)), M4.trs(-fw / 2 + (k + 0.5) * bw, h * 0.08, 0.02, 0, 0, an, 1, 1, 1))); mb.box(0, 0, 0, 0.11, len * 0.96, 0.08, trim); };
    if (pat === 1) for (const k of [0, bays - 1]) { mb.setM(M4.mul(M4.mul(m, M4.trs(x, y0, z, 0, ry, 0, 1, 1, 1)), M4.trs(-fw / 2 + (k + 0.5) * bw, h * 0.47, 0.02, 0, 0, 0, 1, 1, 1))); for (const a of [-1, 1]) { const q = mb.m; mb.setM(M4.mul(q, M4.trs(0, 0, 0, 0, 0, a * Math.atan2(bw, h * 0.8), 1, 1, 1))); const L = Math.hypot(bw, h * 0.8) * 0.93; mb.box(0, -L / 2, 0, 0.11, L, 0.08, trim); mb.setM(q); } }
    if (pat === 2) for (let k = 0; k < bays; k += bays - 1 || 1) { mb.setM(M4.mul(M4.mul(m, M4.trs(x, y0, z, 0, ry, 0, 1, 1, 1)), M4.trs(-fw / 2 + (k + 0.5) * bw, h * 0.47, 0.02, 0, 0, (k ? 1 : -1) * Math.atan2(bw, h * 0.8), 1, 1, 1))); const L = Math.hypot(bw, h * 0.8) * 0.93; mb.box(0, -L / 2, 0, 0.13, L, 0.08, trim); }
    if (pat === 3) { at(x, y0, z, ry); for (let r = 1; r < 4; r++) mb.box(0, h * r / 4, 0.03, fw, 0.1, 0.1, trim); }
    home();
  };
  const framed = s.frame !== undefined && s.frame !== null;
  if (framed) for (let l = s.frame0 ? 1 : 0; l < n; l++) { const y = l ? g0 + (l - 1) * fh : 0.2, h = l ? fh : g0 - 0.2, j = l ? jet : 0; face(0, front(l), 0, w + (l ? jet * 0.6 : 0), y, h, l ? s.frame : 0); if (wg) face(Wx, F, 0, Ww, y, l ? Math.min(h, wH - y) : h, 0); for (const q of [-1, 1]) face(q * (w / 2 + (l ? jet * 0.3 : 0)), bz + j / 2, q * Math.PI / 2, bd + j, y, h, 0); }
  else if (!desert && s.quoins !== false) { mb.mat(9); for (const q of [-1, 1]) for (let k = 0; k < Math.floor((H - 0.3) / 0.62); k++) { const y = 0.25 + k * 0.62, l = 0.62 - (k % 2) * 0.24, X = q * (w / 2 + 0.05), Z = bodyF + 0.05, c2 = dark(gc), xi = X - q * l; if (q > 0) { mb.quad([xi, y, Z], [xi, y + 0.5, Z], [X, y + 0.5, Z], [X, y, Z], c2); mb.quad([X, y, Z], [X, y + 0.5, Z], [X, y + 0.5, Z - l], [X, y, Z - l], c2); } else { mb.quad([X, y, Z], [X, y + 0.5, Z], [xi, y + 0.5, Z], [xi, y, Z], c2); mb.quad([X, y, Z - l], [X, y + 0.5, Z - l], [X, y + 0.5, Z], [X, y, Z], c2); } } if (n > 1) mb.box(0, g0 - 0.12, bz, w + 0.16, 0.2, bd + 0.16, dark(gc)); }
  // ---- windows ----
  const fq = (x, y, z, w, h, col) => mb.quad([x - w / 2, y, z], [x - w / 2, y + h, z], [x + w / 2, y + h, z], [x + w / 2, y, z], col);   // a flat bar: only its front is ever seen
  const disc = (x, y, z, r, col) => { for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832, b = (k + 1) / 12 * 6.2832; mb.tri([x, y, z], [x + Math.cos(b) * r, y + Math.sin(b) * r, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], col); } };
  const win = (x, y, z, ry, ww, wh, st, lit = true) => {
    at(x, y, z, ry); const G = () => { mb.glow(lit ? 2.1 : 0); }, shut = s.shutter || roofc;
    if (st === 'arch') { mb.mat(9); mb.box(0, -0.12, 0.05, ww + 0.34, 0.14, 0.2, dark(stone)); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI; mb.box(Math.cos(a) * (ww / 2 + 0.08), wh * 0.62 + Math.sin(a) * (ww / 2 + 0.06), 0.03, 0.2, 0.2, 0.12, dark(stone)); } for (const q of [-1, 1]) mb.box(q * (ww / 2 + 0.08), 0, 0.03, 0.16, wh * 0.66, 0.12, dark(stone)); G(); fq(0, 0, 0.02 + 0.02, ww, wh * 0.68, glass); disc(0, wh * 0.66, 0.045, ww / 2, glass); mb.glow(0).mat(8); fq(0, 0, 0.05 + 0.02, 0.05, wh * 0.95, trim); fq(0, wh * 0.4, 0.05 + 0.02, ww, 0.05, trim); }
    else if (st === 'round') { mb.mat(8); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; mb.box(Math.cos(a) * (ww / 2 + 0.05), wh / 2 - 0.1 + Math.sin(a) * (ww / 2 + 0.05), 0.04, 0.2, 0.2, 0.12, trim); } G(); disc(0, wh / 2, 0.05, ww / 2, glass); mb.glow(0).mat(8); fq(0, wh / 2 - ww / 2, 0.07 + 0.015, 0.05, ww, trim); fq(0, wh / 2 - 0.025, 0.07 + 0.015, ww, 0.05, trim); }
    else if (st === 'lattice') { mb.mat(8); mb.box(0, -0.08, 0.05, ww + 0.26, wh + 0.2, 0.1, trim); G(); fq(0, 0, 0.09 + 0.015, ww, wh, glass); mb.glow(0).mat(8); for (let k = 1; k < 4; k++) fq(-ww / 2 + k * ww / 4, 0, 0.115 + 0.01, 0.03, wh, trim); for (let k = 1; k < 5; k++) fq(0, k * wh / 5, 0.115 + 0.01, ww, 0.03, trim); }
    else if (st === 'screen') { mb.mat(8); mb.box(0, -0.15, 0.28, ww + 0.2, wh + 0.35, 0.5, trim); G(); fq(0, 0, 0.54 + 0.01, ww, wh, glass); mb.glow(0).mat(8); for (let k = 0; k < 6; k++) fq(-ww / 2 + (k + 0.5) * ww / 6, 0, 0.56 + 0.015, 0.04, wh, trim); for (let k = 1; k < 5; k++) fq(0, k * wh / 5, 0.56 + 0.015, ww, 0.04, trim); mb.box(0, wh + 0.18, 0.3, ww + 0.45, 0.1, 0.65, dark(trim)); }
    else { mb.mat(8); mb.box(0, -0.06, 0.03, ww + 0.2, wh + 0.14, 0.1, trim); G(); fq(0, 0, 0.07 + 0.025, ww, wh, glass); mb.glow(0).mat(8); fq(0, 0, 0.1 + 0.02, 0.06, wh, trim); fq(0, wh * 0.48, 0.1 + 0.02, ww, 0.06, trim); mb.box(0, -0.1, 0.12, ww + 0.34, 0.08, 0.24, trim);
      if (st === 'shutter') for (const q of [-1, 1]) { fq(q * (ww / 2 + 0.27), -0.02, 0.1 + 0.025, 0.4, wh + 0.05, dark(shut)); for (let k = 0; k < 4; k++) fq(q * (ww / 2 + 0.27), 0.08 + k * wh / 4, 0.13 + 0.015, 0.32, 0.04, shut); } }
    home();
  };
  const box = (x, y, z) => { mb.mat(8).box(x, y, z + 0.16, 1.05, 0.2, 0.28, dark(trim)); mb.mat(12); for (let k = 0; k < 3; k++) mb.sphere(x - 0.33 + k * 0.33, y + 0.18, z + 0.17, 0.2, 0.12, 0.13, 5, hexRGB(0x3f7a2c)); mb.mat(0); for (let k = 0; k < 5; k++) mb.sphere(x - 0.4 + k * 0.2, y + 0.27 + (k % 2) * 0.06, z + 0.24, 0.055, 0.055, 0.055, 5, hexRGB([0xe04050, 0xf0d040, 0xffffff, 0xe070c0][(k + (s.seed | 0)) % 4])); };
  const dx = s.door || 0, st = s.win || 'plain', avoid = (x, r) => Math.abs(x - dx) < r, lit = () => s.shop || rnd() < 0.62;
  for (let l = 0; l < n; l++) {
    const y = l ? g0 + (l - 1) * fh + 0.85 : 1.25, z = front(l) + 0.02, cnt = Math.max(1, Math.round((w - 1.6) / (l ? 2.1 : 2.5))) + (l ? 0 : 1);
    if (!(l === 0 && s.shopfront)) for (let k = 0; k < cnt; k++) { const x = cnt === 1 ? 0 : -w / 2 + 1.15 + k * (w - 2.3) / (cnt - 1); if (!l && avoid(x, 1.55)) continue; if (l && s.balcony && Math.abs(x) < 1) continue; if (wg && Math.abs(x - Wx) < Ww / 2 + 0.55) continue; win(x, y, z, 0, 0.8, 1.05, st, lit()); if (s.flowers && (l + k + (s.seed | 0)) % 2 === 0 && !(snowy && l)) box(x, y - 0.38, z); }
    if (wg && !(l === 0 && Math.abs(dx - Wx) < Ww / 2)) win(Wx, y, F + 0.02, 0, Math.min(1.1, Ww * 0.5), 1.1, st === 'shutter' ? 'plain' : st, lit());
    for (const q of [-1, 1]) if (d >= 5) win(q * (w / 2 + (l ? jet * 0.3 : 0) + 0.02), y, bz - bd * 0.12, q * Math.PI / 2, 0.75, 1, st === 'screen' || st === 'shutter' ? 'plain' : st, lit());
    win(w * 0.24, y, -F - 0.02, Math.PI, 0.75, 1, 'plain', lit());
  }
  // ---- a wide shop window ----
  if (s.shopfront) for (const q of [-1, 1]) { const x = q * (w / 4 + 0.45), ww = w / 2 - 1.5; mb.mat(8); mb.box(x, 0.3, bodyF + 0.2, ww + 0.25, 0.75, 0.5, dark(trim)); mb.glow(2.3).box(x, 1.05, bodyF + 0.1, ww, 1.35, 0.2, glass).glow(0).mat(8); for (let k = 0; k <= 4; k++) mb.box(x - ww / 2 + k * ww / 4, 1.05, bodyF + 0.22, 0.06, 1.35, 0.06, trim); mb.box(x, 1.7, bodyF + 0.22, ww, 0.05, 0.06, trim); mb.box(x, 2.4, bodyF + 0.22, ww + 0.25, 0.14, 0.5, trim); mb.box(x, 1.02, bodyF + 0.26, ww + 0.25, 0.08, 0.6, trim); if (s.goods) s.goods(mb, x, 1.1, bodyF + 0.38, ww, q); }
  // ---- door ----
  const dz = wg && Math.abs(dx - Wx) < Ww / 2 ? F : bodyF, dc = s.doorCol || hexRGB(0x4a2e1a), dw = s.dbl ? 2.0 : 1.3;
  mb.mat(9).box(dx, -0.12, dz + 0.5, dw + 0.9, 0.22, 1.0, stone); mb.box(dx, 0.08, dz + 0.3, dw + 0.5, 0.14, 0.55, dark(stone)); mb.mat(8).box(dx, 0.2, dz + 0.05, dw, 2.2, 0.12, dc);
  for (let k = 1; k < (s.dbl ? 6 : 4); k++) mb.box(dx - dw / 2 + k * dw / (s.dbl ? 6 : 4), 0.24, dz + 0.115, 0.035, 2.1, 0.02, dark(dc)); mb.mat(10); for (const y of [0.6, 1.9]) mb.box(dx, y, dz + 0.12, dw * 0.9, 0.07, 0.03, iron); for (const q of s.dbl ? [-0.12, 0.12] : [dw * 0.36]) mb.sphere(dx + q, 1.25, dz + 0.16, 0.06, 0.06, 0.05, 6, gold);
  if (s.arch || desert) { mb.mat(9); for (const q of [-1, 1]) mb.box(dx + q * (dw / 2 + 0.13), 0.2, dz + 0.1, 0.26, 2.15, 0.26, dark(gc)); for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI; mb.box(dx + Math.cos(a) * (dw / 2 + 0.13), 2.3 + Math.sin(a) * 0.6, dz + 0.1, 0.34, 0.28, 0.26, dark(gc)); } mb.mat(8).sphere(dx, 2.35, dz + 0.02, dw / 2, 0.58, 0.1, 12, dc); }
  else { mb.mat(8); for (const q of [-1, 1]) mb.box(dx + q * (dw / 2 + 0.09), 0.2, dz + 0.09, 0.18, 2.35, 0.2, trim); mb.box(dx, 2.42, dz + 0.1, dw + 0.5, 0.2, 0.24, trim); if (s.canopy !== false && !s.porch && !s.awning) { mb.mat(0); TOWN_ROOF.slope(mb, [dx - dw / 2 - 0.45, 2.75, dz + 0.95], [dx - dw / 2 - 0.45, 3.15, dz], [dx + dw / 2 + 0.45, 3.15, dz], [dx + dw / 2 + 0.45, 2.75, dz + 0.95], 2, roofc); mb.mat(8); for (const q of [-1, 1]) { at(dx + q * (dw / 2 + 0.25), 2.25, dz + 0.1, 0, 0.9); mb.box(0, 0, 0, 0.09, 0.85, 0.09, trim); } home(); } }
  if (s.shop || rnd() < 0.45) { const lx = dx - dw / 2 - 0.55; mb.mat(10).box(lx, 2.0, dz + 0.2, 0.07, 0.07, 0.34, iron); mb.glow(2.5).box(lx, 1.68, dz + 0.34, 0.2, 0.28, 0.2, hexRGB(0xffc860)).glow(0); mb.mat(10).cyl(lx, 1.96, dz + 0.34, 0.17, 0.02, 0.14, 4, iron); mb.box(lx, 1.64, dz + 0.34, 0.24, 0.04, 0.24, iron); const p = M4.pt(m, lx, 1.8, dz + 0.55); lamps.push({ x: p[0], y: p[1], z: p[2], r: 7, c: [1.0, 0.7, 0.35], i: 0 }); }
  // ---- awning, porch, balcony ----
  if (s.awning) { const a1 = roofc, a2 = [0.95, 0.92, 0.85], N = 8; mb.mat(0); for (let k = 0; k < N; k++) { const x0 = -w / 2 + 0.2 + k * (w - 0.4) / N, x1 = x0 + (w - 0.4) / N, c = k % 2 ? a1 : a2, y0 = 2.5, y1 = 3.0, z1 = bodyF + 1.35; mb.quad([x0, y0, z1], [x0, y1, bodyF], [x1, y1, bodyF], [x1, y0, z1], c); mb.quad([x1, y0, z1], [x1, y1, bodyF], [x0, y1, bodyF], [x0, y0, z1], dark(c)); mb.quad([x0, y0 - 0.22, z1], [x0, y0, z1], [x1, y0, z1], [x1, y0 - 0.22, z1], c); mb.quad([x1, y0 - 0.22, z1], [x1, y0, z1], [x0, y0, z1], [x0, y0 - 0.22, z1], dark(c)); } }
  if (s.porch) { const pd = 1.35; mb.mat(8).box(0, 0.02, bodyF + pd / 2, w, 0.14, pd, dark(trim)); for (let k = 0; k <= 3; k++) { const x = -w / 2 + 0.15 + k * (w - 0.3) / 3; mb.box(x, 0.1, bodyF + pd - 0.1, 0.16, 2.6, 0.16, trim); mb.box(x, 2.45, bodyF + pd - 0.1, 0.5, 0.14, 0.14, trim); } for (const k of [0, 2]) { const x = -w / 2 + 0.15 + (k + 0.5) * (w - 0.3) / 3; mb.box(x, 0.85, bodyF + pd - 0.1, (w - 0.3) / 3, 0.08, 0.08, trim); for (let q = 0; q < 5; q++) mb.box(x - (w / 3) * 0.4 + q * w / 3 * 0.2, 0.15, bodyF + pd - 0.1, 0.05, 0.72, 0.05, trim); } mb.mat(0); TOWN_ROOF.slope(mb, [-w / 2 - 0.25, 2.62, bodyF + pd + 0.25], [-w / 2 - 0.25, 3.2, bodyF], [w / 2 + 0.25, 3.2, bodyF], [w / 2 + 0.25, 2.62, bodyF + pd + 0.25], 3, roofc); }
  if (s.balcony && n > 1) { const y = g0 + 0.08, bw = Math.min(3, w * 0.55), z = front(1); mb.mat(8).box(0, y, z + 0.5, bw, 0.12, 1.0, dark(trim)); for (const q of [-1, 1]) { at(q * (bw / 2 - 0.2), y - 0.62, z + 0.05, 0, 0.85); mb.box(0, 0, 0, 0.12, 0.95, 0.12, trim); home(); mb.mat(8).box(q * bw / 2, y + 0.1, z + 0.5, 0.07, 0.85, 1.0, trim); } mb.box(0, y + 0.88, z + 0.97, bw + 0.1, 0.08, 0.1, trim); for (let k = 1; k < 9; k++) mb.box(-bw / 2 + k * bw / 9, y + 0.1, z + 0.97, 0.06, 0.8, 0.06, trim); mb.box(0, y + 0.12, z + 0.06, 0.95, 2.0, 0.1, dc); mb.glow(2).box(0, y + 1.0, z + 0.12, 0.6, 0.9, 0.03, glass).glow(0); }
  // ---- roof ----
  const over = s.over ?? 0.45, ry = s.rise || (s.rk === 'hip' ? 2.1 : 2.6), rows = 5, RW = w + (n > 1 ? jet * 0.6 : 0), RD = bd + (n > 1 ? jet : 0), rz = bz + (n > 1 ? jet / 2 : 0), rc = snowy ? mixRGB(roofc, [0.88, 0.9, 0.96], 0.22) : roofc, ends = { col: s.gableCol || (n > 1 ? wc : gc), mat: () => mb.mat(n > 1 ? wm : gm) }; let top = H + ry;
  const gable = (hh, prof) => { mb.mat(0); TOWN_ROOF.gabled(mb, H, RW, RD, prof(RD / 2, hh), rc, rows, over, ends, trim); }, gfront = (hh, prof) => { at(0, 0, rz, Math.PI / 2); mb.mat(0); TOWN_ROOF.gabled(mb, H, RD, RW, prof(RW / 2, hh), rc, rows, over, ends, trim); home(); }, tri = (a, h) => [[a, 0], [0, h]], gam = (a, h) => [[a, 0], [a * 0.66, h * 0.66], [0, h]];
  if (s.rk === 'flat') {
    mb.mat(9).box(0, H, rz, RW + 0.16, 0.18, RD + 0.16, dark(wc)); for (const [x, z, lw, ld] of [[0, RD / 2, RW + 0.16, 0.24], [0, -RD / 2, RW + 0.16, 0.24], [RW / 2, 0, 0.24, RD + 0.16], [-RW / 2, 0, 0.24, RD + 0.16]]) mb.box(x, H + 0.18, rz + z, lw, 0.6, ld, wc.map(v => v * 0.95)); mb.mat(8); for (let k = 0; k < Math.floor(w / 1.1); k++) mb.box(-w / 2 + 0.55 + k * 1.1, H - 0.4, front(n - 1) + 0.25, 0.15, 0.15, 0.5, trim); top = H + 0.8;
    if (s.crest) for (let k = 0; k < Math.floor(RW / 0.9); k++) for (const q of [-1, 1]) { mb.mat(9).box(-RW / 2 + 0.5 + k * 0.9, H + 0.78, rz + q * RD / 2, 0.45, 0.35, 0.24, wc); }
    if (s.upper) { const uw = w * 0.5, ud = bd * 0.62, x = s.upper * (w - uw) / 2; mb.mat(wm).box(x, H, rz - (bd - ud) / 2, uw, 2.7, ud, wc.map(v => v * 1.03)); mb.mat(9).box(x, H + 2.7, rz - (bd - ud) / 2, uw + 0.2, 0.4, ud + 0.2, dark(wc)); win(x, H + 0.9, rz - (bd - ud) / 2 + ud / 2 + 0.02, 0, 0.75, 1.1, 'arch'); top = H + 3; }
    if (s.dome) { const r = Math.min(w, bd) * s.dome, x = s.domeX || 0; mb.mat(9).cyl(x, H + 0.15, rz, r, r, 0.7, 14, wc); mb.mat(0).sphere(x, H + 0.85, rz, r, r, r, 16, roofc); mb.mat(10).cyl(x, H + 0.8 + r * 0.95, rz, 0.06, 0.02, 0.75, 6, gold); mb.sphere(x, H + 1.6 + r * 0.95, rz, 0.12, 0.12, 0.12, 6, gold); }
    if (s.shade) { const x = -s.shade * w * 0.24, cw = w * 0.46; mb.mat(8); for (const a of [-1, 1]) for (const b of [-1, 1]) mb.box(x + a * cw / 2, H + 0.18, rz + b * bd * 0.28, 0.1, 2.0, 0.1, trim); mb.mat(0).swayW(0.15); const c2 = s.shutter || roofc; for (let k = 0; k < 5; k++) { const x0 = x - cw / 2 - 0.1 + k * (cw + 0.2) / 5, x1 = x0 + (cw + 0.2) / 5, c = k % 2 ? c2 : [0.95, 0.9, 0.8]; mb.quad([x0, H + 2.15, rz + bd * 0.32], [x0, H + 2.3, rz - bd * 0.32], [x1, H + 2.3, rz - bd * 0.32], [x1, H + 2.15, rz + bd * 0.32], c); mb.quad([x1, H + 2.15, rz + bd * 0.32], [x1, H + 2.3, rz - bd * 0.32], [x0, H + 2.3, rz - bd * 0.32], [x0, H + 2.15, rz + bd * 0.32], dark(c)); } mb.swayW(0); }
  }
  else if (s.rk === 'hip') { at(0, 0, rz); mb.mat(0); TOWN_ROOF.hipped(mb, H, RW, RD, ry, rc, rows, over, s.ridge ?? 0.9); home(); }
  else if (s.rk === 'front') gfront(ry, tri); else if (s.rk === 'barnfront') gfront(ry, gam); else { at(0, 0, rz); const hm = mb.m; mb.mat(0); TOWN_ROOF.gabled(mb, H, RW, RD, (s.rk === 'barn' ? gam : tri)(RD / 2, ry), rc, rows, over, ends, trim); mb.setM(hm); home(); }
  if (snowy && s.rk !== 'flat') { mb.mat(3); if (s.rk === 'front' || s.rk === 'barnfront') mb.box(0, top + 0.1, rz, 0.5, 0.13, RD + over * 2, [0.94, 0.96, 1]); else if (s.rk !== 'hip') mb.box(0, top + 0.1, rz, RW + over * 2, 0.13, 0.5, [0.94, 0.96, 1]); mb.mat(0); for (let k = 0; k < 7; k++) mb.glow(0.1).cyl(-w / 2 + 0.4 + k * (w - 0.8) / 6, H - 0.55 - rnd() * 0.3, front(n - 1) + over * 0.9, 0, 0.05, 0.4 + rnd() * 0.35, 5, [0.8, 0.92, 1]).glow(0); }
  const gz = front(n - 1) + 0.02; if ((s.rk === 'front' || s.rk === 'barnfront') && ry > 1.9) { win(0, H + ry * 0.22, gz, 0, 0.7, 0.8, s.loft ? 'round' : 'arch', lit()); if (framed) { mb.mat(8); mb.box(0, H + ry * 0.12, gz, RW * 0.84, 0.13, 0.1, trim); mb.box(0, H + ry * 0.6, gz, RW * 0.34, 0.12, 0.1, trim); } if (s.hoist) { mb.mat(8).box(0, H + ry * 0.74, gz + 0.5, 0.16, 0.18, 1.5, trim); mb.mat(0).cyl(0, H + ry * 0.74 - 1.2, gz + 1.1, 0.025, 0.025, 1.2, 5, hexRGB(0xb09a6a)); mb.mat(8).bbox(0, H + ry * 0.74 - 1.75, gz + 1.1, 0.55, 0.55, 0.55, hexRGB(0xa07a4a), 0.04); } }
  if (wg) { at(Wx, 0, F - back / 2 - RD * 0.2, Math.PI / 2); mb.mat(0); TOWN_ROOF.gabled(mb, wH, back + RD * 0.4, Ww, [[Ww / 2, 0], [0, Math.min(ry * 0.8, Ww * 0.75)]], rc, 4, 0.3, ends, trim); home(); win(Wx, wH + 0.25, F + 0.02, 0, 0.45, 0.55, 'plain', lit()); }
  if (s.dormers) for (let k = 0; k < s.dormers; k++) { const x = s.dormers === 1 ? 0 : -w * 0.24 + k * w * 0.48, y = H + ry * 0.2, z = rz + RD * 0.26; mb.mat(n > 1 ? wm : gm).box(x, y, z, 1.1, 1.2, RD * 0.42, ends.col); win(x, y + 0.25, z + RD * 0.21 + 0.02, 0, 0.6, 0.75, 'plain', lit()); at(x, 0, z, Math.PI / 2); mb.mat(0); TOWN_ROOF.gabled(mb, y + 1.2, RD * 0.44, 1.1, [[0.55, 0], [0, 0.6]], rc, 3, 0.16, ends, trim); home(); }
  if (s.turret) { const r = 1.25, x = s.turret * (w / 2 - 0.55), z = front(0) - 0.5, th = H + 1.5; mb.mat(gm).cyl(x, -0.3, z, r, r * 0.97, th + 0.3, 14, gc); mb.mat(9).cyl(x, th - 0.15, z, r * 1.1, r * 1.1, 0.25, 14, dark(gc)); mb.mat(0); for (let k = 0; k < 4; k++) mb.cyl(x, th + 0.1 + k * 0.72, z, r * 1.25 * (1 - k * 0.24), r * 1.25 * (1 - (k + 1) * 0.25) + 0.02, 0.76, 14, rc.map(v => v * (0.9 + (k % 2) * 0.1))); mb.mat(10).cyl(x, th + 2.9, z, 0.04, 0.02, 0.9, 5, gold); for (let l = 0; l < n + 1; l++) { const a = s.turret * 0.5; win(x + Math.sin(a) * r, 1.3 + l * 2.6, z + Math.cos(a) * r, a, 0.42, 0.85, 'arch', lit()); } }
  // ---- chimney ----
  if (s.chimney && !desert) { const q = s.chimney, side = Math.abs(q) > 1, x = side ? Math.sign(q) * (w / 2 + 0.25) : q * w * 0.28, z = side ? bz : rz - RD * 0.16, h0 = side ? -0.3 : H - 0.3, ct = H + ry * (side ? 0.95 : 1) + 0.75; mb.mat(9).bbox(x, h0, z, 0.72, ct - h0, side ? 0.95 : 0.72, hexRGB(s.brick || 0x7a6a5a), 0.05); if (side) mb.bbox(x, -0.3, z, 0.9, 2.1, 1.5, hexRGB(s.brick || 0x7a6a5a), 0.05); mb.box(x, ct, z, 0.9, 0.14, side ? 1.12 : 0.9, hexRGB(0x5a4a3a)); for (const o of [-0.16, 0.16]) mb.cyl(x + o, ct + 0.12, z, 0.1, 0.09, 0.3, 7, hexRGB(0xa0583a)); mb.mat(0); if (s.shop || rnd() < (snowy ? 0.7 : 0.4)) chimneys.push(M4.pt(m, x, ct + 0.45, z)); }
  if (s.ivy && !snowy) { mb.mat(12); const q = s.ivy; for (let k = 0; k < 18; k++) { const t = rnd(), x = q * (w / 2 - rnd() * (1.5 - t)), y = 0.1 + t * (H - 0.4); mb.sphere(x, y, front(y > g0 ? 1 : 0) + 0.06, 0.27 + rnd() * 0.16, 0.26 + rnd() * 0.12, 0.09, 5, hexRGB([0x3a6a2a, 0x4a7a30, 0x2f5a2a][k % 3]), 0.2, rnd); } mb.mat(0); }
  home(); mb.mat(0); return { H, top, F: bodyF, dz };
}

// ---------------- families of homes ----------------
// each returns what a home of that shape looks like; r is the town's random stream
const TOWN_HOMES = {
  cottage: r => ({ w: 6 + r() * 1.2, d: 5, floors: 1, rk: 'gable', rise: 3.1, over: 0.6, chimney: 2, dormers: 1, flowers: 1, win: 'shutter', ivy: r() < 0.5 ? 1 : -1, frame: null }),
  townhouse: r => ({ w: 5.4, d: 5.6, floors: 2, jetty: 0.4, rk: 'front', rise: 3.1, frame: 1, frame0: 1, chimney: -0.9, win: 'lattice', door: -1.1 }),
  tall: r => ({ w: 4.8, d: 6, floors: 3, fh: 2.6, jetty: 0.3, rk: 'front', rise: 3.3, frame: 2, chimney: 0.9, win: 'lattice', hoist: 1, loft: 1, door: 0.9 }),
  manor: r => ({ w: 7.6, d: 6, floors: 2, rk: 'hip', rise: 2.3, balcony: 1, chimney: -2, win: 'shutter', flowers: 1, dbl: 1 }),
  winged: r => ({ w: 7.8, d: 6.6, floors: 2, wing: r() < 0.5 ? 1 : -1, rk: 'gable', rise: 2.9, frame: 1, frame0: 1, chimney: 0.9, win: 'plain' }),
  barnhouse: r => ({ w: 6.4, d: 5.8, floors: 1, gh: 3.1, rk: 'barnfront', rise: 3.5, loft: 1, hoist: 1, win: 'plain', frame: 3, door: 1.2, chimney: 2 }),
  turreted: r => ({ w: 6.6, d: 5.8, floors: 2, turret: r() < 0.5 ? 1 : -1, rk: 'gable', rise: 2.5, chimney: 0.9, win: 'arch', arch: 1 }),
  porched: r => ({ w: 7.4, d: 5.6, floors: 1, porch: 1, rk: 'gable', rise: 2.5, dormers: 2, chimney: -0.9, win: 'plain', frame: null }),
  gambrel: r => ({ w: 6.8, d: 5.8, floors: 2, rk: 'barn', rise: 3.0, dormers: 2, chimney: 2, win: 'shutter', frame: 0, frame0: 1 }),
};
const DESERT_HOMES = {
  terrace: r => ({ w: 6.4, d: 5.6, floors: 1, upper: r() < 0.5 ? 1 : -1, shade: 1, win: 'arch' }),
  tower: r => ({ w: 4.8, d: 5.6, floors: 3, fh: 2.8, crest: 1, win: 'screen', door: 0.8 }),
  domed: r => ({ w: 6.2, d: 6, floors: 1, gh: 3.6, dome: 0.36, win: 'arch' }),
  gallery: r => ({ w: 7.6, d: 6, floors: 2, balcony: 1, win: 'screen', crest: 1 }),
  courtyard: r => ({ w: 7.8, d: 6.6, floors: 1, gh: 3.5, wing: r() < 0.5 ? 1 : -1, shade: 1, win: 'arch' }),
  twin: r => ({ w: 7, d: 5.8, floors: 2, dome: 0.22, domeX: r() < 0.5 ? 1.7 : -1.7, win: 'arch', flowers: 1 }),
  awned: r => ({ w: 6, d: 5.4, floors: 2, awning: 1, upper: r() < 0.5 ? 1 : -1, win: 'plain' }),
};
// ---------------- shopfronts ----------------
const TOWN_SHOPS = {
  guild: { w: 12, d: 8, floors: 2, gh: 3.9, fh: 3.3, rk: 'gable', rise: 3.6, dbl: 1, arch: 1, win: 'arch', chimney: 2, gmat: 9, balcony: 1, over: 0.6 },
  inn: { w: 11, d: 8, floors: 3, fh: 2.75, jetty: 0.35, rk: 'gable', rise: 3.0, frame: 1, frame0: 1, gmat: 9, win: 'shutter', flowers: 1, dormers: 2, chimney: -2, dbl: 1 },
  tavern: { w: 10, d: 7.5, floors: 2, rk: 'barn', rise: 3.1, frame: 2, frame0: 1, win: 'lattice', chimney: 2, canopy: false },
  potion: { w: 7, d: 7, floors: 2, jetty: 0.45, rk: 'hip', ridge: 0, rise: 5.2, turret: 1, win: 'round', frame: 2, frame0: 1, gmat: 9, glass: 0xa8ff9a, chimney: -0.9, door: -0.9 },
  armor: { w: 9, d: 7, floors: 1, gh: 3.9, rk: 'gable', rise: 2.9, gmat: 9, win: 'arch', dbl: 1, chimney: 2, brick: 0x4a403a, glass: 0xffa860 },
  weapon: { w: 8.5, d: 7, floors: 2, rk: 'front', rise: 3.6, gmat: 9, frame: 1, frame0: 1, win: 'lattice', chimney: -2, brick: 0x4a403a, glass: 0xffa860, door: 1.4 },
  general: { w: 9, d: 7, floors: 2, rk: 'front', rise: 3.0, shopfront: 1, awning: 1, win: 'shutter', chimney: 0.9 },
  carpenter: { w: 9, d: 7.5, floors: 1, gh: 3.6, rk: 'barnfront', rise: 3.9, frame: 3, hoist: 1, loft: 1, win: 'plain', dbl: 1, wmat: 8 },
  estate: { w: 8, d: 6.6, floors: 2, rk: 'hip', rise: 2.2, balcony: 1, win: 'shutter', flowers: 1, arch: 1, chimney: 0.9 },
  magic: { w: 8, d: 8, floors: 3, fh: 2.9, rk: 'hip', ridge: 0, rise: 4.6, gmat: 9, wmat: 9, turret: -1, win: 'arch', arch: 1, glass: 0xc8a0ff },
  petshop: { w: 8, d: 6.8, floors: 1, gh: 3.5, rk: 'gable', rise: 3.2, shopfront: 1, dormers: 2, flowers: 1, win: 'round', chimney: 0.9 },
  stable: { w: 12, d: 7.5, floors: 1, gh: 3.7, rk: 'barn', rise: 3.8, frame: 3, dbl: 1, win: 'plain', wmat: 8, canopy: false },
  arena: { w: 14, d: 10, floors: 2, gh: 4.6, fh: 3.6, rk: 'flat', crest: 1, gmat: 9, wmat: 9, dbl: 1, arch: 1, win: 'arch' },
  house: { w: 7.6, d: 6.2, floors: 2, wing: -1, rk: 'gable', rise: 2.9, frame: 1, frame0: 1, win: 'lattice', flowers: 1, chimney: 0.9, door: 1 },
};
// what a trade puts outside: hung shields, a forge, lumber, a hay rack…
const TOWN_FRONTS = {
  armor(mb, K) { const { F, w, iron } = K; for (const q of [-1, 1]) { for (let k = 0; k < 2; k++) { const x = q * (2.0 + k * 1.3), y = 2.9; mb.mat(10); for (let r = 0; r < 5; r++) mb.box(x, y - r * 0.16, F + 0.16, 0.85 - r * 0.15, 0.17, 0.07, hexRGB([0x9aa4b0, 0x8a3030, 0x30508a, 0xb0904a][k + (q > 0 ? 2 : 0)])); mb.sphere(x, y - 0.25, F + 0.22, 0.13, 0.13, 0.08, 8, K.gold); } } K.forge(w / 2 + 1.3); },
  weapon(mb, K) { const { F, m } = K; for (const a of [0.75, -0.75]) { mb.setM(M4.mul(m, M4.trs(-1.4, 3.05, F + 0.2, 0, 0, a, 1, 1, 1))); mb.mat(10).box(0, -0.1, 0, 0.16, 1.9, 0.05, hexRGB(0xc4cad2)); mb.box(0, -0.18, 0, 0.6, 0.1, 0.09, K.gold); mb.mat(8).box(0, -0.6, 0, 0.1, 0.42, 0.08, hexRGB(0x4a2a18)); } mb.setM(m); K.forge(-w2(K) - 1.3); },
  carpenter(mb, K) { const { F, w, m } = K, x = w / 2 + 0.9; for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) { mb.setM(M4.mul(m, M4.trs(x - 0.45 + k * 0.34 + r * 0.17, 0.17 + r * 0.3, 0, Math.PI / 2, 0, 0, 1, 1, 1))); mb.mat(11).cyl(0, -1.9, 0, 0.17, 0.17, 3.8, 8, hexRGB([0x8a6238, 0x7a5432, 0x9a7040][k % 3])); mb.mat(8).cyl(0, 1.9, 0, 0.14, 0.14, 0.02, 8, hexRGB(0xd8b070)); } mb.setM(m); K.solid(x, 0, 1.4, 4); mb.mat(8); for (const q of [-1, 1]) for (const s of [-1, 1]) { mb.setM(M4.mul(m, M4.trs(-2.9 + q * 0.5, 0, F + 1.2, 0, 0, s * 0.35, 1, 1, 1))); mb.box(0, 0, 0, 0.09, 0.95, 0.09, hexRGB(0x8a5a33)); } mb.setM(m); mb.box(-2.9, 0.82, F + 1.2, 1.7, 0.1, 0.3, hexRGB(0xb88a54)); mb.mat(10).box(-2.7, 0.92, F + 1.2, 0.75, 0.02, 0.18, hexRGB(0xc0c4ca)); },
  potion(mb, K) { const { F } = K, cs = [0x60ff80, 0xff60a0, 0x60c0ff]; mb.mat(8).box(1.9, 0.1, F + 0.55, 1.5, 0.75, 0.55, K.tim); for (let k = 0; k < 3; k++) { mb.glow(0.55).sphere(1.45 + k * 0.45, 1.02, F + 0.55, 0.17, 0.17, 0.17, 9, hexRGB(cs[k])); mb.cyl(1.45 + k * 0.45, 1.14, F + 0.55, 0.06, 0.06, 0.18, 7, hexRGB(cs[k])); mb.glow(0).mat(8).cyl(1.45 + k * 0.45, 1.32, F + 0.55, 0.07, 0.06, 0.08, 6, hexRGB(0x8a5a30)); } for (let k = 0; k < 4; k++) { mb.mat(0).cyl(-2.6 + k * 0.3, 0, F + 0.5 + (k % 2) * 0.25, 0.05, 0.05, 0.25 + k * 0.05, 6, [0.85, 0.82, 0.7]); mb.glow(0.5).sphere(-2.6 + k * 0.3, 0.3 + k * 0.05, F + 0.5 + (k % 2) * 0.25, 0.16, 0.1, 0.16, 8, hexRGB(k % 2 ? 0x9a60ff : 0x40e0c0)).glow(0); } },
  general(mb, K) { const { F } = K, cs = [[0xd03a2a, 0xe08a30], [0x6aa040, 0xe0c040]]; for (const q of [-1, 1]) for (let k = 0; k < 2; k++) { const x = q * (1.7 + k * 1.15), z = F + 1.0; mb.mat(8); mb.setM(M4.mul(K.m, M4.trs(x, 0.35, z, 0.35, 0, 0, 1, 1, 1))); mb.box(0, 0, 0, 1.0, 0.28, 0.7, hexRGB(0xa07a4a)); mb.mat(0); for (let i = 0; i < 12; i++) mb.sphere(-0.38 + (i % 4) * 0.25, 0.3, -0.22 + Math.floor(i / 4) * 0.22, 0.12, 0.11, 0.12, 6, hexRGB(cs[q > 0 ? 1 : 0][k])); mb.setM(K.m); mb.mat(8).box(x, 0, z, 0.8, 0.36, 0.5, hexRGB(0x7a5432)); } },
  guild(mb, K) { const { F, w, m } = K; for (const q of [-1, 1]) { const x = q * (w / 2 - 1.0); mb.mat(8).cyl(x, 4.9, F + 0.15, 0.05, 0.05, 0.05, 6, K.iron); mb.mat(0).swayW(0.2); mb.quad([x - 0.5, 2.1, F + 0.3], [x - 0.5, 5.2, F + 0.2], [x + 0.5, 5.2, F + 0.2], [x + 0.5, 2.1, F + 0.3], hexRGB(0x2f5f8a)); mb.swayW(0); mb.mat(10).box(x, 3.6, F + 0.3, 0.45, 0.45, 0.03, K.gold); for (let k = 0; k < 2; k++) mb.box(x, 3.0 - k * 0.3, F + 0.32, 0.6, 0.06, 0.02, K.gold); mb.mat(9).cyl(q * 1.75, 0, F + 1.0, 0.3, 0.26, 3.4, 12, hexRGB(0xc8c0b4)); mb.box(q * 1.75, 3.4, F + 1.0, 0.8, 0.22, 0.8, hexRGB(0xb8b0a4)); K.solid(q * 1.75, F + 1.0, 0.6, 0.6); } mb.mat(9).box(0, 3.6, F + 0.75, 4.6, 0.34, 1.3, hexRGB(0xb8b0a4)); mb.mat(8); const x = w / 2 - 2.9; for (const q of [-0.8, 0.8]) mb.box(x + q, 0, F + 1.5, 0.12, 2.0, 0.12, K.tim); mb.box(x, 0.8, F + 1.5, 1.7, 1.15, 0.08, hexRGB(0x9a7040)); mb.mat(0); for (let k = 0; k < 6; k++) mb.box(x - 0.55 + (k % 3) * 0.52, 0.95 + Math.floor(k / 3) * 0.5, F + 1.55, 0.38, 0.38, 0.01, [0.94, 0.9, 0.78]); TOWN_ROOF.slope(mb, [x - 1.1, 2.0, F + 1.9], [x - 1.1, 2.35, F + 1.3], [x + 1.1, 2.35, F + 1.3], [x + 1.1, 2.0, F + 1.9], 2, hexRGB(0x2f5f8a)); K.solid(x, F + 1.5, 1.8, 0.3); },
  magic(mb, K) { const { w } = K, cs = [0xb070ff, 0x60d0ff, 0xff70c0]; for (let k = 0; k < 3; k++) { const a = k * 2.1; mb.glow(0.95); for (const y of [0, 1]) mb.cyl(Math.cos(a) * 2.3, K.top - 2.4 + k * 0.7 + (y ? 0.45 : 0), Math.sin(a) * 2.3, y ? 0.24 : 0, y ? 0 : 0.24, 0.45, 5, hexRGB(cs[k])); } mb.glow(0.8); for (const q of [-1, 1]) for (let k = 0; k < 3; k++) mb.cyl(q * (w / 2 - 0.2) + k * 0.15, 0, K.F + 0.5 + (k % 2) * 0.25, 0.1, 0, 0.55 + k * 0.22, 5, hexRGB(cs[k])); mb.glow(0); },
  stable(mb, K) { const { F, w, m } = K; for (const q of [-1, 1]) { const x = q * (w / 2 - 1.7); mb.mat(0).box(x, 0.3, F + 0.04, 1.9, 2.3, 0.05, [0.1, 0.075, 0.05]); mb.mat(8); mb.box(x, 0.3, F + 0.1, 2.1, 1.15, 0.1, hexRGB(0x8a5a33)); for (const a of [-0.95, 0.95]) mb.box(x + a, 0.3, F + 0.1, 0.14, 2.4, 0.14, K.tim); mb.box(x, 2.6, F + 0.1, 2.1, 0.16, 0.16, K.tim); } const hx = -w / 2 - 1.1; mb.mat(0).rbox(hx, 0, 0.4, 1.5, 1.15, 2.2, hexRGB(0xd0b050), 0.4, 4); mb.rbox(hx, 1.1, 0.2, 1.2, 0.75, 1.5, hexRGB(0xdcbc5c), 0.5, 4); K.solid(hx, 0.4, 1.6, 2.3); mb.mat(8).box(3.1, 0, F + 1.5, 1.9, 0.55, 0.7, hexRGB(0x7a5030)); mb.glow(0.1).box(3.1, 0.5, F + 1.5, 1.7, 0.03, 0.5, hexRGB(0x4a90b0)).glow(0); K.solid(3.1, F + 1.5, 1.9, 0.7); },
  petshop(mb, K) { const { F, w } = K, x = w / 2 + 1.3; mb.mat(8); for (const [a, b, lw, ld] of [[0, 1.5, 2.2, 0.08], [0, -1.5, 2.2, 0.08], [1.1, 0, 0.08, 3]]) { mb.box(x + a, 0.3, b, lw, 0.08, ld, hexRGB(0xf0e8dc)); mb.box(x + a, 0.65, b, lw, 0.08, ld, hexRGB(0xf0e8dc)); } for (let k = 0; k < 5; k++) for (const z of [-1.5, 1.5]) mb.box(x - 1 + k * 0.5, 0, z, 0.09, 0.9, 0.09, hexRGB(0xf0e8dc)); mb.box(x + 0.3, 0, -0.5, 1.0, 0.75, 1.0, hexRGB(0xc05a5a)); mb.mat(0).box(x + 0.3, 0.05, 0.01, 0.45, 0.5, 0.02, [0.06, 0.05, 0.05]); mb.roof(x + 0.3, 0.75, -0.5, 1.25, 1.25, 0.5, hexRGB(0xe08ab0)); mb.mat(10).cyl(x - 0.5, 0, 0.8, 0.24, 0.2, 0.12, 10, hexRGB(0xc04040)); K.solid(x, 0, 2.3, 3.1); mb.mat(0); for (const [u, v, r] of [[0, -0.1, 0.3], [-0.36, 0.28, 0.14], [-0.13, 0.46, 0.14], [0.13, 0.46, 0.14], [0.36, 0.28, 0.14]]) mb.sphere(u, K.top - 1.55 + v, F + 0.06, r, r * 0.9, 0.06, 10, hexRGB(0xf0d0dc)); },
  house(mb, K) { const { F } = K; mb.mat(8).box(-1.2, -0.1, F + 2.0, 0.12, 1.3, 0.12, K.tim); mb.box(-1.2, 0.75, F + 2.0, 1.2, 0.6, 0.08, hexRGB(0xf0e0b0)); mb.box(-1.2, 0.95, F + 2.05, 0.85, 0.12, 0.02, hexRGB(0xc03030)); },
  estate(mb, K) { const { F } = K; for (const q of [-1, 1]) { mb.mat(9).cyl(q * 1.3, 0, F + 0.9, 0.2, 0.17, 2.9, 10, hexRGB(0xd8d0c4)); mb.mat(12).rbox(q * 2.9, 0, F + 0.6, 1.5, 0.8, 0.6, hexRGB(0x3a6a2c), 0.4, 4); } mb.mat(9).box(0, 2.9, F + 0.55, 3.3, 0.25, 1.1, hexRGB(0xc8c0b4)); },
  arena(mb, K) { const { F, w } = K; for (const q of [-1, 1]) { mb.mat(9).bbox(q * 2.6, 0, F + 0.9, 1.1, 1.3, 1.1, hexRGB(0x7a746a), 0.06); mb.cyl(q * 2.6, 1.3, F + 0.9, 0.28, 0.5, 0.55, 10, hexRGB(0x3a3634)); mb.glow(2.6).sphere(q * 2.6, 2.05, F + 0.9, 0.4, 0.55, 0.4, 8, hexRGB(0xff8a30)).glow(0); K.solid(q * 2.6, F + 0.9, 1.2, 1.2); K.lamp(q * 2.6, 2.5, F + 1.4, 10, [1, 0.55, 0.25]); mb.mat(0).swayW(0.2).quad([q * 4.9 - 0.7, 3.2, F + 0.25], [q * 4.9 - 0.7, 7.4, F + 0.15], [q * 4.9 + 0.7, 7.4, F + 0.15], [q * 4.9 + 0.7, 3.2, F + 0.25], hexRGB(0xa03a2a)); mb.swayW(0); mb.mat(10).box(q * 4.9, 5.4, F + 0.28, 0.6, 0.6, 0.03, K.gold); } },
};
const w2 = K => K.w / 2;

// ---------------- building a town ----------------
function buildCity(c) {
  const y = cityHeights[c.id] ?? (cityHeights[c.id] = Math.max(2, rawHeight(c.x, c.z)));
  const mb = new MB(), rnd = mulberry(c.x * 31 + c.z * 7 + 5), S = c, PL = townPlan(c), W = (u, v) => townW(c, u, v), TW = c.TW, TD = c.TD;
  const buildings = [], lamps = [], chimneys = [], placed = [];
  const snowy = c.biome === 'snow', desert = c.roof === 'flat', stoneTown = c.roof === 'slate' || c.roof === 'steep', plain = c.biome;
  const tim = desert ? hexRGB(0x8a6a44) : hexRGB(c.id === 'frosthollow' ? 0x4a3628 : 0x5a3a22), stone = hexRGB(desert ? 0xb09a74 : 0x8a847c), glass = hexRGB(0xffd890), gold = hexRGB(0xd8b04a), iron = hexRGB(0x2a2a2e);
  const pick = a => a[(rnd() * a.length) | 0], E = { stone, desert, snowy, tim, gold, lamps, chimneys };
  const solid = (x, z, w, d, cam) => cityColliders.push({ x, z, w, d, r: Math.hypot(w, d) / 2, cam: cam ? 1 : 0 });   // a box on the ground, always square to the map
  const cover = (x, z, w, d) => { for (let a = -w / 2; a <= w / 2; a += 0.7) for (let b = -d / 2; b <= d / 2; b += 0.7) cityGrid.add(cgKey(x + a, z + b)); };
  // ---- what stands where (in town space) ----
  const free = (u, v, hu, hv, pad = 1) => {
    if (Math.abs(u) + hu > TW - 2.6 || Math.abs(v) + hv > TD - 2.6) return false;
    if (Math.abs(u) < c.sqU + hu + 1 && Math.abs(v) < c.sqV + hv + 1) return false;
    for (const s of PL.S) { const h = s.h + 0.9; if (s.ax === 'u' ? Math.abs(v - s.at) < h + hv && u + hu > s.a - s.h && u - hu < s.b + s.h : Math.abs(u - s.at) < h + hu && v + hv > s.a && v - hv < s.b) return false; }
    for (const p of placed) if (Math.abs(p.u - u) < p.hu + hu + pad && Math.abs(p.v - v) < p.hv + hv + pad) return false;
    return true;
  };
  const rotOf = (fu, fv) => c.ga + Math.atan2(fu, fv);
  // ---- one building, front facing (fu, fv) ----
  const build = (type, u, v, fu, fv, s) => {
    const [x, z] = W(u, v), rot = rotOf(fu, fv), m = M4.trs(x, y, z, 0, rot, 0, 1, 1, 1), side = Math.abs(Math.sin(rot)) > 0.5, home = type === 'home', w = s.w, d = s.d;
    placed.push({ u, v, hu: (fu ? d : w) / 2, hv: (fu ? w : d) / 2, arch: s.key, wi: s.wi, ri: s.ri, b: 1 });
    mb.setM(m); const H = townHouse(mb, m, s, rnd, E); let signAt = null;
    const K = { m, w, d, F: H.F, H: H.H, top: H.top, tim, gold, iron, solid: (lx, lz, lw, ld) => { const p = M4.pt(m, lx, 0, lz); solid(p[0], p[2], side ? ld : lw, side ? lw : ld); }, lamp: (lx, ly, lz, r, col) => { const p = M4.pt(m, lx, ly, lz); lamps.push({ x: p[0], y: p[1], z: p[2], r, c: col, i: 0 }); },
      forge: fx => { const fd = hexRGB(0x3a3634); mb.mat(9).bbox(fx, 0, -0.6, 1.7, 1.0, 1.5, hexRGB(0x5a504a), 0.06); mb.glow(1).box(fx, 0.98, -0.6, 1.2, 0.08, 1.0, hexRGB(0xff6a1a)).glow(0); mb.mat(9).cyl(fx, 1.9, -0.6, 0.95, 0.4, 1.0, 4, fd); mb.cyl(fx, 2.9, -0.6, 0.38, 0.34, 2.4, 8, fd); for (const q of [-0.75, 0.75]) mb.mat(10).box(fx + q, 1, -1.2, 0.08, 1.0, 0.08, iron); mb.mat(11).cyl(fx, 0, 1.25, 0.3, 0.27, 0.6, 9, hexRGB(0x6a4a2c)); mb.mat(10).box(fx, 0.6, 1.25, 0.34, 0.22, 0.3, iron); mb.box(fx, 0.8, 1.25, 0.95, 0.16, 0.34, hexRGB(0x4a4a50)); mb.cyl(fx + 0.5, 0.86, 1.25, 0.1, 0.02, 0.05, 6, iron); mb.mat(0); K.solid(fx, -0.3, 1.8, 2.3); K.solid(fx, 1.25, 1, 0.5); chimneys.push(M4.pt(m, fx, 5.5, -0.6)); K.lamp(fx, 1.7, 0.2, 8, [1, 0.5, 0.2]); } };
    if (!home) { const sx = (s.door || 0) > 0 ? -w * 0.4 : w * 0.4; if (type !== 'house') { mb.mat(8).box(sx, 2.8, H.F + 0.65, 0.09, 0.09, 1.35, tim); mb.mat(10); for (const zz of [0.72, 1.38]) mb.box(sx, 2.7, H.F + zz, 0.03, 0.1, 0.03, iron); mb.mat(8); signAt = M4.mul(m, M4.trs(sx, 2.72, H.F + 1.05, 0, 0, 0, 1, 1, 1)); }
      if (TOWN_FRONTS[type]) TOWN_FRONTS[type](mb, K); mb.setM(m); mb.mat(0); if (type === 'tavern' && typeof tavernFront === 'function') tavernFront(mb, m, c, w, d, desert, snowy, lamps); }
    else if (typeof townExtras === 'function' && !s.porch && !s.wing) townExtras(mb, m, type, w, d, H.H, rnd, desert, snowy, true, tim);
    mb.setM(null); mb.mat(0);
    const dx = s.door || 0, door = M4.pt(m, dx, 0, H.dz + 1.5), out = M4.pt(m, dx, 0, H.dz + 2.9); buildings.push({ type, x, z, rot, door: [door[0], door[2]], out: [out[0], out[2]], w, d, y, sign: signAt, h: H.top });
    if (s.wing) { const p = M4.pt(m, 0, 0, -0.85), q = M4.pt(m, s.wing * (w / 2 - w * 0.21), 0, d / 2 - 0.85); solid(p[0], p[2], side ? d - 1.7 : w, side ? w : d - 1.7, 1); solid(q[0], q[2], side ? 1.8 : w * 0.42, side ? w * 0.42 : 1.8, 1); } else solid(x, z, side ? d : w, side ? w : d, 1);
    if (s.turret) { const p = M4.pt(m, s.turret * (w / 2 - 0.55), 0, H.F - 0.5); cityColliders.push({ x: p[0], z: p[2], r: 1.3, cam: 1 }); }
    if (s.porch) for (const q of [-1, 1]) K.solid(q * (w / 2 - 0.15 - (w - 0.3) / 6), H.F + 1.25, (w - 0.3) / 3, 0.15);
    cover(x, z, (side ? d : w) + 1.2, (side ? w : d) + 1.2); return true;
  };
  // ---- choosing a home unlike its neighbours ----
  const FAM = desert ? DESERT_HOMES : TOWN_HOMES, keys = Object.keys(FAM), like = { forest: 0.75, snow: 0.35, mountain: 0.15, desert: 0 }[plain] ?? 0.5;
  const wallsT = S.walls.concat(S.walls.map(v => { const q = hexRGB(v); return q; }).map((q, i) => mixRGB(q, [[0.75, 0.55, 0.42], [0.7, 0.72, 0.6], [0.85, 0.8, 0.7], [0.62, 0.66, 0.74]][i % 4], 0.35))), asRGB = v => Array.isArray(v) ? v : hexRGB(v);
  const nearHomes = (u, v) => placed.filter(p => p.b).map(p => [Math.hypot(p.u - u, p.v - v), p]).filter(q => q[0] < 24).sort((a, b) => a[0] - b[0]).slice(0, 6).map(q => q[1]);
  const choose = (list, bad) => { const g = list.filter(k => !bad.includes(k)); return pick(g.length ? g : list); };
  const style = (u, v, N, key) => {
    const s = FAM[key](rnd); s.key = key; s.seed = (rnd() * 9) | 0;
    s.wi = choose(wallsT.map((_, i) => i), N.slice(0, 4).map(p => p.wi)); s.ri = choose(S.roofs.map((_, i) => i), N.slice(0, 2).map(p => p.ri));
    s.wall = asRGB(wallsT[s.wi]).map(q => q * (0.92 + rnd() * 0.12)); s.roof = hexRGB(S.roofs[s.ri]).map(q => q * (0.9 + rnd() * 0.2)); s.shutter = hexRGB(S.roofs[(s.ri + 2) % S.roofs.length]); s.doorCol = hexRGB(pick([0x4a2e1a, 0x2f4a6a, 0x6a2a2a, 0x3a4a2a, 0x7a5a2a, 0x3a2a4a]));
    if (desert) { s.rk = 'flat'; s.wmat = s.gmat = 9; } else {
      const stony = rnd() > like; s.wmat = stony ? 9 : 7; s.gmat = stony || rnd() < 0.4 ? 9 : 7; if (stony) { s.frame = s.floors > 1 && rnd() < 0.45 ? s.frame : null; if (s.frame !== null && s.frame !== undefined) { s.wmat = 7; s.frame0 = 1; } } if (s.gmat === 9) { s.ground = stony ? s.wall.map(q => q * 0.9) : stone.map(q => q * 1.1); if (s.frame !== undefined && s.frame !== null) s.frame0 = s.floors > 1 ? 1 : 0; if (s.floors === 1) s.frame = null; }
      if (c.roof === 'steep') s.rise = (s.rise || 2.5) * 1.32; if (s.over === undefined && snowy) s.over = 0.6;
    }
    if (rnd() < 0.5) { if (s.door) s.door = -s.door; if (s.chimney) s.chimney = -s.chimney; } return s;
  };
  // fill one side of a street from a to b with homes, shoulder to shoulder
  let homes = 0; const MAXH = Math.round(44 + TW * 0.62);
  const row = (st, side, a, b) => {
    let t = a; while (t < b && homes < MAXH) {
      const near = nearHomes(st.ax === 'u' ? t + 3.5 : st.at + side * 6, st.ax === 'u' ? st.at + side * 6 : t + 3.5), tried = near.slice(0, 4).map(p => p.arch); let ok = false;
      for (let q = 0; q < 3 && !ok; q++) { const key = choose(keys, tried); tried.push(key); const s = style(0, 0, near, key), ct = t + s.w / 2, off = st.h + 1.5 + s.d / 2 + (s.porch ? 1.1 : 0), u = st.ax === 'u' ? ct : st.at + side * off, v = st.ax === 'u' ? st.at + side * off : ct, fu = st.ax === 'u' ? 0 : -side, fv = st.ax === 'u' ? -side : 0; if (free(u, v, (fu ? s.d : s.w) / 2, (fu ? s.w : s.d) / 2, 1.0)) { build('home', u, v, fu, fv, s); homes++; t += s.w + 1.15 + rnd() * 0.9; ok = true; } }
      if (!ok) t += 1.3;
    }
  };
  const bare = (x, z, r) => placed.push({ u: townL(c, x, z)[0], v: townL(c, x, z)[1], hu: r, hv: r });
  const lampPost = (u, v, tall = 2.9) => {
    const [lx, lz] = W(u, v); mb.mat(10).cyl(lx, y, lz, 0.25, 0.2, 0.4, 6, iron); mb.cyl(lx, y + 0.4, lz, 0.09, 0.08, tall, 6, iron); mb.box(lx, y + tall + 0.3, lz, 0.5, 0.06, 0.5, iron);
    mb.mat(0); mb.glow(3.4).box(lx, y + tall + 0.36, lz, 0.36, 0.5, 0.36, hexRGB(desert ? 0xffb060 : snowy ? 0xcfe8ff : 0xffd27a)).glow(0); mb.cyl(lx, y + tall + 0.86, lz, 0.34, 0.02, 0.35, 4, iron);
    lamps.push({ x: lx, y: y + tall + 0.5, z: lz, r: 12, c: snowy ? [0.8, 0.9, 1] : [1.0, 0.75, 0.42], i: 0 }); cityColliders.push({ x: lx, z: lz, r: 0.3 });
  };
  const tree = (u, v, s = 0.8) => { const [tx, tz] = W(u, v), k = S.tree === 'palm' ? 'palm' : S.tree === 'pine' ? 'pine' : rnd() < 0.5 ? 'oak' : 'birch'; bakeTree(mb, k, tx, y, tz, s, rnd, snowy); mb.setM(null); mb.mat(0); cityColliders.push({ x: tx, z: tz, r: 0.45 }); placed.push({ u, v, hu: 1, hv: 1 }); };

  // ---- the landmark at the head of the main street, facing the gate ----
  const Lv = PL.lmk.v, lrot = rotOf(0, 1), LM = M4.trs(...(() => { const [x, z] = W(0, Lv); return [x, y, z]; })(), 0, lrot, 0, 1, 1, 1), lside = Math.abs(Math.sin(lrot)) > 0.5, lp = (x, yy, z) => M4.pt(LM, x, yy, z);
  const lsolid = (x, z, w, d) => { const p = lp(x, 0, z); solid(p[0], p[2], lside ? d : w, lside ? w : d, 1); cover(p[0], p[2], (lside ? d : w) + 1, (lside ? w : d) + 1); };
  placed.push({ u: 0, v: Lv, hu: 12.5, hv: 9 });
  if (c.id === 'elderwood') { // a great timber hall with a clock tower over its door
    const s = { key: 'x', w: 15, d: 11, floors: 2, gh: 4.2, fh: 3.4, rk: 'gable', rise: 4.6, frame: 1, frame0: 1, gmat: 9, wmat: 7, wall: hexRGB(0xf0e6cc), ground: hexRGB(0xa8a094), roof: hexRGB(0x7a3a2a), win: 'arch', dbl: 1, arch: 1, dormers: 2, chimney: 2, shop: 1, seed: 1 }; mb.setM(LM); townHouse(mb, LM, s, rnd, E); mb.setM(LM);
    mb.mat(9).bbox(-5.2, -0.5, 5.6, 3.4, 13, 3.4, hexRGB(0xb0a89c), 0.1); mb.glow(1.6).cyl(-5.2, 9.4, 7.32, 0, 0, 0, 4, glass).glow(0); mb.setM(M4.mul(LM, M4.trs(-5.2, 10.2, 7.32, Math.PI / 2, 0, 0, 1, 1, 1))); mb.mat(10).cyl(0, 0, 0, 1.15, 1.15, 0.08, 20, gold); mb.glow(1.4).cyl(0, 0.06, 0, 1.0, 1.0, 0.05, 20, [0.95, 0.9, 0.75]).glow(0); mb.mat(10).box(0.0, 0.11, -0.3, 0.09, 0.02, 0.6, iron); mb.box(0.22, 0.11, 0, 0.45, 0.02, 0.08, iron); mb.setM(LM);
    mb.mat(0); mb.setM(M4.mul(LM, M4.trs(-5.2, 0, 5.6, 0, 0, 0, 1, 1, 1))); TOWN_ROOF.hipped(mb, 12.4, 3.4, 3.4, 5, hexRGB(0x5a5a6a), 6, 0.45, 0); mb.mat(8); for (const a of [-1, 1]) for (const b of [-1, 1]) mb.box(a * 1.5, 11.6, b * 1.5, 0.25, 1, 0.25, tim); mb.setM(null); lsolid(0, 0, 15, 11); lsolid(-5.2, 5.8, 3.4, 3.4);
  } else if (c.id === 'sunreach') { // the Sultan's palace
    mb.setM(LM); const wc = hexRGB(0xf0dcb0); townHouse(mb, LM, { key: 'x', w: 17, d: 11, floors: 2, gh: 4.6, fh: 3.6, rk: 'flat', crest: 1, gmat: 9, wmat: 9, wall: wc, roof: hexRGB(0x3a8ac0), win: 'arch', dbl: 1, arch: 1, shop: 1, balcony: 1, seed: 1 }, rnd, E); mb.setM(LM);
    mb.mat(9).cyl(0, 8.2, -0.5, 4.3, 4.2, 1.3, 20, wc); mb.mat(0).sphere(0, 9.5, -0.5, 4.3, 4.7, 4.3, 20, hexRGB(0x3a8ac0)); mb.mat(10).cyl(0, 14, -0.5, 0.12, 0.03, 1.8, 6, gold); mb.sphere(0, 15.9, -0.5, 0.3, 0.3, 0.3, 8, gold);
    for (const sx of [-1, 1]) { mb.mat(0).sphere(sx * 6, 8.9, 0, 1.7, 1.9, 1.7, 14, hexRGB(0x2a9a8a)); mb.mat(10).cyl(sx * 6, 10.6, 0, 0.06, 0.02, 0.9, 5, gold); for (const sz of [-1, 1]) { mb.mat(9).cyl(sx * 10, -0.5, sz * 6, 0.95, 0.8, 16, 12, wc); mb.box(sx * 10, 12.5, sz * 6, 2.3, 0.35, 2.3, hexRGB(0xe0c890)); mb.mat(0).sphere(sx * 10, 15.9, sz * 6, 0.95, 1.35, 0.95, 12, hexRGB(0x2a9a8a)); mb.mat(10).cyl(sx * 10, 17.1, sz * 6, 0.06, 0.02, 1, 5, gold); const p = lp(sx * 10, 0, sz * 6); cityColliders.push({ x: p[0], z: p[2], r: 1.15, cam: 1 }); } } mb.setM(null); lsolid(0, 0, 17, 11);
  } else if (c.id === 'frosthollow') { // the great longhouse, dragon-prowed, with fires burning either side
    mb.setM(LM); townHouse(mb, LM, { key: 'x', w: 9.5, d: 16, floors: 1, gh: 4.4, rk: 'front', rise: 6.2, over: 1, frame: 1, gmat: 8, wmat: 8, wall: hexRGB(0x7a5a40), roof: hexRGB(0x3a4a6a), win: 'lattice', dbl: 1, canopy: false, shop: 1, loft: 1, seed: 1 }, rnd, E); mb.setM(LM); mb.mat(8);
    for (const sz of [-1, 1]) for (const a of [-1, 1]) { mb.setM(M4.mul(LM, M4.trs(a * 0.3, 10.2, sz * 9, 0, 0, -a * 0.6, 1, 1, 1))); mb.box(0, 0, 0, 0.26, 2.6, 0.2, tim); mb.sphere(0, 2.65, 0, 0.34, 0.28, 0.22, 7, tim); } mb.setM(LM); for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) { mb.mat(8).box(sx * 4.95, 0.1, -6.8 + k * 2.7, 0.3, 4.3, 0.34, tim); mb.mat(10).cyl(sx * 5.14, 2.2, -5.5 + k * 2.7, 0.01, 0.01, 0.01, 4, iron); mb.setM(M4.mul(LM, M4.trs(sx * 4.95, 2.3, -5.45 + k * 2.7, 0, 0, sx * -Math.PI / 2, 1, 1, 1))); if (k < 5) { mb.mat(8).cyl(0, 0, 0, 0.62, 0.62, 0.08, 16, hexRGB([0xa03030, 0x305a8a, 0xb0903a][k % 3])); mb.mat(10).cyl(0, 0.06, 0, 0.2, 0.05, 0.12, 10, hexRGB(0x8a8a92)); } mb.setM(LM); }
    for (const sx of [-1, 1]) { mb.mat(9).cyl(sx * 3.6, -0.4, 10, 0.75, 0.75, 1.4, 12, hexRGB(0x5a5048)); mb.mat(0).glow(2.6).sphere(sx * 3.6, 1.35, 10, 0.5, 0.75, 0.5, 8, hexRGB(0xff8a30)).glow(0); const p = lp(sx * 3.6, 1.8, 10.4); lamps.push({ x: p[0], y: p[1], z: p[2], r: 12, c: [1, 0.55, 0.25], i: 0 }); cityColliders.push({ x: p[0], z: p[2], r: 0.9 }); } mb.setM(null); lsolid(0, 0, 9.8, 16);
  } else { // Stonepeak's castle keep
    const kc = hexRGB(0x8a8478); mb.setM(LM); mb.mat(9).bbox(0, -0.6, 0, 14, 15, 11, kc, 0.1); for (let k = 0; k < 13; k++) for (const s of [-1, 1]) mb.box(-6.6 + k * 1.1, 14.4, s * 5.3, 0.6, 1, 0.6, kc); for (let k = 0; k < 9; k++) for (const s of [-1, 1]) mb.box(s * 6.8, 14.4, -4.6 + k * 1.15, 0.6, 1, 0.6, kc);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const tx = sx * 7, tz = sz * 5.5; mb.mat(9).cyl(tx, -0.6, tz, 2.1, 1.9, 19, 14, kc.map(v => v * 0.95)); mb.cyl(tx, 17.9, tz, 2.3, 2.3, 0.5, 14, kc.map(v => v * 0.8)); mb.mat(0).cyl(tx, 18.4, tz, 2.4, 0, 4.6, 14, hexRGB(0x3a4250)); for (let k = 0; k < 3; k++) mb.glow(1.6).box(tx, 4 + k * 4.4, tz + sz * 2.0, 0.4, 1, 0.05, glass).glow(0); const p = lp(tx, 0, tz); cityColliders.push({ x: p[0], z: p[2], r: 2.2, cam: 1 }); }
    mb.mat(9).bbox(0, -0.3, 6.2, 5.4, 6.4, 1.8, kc.map(v => v * 0.9), 0.1); mb.mat(8).box(0, 0, 7.12, 3.2, 4.2, 0.12, hexRGB(0x3a2a1a)); mb.mat(10); for (let k = 0; k < 4; k++) mb.box(0, 0.6 + k * 1.0, 7.2, 3.0, 0.12, 0.05, iron); for (let k = 0; k < 5; k++) mb.glow(1.8).box(-4 + k * 2, 8.4, 5.53, 0.6, 1.5, 0.05, glass).glow(0);
    mb.mat(9).box(0, 14.4, -1, 5, 4.6, 4.4, kc.map(v => v * 1.02)); mb.mat(0); mb.setM(M4.mul(LM, M4.trs(0, 0, -1, 0, 0, 0, 1, 1, 1))); TOWN_ROOF.hipped(mb, 19, 5, 4.4, 3.6, hexRGB(0x3a4250), 5, 0.4, 0.4); mb.setM(LM); for (const sx of [-1, 1]) mb.swayW(0.25).quad([sx * 4.6 - 0.8, 5.5, 5.62], [sx * 4.6 - 0.8, 11.5, 5.6], [sx * 4.6 + 0.8, 11.5, 5.6], [sx * 4.6 + 0.8, 5.5, 5.62], hexRGB(S.banner)); mb.swayW(0); mb.setM(null); lsolid(0, 0, 14, 11); lsolid(0, 6.2, 5.4, 1.8);
  }
  // ---- the town's green corner ----
  { const gu = c.gate === 3 ? 1 : -1, pu = gu * (c.sqU + 20 + (PL.um - c.sqU - 20) / 2), pv = -(c.sqV + 19.5) / 2, big = (PL.um - c.sqU - 20) / 2 - 3, [px, pz] = W(pu, pv); placed.push({ u: pu, v: pv, hu: Math.max(5, big), hv: 8 }); const ring = (n, r, s) => { for (let k = 0; k < n; k++) { const a = k / n * 6.28 + 0.4, u = pu + Math.cos(a) * Math.min(r, big), v = pv + Math.sin(a) * r * 0.95; tree(u, v, s + rnd() * 0.15); } };
    if (c.id === 'elderwood') { bakeTree(mb, 'oak', px, y, pz, 2.1, rnd, false); mb.setM(null); cityColliders.push({ x: px, z: pz, r: 1.4 }); mb.mat(8); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; mb.setM(M4.trs(px + Math.cos(a) * 3, y, pz + Math.sin(a) * 3, 0, -a, 0, 1, 1, 1)); mb.box(0, 0.42, 0, 0.5, 0.08, 1.7, hexRGB(0x8a5a33)); mb.box(0, 0, 0, 0.3, 0.42, 1.2, hexRGB(0x6a4428)); mb.setM(null); } ring(5, 6.6, 0.55); }
    else if (desert) { mb.mat(9).cyl(px, y, pz, 4.6, 4.8, 0.45, 22, hexRGB(0xe0c890)); mb.mat(0).glow(0.15).cyl(px, y + 0.42, pz, 4.2, 4.2, 0.05, 22, hexRGB(0x2a8ab0)).glow(0); cityColliders.push({ x: px, z: pz, r: 4.6 }); ring(8, 6.4, 0.85); }
    else if (snowy) { mb.mat(9).cyl(px, y - 0.02, pz, 5.2, 5.4, 0.12, 22, hexRGB(0x9aa8b8)); mb.mat(0).glow(0.25).cyl(px, y + 0.08, pz, 4.8, 4.8, 0.04, 22, hexRGB(0xbfe4f4)).glow(0); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.28 + 0.5, sx = px + Math.cos(a) * 2.6, sz = pz + Math.sin(a) * 2.6; mb.glow(0.3).cyl(sx, y, sz, 0.4, 0.3, 0.9, 8, hexRGB(0xc8ecff)); mb.sphere(sx, y + 1.3, sz, 0.35, 0.5, 0.35, 8, hexRGB(0xc8ecff)); mb.cyl(sx, y + 1.7, sz, 0.12, 0, 0.9, 6, hexRGB(0xc8ecff)); mb.glow(0); cityColliders.push({ x: sx, z: sz, r: 0.6 }); } ring(6, 6.8, 0.75); }
    else { mb.mat(9).bbox(px, y, pz, 3.2, 1.2, 3.2, hexRGB(0x7a7470), 0.06); mb.bbox(px, y + 1.2, pz, 1.1, 2.6, 0.8, hexRGB(0x9a948c), 0.06); mb.sphere(px, y + 4.1, pz, 0.45, 0.5, 0.45, 8, hexRGB(0x9a948c)); mb.mat(10).box(px + 0.7, y + 2.2, pz, 0.12, 2.6, 0.12, hexRGB(0x8a8a90)); mb.mat(0); solid(px, pz, 3.2, 3.2); for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.78, fx = px + Math.cos(a) * 5, fz = pz + Math.sin(a) * 5; mb.mat(9).bbox(fx, y, fz, 1.6, 1.4, 1.6, hexRGB(0x5a5048), 0.06); mb.mat(0).glow(2.4).box(fx, y + 0.4, fz + 0.81, 0.7, 0.5, 0.02, hexRGB(0xff6a20)).glow(0); chimneys.push([fx, y + 2.2, fz]); solid(fx, fz, 1.6, 1.6); } } }

  // ---- shops: the square first, then the main street towards the gate ----
  const shopStyle = type => { const s = { ...TOWN_SHOPS[type], key: type, shop: 1, seed: 2, roof: hexRGB(SHOP_TYPES[type].col).map(v => v * 0.95), wi: -1, ri: -1 }; s.wall = hexRGB(S.walls[['guild', 'weapon', 'stable'].includes(type) ? 1 : ['potion', 'magic'].includes(type) ? 3 : 0]); if (type === 'potion') s.wall = mixRGB(s.wall, [0.55, 0.45, 0.7], 0.35); if (type === 'petshop') s.wall = mixRGB(s.wall, [1, 0.85, 0.85], 0.5); if (type === 'magic') s.wall = s.ground = mixRGB(s.wall, [0.5, 0.45, 0.7], 0.45);
    if (type === 'carpenter' || type === 'stable') s.wall = hexRGB(type === 'stable' ? 0x8a4a34 : 0x9a7448); if (s.gmat === 9 && !s.ground) s.ground = stone.map(v => v * (type === 'armor' || type === 'weapon' ? 0.75 : 1.12)); if (type === 'weapon') s.trim = hexRGB(0x3a241a);
    if (c.roof === 'steep' && s.rise) s.rise *= 1.15;
    if (desert) { const dm = { potion: 0.34, magic: 0.36, petshop: 0.3, estate: 0.3 }[type]; Object.assign(s, { rk: 'flat', frame: null, wmat: 9, gmat: 9, ground: undefined, dormers: 0, hoist: 0, jetty: 0, crest: 1, dome: dm, upper: !dm && s.floors === 1 ? 1 : 0, shade: !dm && type !== 'arena' && type !== 'guild' ? 1 : 0, win: s.win === 'shutter' ? 'screen' : s.win === 'lattice' ? 'arch' : s.win }); if (type === 'stable' || type === 'carpenter') s.wall = hexRGB(0xc8a070); if (s.turret) s.turret = 0; }
    return s; };
  const shops = ['guild', 'inn', 'potion', 'armor', 'weapon', 'general', 'carpenter', 'estate', 'house', 'petshop', 'stable']; if (c.id === 'stonepeak') shops.push('arena'); if (c.magic) shops.push('magic'); if (typeof SIGNS !== 'undefined') shops.push('tavern');
  const su = c.sqU, sv = c.sqV, ends = { back: [-1, 0, 1], front: [1, 0, -1] };
  // where each one would like to be: [side of the square, along it]; whatever does not fit goes along the main street
  const want = { guild: ['back', -1], inn: ['back', 1], armor: ['left', -1], weapon: ['left', 1], potion: ['right', -1], magic: ['right', 1], tavern: ['front', -1], general: ['front', 1], petshop: ['right', 1], estate: ['back', 2], stable: ['gate', 1], carpenter: ['gate', -1], arena: ['gate', -1], house: ['home', 1] };
  const spot = (type, s) => {
    const [side, k] = want[type] || ['gate', 1], tryAt = (u, v, fu, fv) => free(u, v, (fu ? s.d : s.w) / 2, (fu ? s.w : s.d) / 2, 2.6) && build(type, u, v, fu, fv, s), sg = Math.sign(k), ex = s.key === 'armor' || s.key === 'weapon' || s.key === 'stable' || s.key === 'carpenter' || s.key === 'petshop' ? 2.4 : 0;
    const along = (fv, v0) => { for (let t = 5.6 + s.w / 2 + ex * 0.5 + (Math.abs(k) > 1 ? 10 : 0); t < su + 14; t += 0.8) for (const g of [sg, -sg]) if (tryAt(g * t, v0, 0, fv)) return true; return false; }, across = (fu, u0) => { for (let t = 4.4 + s.w / 2 + ex * 0.5; t < sv + 12; t += 0.8) for (const g of [sg, -sg]) if (tryAt(u0, g * t, fu, 0)) return true; return false; };
    if (side === 'back' && along(1, -sv - 1.6 - s.d / 2)) return true; if (side === 'front' && along(-1, sv + 1.6 + s.d / 2)) return true;
    if (side === 'left' && across(1, -su - 1.6 - s.d / 2)) return true; if (side === 'right' && across(-1, su + 1.6 + s.d / 2)) return true;
    if (side !== 'home') for (let v = side === 'gate' ? TD - 9 : sv + 8; side === 'gate' ? v > sv + 4 : v < TD - 8; v += side === 'gate' ? -0.8 : 0.8) for (const g of [sg, -sg]) if (tryAt(g * (4.2 + 1.9 + s.d / 2), v, -g, 0)) return true;
    for (const r of PL.rows.slice().sort((a, b) => Math.abs(a) - Math.abs(b))) for (const q of [-1, 1]) for (let u = 7; u < PL.um; u += 1) for (const g of [sg, -sg]) if (tryAt(g * u, r + q * (2.7 + 1.6 + s.d / 2), 0, -q)) return true;
    return false;
  };
  const order = ['guild', 'inn', 'tavern', 'general', 'armor', 'weapon', 'potion', 'magic', 'arena', 'stable', 'petshop', 'carpenter', 'estate', 'house'].filter(t => shops.includes(t));
  for (const type of order) if (!spot(type, shopStyle(type)) && !_cityMeshOnly) console.warn('no room for', type, 'in', c.id);
  buildings.sort((a, b) => shops.indexOf(a.type) - shops.indexOf(b.type));   // townsfolk are named in this order: keep it, so friends stay who they are

  // ---- homes: both sides of every street, nearest the square first ----
  const um = PL.um, streets = PL.S.slice().sort((a, b) => (a.ax === 'v' ? 40 : 0) + Math.abs(a.at) - (b.ax === 'v' ? 40 : 0) - Math.abs(b.at));
  for (const st of streets) for (const side of [-1, 1]) { if (st.ax === 'u') row(st, side, -um - 1 + rnd() * 1.5, um); else row(st, side, Math.max(st.a, -TD + 24) + rnd(), Math.min(st.b, TD - 9)); }

  // ---- the market square: fountain, lamps, benches, two rows of stalls ----
  const fr = desert ? 4.2 : 2.9;
  mb.mat(9); for (let i = 0; i < 10; i++) { const a0 = i / 10 * 6.28, a1 = (i + 1) / 10 * 6.28, R0 = fr + 0.2; mb.setM(M4.trs(c.x + Math.cos((a0 + a1) / 2) * R0 * 0.95, y, c.z + Math.sin((a0 + a1) / 2) * R0 * 0.95, 0, -(a0 + a1) / 2 + Math.PI / 2, 0, 1, 1, 1)); mb.bbox(0, 0, 0, R0 * 0.66, 0.8, 0.5, hexRGB(desert ? 0xe0c890 : snowy ? 0xc8ccd4 : 0xb0aaa2), 0.08); }
  mb.setM(null); mb.cyl(c.x, y, c.z, fr, fr, 0.25, 18, hexRGB(0x5a7a8a));
  if (c.id === 'stonepeak') { mb.bbox(c.x, y, c.z, 1.6, 1.4, 1.6, hexRGB(0x7a7470), 0.05); mb.bbox(c.x, y + 1.4, c.z, 0.9, 2.2, 0.6, hexRGB(0xa09a92), 0.05); mb.sphere(c.x, y + 4, c.z, 0.4, 0.45, 0.4, 8, hexRGB(0xa09a92)); mb.mat(10).box(c.x + 0.6, y + 2.6, c.z, 0.1, 2.4, 0.1, hexRGB(0x9a9aa0)); mb.mat(0); }
  else if (desert) { mb.cyl(c.x, y, c.z, 0.9, 0.7, 1.6, 10, hexRGB(0xe0c890)); mb.cyl(c.x, y + 1.6, c.z, 1.8, 0.6, 0.45, 12, hexRGB(0x3a8ac0)); mb.cyl(c.x, y + 2.05, c.z, 0.3, 0.2, 0.9, 8, hexRGB(0xe0c890)); mb.mat(10).sphere(c.x, y + 3.1, c.z, 0.3, 0.3, 0.3, 8, gold); mb.mat(0); }
  else { mb.cyl(c.x, y, c.z, 0.5, 0.35, 2.3, 8, hexRGB(0xb8b2a8)); mb.cyl(c.x, y + 2.2, c.z, 1.1, 0.3, 0.45, 10, hexRGB(0xb8b2a8)); mb.cyl(c.x, y + 2.6, c.z, 0.2, 0.15, 0.6, 6, hexRGB(0xb8b2a8)); mb.sphere(c.x, y + 3.3, c.z, 0.22, 0.22, 0.22, 6, gold); }
  mb.mat(0); cityColliders.push({ x: c.x, z: c.z, r: fr + 0.3 });
  const fwm = new MB(); fwm.smooth = false; for (let i = 0; i < 24; i++) { const a0 = i / 24 * 6.283, a1 = (i + 1) / 24 * 6.283, wr = fr - 0.15; fwm.tri([0, 0, 0], [Math.cos(a1) * wr, 0, Math.sin(a1) * wr], [Math.cos(a0) * wr, 0, Math.sin(a0) * wr], snowy ? [0.75, 0.88, 0.95] : [0.3, 0.6, 0.8]); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { lampPost(a * (su - 1), b * (sv - 1)); lampPost(a * 6, b * (sv - 1)); }
  for (const s of PL.S) { const a = s.ax === 'u' ? s.a : Math.max(s.a, -TD + 26), b = Math.min(s.b, (s.ax === 'u' ? TW : TD) - 6); for (let t = a + 5, k = 0; t < b; t += 14, k++) { const o = s.at + (k % 2 ? 1 : -1) * (s.h + 0.35), u = s.ax === 'u' ? t : o, v = s.ax === 'u' ? o : t; if (Math.abs(u) < su + 2 && Math.abs(v) < sv + 2) continue; if (PL.S.some(q => q !== s && inStreet(q, u, v, 0.2)) || placed.some(p => Math.abs(p.u - u) < p.hu + 0.3 && Math.abs(p.v - v) < p.hv + 0.3)) continue; lampPost(u, v); } }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6, r = fr + 2.2, bx = c.x + Math.cos(a) * r, bz = c.z + Math.sin(a) * r; mb.setM(M4.trs(bx, y, bz, 0, -a + Math.PI / 2, 0, 1, 1, 1)); mb.mat(8).box(0, 0.42, 0, 1.8, 0.08, 0.5, hexRGB(0x8a5a33)); mb.box(0, 0.55, -0.26, 1.8, 0.45, 0.06, hexRGB(0x8a5a33)); for (const sx of [-0.75, 0.75]) mb.mat(10).box(sx, 0, 0, 0.08, 0.45, 0.45, iron); mb.setM(null); }
  let si = 0; for (const b of [-1, 1]) for (let u = -su + 4.4; u <= su - 4; u += 4.6) {
    if (Math.abs(u) < 5.5) continue; const v = b * (sv * 0.56), [sx, sz] = W(u, v), i = si++; mb.setM(M4.trs(sx, y, sz, 0, rotOf(0, -b), 0, 1, 1, 1)); mb.mat(8).box(0, 0, 0, 2.4, 0.9, 1, hexRGB(0x8a5a33)); mb.box(0, 0.9, 0.05, 2.5, 0.06, 1.1, hexRGB(0x6a4a2a)); for (const ox of [-1, 1]) for (const oz of [-0.45, 0.45]) mb.box(ox * 1.15, 0, oz, 0.1, 2.3, 0.1, hexRGB(0x5a3a22));
    mb.mat(0); const cc = hexRGB((desert ? [0xd04040, 0x3a7ad0, 0xe0b030, 0x2a9a8a, 0x8a4ac0] : [0xd04040, 0x3a7ad0, 0xe0b030, 0x40a050])[i % 4]); for (let k = 0; k < 6; k++) { const x0 = -1.38 + k * 0.46, x1 = x0 + 0.46, cl = k % 2 ? cc : [0.96, 0.94, 0.88]; mb.quad([x0, 2.3, -0.75], [x1, 2.3, -0.75], [x1, 2.6, 0], [x0, 2.6, 0], cl); mb.quad([x0, 2.6, 0], [x1, 2.6, 0], [x1, 2.3, 0.75], [x0, 2.3, 0.75], cl); mb.quad([x0, 2.6, 0], [x0, 2.3, 0.75], [x1, 2.3, 0.75], [x1, 2.6, 0], cl); mb.quad([x0, 2.3, -0.75], [x0, 2.6, 0], [x1, 2.6, 0], [x1, 2.3, -0.75], cl); }
    // a different trade on every stall: fruit, bread, fish, cloth, pots
    const kd = i % 5; for (let k = 0; k < 8; k++) { const gx = -0.85 + (k % 4) * 0.56, gz = -0.2 + Math.floor(k / 4) * 0.45; if (kd === 0) for (let q = 0; q < 4; q++) mb.sphere(gx + (q % 2) * 0.17, 1.04 + (q > 2 ? 0.14 : 0), gz + (q >> 1) * 0.15, 0.1, 0.1, 0.1, 6, hexRGB([0xe05030, 0x60c040, 0xf0d040, 0xa060c0][k % 4])); else if (kd === 1) mb.sphere(gx, 1.04, gz, 0.22, 0.12, 0.13, 7, hexRGB(0xc88a44)); else if (kd === 2) { mb.mat(10).sphere(gx, 1.02, gz, 0.24, 0.06, 0.09, 7, hexRGB(k % 2 ? 0x9ab0c0 : 0xd09080)); mb.mat(0); } else if (kd === 3) { mb.setM(M4.mul(M4.trs(sx, y, sz, 0, rotOf(0, -b), 0, 1, 1, 1), M4.trs(gx, 1.08, gz, 0, 0, Math.PI / 2, 1, 1, 1))); mb.cyl(0, -0.22, 0, 0.11, 0.11, 0.44, 8, hexRGB([0x8a2a4a, 0x2a5a8a, 0xc0902a, 0x3a7a4a][k % 4])); mb.setM(M4.trs(sx, y, sz, 0, rotOf(0, -b), 0, 1, 1, 1)); } else mb.cyl(gx, 0.96, gz, 0.12, 0.16, 0.26 + (k % 3) * 0.08, 9, hexRGB([0xa0583a, 0x4a6a8a, 0xb89060][k % 3])); }
    mb.setM(null); solid(sx, sz, c.cs ? 2.4 : 1.1, c.cs ? 1.1 : 2.4);
  }
  { const w0 = W(-su + 3, 0), m0 = W(su * 0.45, sv * 0.16); c.way = [W(-su + 4.5, 2.2)[0], W(-su + 4.5, 2.2)[1]]; c.mer = W(su - 4.5, 1.6); }
  // ---- gardens, washing lines, carts and woodpiles in whatever ground is left ----
  const yard = (u, v, k) => { const [x, z] = W(u, v), ry = (rnd() * 4 | 0) * Math.PI / 2; mb.setM(M4.trs(x, y, z, 0, ry, 0, 1, 1, 1));
    if (k === 0 && !desert && !snowy) { mb.mat(5).box(0, -0.1, 0, 3.2, 0.24, 2.6, hexRGB(0x5a3e28)); mb.mat(12); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { mb.sphere(-1.15 + a * 0.77, 0.24, -0.9 + b * 0.6, 0.2, 0.16, 0.2, 6, hexRGB([0x5a9a3a, 0x3f7a2c, 0x8ab04a, 0x4a8a50][b])); if (b === 2) mb.sphere(-1.15 + a * 0.77, 0.22, -0.72 + b * 0.6, 0.13, 0.12, 0.13, 6, hexRGB(0xe07a20)); } mb.mat(8); for (const [a, b, lw, ld] of [[0, 1.45, 3.5, 0.06], [0, -1.45, 3.5, 0.06], [1.75, 0, 0.06, 2.9], [-1.75, 0, 0.06, 2.9]]) for (const h of [0.25, 0.55]) mb.box(a, h, b, lw, 0.07, ld, hexRGB(0x8a6a44)); for (const a of [-1.75, 0, 1.75]) for (const b of [-1.45, 1.45]) mb.box(a, 0, b, 0.09, 0.8, 0.09, hexRGB(0x7a5a38)); mb.setM(null); solid(x, z, ry % Math.PI ? 2.9 : 3.5, ry % Math.PI ? 3.5 : 2.9); }
    else if (k === 1 || (k === 0 && (desert || snowy))) { mb.mat(8); for (const q of [-1.7, 1.7]) { mb.box(q, 0, 0, 0.1, 2.2, 0.1, tim); mb.box(q, 2.1, 0, 0.08, 0.08, 0.8, tim); } mb.mat(0); for (const q of [-0.3, 0.3]) { mb.box(0, 2.13, q, 3.4, 0.02, 0.02, [0.8, 0.78, 0.7]); mb.swayW(0.35); for (let a = 0; a < 3; a++) { const x0 = -1.35 + a * 0.95, cl = hexRGB([0xf0ece0, 0x8a3a3a, 0x3a5a8a, 0xd8b060, 0x6a8a5a][(a + (q > 0 ? 2 : 0) + (u | 0) + 50) % 5]); mb.quad([x0, 1.15, q], [x0, 2.12, q], [x0 + 0.7, 2.12, q], [x0 + 0.7, 1.15, q], cl); mb.quad([x0 + 0.7, 1.15, q], [x0 + 0.7, 2.12, q], [x0, 2.12, q], [x0, 1.15, q], cl); } mb.swayW(0); } mb.setM(null); }
    else if (k === 2) { mb.mat(8).box(0, 0.55, 0, 1.4, 0.5, 2.1, hexRGB(0x8a5a33)); for (const q of [-0.35, 0.35]) mb.box(q, 0.6, 1.6, 0.07, 0.07, 1.4, tim); mb.mat(0).rbox(0, 0.9, 0, 1.2, 0.6, 1.8, hexRGB(desert ? 0xc8a060 : 0xd8b860), 0.5, 4); mb.mat(8); for (const q of [-0.8, 0.8]) { mb.setM(M4.mul(M4.trs(x, y, z, 0, ry, 0, 1, 1, 1), M4.trs(q, 0.48, 0, 0, 0, Math.PI / 2, 1, 1, 1))); mb.cyl(0, -0.06, 0, 0.48, 0.48, 0.12, 12, hexRGB(0x5a3a22)); } mb.setM(null); cityColliders.push({ x, z, r: 1.1 }); }
    else if (k === 3) { for (let q = 0; q < 3; q++) { const a = q * 2.1; mb.mat(8).cyl(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5, 0.36, 0.36, 0.9, 10, hexRGB(0x8a5a33)); for (const h of [0.12, 0.68]) mb.mat(10).cyl(Math.cos(a) * 0.5, h, Math.sin(a) * 0.5, 0.38, 0.38, 0.06, 10, hexRGB(0x4a4a4a)); } mb.mat(8).bbox(1.2, 0, 0.2, 0.8, 0.75, 0.8, hexRGB(0xa07a4a), 0.05); mb.setM(null); cityColliders.push({ x, z, r: 1.1 }); }
    else { mb.mat(9).cyl(0, 0, 0, 1.0, 1.0, 0.85, 14, hexRGB(0x9a948a)); mb.mat(0).cyl(0, 0.82, 0, 0.78, 0.78, 0.05, 14, hexRGB(0x2a4a6a)); mb.mat(8); for (const s of [-1, 1]) mb.box(s * 0.85, 0, 0, 0.14, 2.3, 0.14, tim); mb.box(0, 2.2, 0, 2.0, 0.12, 0.16, tim); mb.mat(0); mb.roof(0, 2.35, 0, 2.4, 1.9, 0.9, hexRGB(pick(S.roofs))); mb.setM(null); cityColliders.push({ x, z, r: 1.1 }); }
    mb.mat(0); placed.push({ u, v, hu: 2, hv: 2 }); };
  let wells = 0; for (let v = -TD + 5; v < TD - 4; v += 3.1) for (let u = -TW + 4; u < TW - 3; u += 3.1) { const ju = u + rnd() * 1.4, jv = v + rnd() * 1.4, q = rnd(); if (free(ju, jv, 2, 2, 0.5)) { const well = wells < 3 && q > 0.93; if (well) wells++; if (q < 0.5 || well) yard(ju, jv, well ? 4 : (q * 8) | 0); else if (q < 0.78) tree(ju, jv, 0.5 + rnd() * 0.25); } else if (q < 0.3 && free(ju, jv, 0.9, 0.9, 0.5)) tree(ju, jv, 0.42 + rnd() * 0.16); }

  // ---- walls, towers and the one gatehouse (a different defence for every town) ----
  const KD = c.wallKind, wallC = hexRGB(KD === 'sandstone' ? 0xd8bc88 : KD === 'fortress' ? 0x6a6660 : KD === 'stone' ? 0x9a9aa2 : 0x6a4a2e), wallH = KD === 'palisade' ? 4.6 : KD === 'sandstone' ? 7 : KD === 'fortress' ? 9 : 6, wallT = KD === 'fortress' ? 2.4 : KD === 'palisade' ? 0.9 : 1.6;
  const gateA = Math.atan2(c.cs, c.sn);   // direction out of the gate
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI / 2, ox = Math.round(Math.cos(a)), oz = Math.round(Math.sin(a)), gate = Math.abs(ox - c.sn) + Math.abs(oz - c.cs) < 0.1, half = ox ? c.hz : c.hx, px0 = c.x + ox * c.hx, pz0 = c.z + oz * c.hz, n = Math.round(half * 2 / 3.6), len = half * 2 / n;
    for (let i = 0; i < n; i++) {
      const t = -half + (i + 0.5) * len; if (gate && Math.abs(t) < 5.4) continue; const px = px0 + (ox ? 0 : t), pz = pz0 + (ox ? t : 0);
      mb.setM(M4.trs(px, y - 0.6, pz, 0, -a, 0, 1, 1, 1));
      if (KD === 'palisade') { mb.mat(11); for (let k = 0; k < 6; k++) { const hh = wallH + (rnd() - 0.5) * 0.6, zz = -len / 2 + (k + 0.5) * len / 6; mb.cyl(0, 0, zz, 0.33, 0.29, hh, 7, wallC.map(v => v * (0.85 + rnd() * 0.25))); mb.cyl(0, hh, zz, 0.29, 0, 0.6, 7, wallC.map(v => v * 0.8)); } mb.mat(8); mb.box(-0.5, wallH * 0.55, 0, 0.18, 0.22, len, wallC.map(v => v * 0.7)); mb.box(-0.8, wallH * 0.55 - 1.4, 0, 1.0, 0.12, len, wallC.map(v => v * 0.75)); }
      else { mb.mat(9).bbox(0, 0, 0, wallT, wallH, len + 0.05, wallC.map(v => v * (0.9 + rnd() * 0.14)), 0.05); for (const o of [-0.25, 0.25]) { if (KD === 'sandstone') { mb.box(0.6, wallH, o * len, 0.4, 0.9, len * 0.28, wallC); mb.sphere(0.6, wallH + 0.9, o * len, 0.22, 0.3, len * 0.14, 6, wallC); } else mb.box(wallT / 2 - 0.15, wallH, o * len, 0.35, 0.8, len * 0.28, wallC); } if (KD !== 'sandstone') mb.box(-wallT / 2 + 0.15, wallH, 0, 0.3, 0.4, len, wallC.map(v => v * 0.9)); if (i % 3 === 1) mb.box(wallT / 2 + 0.25, 0, 0, 0.7, wallH * 0.72, 1.1, wallC.map(v => v * 0.86)); if (snowy) mb.mat(3).box(0, wallH + 0.02, 0, wallT + 0.1, 0.12, len, [0.92, 0.94, 0.98]); }
      mb.setM(null); mb.mat(0);
    }
    // colliders in long pieces, leaving the gateway open
    const th = Math.max(2, wallT + 0.6), piece = (t0, t1) => { { const mid = (t0 + t1) / 2, L = t1 - t0; solid(px0 + (ox ? 0 : mid), pz0 + (ox ? mid : 0), ox ? th : L, ox ? L : th, 1); cover(px0 + (ox ? 0 : mid), pz0 + (ox ? mid : 0), ox ? th : L, ox ? L : th); } };
    if (gate) { piece(-half - 1, -5.2); piece(5.2, half + 1); } else piece(-half - 1, half + 1);
  }
  const roofTower = KD === 'sandstone' ? hexRGB(0x2a9a8a) : KD === 'fortress' ? hexRGB(0x3a4250) : KD === 'stone' ? hexRGB(0x3a4a6a) : hexRGB(0x7a5a2a);
  const tower = (tx, tz, r, h, gy = y) => {
    if (KD === 'sandstone') { mb.mat(9).bbox(tx, gy - 0.6, tz, r * 2, h, r * 2, wallC, 0.06); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { mb.box(tx - r + 0.3 + k * (r * 2 - 0.6) / 3, gy + h - 0.6, tz + s * (r - 0.2), 0.5, 0.8, 0.4, wallC); mb.box(tx + s * (r - 0.2), gy + h - 0.6, tz - r + 0.3 + k * (r * 2 - 0.6) / 3, 0.4, 0.8, 0.5, wallC); } mb.mat(0).sphere(tx, gy + h - 0.4, tz, r * 0.7, r * 0.8, r * 0.7, 12, roofTower); mb.mat(10).cyl(tx, gy + h + r * 0.4, tz, 0.05, 0.02, 0.8, 5, gold); mb.mat(0); }
    else if (KD === 'palisade') { mb.mat(11); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.cyl(tx + sx * r * 0.6, gy - 0.6, tz + sz * r * 0.6, 0.25, 0.22, h, 6, wallC); mb.mat(8).box(tx, gy + h - 2, tz, r * 1.7, 0.25, r * 1.7, wallC.map(v => v * 0.9)); for (const s of [-1, 1]) { mb.box(tx + s * r * 0.85, gy + h - 1.75, tz, 0.12, 1.0, r * 1.7, wallC); mb.box(tx, gy + h - 1.75, tz + s * r * 0.85, r * 1.7, 1.0, 0.12, wallC); } mb.mat(0).cyl(tx, gy + h - 0.8, tz, r * 1.25, 0, r * 1.5, 8, hexRGB(0xb09a5a)); }
    else { mb.mat(9).cyl(tx, gy - 0.6, tz, r, r * 0.9, h, 12, wallC); for (let k = 0; k < 10; k++) { const b = k / 10 * 6.28; mb.box(tx + Math.cos(b) * r * 0.88, gy + h - 0.7, tz + Math.sin(b) * r * 0.88, 0.5, 0.7, 0.5, wallC); } mb.mat(0).cyl(tx, gy + h - 0.4, tz, r * 1.12, 0, r * (KD === 'stone' ? 2.2 : 1.6), 12, snowy ? mixRGB(roofTower, [0.9, 0.92, 0.96], 0.3) : roofTower); }
    const top = gy + h + r * (KD === 'stone' ? 2.2 : 1.6) - 0.4; mb.cyl(tx, top, tz, 0.04, 0.04, 1.4, 4, hexRGB(0x3a3a3a)); mb.swayW(0.9); mb.quad([tx, top + 1.3, tz], [tx + 1.1, top + 1.15, tz + 0.1], [tx + 1.1, top + 0.65, tz + 0.1], [tx, top + 0.7, tz], hexRGB(S.banner)); mb.swayW(0); cityColliders.push({ x: tx, z: tz, r: r + 0.2, cam: 1 });
  };
  { const gt = wallH + 3.4, gr = KD === 'fortress' ? 3.2 : 2.6, sgn = [[-1, 1], [1, 1]];
    for (const side of [-1, 1]) { const [gx, gz] = W(side * 7, TD), [lx, lz] = W(side * 4.6, TD + 3.2); tower(gx, gz, gr, gt); mb.mat(10).cyl(lx, y, lz, 0.09, 0.07, 2.4, 6, iron); mb.cyl(lx, y + 2.35, lz, 0.1, 0.3, 0.35, 8, iron); mb.mat(0).glow(2.8).sphere(lx, y + 2.85, lz, 0.22, 0.36, 0.22, 7, hexRGB(0xffa040)).glow(0); lamps.push({ x: lx, y: y + 3.1, z: lz, r: 12, c: [1, 0.66, 0.32], i: 0 }); cityColliders.push({ x: lx, z: lz, r: 0.3 }); }
    const [ax, az] = W(0, TD); mb.setM(M4.trs(ax, y, az, 0, -gateA, 0, 1, 1, 1));
    if (KD === 'palisade') { mb.mat(11); mb.box(0, 4.9, 0, 1.2, 0.6, 11.4, wallC); mb.mat(8).box(0, 5.5, 0, 2.6, 0.2, 11.8, wallC.map(v => v * 0.8)); for (const s of [-1, 1]) mb.box(s * 1.25, 5.7, 0, 0.12, 0.9, 11.6, wallC); for (const q of [-4, 4]) for (const s of [-1, 1]) mb.box(s * 1.0, 5.7, q, 0.2, 2.3, 0.2, wallC); mb.mat(0); mb.setM(M4.mul(mb.m, M4.trs(0, 0, 0, 0, Math.PI / 2, 0, 1, 1, 1))); TOWN_ROOF.gabled(mb, 7.9, 9.4, 2.8, [[1.4, 0], [0, 1.5]], hexRGB(0x9a4a3a), 3, 0.4, null, tim); mb.setM(M4.trs(ax, y, az, 0, -gateA, 0, 1, 1, 1)); mb.mat(8).box(0.72, 4.0, 0, 0.1, 0.75, 4.4, hexRGB(0x5a3a22)); mb.mat(10); for (let k = 0; k < 7; k++) mb.box(0.79, 4.25 + (k % 2) * 0.06, -1.5 + k * 0.5, 0.03, 0.24, 0.3, gold); }
    else { mb.mat(9).bbox(0, 5.0, 0, Math.max(3, wallT + 1.4), wallH - 2.4, 11.0, wallC, 0.08); for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const b = k / 8 * Math.PI; mb.box(s * Math.max(1.55, wallT / 2 + 0.75), 5.0 - 0.9 + Math.sin(b) * 0.9 - 0.3, Math.cos(b) * 4.0, 0.2, 0.55, 1.1, wallC.map(v => v * 0.85)); } mb.mat(10); for (let k = -4; k <= 4; k++) { mb.box(0, 4.3, k * 0.9, 0.1, 1.3, 0.1, iron); mb.cyl(0, 4.0, k * 0.9, 0, 0.09, 0.3, 4, iron); } mb.box(0, 4.7, 0, 0.12, 0.1, 8, iron); mb.mat(9); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) mb.box(s * Math.max(1.35, wallT / 2 + 0.5), wallH + 2.6, -4.4 + k * 1.76, 0.4, 0.8, 0.9, wallC);
      const fx = Math.max(1.55, wallT / 2 + 0.78); mb.mat(0).swayW(0.15); for (const q of [-2.6, 2.6]) { mb.quad([fx, 5.3, q - 0.6], [fx, wallH + 2.2, q - 0.6], [fx, wallH + 2.2, q + 0.6], [fx, 5.3, q + 0.6], hexRGB(S.banner)); mb.quad([fx, 5.3, q + 0.6], [fx, wallH + 2.2, q + 0.6], [fx, wallH + 2.2, q - 0.6], [fx, 5.3, q - 0.6], hexRGB(S.banner)); } mb.swayW(0); if (KD === 'sandstone') { mb.sphere(0, wallH + 2.6, 0, 1.45, 2.2, 1.9, 16, roofTower); mb.mat(10).cyl(0, wallH + 4.7, 0, 0.06, 0.02, 1.0, 5, gold); } }
    // open gate leaves, folded back against the passage
    mb.mat(8); for (const s of [-1, 1]) { mb.box(-2.9, 0, s * 4.35, 3.6, 4.1, 0.2, hexRGB(0x5a3a22)); mb.mat(10); for (const h of [0.7, 2.0, 3.3]) mb.box(-2.9, h, s * 4.23, 3.5, 0.14, 0.04, iron); mb.mat(8); } mb.setM(null); mb.mat(0);
    for (const s of [-1, 1]) { const [x, z] = W(s * 4.5, TD - 2.9); solid(x, z, c.cs ? 0.5 : 3.6, c.cs ? 3.6 : 0.5); }
    c.guards = [[...W(-3.5, TD + 2.4), rotOf(0, 1)], [...W(3.5, TD + 2.4), rotOf(0, 1)], [...W(-5.2, -sv + 1.2), rotOf(0, 1)]]; }
  for (const a of [-1, 1]) for (const b of [-1, 1]) tower(...W(a * TW, b * TD), KD === 'fortress' ? 3.8 : KD === 'palisade' ? 2.2 : 3, wallH + (KD === 'fortress' ? 5 : 3.4));
  for (const s of [-1, 1]) { const n = Math.round(TD * 2 / 32); for (let k = 1; k < n; k++) tower(...W(s * TW, -TD + k * 2 * TD / n), KD === 'fortress' ? 3 : KD === 'palisade' ? 1.7 : 2.2, wallH + 2.4); tower(...W(s * TW * 0.5, -TD), KD === 'fortress' ? 3 : KD === 'palisade' ? 1.7 : 2.2, wallH + 2.4); if (TW > 70) tower(...W(s * TW * 0.56, TD), KD === 'fortress' ? 3 : KD === 'palisade' ? 1.7 : 2.2, wallH + 2.4); }
  const tiles = _cityNoMesh ? (mb.v = [], []) : mb.buildTiles(28);
  return { city: c, y, tiles, mesh: { count: tiles.reduce((n, t) => n + t.mesh.count, 0) }, buildings, homes, lamps, chimneys, fountain: { x: c.x, y: y + 0.55, z: c.z, mesh: fwm.build(), frozen: snowy, spray: !snowy && c.id !== 'stonepeak' } };
}
