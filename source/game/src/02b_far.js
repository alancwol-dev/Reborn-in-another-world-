// ============================================================================
//  FAR WORLD — low-detail whole-island terrain with tree impostors, a ring of
//  distant mountain islands and a wide ocean, for the over-the-shoulder view.
//  Built a few rows per frame so it never stalls the game.
// ============================================================================
const FAR = { mesh: null, ring: null, ocean: null, gen: null, done: false, cell: 10, half: 656 };

function* farGenerator() {
  const S = FAR.cell, half = FAR.half, N = Math.round(half * 2 / S) + 1, ox = -half;
  const H = new Float32Array(N * N), COL = new Array(N * N), MAT = new Uint8Array(N * N), BI = new Array(N * N);
  const sand = hexRGB(0xd8c48a), rock = hexRGB(0x7a746e), snowc = [0.88, 0.91, 0.96], mud = hexRGB(0x5a4a34), cob = hexRGB(0x857c72), dirt = hexRGB(0x9a7a52);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = ox + i * S, z = ox + j * S, id = j * N + i;
      const h = terrainHeight(x, z); H[id] = h;
      const w = biomeWeights(x, z); let col = [0, 0, 0], dom = 'forest', dv = -1;
      for (const b in w) { const B = BIOMES[b], g = mixRGB(B.grass, B.grass2, 0.5); col = col.map((v, k) => v + g[k] * w[b]); if (w[b] > dv) { dv = w[b]; dom = b; } }
      // darker under forest canopy so the impostor forest reads as dense
      if (dom === 'forest' || dom === 'swamp') col = col.map(v => v * 0.82);
      let mat = dom === 'desert' ? 2 : dom === 'snow' ? 3 : 6;
      if (h < 0.75 && dom !== 'swamp') { col = mixRGB(col, sand, clamp((0.75 - h) / 0.6, 0, 1)); mat = 2; }
      if (dom === 'swamp' && h < 0.5) { col = mixRGB(col, mud, 0.5); mat = 5; }
      if (h > 21 && dom !== 'volcanic' && dom !== 'badlands') { col = mixRGB(col, snowc, clamp((h - 21) / 4, 0, 1)); if (h > 22.5) mat = 3; }
      if (dom === 'volcanic' && lavaAt(x, z) > 0.62 && h < 3.4) col = hexRGB(0xff6a18);
      if (roadDist(x, z) < 3) { col = mixRGB(col, dirt, 0.6); mat = 5; }
      if (insideCity(x, z, 2)) { const cs = cityStreet(x, z); col = mixRGB(col, cs > 0 ? cob : mixRGB(col, hexRGB(0x8a7a5a), 0.5), cs > 0 ? 0.9 : 0.5); if (cs > 0) mat = 1; }
      COL[id] = col; MAT[id] = mat; BI[id] = dom;
    }
    if (j % 6 === 5) yield;
  }
  const mb = new MB(), rnd = mulberry(4242);
  for (let j = 0; j < N - 1; j++) {
    for (let i = 0; i < N - 1; i++) {
      const i00 = j * N + i, i10 = i00 + 1, i01 = i00 + N, i11 = i01 + 1;
      const x0 = ox + i * S, z0 = ox + j * S;
      // slope → rock
      const sl = Math.max(Math.abs(H[i10] - H[i00]), Math.abs(H[i01] - H[i00])) / S;
      const tri = (a, b, c) => {
        let col = [0, 1, 2].map(k => (COL[a][k] + COL[b][k] + COL[c][k]) / 3);
        let m = MAT[a];
        if (sl > 0.6) { col = mixRGB(col, rock, clamp((sl - 0.6) * 1.5, 0, 0.85)); if (sl > 0.9) m = 4; }
        mb.mat(m);
        const P = id => [ox + (id % N) * S, H[id], ox + ((id / N) | 0) * S];
        mb.tri(P(a), P(b), P(c), col.map(v => v * (0.96 + rnd() * 0.08)));
      };
      if ((i + j) & 1) { tri(i00, i11, i10); tri(i00, i01, i11); } else { tri(i00, i01, i10); tri(i10, i01, i11); }
      // tree impostors
      const b = BI[i00], h = H[i00];
      if (h < 0.8 || h > 20 || nearCity(x0, z0, CITY_R + 10) || structAt(x0, z0, 6) || roadDist(x0, z0) < 4) continue;
      const dens = { forest: 5, swamp: 2.2, snow: 1.6, plains: 0.5, mountain: 1.0, desert: 0.12, jungle: 5.5, volcanic: 0.3, crystal: 1.2, badlands: 0.15, blossom: 2.8 }[b] || 0;
      let n = Math.floor(dens) + (rnd() < dens % 1 ? 1 : 0);
      for (let q = 0; q < n; q++) {
        const tx = x0 + rnd() * S, tz = z0 + rnd() * S, ty = terrainHeight(tx, tz);
        if (ty < 0.8) continue;
        const s = 0.8 + rnd() * 0.6;
        if (b === 'desert' || b === 'badlands') { mb.mat(0); mb.cyl(tx, ty, tz, 0.35 * s, 0.3 * s, 3.2 * s, 5, hexRGB(0x5a8a3a)); continue; }
        const pine = b === 'snow' || b === 'mountain' || (b === 'forest' && rnd() < 0.3);
        const leaf = b === 'jungle' ? hexRGB(0x1e5a1a) : b === 'volcanic' ? hexRGB(0x2a2422) : b === 'crystal' ? (rnd() < 0.5 ? hexRGB(0x8ad0e8) : hexRGB(0xb898f0)) : b === 'blossom' ? (rnd() < 0.7 ? hexRGB(0xf0a0c0) : hexRGB(0xf8d0e0)) : b === 'badlands' ? hexRGB(0x6a7a3a) : b === 'snow' ? hexRGB(0x2e5a46) : b === 'swamp' ? hexRGB(0x3e5228) : pine ? hexRGB(0x2a5a32) : mixRGB(hexRGB(0x3a7a2c), hexRGB(0x5a8a30), rnd());
        mb.mat(0); mb.swayW(0.3);
        if (pine) {
          mb.cyl(tx, ty, tz, 0.22 * s, 0.15 * s, 1.6 * s, 4, hexRGB(0x4a3424));
          cone(mb, tx, ty + 1.2 * s, tz, 1.7 * s, 4.4 * s, leaf);
          if (b === 'snow') cone(mb, tx, ty + 3.6 * s, tz, 0.75 * s, 2.0 * s, [0.86, 0.9, 0.95]);
        } else {
          mb.cyl(tx, ty, tz, 0.26 * s, 0.18 * s, 2.2 * s, 4, hexRGB(0x5a3e28));
          mb.sphere(tx, ty + 3.2 * s, tz, 1.9 * s, 1.6 * s, 1.9 * s, 5, leaf);
        }
        mb.swayW(0);
      }
    }
    if (j % 4 === 3) yield;
  }
  mb.mat(0);
  mb.smooth = true; FAR.mesh = mb.build();
  yield;
  FAR.ring = buildMountainRing(); yield;
  FAR.ocean = buildOcean();
  FAR.done = true;
}
function cone(mb, x, y, z, r, h, col) {
  const n = 6, top = [x, y + h, z];
  for (let k = 0; k < n; k++) {
    const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283;
    mb.tri([x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], top, [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], col.map(v => v * (0.85 + (k % 3) * 0.08)));
  }
}
// distant mountainous islands encircling the continent
function buildMountainRing() {
  const mb = new MB(), rnd = mulberry(777);
  const rock = hexRGB(0x6a6a72), rock2 = hexRGB(0x7e7a74), green = hexRGB(0x3a5a36), snowc = [0.9, 0.93, 0.98];
  const peaks = 46;
  for (let p = 0; p < peaks; p++) {
    const a = p / peaks * 6.283 + rnd() * 0.08, R0 = 900 + rnd() * 240;
    const cx = Math.cos(a) * R0, cz = Math.sin(a) * R0, baseR = 90 + rnd() * 90, H = 55 + rnd() * 120;
    const rings = 7, segs = 14, pts = [];
    for (let r = 0; r <= rings; r++) {
      const t = r / rings, row = [];
      for (let s = 0; s < segs; s++) {
        const aa = s / segs * 6.283, jag = 0.75 + vnoise(p * 3.1 + s * 0.7, r * 0.9, 9) * 0.5;
        const rr = baseR * (1 - t) * jag + (r === rings ? 0 : 0);
        const hh = r === 0 ? -8 : H * Math.pow(t, 0.85) * (0.85 + vnoise(s * 0.9, p + r, 3) * 0.3);
        row.push([cx + Math.cos(aa) * rr, hh, cz + Math.sin(aa) * rr]);
      }
      pts.push(row);
    }
    for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) {
      const s1 = (s + 1) % segs, A = pts[r][s], B = pts[r][s1], C = pts[r + 1][s1], D = pts[r + 1][s];
      const hh = (A[1] + C[1]) / 2, t = hh / H;
      let col = t < 0.12 ? green : mixRGB(rock, rock2, vnoise(s, r + p, 5));
      if (t > 0.62) col = mixRGB(col, snowc, clamp((t - 0.62) * 4, 0, 1));
      mb.mat(t > 0.7 ? 3 : t < 0.12 ? 6 : 4);
      mb.tri(A, D, B, col.map(v => v * (0.92 + rnd() * 0.12))); mb.tri(B, D, C, col.map(v => v * (0.92 + rnd() * 0.12)));
    }
  }
  mb.mat(0);
  return mb.build();
}
function buildOcean() {
  // concentric grid: fine near the island, coarse far out (all at water level)
  const mb = new MB(), c = hexRGB(0x2f78b0), E = 1400, S = 40;
  for (let z = -E; z < E; z += S) for (let x = -E; x < E; x += S) mb.quad([x, 0, z], [x, 0, z + S], [x + S, 0, z + S], [x + S, 0, z], c);
  return mb.build();
}
function updateFar(steps = 1) {
  if (FAR.done) return;
  if (!FAR.gen) FAR.gen = farGenerator();
  for (let i = 0; i < steps; i++) if (FAR.gen.next().done) break;
}
// draw the far layer; near chunks hide it inside cullR via a fragment discard
function drawFar(target, cc, cullR) {
  if (!FAR.mesh) return;
  const u = LIT.u, shadow = R.pass === 'shadow';
  if (shadow) return;
  R.detail = 0.15;
  gl.uniform1f(u.uCullR, cullR); gl.uniform2f(u.uCullC, cc[0], cc[1]);
  R.drawMesh(FAR.mesh, M4.trs(0, -0.35, 0, 0, 0, 0, 1, 1, 1));
  gl.uniform1f(u.uCullR, 0);
  if (FAR.ring) {
    // distant peaks: much thinner fog so they stand as hazy silhouettes
    const e = R.env; gl.uniform1f(u.uFogNear, 60); gl.uniform1f(u.uFogFar, 1250);
    R.drawMesh(FAR.ring, M4.ident());
    gl.uniform1f(u.uFogNear, e.fogNear); gl.uniform1f(u.uFogFar, e.fogFar);
  }
  R.detail = 0.3;
}
