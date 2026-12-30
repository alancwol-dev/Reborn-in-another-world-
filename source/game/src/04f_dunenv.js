// ============================================================================
//  DUNGEON DRESSING — every dungeon look gets real set-dressing: rubble at the
//  wall feet, cobwebs in corners, stalactites / icicles / roots / chains / moss
//  hanging from the walls, crystal clusters, glowing veins, puddles, frost,
//  drifts of sand, bones and clutter. Plus the Spider Nest: the caves under the
//  spider groves, choked with webs, cocoons and egg sacs, hiding treasure.
// ============================================================================
DUN_THEMES.nest = { name: 'Spider Nest', floor: 0x55535a, wall: 0x5c5a62, fmat: 15, wmat: 15, torch: [0.62, 0.26, 1], decor: 'nest',
  fauna: [['spider', 'dark'], ['spider', 'earth'], ['wisp', 'dark'], ['serpent', 'dark']], deep: [['spider', 'dark'], ['drake', 'dark'], ['spider', 'water']],
  bosses: [['spider', 'dark', 'The Broodmother'], ['spider', 'earth', 'Silkfang the Devourer'], ['spider', 'dark', 'Mother of Shrouds'], ['spider', 'water', 'The Weeping Weaver'], ['spider', 'dark', 'Queen of a Thousand Eyes']] };
DUN_TIERS.nest = [['broodling', 'spider'], ['web_weaver', 'broodling', 'cave_bat'], ['web_weaver', 'tarantula', 'rock_crawler'], ['web_weaver', 'tarantula', 'bone_weaver'], ['web_weaver', 'basilisk']].map(t => t.filter(k => MONSTERS[k]));
DUN_STYLE_ENV.nest = { fog: [0.035, 0.035, 0.045], grade: [0.95, 0.97, 1.06], sky: [0.12, 0.12, 0.15] };
DUN_STYLE_ICON.nest = '🕸️';
{
  const _di = dunInfo;
  dunInfo = function (s) {
    if (s && s.nest && !s.dun) { const D = _di.apply(this, arguments); D.theme = 'nest'; D.name = `${['The Silken', 'The Weeping', 'The Hollow', 'The Shrouded'][D.idx % 4]} Spider Nest`; D._strata = null; return D; }
    return _di.apply(this, arguments);
  };
  // spider nests hide extra treasure cocoons on every floor
  const _gf = genFloor;
  genFloor = function (D, f) {
    const F = _gf.apply(this, arguments);
    if (D.theme === 'nest' && !F.boss) { const rnd = mulberry(D.idx * 131 + f * 17); for (let k = 0; k < 2; k++) { const r = F.rooms[1 + ((rnd() * (F.rooms.length - 1)) | 0)]; if (!r || r === F.start) continue; F.chests.push({ i: r.x + 0.6 + (rnd() < 0.5 ? 0 : r.w - 1.2), j: r.z + 0.6 + (rnd() < 0.5 ? 0 : r.h - 1.2), rich: true, hidden: true }); } }
    return F;
  };
}

// ---------------- the silk pass: a ruined keep swallowed by a brood ----------------
// Dark wet stone, sickly slime light and eerie web-light; webbed arches, netted egg sacs hung on
// ropes of silk, heaped eggs, slime alcoves, tattered banners, funnel lairs, and threads everywhere.
const NEST_ACCENT = [[[0.45, 1, 0.12], [0.62, 0.26, 1]], [[0.95, 0.25, 0.75], [0.35, 0.4, 1]], [[0.15, 0.95, 0.8], [0.55, 0.95, 0.2]], [[1, 0.2, 0.12], [0.7, 0.25, 1]], [[1, 0.62, 0.12], [0.45, 1, 0.2]]];
const nestAccent = f => NEST_ACCENT[Math.floor((Math.max(1, f) - 1) / 10) % NEST_ACCENT.length];   // the glow changes every ten floors
{
  const _k = dunStyleKey; dunStyleKey = function (D, f) { return D.theme === 'nest' ? 'nest' : _k.apply(this, arguments); };
  const _s = dunStyle; dunStyle = function (D, f) { const S = _s.apply(this, arguments); if (S.key === 'nest') S.torch = nestAccent(f)[1].map(v => v * 0.62 + 0.2); return S; };
}
function nestSilk(mb, D, f, M, isF, rnd, wc, fc, lights) {
  const y = DUN_Y, H = 4.6, F = M.F, sd = D.idx * 7 + f, [GA, GB] = nestAccent(f), c01 = v => clamp(v, 0, 1);
  const S1 = [0.78, 0.78, 0.82], S2 = [0.56, 0.56, 0.62], bone = [0.72, 0.67, 0.5];
  const V = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const sh = (c, a, b) => { const k = a + rnd() * b; return [c[0] * k, c[1] * k, c[2] * k]; };
  // gauze: a grid of points and how dense the silk is at each (0 = a few threads, 1 = matted)
  const gauze = (P, DN2, glow = 0, br = 1) => { mb.mat(14); const q = d => [br, d, glow]; for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[i].length; j++) { const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1]; if (!a || !b || !c || !d) continue; const A = DN2[i][j], B = DN2[i + 1][j], C = DN2[i + 1][j + 1], E = DN2[i][j + 1]; mb.triC(a, b, c, q(A), q(B), q(C)); mb.triC(a, c, d, q(A), q(C), q(E)); } mb.mat(0); };
  const near = (x, z, L, R) => L.some(g => (x - g[0]) ** 2 + (z - g[1]) ** 2 < (g[2] + R) ** 2);
  const gaps = [[M.stairs.x, M.stairs.z, 2.2], [M.up.x, M.up.z, 1.8]];
  const T0 = genTraps(D, f, F, trapMode());
  for (const t of T0.traps) { for (const p of [t, t.pair].filter(Boolean)) gaps.push([dwx(D, p.i), dwz(D, p.j), t.clear || 1.6]); if (t.dart) for (const e of [t.dart.a, t.dart.b]) gaps.push(t.dart.ax === 'x' ? [dwx(D, e), dwz(D, t.j), 0.8] : [dwx(D, t.i), dwz(D, e), 0.8]); }
  for (const l of T0.levers) gaps.push([dwx(D, l.i), dwz(D, l.j), 1.2]);
  const gapAt = (x, z, pad = 0) => near(x, z, gaps, pad);
  const onF = (x, z) => isF(Math.floor((x - dwx(D, 0)) / DCS), Math.floor((z - dwz(D, 0)) / DCS));
  const strand = (a, b, w, n, sag, c) => {
    const N = sag ? 6 : 1, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], s = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]], l = Math.hypot(s[0], s[1], s[2]) || 1, sx = s[0] / l * w, sy = s[1] / l * w, sz = s[2] / l * w;
    let p = a; for (let k = 1; k <= N; k++) { const t = k / N, q = V(a, b, t); q[1] -= sag * 4 * t * (1 - t); mb.quad([p[0] - sx, p[1] - sy, p[2] - sz], [p[0] + sx, p[1] + sy, p[2] + sz], [q[0] + sx, q[1] + sy, q[2] + sz], [q[0] - sx, q[1] - sy, q[2] - sz], c); p = q; }
  };
  const cross = (a, b, w, sag, c) => { strand(a, b, w, [0, 1, 0.01], sag, c); strand(a, b, w, [b[2] - a[2] || 0.01, 0, a[0] - b[0]], sag, c); };
  const sheet = (P, C) => { for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[i].length; j++) { const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1]; if (!a || !b || !c || !d) continue; mb.triC(a, b, c, C[i][j], C[i + 1][j], C[i + 1][j + 1]); mb.triC(a, c, d, C[i][j], C[i + 1][j + 1], C[i][j + 1]); } };
  // an egg sac: a pale mottled ovoid caught in a net of silk
  const sac = (x, yy, z, s, tint, net = true) => {
    const R = (t) => Math.pow(Math.sin(t * Math.PI), 0.72) * (0.78 + 0.22 * t) * 0.42 * s, at = (a, t, o) => { const r = R(t) + (t > 0.02 && t < 0.98 ? o : 0); return [x + Math.cos(a) * r, yy + (0.5 - t) * 1.25 * s, z + Math.sin(a) * r]; }, P = [], C = [], nu = 10, nv = 6;
    for (let i = 0; i <= nu; i++) { P.push([]); C.push([]); for (let j = 0; j <= nv; j++) { const a = i % nu / nu * 6.2832, t = j / nv, n = vnoise(a * 2.2 + x * 3, t * 7 + z, sd); P[i].push(at(a, t, 0)); C[i].push(tint.map(v => v * (0.62 + n * 0.5))); } }
    sheet(P, C); if (!net) return;
    { const Q = [], E = []; for (let i = 0; i <= 7; i++) { Q.push([]); E.push([]); for (let j = 0; j <= 4; j++) { Q[i].push(at(i % 7 / 7 * 6.2832, j / 4, 0.05 + 0.03 * s)); E[i].push(0.72 + Math.abs(j / 4 - 0.5) * 0.5); } } gauze(Q, E); }
  };
  // a skirt of silk from a ring (or point) up high out to a wider, ragged ring below (or above)
  const skirt = (top, r0, bot, r1, d0, d1, squash = 1, n = 8) => { const Q = [], E = []; for (let a = 0; a <= n; a++) { const an = a % n / n * 6.2832, w = 0.8 + 0.4 * vnoise(Math.cos(an) * 2 + bot[0], Math.sin(an) * 2 + bot[2], sd); Q.push([]); E.push([]); for (let k = 0; k <= 3; k++) { const t = k / 3, e = t * t * 0.7 + t * 0.3, r = r0 + (r1 * w - r0) * e, c = V(top, bot, t); Q[a].push([c[0] + Math.cos(an) * r, c[1], c[2] + Math.sin(an) * r * squash]); E[a].push(d0 + (d1 - d0) * t); } } gauze(Q, E); };
  const PALE = [0.74, 0.66, 0.54], eggC = { a: V([0.8, 0.85, 0.7], GA, 0.6), b: V([0.8, 0.74, 0.76], GB, 0.22), p: PALE };
  const heap = (x, z, nx, nz, kind, big) => { // eggs piled against a wall
    const L = big ? [[0, 0, 0.36], [0.62, 0.05, 0.32], [-0.62, 0, 0.33], [0.3, 0.5, 0.3], [-0.32, 0.52, 0.31], [0.85, 0.5, 0.2], [-0.9, 0.42, 0.22], [0.02, 0.95, 0.22], [0.3, 0.12, 0.29, 0.5], [-0.3, 0.1, 0.3, 0.5], [0, 0.22, 0.22, 0.88]] : [[0, 0, 0.3], [0.5, 0.05, 0.25], [-0.46, 0.1, 0.26], [0.1, 0.5, 0.22], [0.22, 0.12, 0.21, 0.4]];
    mb.glow(kind === 'a' ? 0.42 : 0.03);
    for (const [u, o, r, h] of L) { const e = r * (0.9 + rnd() * 0.25), ex = x + (nz ? u : 0) + nx * o, ez = z + (nx ? u : 0) + nz * o; mb.sphere(ex, y + e * 0.85 + (h || 0), ez, e * 0.9, e * 1.08, e * 0.9, 7, sh(eggC[kind], 0.75, 0.35), 0.05, rnd); }
    mb.glow(0);
  };
  const skeleton = (x, z, a) => { const ca = Math.cos(a), sa = Math.sin(a), Q = (u, v, h) => [x + ca * u - sa * v, y + h, z + sa * u + ca * v], B = (p, r) => HD.tube(mb, p, r, bone, 4, 1, false);
    const s = Q(0.72, 0, 0.13); mb.sphere(s[0], s[1], s[2], 0.13, 0.12, 0.13, 8, bone); for (const v of [-0.05, 0.05]) { const e = Q(0.8, v, 0.2); mb.sphere(e[0], e[1], e[2], 0.03, 0.03, 0.03, 5, [0.03, 0.03, 0.03]); }
    B([Q(0.6, 0, 0.1), Q(0.2, 0.02, 0.13), Q(-0.2, 0, 0.08)], 0.028); for (let q = 0; q < 5; q++) for (const g of [-1, 1]) { const u = 0.5 - q * 0.1, w = 0.17 - Math.abs(q - 1.5) * 0.015; B([Q(u, 0, 0.13), Q(u, g * w * 0.8, 0.24), Q(u - 0.02, g * w, 0.1), Q(u - 0.03, g * w * 0.4, 0.03)], 0.014); }
    B([Q(-0.2, -0.13, 0.07), Q(-0.24, 0, 0.1), Q(-0.2, 0.13, 0.07)], 0.045); for (const g of [-1, 1]) { B([Q(-0.22, g * 0.12, 0.07), Q(-0.6, g * (0.2 + rnd() * 0.2), 0.09), Q(-0.98, g * 0.18, 0.04)], 0.026); B([Q(0.55, g * 0.18, 0.09), Q(0.28, g * (0.35 + rnd() * 0.15), 0.05), Q(0.05, g * 0.4, 0.04)], 0.021); } };
  const pool = (x, z, r) => { const P = [], C = [], ks = [[0, 0.8], [0.35, 0.74], [0.62, 0.66], [0.82, 0.5], [0.94, 0.28], [1, 0.08]]; for (let a = 0; a <= 26; a++) { const an = a / 26 * 6.2832, q = r * (0.82 + 0.13 * Math.sin(an * 2 + x) + 0.09 * Math.sin(an * 3 + z) + 0.05 * Math.sin(an * 5)); P.push([]); C.push([]); ks.forEach(([k, b]) => { P[a].push([x + Math.cos(an) * q * k, y + 0.044 - (k === 1 ? 0.008 : 0), z + Math.sin(an) * q * k]); C[a].push(GA.map(v => v * b * (0.8 + 0.4 * vnoise(x + Math.cos(an) * k * 3, z + Math.sin(an) * k * 3, sd)))); }); }
    mb.mat(18, 0.62); sheet(P, C); mb.glow(0.8); for (let q = 0; q < 7; q++) { const a = rnd() * 6.28, d = rnd() * r * 0.6, s = 0.03 + rnd() * 0.07; mb.sphere(x + Math.cos(a) * d, y + 0.045, z + Math.sin(a) * d, s, s * 0.6, s, 6, GA); } mb.glow(0); };

  // ---- the floor: silk thickening towards the walls, loose threads, damp cobbles showing between ----
  mb.mat(0);
  for (let i = 0; i < DN; i++) for (let j = 0; j < DN; j++) {
    if (!isF(i, j)) continue;
    const x0 = dwx(D, i), z0 = dwz(D, j), cx = x0 + DCS / 2, cz = z0 + DCS / 2;
    const W = [[isF(i - 1, j), x0, cz, 1, 0], [isF(i + 1, j), x0 + DCS, cz, -1, 0], [isF(i, j - 1), cx, z0, 0, 1], [isF(i, j + 1), cx, z0 + DCS, 0, -1]].filter(w => !w[0]), edge = W.length > 0;
    { const Q = [], E = [], n = 4; for (let a = 0; a <= n; a++) { Q.push([]); E.push([]); for (let b = 0; b <= n; b++) { const x = x0 + a / n * DCS, z = z0 + b / n * DCS; let den = 0.06 + 0.42 * vnoise(x * 0.4, z * 0.4, sd); for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!onF(x + ux * 0.3, z + uz * 0.3)) den = Math.max(den, 0.95); else if (!onF(x + ux * 1.2, z + uz * 1.2)) den = Math.max(den, 0.58); } Q[a].push(gapAt(x, z) ? null : [x, y + 0.03, z]); E[a].push(den); } } gauze(Q, E, 0, 0.85); }
    if (rnd() < 0.08 && !gapAt(cx, cz, 0.8)) { // an orb web laid across the cobbles
      const n = 11, r = 1 + rnd() * 0.4, ox = cx + rnd() * 0.4, oz = cz + rnd() * 0.4, p = (a, k) => [ox + Math.cos(a / n * 6.2832) * r * k, y + 0.038, oz + Math.sin(a / n * 6.2832) * r * k];
      for (let a = 0; a < n; a++) { strand(p(a, 0), p(a, 1.1), 0.006, [0, 1, 0], 0, S1); for (let k = 1; k < 7; k++) strand(p(a, k / 6), p(a + 1, k / 6), 0.005, [0, 1, 0], 0, S2); } }
    for (const [, wx, wz, nx, nz] of W) {
      const pt = (t, h, d) => [wx + (nz ? t : 0) + nx * d, y + h, wz + (nx ? t : 0) + nz * d], N = [nx, 0.01, nz], clear = gapAt(wx, wz, 0.5), room = F.rooms.some(r => i >= r.x && i < r.x + r.w && j >= r.z && j < r.z + r.h);
      const S = (a, b, w, sag, c) => strand(a, b, w, N, sag, c || (rnd() < 0.6 ? S1 : S2));
      // crumbling battlements along the wall top
      mb.mat(15); for (let q = 0; q < 4; q++) if (rnd() < 0.72) { const h = 0.12 + rnd() * rnd() * 0.75, p = pt(-1.12 + q * 0.75, 0, -0.4); mb.box(p[0], y + H + 0.2, p[2], nz ? 0.68 : 0.7, h, nx ? 0.68 : 0.7, sh(wc, 0.75, 0.5)); }
      // proud and broken stones so the wall isn't flat
      for (let q = 0; q < 5; q++) { const p = pt((rnd() - 0.5) * 2.6, 0.2 + rnd() * 4, 0.0), b = 0.35 + rnd() * 0.25; mb.box(p[0], p[1], p[2], nz ? b : 0.16, 0.24, nx ? b : 0.16, sh(wc, 0.7, 0.6)); }
      if (!clear) for (let q = 0; q < 4; q++) { const s = 0.12 + rnd() * 0.24, p = pt((rnd() - 0.5) * 2.7, -0.03, 0.12 + rnd() * 0.45); mb.box(p[0], p[1], p[2], s * 1.3, s, s, sh(wc, 0.6, 0.5)); }
      mb.mat(0);
      if (clear) continue;
      // threads over every wall: fans from the top, swags, and guy-lines pinned to the floor
      { const hs = [0.03, 0.25, 0.6, 1.2, 2, 2.9, 3.7, 4.3, H + 0.3], n = 4, Q = [], E = []; for (let a = 0; a <= n; a++) { const t = (a / n - 0.5) * DCS, s = nx ? wz + t : wx + t, v = vnoise(s * 0.8, 3, sd); Q.push([]); E.push([]);
        for (const h of hs) { const ft = Math.max(0, 1 - h / 1.25), tp = Math.max(0, (h - 3.2) / 1.4); Q[a].push(pt(t, h, 0.17 + ft * ft * (0.35 + 0.6 * v) + 0.12 * vnoise(s * 1.2, h, sd + 3) + tp * 0.12)); E[a].push(clamp(0.36 + ft * 0.35 + tp * 0.42 + (vnoise(s * 0.5 + nx * 9, h * 0.5, sd + 8) - 0.5) * 0.65, 0.12, 0.95)); }
        Q[a].push(pt(t, H + 0.42, -0.3), pt(t, H + 0.3, -0.85)); E[a].push(0.75, 0.4); } gauze(Q, E); }
      const at = (rnd() - 0.5) * 2, ah = 3.2 + rnd() * 1.2;
      for (let q = 0; q < 3; q++) S(pt(at, ah, 0.2), pt((rnd() - 0.5) * 3, q % 3 ? rnd() * 2.6 : 0.03, q % 3 ? 0.16 : 0.5 + rnd() * 0.8), 0.004 + rnd() * 0.009, 0);
      for (let q = 0; q < 2; q++) S(pt(-1.5, 1.6 + rnd() * 2.9, 0.18), pt(1.5, 1.6 + rnd() * 2.9, 0.18), 0.005 + rnd() * 0.007, 0.15 + rnd() * 0.5);
      for (let q = 0; q < 1; q++) { const t = (rnd() - 0.5) * 2.8; S(pt(t, H + 0.35, 0.08), pt(t + (rnd() - 0.5) * 0.9, H - 0.5 - rnd() * 1.6, 0.17), 0.006 + rnd() * 0.008, 0); }
      for (let q = 0; q < 0; q++) cross(pt((rnd() - 0.5) * 2.8, H + 0.4, -0.75), pt((rnd() - 0.5) * 2.8, H + 0.36, 0.06), 0.012, 0, S2);
      if (rnd() < 0.2) { const t = (rnd() - 0.5) * 1.8, s = 0.4 + rnd() * 0.35, c = pt(t, 2.9 + rnd() * 0.8, 0.45); sac(c[0], c[1], c[2], s, V(PALE, GB, 0.1)); skirt([c[0], c[1] + 0.35 * s, c[2]], 0.2 * s, pt(t, H + 0.1, 0.2), 0.5, 0.8, 0.55, 1, 7); }
      const r = rnd();
      if (!room || r > 0.86) continue;
      if (r < 0.13) { // a webbed archway with light bleeding through the silk
        const col = rnd() < 0.7 ? GB : GA, bars = rnd() < 0.35, w = 0.95, sp = 1.75, arc = a => [Math.cos(a) * w, sp + Math.sin(a) * w * 1.35];
        mb.mat(15); for (const g of [-1, 1]) for (let q = 0; q < 5; q++) { const p = pt(g * (w + 0.16), q * 0.36 - 0.02, 0.1); mb.box(p[0], p[1], p[2], nz ? 0.36 : 0.44, 0.35, nx ? 0.36 : 0.44, sh(wc, 1.15, 0.5)); }
        for (let q = 0; q < 11; q++) { const a = (q + 0.5) / 11 * Math.PI, [u, h] = arc(a), p = pt(u * 1.17, h + 0.1, 0.1); mb.setM(M4.mul(M4.trs(p[0], p[1], p[2], 0, Math.atan2(nx, nz), 0, 1, 1, 1), M4.trs(0, 0, 0, 0, 0, (nz + nx > 0 ? 1 : -1) * (nx ? -1 : 1) * (a - Math.PI / 2), 1, 1, 1))); mb.box(0, -0.18, 0, 0.36, 0.36, 0.44, sh(wc, 1.15, 0.5)); mb.setM(null); }
        mb.mat(0); mb.glow(1); const P = [], C = []; for (let a = 0; a <= 12; a++) { const u = (a / 12 - 0.5) * 2 * w, top = sp + Math.sqrt(Math.max(0, 1 - (u / w) ** 2)) * w * 1.35; P.push([]); C.push([]); for (let b = 0; b <= 8; b++) { const h = b / 8 * top; P[a].push(pt(u, h, 0.09)); C[a].push(col.map(v => v * clamp(0.62 - Math.hypot(u * 0.7, h - 1.1) * 0.27 + (vnoise(u * 3 + wx, h * 3 + wz, sd) - 0.5) * 0.25, 0.02, 0.7))); } } sheet(P, C); mb.glow(0);
        if (bars) { mb.mat(10); for (let q = 0; q < 5; q++) { const p = pt(-0.66 + q * 0.33, 0, 0.16); mb.cyl(p[0], p[1], p[2], 0.035, 0.035, sp + 1.05 - Math.abs(q - 2) * 0.22, 6, [0.12, 0.11, 0.13]); } mb.mat(0); }
        const web = V(S1, col, 0.35); for (const [o, dn] of [[0.19, 0.16], [0.33, 0.3]]) { const Q = [], E = []; for (let a = 0; a <= 8; a++) { const u = (a / 8 - 0.5) * 2 * (w + 0.12), top = sp + 0.1 + Math.sqrt(Math.max(0, 1 - (u / (w + 0.12)) ** 2)) * w * 1.4; Q.push([]); E.push([]); for (let b = 0; b <= 6; b++) { const h = b / 6 * top; Q[a].push(pt(u, h + 0.02, o + Math.pow(1 - b / 6, 3) * 0.5)); E[a].push(dn + Math.abs(b / 6 - 0.45) * 0.55 + (vnoise(u * 2 + wx, h + wz, sd) - 0.5) * 0.4); } } gauze(Q, E, 0.02, 0.9); }
        mb.glow(0.05); for (let q = 0; q < 9; q++) { const [u, h] = arc(rnd() * Math.PI); S(pt(u, h, 0.36), pt((rnd() - 0.5) * 2 * w, rnd() * 1.4, 0.36 + rnd() * 0.3), 0.006 + rnd() * 0.007, 0, web); } mb.glow(0);
        for (let q = 0; q < 4; q++) S(pt((rnd() - 0.5) * 2, 0.7 + rnd() * 2, 0.34), pt((rnd() - 0.5) * 2.8, 0.03, 0.8 + rnd() * 0.8), 0.009, 0, web);
        const l = pt(0, 1.4, 0.9); lights.push({ x: l[0], y: l[1], z: l[2], r: 6, c: col, i: 1.35 });
      } else if (r < 0.25) { // slime weeping down the stones into a glowing puddle
        mb.glow(0.7); for (let q = 0; q < 9; q++) { const t = -1.2 + q * 0.3 + rnd() * 0.12, h = 3 + rnd() * 1.4, l = 0.5 + rnd() * 1.9, c = sh(GA, 0.4, 0.4); HD.tube(mb, [pt(t, h, 0.12), pt(t + 0.03, h - l * 0.6, 0.17), pt(t, h - l, 0.16)], [0.055, 0.025, 0.04], c, 5, 1, false); const e = pt(t, h - l - 0.05, 0.16); mb.sphere(e[0], e[1], e[2], 0.06, 0.09, 0.06, 6, GA); if (q % 3 === 0) { const g = pt(t + 0.1, h - l - 0.7, 0.3); mb.sphere(g[0], g[1], g[2], 0.09, 0.14, 0.09, 7, GA.map(v => v * 0.8)); S(pt(t + 0.1, h, 0.2), g, 0.008, 0, S1); } } mb.glow(0);
        const p = pt(0, 0, 1.1); if (!gapAt(p[0], p[2], 1)) pool(p[0], p[2], 1.35); const h = pt(-0.75, 0, 0.42); heap(h[0], h[2], nx, nz, 'a', false); const l = pt(0, 1.2, 1); lights.push({ x: l[0], y: l[1], z: l[2], r: 7.5, c: GA, i: 1.45 });
        if (rnd() < 0.6) { const s = pt(0.6, 0, 1.3); skeleton(s[0], s[2], rnd() * 6.28); }
      } else if (r < 0.33) { // a tattered banner of the brood
        const cl = GA.map(v => v * 0.07 + 0.015), P = [], C = [], n = 8; for (let a = 0; a <= n; a++) { const u = (a / n - 0.5) * 1.05, low = 1.35 + (a % 2) * 0.35 + rnd() * 0.3; P.push([]); C.push([]); for (let b = 0; b <= 5; b++) { P[a].push(pt(u, 4 - b / 5 * (4 - low), 0.13 + Math.sin(u * 7 + b) * 0.03)); C[a].push(a === 0 || a === n ? [0.3, 0.26, 0.16] : cl); } } sheet(P, C);
        mb.mat(10); { const p = pt(0, 4.02, 0.16); mb.box(p[0], p[1], p[2], nz ? 1.3 : 0.06, 0.06, nx ? 1.3 : 0.06, [0.3, 0.26, 0.2]); } mb.mat(0);
        const ec = V(GA, [0.8, 0.8, 0.7], 0.4).map(v => v * 0.8), e = pt(0, 2.75, 0.17), g = pt(0, 3.05, 0.17); mb.glow(0.25); mb.sphere(e[0], e[1], e[2], nz ? 0.13 : 0.03, 0.2, nx ? 0.13 : 0.03, 8, ec); mb.sphere(g[0], g[1], g[2], nz ? 0.08 : 0.03, 0.09, nx ? 0.08 : 0.03, 7, ec); for (const s of [-1, 1]) for (let q = 0; q < 4; q++) { const k = [pt(s * 0.06, 2.95 - q * 0.05, 0.18), pt(s * 0.28, 3.22 - q * 0.16, 0.18), pt(s * 0.36, 2.98 - q * 0.24, 0.18)]; S(k[0], k[1], 0.013, 0, ec); S(k[1], k[2], 0.011, 0, ec); } mb.glow(0);
      } else if (r < 0.7) { // egg sacs slung from the wall, over a heap of eggs
        const big = rnd() < 0.55, t0 = (rnd() - 0.5) * 0.8;
        for (const [dt, h, s] of big ? [[0, 2.55, 1.45], [0.85, 3.3, 0.8], [-0.8, 2.0, 0.6]] : [[0, 3.0, 0.95], [0.55, 1.95, 0.65]]) {
          const c = pt(t0 + dt, h, 0.5 + s * 0.12); sac(c[0], c[1], c[2], s, V(PALE, GB, 0.12)); const T = [c[0], c[1] + 0.58 * s, c[2]], Bt = [c[0], c[1] - 0.58 * s, c[2]];
          { const up = pt(t0 + dt, H + 0.15, 0.2); skirt([T[0], T[1] - 0.12 * s, T[2]], 0.2 * s, up, 0.75 + s * 0.35, 0.9, 0.6, 1); const dn = pt(t0 + dt, 0.04, 0.62); skirt([c[0], c[1] - 0.1 * s, c[2]], 0.4 * s, dn, 0.55 + s * 0.42, 0.45, 0.72, 1); }
          for (let q = 0; q < 3; q++) S(T, pt(t0 + dt + (rnd() - 0.5) * 1.7, H + 0.1, 0.12), 0.007 + rnd() * 0.006, 0);
        }
        const p = pt(t0, 0, 0.45); heap(p[0], p[2], nx, nz, rnd() < 0.25 ? 'a' : rnd() < 0.6 ? 'b' : 'p', big);
        if (big) { const c = { x: p[0] + nx * 0.15, z: p[2] + nz * 0.15, r: 0.65 }; M.cols.push(c); addStatic(c); }
        for (let q = 0; q < 3; q++) S(pt(t0 + (rnd() - 0.5) * 1.6, 0.6 + rnd() * 1.6, 0.35), pt(t0 + (rnd() - 0.5) * 2.6, 0.04, 0.9 + rnd() * 0.7), 0.006 + rnd() * 0.008, 0);
      } else if (r < 0.77) { // a funnel lair, with something looking out
        const fh = 1.35, prof = [[0.02, 0.2], [0.42, 0.2], [0.45, 0.62], [0.66, 0.74], [0.95, 0.56], [1.25, 0.3], [1.5, 0.1]], P = [], C = [];
        for (let a = 0; a <= 18; a++) { const an = a / 18 * 6.2832, w = 1 + 0.16 * vnoise(Math.cos(an) * 2 + wx, Math.sin(an) * 2 + wz, sd); P.push([]); C.push([]); prof.forEach(([q0, d], q) => { const rr = q > 1 ? q0 * w : q0; P[a].push(pt(Math.cos(an) * rr, Math.max(0.02, fh + Math.sin(an) * rr * 0.92), d)); C[a].push(q < 2 ? [0.012, 0.01, 0.016] : q === 2 ? [0.12, 0.11, 0.14] : V(wc.map(v => v * 0.35), S2, a % 2 ? 0.3 : 0.16)); }); }
        sheet(P, C); gauze(P.map((c, a) => c.slice(2).map((p, q) => [p[0] + nx * 0.05, p[1], p[2] + nz * 0.05])), P.map(c => c.slice(2).map((p, q) => 0.95 - q * 0.08)));
        for (let q = 0; q < 8; q++) { const an = q / 8 * 6.28 + rnd() * 0.2; S(pt(Math.cos(an) * 0.62, fh + Math.sin(an) * 0.57, 0.77), pt(clamp(Math.cos(an) * 2.2, -1.5, 1.5), clamp(fh + Math.sin(an) * 2.1, 0.05, 4), 0.32), 0.008, 0, S1); }
        mb.glow(1.4); for (const [u, v, q] of [[-0.1, 0, 0.045], [0.1, 0, 0.045], [-0.19, 0.08, 0.028], [0.19, 0.08, 0.028]]) { const e = pt(u, fh + v, 0.3); mb.sphere(e[0], e[1], e[2], q, q, q, 6, GB); } mb.glow(0);
      } else { const s = pt(0, 0, 0.9); skeleton(s[0], s[2], rnd() * 6.28); for (let q = 0; q < 5; q++) { const a = rnd() * 6.28; cross([s[0] + Math.cos(a) * 0.9, y + 0.03, s[2] + Math.sin(a) * 0.7], [s[0] - Math.cos(a) * 0.4, y + 0.28, s[2] - Math.sin(a) * 0.3], 0.006, 0, S1); } }
    }
  }
  for (const [sx, sz, s] of F.sacs || []) { // broken walls and spires out in the rooms: sacs glued on, silk pulled down to the floor
    if (s) { sac(sx, y + 0.62 * s, sz, s, PALE); skirt([sx, y + 1.45, sz], 0.35, [sx, y + 0.036, sz], 1.25, 0.6, 0.8); mb.glow(0.3); mb.sphere(sx + 0.55, y + 0.17, sz + 0.3, 0.17, 0.19, 0.17, 8, eggC.a); mb.glow(0); mb.sphere(sx - 0.2, y + 0.19, sz + 0.55, 0.19, 0.21, 0.19, 8, eggC.b); }
    else skirt([sx, y + 1.5, sz], 0.12, [sx, y + 0.036, sz], 1.3, 0.35, 0.7);
  }
  for (const r of F.rooms) {
    // great sagging canopies slung across the corners of the room
    { const X0 = dwx(D, r.x), Z0 = dwz(D, r.z), W = r.w * DCS, L = r.h * DCS; for (const [ax, az, sx, sz] of [[X0, Z0, 1, 1], [X0 + W, Z0, -1, 1], [X0, Z0 + L, 1, -1], [X0 + W, Z0 + L, -1, -1]]) { const R = 2 + rnd() * 1.6, Q = [], E = [], n = 7; if (isF(Math.floor((ax - sx * 0.5 - dwx(D, 0)) / DCS), Math.floor((az + sz * 0.5 - dwz(D, 0)) / DCS)) || isF(Math.floor((ax + sx * 0.5 - dwx(D, 0)) / DCS), Math.floor((az - sz * 0.5 - dwz(D, 0)) / DCS))) continue;
      for (let a = 0; a <= n; a++) { const an = a / n * Math.PI / 2, sg = Math.sin(an * 2); Q.push([]); E.push([]); for (let k = 0; k <= 5; k++) { const t = k / 5, q = R * t * (1 - 0.28 * sg); Q[a].push([ax + sx * (0.12 + Math.cos(an) * q), y + H + 0.1 - t * 0.35 - sg * t * (1.1 + 0.9 * (1 - t)), az + sz * (0.12 + Math.sin(an) * q)]); E[a].push(0.85 - t * 0.35); } } gauze(Q, E); } }
    const X0 = dwx(D, r.x), Z0 = dwz(D, r.z), W = r.w * DCS, L = r.h * DCS;
    // pillars strung with sacs, eggs heaped at their feet, and lines running from one to the next
    if (r.w >= 6 && r.h >= 6) {
      const ps = [[r.x + 1, r.z + 1], [r.x + r.w - 1, r.z + 1], [r.x + 1, r.z + r.h - 1], [r.x + r.w - 1, r.z + r.h - 1]].map(([a, b]) => [dwx(D, a), dwz(D, b)]);
      for (const [px, pz] of ps) {
        const on = (a, h, k = 0.62) => [px + Math.cos(a) * k, y + h, pz + Math.sin(a) * k];
        mb.mat(15); for (let q = 0; q < 14; q++) { const a = rnd() * 6.28, p = on(a, 0.4 + rnd() * 3.6, 0.5); mb.box(p[0], p[1], p[2], 0.3, 0.26, 0.3, sh(wc, 0.7, 0.6)); } mb.mat(0);
        { const Q = [], E = [], hs = [0.035, 0.3, 0.8, 1.6, 2.6, 3.6, 4.2, 4.65], rs = [1.9, 1.3, 0.92, 0.74, 0.7, 0.8, 1.05, 1.12]; for (let a = 0; a <= 12; a++) { const an = a % 12 / 12 * 6.2832, w = vnoise(Math.cos(an) * 2 + px, Math.sin(an) * 2 + pz, sd); Q.push([]); E.push([]); hs.forEach((h, q) => { Q[a].push(on(an, h, rs[q] * (q < 3 ? 0.75 + w * 0.5 : 1))); E[a].push(clamp(0.5 + (w - 0.5) * 0.7 + (q < 2 || q > 5 ? 0.25 : 0), 0.15, 0.95)); }); } gauze(Q, E); }
        for (let q = 0; q < 5; q++) { const a = rnd() * 6.28, l = 0.9 + rnd() * 1.3, e = on(a, 0.035, l); if (!gapAt(e[0], e[2])) cross(on(a + (rnd() - 0.5) * 0.5, 1 + rnd() * 3.2), e, 0.005 + rnd() * 0.007, 0, rnd() < 0.6 ? S1 : S2); }
        for (let q = 0; q < 0; q++) { let a = rnd() * 6.28, h = 0.8 + rnd() * 3; for (let k = 0; k < 8; k++) { strand(on(a, h, 0.66), on(a + 0.5, h + 0.09, 0.66), 0.01, [Math.cos(a), 0.01, Math.sin(a)], 0, S1); a += 0.5; h += 0.09; } }
        const a = rnd() * 6.28, c = on(a, 2.1, 0.95); sac(c[0], c[1], c[2], 0.75, PALE); for (let q = 0; q < 6; q++) cross([c[0], c[1] + 0.42, c[2]], on(a + (rnd() - 0.5) * 1.4, 3.6 + rnd() * 0.7), 0.007, 0, S1);
        const b = on(a + 1.5, 0, 1); if (!gapAt(b[0], b[2], 0.4)) { sac(b[0], y + 0.68, b[2], 1.15, PALE); skirt([b[0], y + 1.1, b[2]], 0.36, [b[0], y + 0.035, b[2]], 1.05, 0.6, 0.75); for (let q = 0; q < 4; q++) { const g = rnd() * 6.28; cross([b[0] + Math.cos(g) * 0.3, y + 1 + rnd() * 0.3, b[2] + Math.sin(g) * 0.3], [b[0] + Math.cos(g) * 1.1, y + 0.035, b[2] + Math.sin(g) * 1.1], 0.006, 0, S1); } mb.sphere(b[0] + 0.55, y + 0.2, b[2] + 0.2, 0.2, 0.23, 0.2, 8, eggC.b); mb.sphere(b[0] - 0.35, y + 0.17, b[2] + 0.5, 0.17, 0.2, 0.17, 8, eggC.a); }
      }
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) for (let q = 0; q < 3; q++) cross([ps[a][0], y + 3 + q * 0.5, ps[a][1]], [ps[b][0], y + 2.9 + rnd() * 1.5, ps[b][1]], 0.0035, 0.2 + rnd() * 0.4, q % 2 ? S1 : S2);
    }
    // the tangle overhead
    const nT = Math.round((W + L) / 3.2);
    for (let q = 0; q < nT; q++) { const ax = q % 2, u = rnd(), v = c01(u + (rnd() - 0.5) * 0.5), h = () => y + 4.1 + rnd() * 0.7, a = ax ? [X0 + 0.2, h(), Z0 + u * L] : [X0 + u * W, h(), Z0 + 0.2], b = ax ? [X0 + W - 0.2, h(), Z0 + v * L] : [X0 + v * W, h(), Z0 + L - 0.2]; cross(a, b, 0.002 + rnd() * 0.0015, 0.1 + rnd() * 0.4, S2); }
    // slime pools out on the open floor
    if (r.w >= 4 && r.h >= 4) for (let q = 0; q < 1 + (W * L > 200 ? 1 : 0); q++) { const x = X0 + 2 + rnd() * (W - 4), z = Z0 + 2 + rnd() * (L - 4); if (!gapAt(x, z, 1.5) && [0, 1, 2, 3, 4, 5].every(k => onF(x + Math.cos(k * 1.05) * 2.1, z + Math.sin(k * 1.05) * 2.1))) { pool(x, z, 1 + rnd() * 0.75); lights.push({ x, y: y + 0.7, z, r: 5.5, c: GA, i: 0.9 }); } }
  }
}

// ---------------- the detail pass ----------------
function dunDetail(D, f, M) {
  const F = M.F, th = M.style || dunStyle(D, f), k = th.key || D.theme, y = DUN_Y, H = 4.6, rnd = mulberry(D.idx * 4441 + f * 313 + 7);
  const isF = (i, j) => i >= 0 && j >= 0 && i < DN && j < DN && F.g[i + j * DN] === 1;
  const wc = hexRGB(th.wall), fc = hexRGB(th.floor), mb = new MB(); mb.smooth = true;
  const nest = D.theme === 'nest' || k === 'nest';
  const web = [0.84, 0.84, 0.88], webD = [0.66, 0.66, 0.72], bone = [0.88, 0.84, 0.74];
  const T = (pts, r, c, s = 3) => HD.tube(mb, pts, r, c, s, 1, false);
  const glowy = { magma: [1, 0.42, 0.1], void: [0.62, 0.3, 1], crystal: [0.6, 0.45, 1], fungal: [0.35, 1, 0.85] }[k];
  const lights = [];
  // corner web: radial strands fanning between two walls meeting at (cx, cz)
  const cornerWeb = (cx, cz, ax, az, bx, bz, big) => {
    const top = y + H - 0.25, L = big ? 2.4 : 1.5, pts = [];
    for (let s = 0; s <= 6; s++) { const t = s / 6, dx = ax * (1 - t) + bx * t, dz = az * (1 - t) + bz * t, n = Math.hypot(dx, dz) || 1; pts.push([cx + dx / n * L * (0.75 + 0.25 * Math.sin(t * 3.14)), top - L * 0.85 * Math.sin(t * 3.14) - 0.2, cz + dz / n * L * (0.75 + 0.25 * Math.sin(t * 3.14))]); }
    for (const p of pts) T([[cx, top, cz], p], 0.008, web);
    for (let ring = 1; ring <= 4; ring++) { const rr = ring / 4.4; T(pts.map(p => [cx + (p[0] - cx) * rr, top + (p[1] - top) * rr, cz + (p[2] - cz) * rr]), 0.006, ring % 2 ? web : webD); }
  };
  const rubble = (x, z, nx, nz) => { mb.mat(th.wmat); for (let q = 0; q < 2 + ((rnd() * 3) | 0); q++) { const s = 0.1 + rnd() * 0.22, off = (rnd() - 0.5) * 2.4; mb.sphere(x + nx * (0.15 + rnd() * 0.3) + (nz ? off : 0), y + s * 0.4, z + nz * (0.15 + rnd() * 0.3) + (nx ? off : 0), s * 1.2, s * 0.8, s, 6, wc.map(v => v * (0.75 + rnd() * 0.3)), 0.25, rnd); } mb.mat(0); };
  const rich = !nest && typeof RICH !== 'undefined' && RICH[k];
  if (rich) { dunRich(mb, D, f, M, isF, k, lights); for (const t of M.torches) { t.i *= 0.7; t.r *= 0.9; } }
  if (!rich) for (let i = 0; i < DN; i++) for (let j = 0; j < DN; j++) {
    if (!isF(i, j)) continue;
    const x0 = dwx(D, i), z0 = dwz(D, j), cx = x0 + DCS / 2, cz = z0 + DCS / 2;
    const walls = [[!isF(i - 1, j), x0 + 0.02, cz, 1, 0], [!isF(i + 1, j), x0 + DCS - 0.02, cz, -1, 0], [!isF(i, j - 1), cx, z0 + 0.02, 0, 1], [!isF(i, j + 1), cx, z0 + DCS - 0.02, 0, -1]];
    for (const [w, wx, wz, nx, nz] of walls) {
      if (!w) continue;
      const along = (t) => [wx + (nz ? t : 0), wz + (nx ? t : 0)];
      if (rnd() < 0.45) rubble(wx, wz, nx, nz);
      const r = rnd();
      // wall-top hangings by theme
      if ((k === 'cavern' || k === 'nest' || k === 'fungal') && r < 0.5) { mb.mat(4); for (let q = 0; q < 2 + ((rnd() * 3) | 0); q++) { const [px, pz] = along((rnd() - 0.5) * 2.6), l = 0.4 + rnd() * 1.3; mb.cyl(px + nx * 0.15, y + H - l, pz + nz * 0.15, 0, 0.09 + l * 0.06, l, 6, wc.map(v => v * (0.8 + rnd() * 0.2))); } mb.mat(0); }
      if (k === 'frost' && r < 0.6) { mb.glow(0.15); for (let q = 0; q < 3 + ((rnd() * 4) | 0); q++) { const [px, pz] = along((rnd() - 0.5) * 2.7), l = 0.3 + rnd() * 1.4; mb.cyl(px + nx * 0.12, y + H - l, pz + nz * 0.12, 0, 0.05 + l * 0.05, l, 5, [0.72, 0.88, 1]); } mb.glow(0); }
      if ((k === 'grove' || k === 'sunken' || k === 'fungal') && r < 0.4) for (let q = 0; q < 3; q++) { const [px, pz] = along((rnd() - 0.5) * 2.4), l = 1 + rnd() * 2.2; T(HD.path([px + nx * 0.06, y + H, pz + nz * 0.06], [nx * 0.12, -1, nz * 0.12], l, 5, 0, [Math.sin(q) * 0.05, 0, Math.cos(q) * 0.05]), 0.03, k === 'sunken' ? [0.3, 0.45, 0.26] : [0.28, 0.42, 0.18], 4); mb.sphere(px + nx * 0.1, y + H - l, pz + nz * 0.1, 0.06, 0.06, 0.06, 5, [0.35, 0.55, 0.25]); }
      if ((k === 'crypt' || k === 'ossuary' || k === 'forge') && r < 0.12) { const [px, pz] = along((rnd() - 0.5) * 1.6); mb.mat(10); for (let q = 0; q < 10; q++) mb.sphere(px + nx * 0.12, y + H - 0.4 - q * 0.14, pz + nz * 0.12, 0.035, 0.06, 0.035, 5, [0.35, 0.33, 0.32]); mb.cyl(px + nx * 0.12, y + H - 1.95, pz + nz * 0.12, 0.08, 0.08, 0.05, 8, [0.35, 0.33, 0.32]); mb.mat(0); }
      if (k === 'tomb' && r < 0.5) { const [px, pz] = along(0); for (let q = 0; q < 5; q++) { const [gx, gz] = along(-1.2 + q * 0.6); mb.box(gx + nx * 0.02, y + 2.3 + (q % 2) * 0.12, gz + nz * 0.02, nz ? 0.22 : 0.02, 0.3, nx ? 0.22 : 0.02, q % 2 ? [0.85, 0.65, 0.2] : [0.25, 0.4, 0.6]); } mb.box(px + nx * 0.02, y + 2.05, pz + nz * 0.02, nz ? 3 : 0.02, 0.05, nx ? 3 : 0.02, [0.85, 0.65, 0.2]); }
      if (k === 'gilded' && r < 0.12) { const [px, pz] = along(0); mb.box(px + nx * 0.03, y + 1.4, pz + nz * 0.03, nz ? 0.9 : 0.03, 2.6, nx ? 0.9 : 0.03, [0.55, 0.08, 0.1]); mb.mat(10); mb.box(px + nx * 0.04, y + 3.95, pz + nz * 0.04, nz ? 1.1 : 0.05, 0.08, nx ? 1.1 : 0.05, [0.85, 0.66, 0.22]); mb.box(px + nx * 0.04, y + 2.6, pz + nz * 0.04, nz ? 0.35 : 0.04, 0.35, nx ? 0.35 : 0.04, [0.85, 0.66, 0.22]); mb.mat(0); }
      if (glowy && (k === 'magma' || k === 'void') && r < 0.35) { mb.glow(1.1); let [px, pz] = along((rnd() - 0.5) * 2), py = y + 0.3; for (let q = 0; q < 5; q++) { const nx2 = px + (nz ? (rnd() - 0.5) * 0.6 : 0), nz2 = pz + (nx ? (rnd() - 0.5) * 0.6 : 0), ny = py + 0.4 + rnd() * 0.5; T([[px + nx * 0.03, py, pz + nz * 0.03], [nx2 + nx * 0.03, ny, nz2 + nz * 0.03]], 0.03, glowy); px = nx2; pz = nz2; py = ny; } mb.glow(0); }
      if (k === 'crystal' && r < 0.25) { const [px, pz] = along((rnd() - 0.5) * 2), py = y + 1 + rnd() * 2.5; mb.glow(0.8); for (let q = 0; q < 4; q++) { mb.setM(M4.trs(px + nx * 0.05, py, pz + nz * 0.05, nz * (0.8 + rnd() * 0.6), rnd() * 6, -nx * (0.8 + rnd() * 0.6), 1, 1, 1)); mb.cyl(0, 0, 0, 0.09, 0, 0.4 + rnd() * 0.5, 5, glowy); } mb.setM(null); mb.glow(0); if (rnd() < 0.4) lights.push({ x: px + nx * 0.5, y: py, z: pz + nz * 0.5, r: 5, c: glowy, i: 0.6 }); }
      if (nest && r < 0) { const [px, pz] = along((rnd() - 0.5) * 2); envCocoon(mb, px + nx * 0.5, y + 1.5 + rnd() * 1.8, pz + nz * 0.5, 0.9 + rnd() * 0.7, rnd); }
    }
    // inner corners: cobwebs (and big ones in the nest)
    const corners = [[0, 2, x0 + 0.05, z0 + 0.05, 1, 0, 0, 1], [1, 2, x0 + DCS - 0.05, z0 + 0.05, -1, 0, 0, 1], [0, 3, x0 + 0.05, z0 + DCS - 0.05, 1, 0, 0, -1], [1, 3, x0 + DCS - 0.05, z0 + DCS - 0.05, -1, 0, 0, -1]];
    const webby = nest ? 1 : (k === 'crypt' || k === 'ossuary' || k === 'cavern' || k === 'sunken' || k === 'grove') ? 0.35 : k === 'tomb' || k === 'forge' ? 0.15 : 0;
    for (const [a, b, px, pz, ax, az, bx, bz] of corners) if (walls[a][0] && walls[b][0] && !nest && rnd() < webby) cornerWeb(px, pz, ax, az, bx, bz, nest);
    // corridors in the nest are strung across with silk
    if (nest && rnd() < 0.18) { if (walls[0][0] && walls[1][0]) { for (let q = 0; q < 6; q++) T([[x0 + 0.05, y + 2.2 + q * 0.38, cz + (rnd() - 0.5) * 2], [x0 + DCS - 0.05, y + 2.0 + rnd() * 2.4, cz + (rnd() - 0.5) * 2]], 0.008, web); } else if (walls[2][0] && walls[3][0]) { for (let q = 0; q < 6; q++) T([[cx + (rnd() - 0.5) * 2, y + 2.2 + q * 0.38, z0 + 0.05], [cx + (rnd() - 0.5) * 2, y + 2.0 + rnd() * 2.4, z0 + DCS - 0.05]], 0.008, web); } }
    // floor dressing
    const r = rnd(), fx = x0 + 0.4 + rnd() * (DCS - 0.8), fz = z0 + 0.4 + rnd() * (DCS - 0.8);
    if (r < 0.22) { mb.mat(th.fmat); for (let q = 0; q < 4; q++) mb.sphere(fx + (rnd() - 0.5) * 1.2, y + 0.03, fz + (rnd() - 0.5) * 1.2, 0.05 + rnd() * 0.07, 0.035, 0.05 + rnd() * 0.07, 5, fc.map(v => v * (0.7 + rnd() * 0.4))); mb.mat(0); }
    else if (r < 0.3 && (k === 'crypt' || k === 'tomb' || k === 'gilded' || k === 'ossuary' || k === 'forge')) { let px = fx, pz = fz, a = rnd() * 6.28; for (let q = 0; q < 4; q++) { const nx = px + Math.cos(a) * 0.5, nz = pz + Math.sin(a) * 0.5; T([[px, y + 0.006, pz], [nx, y + 0.006, nz]], 0.018, fc.map(v => v * 0.35)); px = nx; pz = nz; a += (rnd() - 0.5) * 1.2; } }
    else if (r < 0.36 && (k === 'sunken' || k === 'cavern' || k === 'fungal')) { mb.cyl(fx, y + 0.005, fz, 0.5 + rnd() * 0.7, 0.5, 0.015, 12, k === 'fungal' ? [0.1, 0.2, 0.2] : [0.12, 0.16, 0.18]); }
    else if (r < 0.42 && k === 'frost') { mb.mat(3); mb.cyl(fx, y + 0.005, fz, 0.6 + rnd() * 0.8, 0.6, 0.012, 14, fc.map((v, q) => v * 0.55 + [0.3, 0.36, 0.42][q])); mb.mat(0); }
    else if (r < 0.42 && k === 'tomb') { mb.sphere(fx, y - 0.1, fz, 0.9 + rnd() * 0.6, 0.22, 0.7 + rnd() * 0.5, 9, [0.85, 0.72, 0.5]); }
    else if (r < 0.42 && (k === 'grove' || k === 'sunken')) { mb.sphere(fx, y, fz, 0.6 + rnd() * 0.5, 0.04, 0.5 + rnd() * 0.4, 8, [0.28, 0.45, 0.2]); }
    else if (r < 0.46 && (k === 'crypt' || k === 'ossuary' || k === 'cavern')) { mb.sphere(fx, y + 0.08, fz, 0.1, 0.09, 0.12, 7, bone); for (let q = 0; q < 3; q++) { const a = rnd() * 6.28; T([[fx + Math.cos(a) * 0.12, y + 0.03, fz + Math.sin(a) * 0.12], [fx + Math.cos(a) * 0.55, y + 0.03, fz + Math.sin(a) * 0.55]], 0.025, bone, 4); } }
    else if (r < 0.4 && r > 0.36 && nest) { envEggs(mb, fx, y, fz, rnd); }
    else if (r < 0 && nest) { for (let q = 0; q < 8; q++) { const a = q / 8 * 6.28; T([[fx, y + 0.01, fz], [fx + Math.cos(a) * 1.1, y + 0.01, fz + Math.sin(a) * 1.1]], 0.008, web); } for (let ring = 1; ring < 4; ring++) { const pts = []; for (let q = 0; q <= 8; q++) { const a = q / 8 * 6.28; pts.push([fx + Math.cos(a) * ring * 0.3, y + 0.012, fz + Math.sin(a) * ring * 0.3]); } T(pts, 0.006, webD); } }
    else if (r < 0.53 && (k === 'crypt' || k === 'forge' || k === 'sunken' || k === 'cavern') && (walls[0][0] || walls[1][0] || walls[2][0] || walls[3][0])) { // barrels & crates against a wall
      const w = walls.find(q => q[0]), bx = w[1] + w[3] * 0.55, bz = w[2] + w[4] * 0.55; mb.mat(8);
      if (rnd() < 0.5) { for (let q = 0; q < 2; q++) { const ox = w[4] ? (q - 0.5) * 0.85 : 0, oz = w[3] ? (q - 0.5) * 0.85 : 0; mb.cyl(bx + ox, y, bz + oz, 0.34, 0.34, 0.85, 10, [0.5, 0.34, 0.2]); mb.mat(10); mb.cyl(bx + ox, y + 0.15, bz + oz, 0.355, 0.355, 0.05, 10, [0.3, 0.3, 0.3]); mb.cyl(bx + ox, y + 0.65, bz + oz, 0.355, 0.355, 0.05, 10, [0.3, 0.3, 0.3]); mb.mat(8); } }
      else { mb.bbox(bx, y, bz, 0.7, 0.6, 0.7, [0.55, 0.4, 0.24], 0.04); mb.bbox(bx + 0.15, y + 0.6, bz - 0.05, 0.5, 0.45, 0.5, [0.6, 0.44, 0.26], 0.04); }
      mb.mat(0); M.cols.push({ x: bx, z: bz, r: 0.6 }); addStatic(M.cols[M.cols.length - 1]);
    }
  }
  // hidden treasure cocoons in the nest
  for (const c of M.chests) if (c.hidden) { for (let q = 0; q < 14; q++) { const a = q / 14 * 6.28, b = a + 2.5; T([[c.x + Math.cos(a) * 0.6, y + 0.02, c.z + Math.sin(a) * 0.5], [c.x + Math.cos(b) * 0.3, y + 0.9, c.z + Math.sin(b) * 0.3]], 0.012, q % 2 ? web : webD); } mb.glow(0.9).sphere(c.x + 0.2, y + 0.7, c.z + 0.3, 0.05, 0.05, 0.05, 5, [1, 0.85, 0.35]).glow(0); }
  if (nest) for (const t of M.torches) { t.i *= 0.6; t.r *= 0.85; }
  if (nest) nestSilk(mb, D, f, M, isF, rnd, wc, fc, lights);
  M.torches.push(...lights);
  const count = mb.v.length / 8; return { count, tiles: mb.buildTiles(24) };
}
{
  const _bf = buildFloor;
  buildFloor = function (D, f) {
    const M = _bf.apply(this, arguments);
    try { if (typeof HD !== 'undefined') M.mesh2 = dunDetail(D, f, M); } catch (e) { console.warn('dungeon detail', e); }
    return M;
  };
  const _cf = clearFloor;
  clearFloor = function () { if (DUNM && DUNM.mesh2) { for (const t of DUNM.mesh2.tiles) freeMesh(t.mesh); DUNM.mesh2 = null; } return _cf.apply(this, arguments); };
}
