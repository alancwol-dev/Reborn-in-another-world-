// ============================================================================
//  TREES v2 — real branch skeletons (tapered limbs with bark material 11) and
//  leaf cards (material 12/13) that the shader cuts into individual leaves.
// ============================================================================
const TREE_Q = () => (GFX.preset === 'low' ? 0.55 : GFX.preset === 'medium' ? 0.8 : 1);
function tBasis(a, b) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]); if (L < 1e-5) return null;
  const Y = d.map(v => v / L), up = Math.abs(Y[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0];
  let X = [Y[1] * up[2] - Y[2] * up[1], Y[2] * up[0] - Y[0] * up[2], Y[0] * up[1] - Y[1] * up[0]]; const xl = Math.hypot(...X); X = X.map(v => v / xl);
  const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
  return { m: new Float32Array([X[0], X[1], X[2], 0, Y[0], Y[1], Y[2], 0, Z[0], Z[1], Z[2], 0, a[0], a[1], a[2], 1]), L };
}
// tapered limb from a to b in tree-local space
function tseg(mb, m, a, b, r0, r1, col, seg = 7, sw0 = 0, sw1 = 0, joint = false) {
  const B = tBasis(a, b); if (!B) return;
  // extend slightly past the end so consecutive segments overlap without a joint ball
  mb.setM(M4.mul(m, B.m)); mb.swayW(sw0);
  mb.cyl(0, 0, 0, r0, r1, B.L + r1 * 0.6, seg, col, false);
  mb.setM(m);
  if (joint) { mb.swayW(sw1); mb.sphere(b[0], b[1], b[2], r1 * 1.08, r1 * 1.08, r1 * 1.08, 5, col); }
  mb.swayW(0);
}
// one leaf card: a jagged flat polygon; the shader carves it into leaves
function leafCard(mb, m, c, size, col, sw, rnd, rx, ry, rz, stretch = 1) {
  mb.setM(M4.mul(m, M4.trs(c[0], c[1], c[2], rx ?? (rnd() - 0.5) * 2.4, ry ?? rnd() * 6.28, rz ?? (rnd() - 0.5) * 2.4, size * stretch, size, size)));
  const n = 6, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd() * 0.4, r = (i % 2 ? 0.78 : 1) * (0.85 + rnd() * 0.25); pts.push([Math.cos(a) * r, Math.sin(a) * r, (rnd() - 0.5) * 0.15]); }
  const ctr = [0, 0, 0.12], cc = col.map(v => v * 1.08);
  for (let i = 0; i < n; i++) mb.tri(ctr, pts[i], pts[(i + 1) % n], i % 2 ? col : cc, sw * 0.85, sw, sw);
  mb.setM(m);
}
// cluster of cards around a branch tip, darker towards the canopy centre
function leafCluster(mb, m, c, R, col, sw, rnd, ctr, cards, cardSize) {
  for (let k = 0; k < cards; k++) {
    const a = rnd() * 6.28, e = rnd() * 2 - 1, r = R * Math.cbrt(rnd()) * 0.75;
    const p = [c[0] + Math.cos(a) * Math.sqrt(1 - e * e) * r, c[1] + e * r * 0.7, c[2] + Math.sin(a) * Math.sqrt(1 - e * e) * r];
    const out = Math.hypot(p[0] - ctr[0], (p[1] - ctr[1]) * 1.3, p[2] - ctr[2]) / ctr[3];
    const ao = clamp(0.5 + out * 0.45 + (p[1] - ctr[1]) * 0.08, 0.45, 1.15);
    leafCard(mb, m, p, cardSize * (0.8 + rnd() * 0.4), col.map((v, i) => Math.min(1, v * ao * (0.92 + rnd() * 0.16))), sw, rnd);
  }
}
const rot3 = (v, ax, ang) => { // rotate v about unit axis ax (Rodrigues)
  const c = Math.cos(ang), s = Math.sin(ang), d = v[0] * ax[0] + v[1] * ax[1] + v[2] * ax[2];
  return [v[0] * c + (ax[1] * v[2] - ax[2] * v[1]) * s + ax[0] * d * (1 - c), v[1] * c + (ax[2] * v[0] - ax[0] * v[2]) * s + ax[1] * d * (1 - c), v[2] * c + (ax[0] * v[1] - ax[1] * v[0]) * s + ax[2] * d * (1 - c)];
};
const vadd = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const vnorm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
// recursive branching: returns tip points
function grow(mb, m, p, dir, len, r, depth, rnd, col, tips, opt) {
  const segs = depth === 0 ? 3 : depth === 1 ? 2 : 1; let cur = p, d = dir; const path = [p];
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    d = vnorm(vadd(d, [(rnd() - 0.5) * opt.wobble, opt.up * (depth ? 1 : 0.2), (rnd() - 0.5) * opt.wobble]));
    const nx = vadd(cur, d, len / segs);
    tseg(mb, m, cur, nx, r * (1 - t0 * 0.55), r * (1 - t1 * 0.55), col, depth === 0 ? 7 : depth === 1 ? 5 : 3, opt.sw * depth * 0.3 * t0, opt.sw * depth * 0.3 * t1, depth === 0 && i === segs - 1);
    cur = nx; path.push(cur);
  }
  if (depth >= opt.maxDepth || r < 0.025) { tips.push(cur); return; }
  const kids = depth === 0 ? opt.limbs : 2 + (rnd() < 0.5 ? 1 : 0);
  const side = vnorm(Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [1, 0, 0]);
  for (let k = 0; k < kids; k++) {
    const az = (k / kids) * 6.283 + rnd() * 0.8, spread = depth === 0 ? opt.spread : 0.45 + rnd() * 0.35;
    let nd = rot3(rot3(d, side, spread), d, az);
    nd = vnorm(vadd(nd, [0, opt.up, 0]));
    const startT = depth === 0 ? 0.55 + k * 0.45 / kids : 0.6 + rnd() * 0.4;
    let sp = cur;
    if (depth === 0) { const f = startT * segs, i0 = Math.min(segs - 1, Math.floor(f)), u = f - i0, A = path[i0], Bp = path[i0 + 1]; sp = [A[0] + (Bp[0] - A[0]) * u, A[1] + (Bp[1] - A[1]) * u, A[2] + (Bp[2] - A[2]) * u]; }
    grow(mb, m, sp, nd, len * (depth === 0 ? opt.limbLen : 0.62 + rnd() * 0.15), r * (depth === 0 ? 0.48 : 0.6), depth + 1, rnd, col, tips, opt);
  }
  if (depth > 0) tips.push(cur);
}
{
  const _bake0 = bakeTree;
  bakeTree = function (mb, kind, x, y, z, s, rnd, snowy) {
    if (!['oak', 'pine', 'birch', 'willow', 'dead'].includes(kind)) return _bake0(mb, kind, x, y, z, s, rnd, snowy);
    const Q = TREE_Q(), m = M4.trs(x, y, z, 0, rnd() * 6.28, 0, s, s, s); mb.setM(m); mb.swayW(0);
    const lean = [(rnd() - 0.5) * 0.25, 1, (rnd() - 0.5) * 0.25];
    const roots = (n, r, col) => { mb.mat(11); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(); tseg(mb, m, [Math.cos(a) * r * 0.4, 0.45, Math.sin(a) * r * 0.4], [Math.cos(a) * r * 1.5, -0.08, Math.sin(a) * r * 1.5], r * 0.42, r * 0.12, col, 4); } };
    if (kind === 'oak') {
      const bark = BARK.map(v => v * (0.9 + rnd() * 0.2)), tips = [];
      roots(4, 0.38, bark);
      mb.mat(11);
      grow(mb, m, [0, 0, 0], vnorm(lean), 2.3 + rnd() * 0.5, 0.36, 0, rnd, bark, tips, { maxDepth: 2, limbs: 4 + (rnd() < 0.5 ? 1 : 0), spread: 0.75, limbLen: 0.95, up: 0.25, wobble: 0.3, sw: 0.25 });
      const g = mixRGB(hexRGB(0x3a7a2c), hexRGB(0x6aa83a), rnd());
      let cx = 0, cy = 0, cz = 0; for (const t of tips) { cx += t[0]; cy += t[1]; cz += t[2]; } cx /= tips.length; cy /= tips.length; cz /= tips.length;
      const ctr = [cx, cy, cz, 2.2];
      mb.mat(12);
      for (const t of tips) leafCluster(mb, m, vadd(t, [0, 0.25, 0]), 1.3, g, 0.75, rnd, ctr, Math.round(6 * Q), 0.78);
      leafCluster(mb, m, [cx, cy + 0.9, cz], 1.5, g.map(v => v * 1.08), 0.8, rnd, ctr, Math.round(9 * Q), 0.85);
      if (rnd() < 0.25) { mb.mat(0); for (let i = 0; i < 6; i++) { const t = tips[(rnd() * tips.length) | 0]; mb.sphere(t[0] + (rnd() - 0.5), t[1] - 0.2, t[2] + (rnd() - 0.5), 0.1, 0.1, 0.1, 5, rnd() < 0.5 ? hexRGB(0xd83a3a) : hexRGB(0xf0d040)); } }
    } else if (kind === 'birch') {
      const white = hexRGB(0xe8e4dc), tips = [];
      mb.mat(11);
      grow(mb, m, [0, 0, 0], vnorm([lean[0] * 0.5, 1, lean[2] * 0.5]), 3.3 + rnd() * 0.6, 0.2, 0, rnd, white, tips, { maxDepth: 2, limbs: 3, spread: 0.55, limbLen: 0.6, up: 0.5, wobble: 0.25, sw: 0.35 });
      mb.mat(0); for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, yy = 0.3 + rnd() * 3; mb.box(Math.cos(a) * 0.17, yy, Math.sin(a) * 0.17, 0.11, 0.04, 0.08, hexRGB(0x2a2a2a)); }
      const g = mixRGB(hexRGB(0x9ac24a), hexRGB(0xe0c040), rnd() * 0.7);
      let cy = 0; for (const t of tips) cy += t[1]; cy /= tips.length;
      mb.mat(12); const ctr = [0, cy, 0, 1.6];
      for (const t of tips) leafCluster(mb, m, vadd(t, [0, 0.15, 0]), 0.9, g, 0.9, rnd, ctr, Math.round(5 * Q), 0.55);
      leafCluster(mb, m, [0, cy + 0.7, 0], 0.9, g, 1, rnd, ctr, Math.round(6 * Q), 0.58);
    } else if (kind === 'willow') {
      const bark = BARK_D, tips = [];
      roots(5, 0.42, bark); mb.mat(11);
      grow(mb, m, [0, 0, 0], vnorm(lean), 2.2, 0.42, 0, rnd, bark, tips, { maxDepth: 1, limbs: 6, spread: 1.0, limbLen: 0.95, up: 0.15, wobble: 0.25, sw: 0.25 });
      const g = hexRGB(0x5a7a34); mb.mat(12);
      for (const t of tips) leafCluster(mb, m, t, 0.9, g, 0.6, rnd, [0, 3, 0, 2], Math.round(4 * Q), 0.7);
      mb.mat(0);
      const N = Math.round(36 * Q);
      for (let i = 0; i < N; i++) {
        const t = tips[i % tips.length], a = rnd() * 6.28, r = rnd() * 0.7, x0 = t[0] + Math.cos(a) * r, z0 = t[2] + Math.sin(a) * r, y0 = t[1] + 0.1, len = 1.6 + rnd() * 1.6, c = g.map(v => v * (0.75 + rnd() * 0.35)), w = 0.07 + rnd() * 0.05;
        const ox = x0 * 0.06, oz = z0 * 0.06;
        mb.tri([x0 - w, y0, z0], [x0 + w, y0, z0], [x0 + ox, y0 - len, z0 + oz], c, 0.6, 0.6, 1.8);
        mb.tri([x0, y0, z0 - w], [x0, y0, z0 + w], [x0 + ox, y0 - len, z0 + oz], c.map(v => v * 0.9), 0.6, 0.6, 1.8);
      }
    } else if (kind === 'dead') {
      const bark = hexRGB(0x4a3a2e), tips = [];
      mb.mat(11); roots(4, 0.3, bark);
      grow(mb, m, [0, 0, 0], vnorm([lean[0] * 2, 1, lean[2] * 2]), 2.6, 0.3, 0, rnd, bark, tips, { maxDepth: 2, limbs: 3, spread: 0.85, limbLen: 0.75, up: 0.1, wobble: 0.55, sw: 0.1 });
    } else if (kind === 'pine') {
      const bark = BARK_D, H = 5.8 + rnd() * 1.2;
      mb.mat(11); roots(4, 0.28, bark);
      tseg(mb, m, [0, 0, 0], [lean[0] * 0.3, H * 0.5, lean[2] * 0.3], 0.3, 0.2, bark, 8);
      tseg(mb, m, [lean[0] * 0.3, H * 0.5, lean[2] * 0.3], [lean[0] * 0.4, H, lean[2] * 0.4], 0.2, 0.05, bark, 7, 0, 0.3);
      const g = mixRGB(hexRGB(0x24543a), hexRGB(0x3a6e44), rnd());
      // a slim dark core keeps the silhouette full between the fronds
      mb.mat(0); const L = 6;
      for (let i = 0; i < L; i += 2) { const y0 = 1.1 + i * (H - 1.6) / L; starCone(mb, y0, (1.7 - i * 0.26) * 0.6, 2.0, g.map(v => v * 0.55), 6, 0.2 + i * 0.1); }
      // whorls of drooping branches, each carrying needle fronds
      for (let i = 0; i < L + 1; i++) {
        const t = i / L, y0 = 1.0 + t * (H - 1.4), len = (1 - t) * 2.0 + 0.35, nb = Math.round((i < L ? 6 : 4) * (0.7 + Q * 0.3)), sw = 0.25 + t * 0.7;
        for (let k = 0; k < nb; k++) {
          const a = k / nb * 6.28 + i * 0.7 + rnd() * 0.4, dx = Math.cos(a), dz = Math.sin(a);
          const p0 = [dx * 0.15, y0, dz * 0.15], p1 = [dx * len, y0 - len * 0.32 + 0.15, dz * len];
          mb.mat(11); tseg(mb, m, p0, p1, 0.05, 0.015, bark, 3, 0, sw);
          mb.mat(13);
          const dir = vnorm([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]), side = vnorm([-dz, 0, dx]);
          for (const tilt of [0.25, -0.9]) {
            const sd = vnorm(vadd(side, [0, tilt, 0])), col = g.map(v => v * (0.82 + t * 0.25 + (tilt > 0 ? 0.1 : -0.05)));
            const S = 3; let prevL = null, prevR = null;
            for (let q = 0; q <= S; q++) {
              const u = q / S, c = vadd(p0, dir, len * (0.1 + u * 0.95)), w = (Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.5 + 0.08) * (0.7 + (1 - t) * 0.5);
              c[1] -= u * u * 0.25;
              const Lp = vadd(c, sd, w), Rp = vadd(c, sd, -w);
              if (prevL) { mb.tri(prevL, prevR, Rp, col, sw * (u - 0.15), sw * (u - 0.15), sw * u); mb.tri(prevL, Rp, Lp, col, sw * (u - 0.15), sw * u, sw * u); }
              prevL = Lp; prevR = Rp;
            }
          }
          if (snowy && rnd() < 0.6) { mb.mat(3); const c = vadd(p0, dir, len * 0.55); mb.sphere(c[0], c[1] + 0.12, c[2], len * 0.32, 0.08, 0.22, 4, [0.92, 0.95, 1]); }
        }
      }
      mb.mat(13); leafCluster(mb, m, [lean[0] * 0.4, H + 0.1, lean[2] * 0.4], 0.35, g, 1.2, rnd, [0, H, 0, 1], 4, 0.35);
    }
    mb.mat(0); mb.swayW(0); mb.setM(null);
  };
}
