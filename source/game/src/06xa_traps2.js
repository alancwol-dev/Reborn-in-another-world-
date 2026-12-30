// ============================================================================
//  MORE DUNGEON TRAPS — twelve further kinds, so deep floors keep surprising:
//  sawblades, tar, snares, swinging axes, crushers, alarm bells, gargoyles,
//  rolling boulders, blast runes, lightning pylons, warp glyphs and fire wheels.
//  `at`: cor = corridors only, room = rooms only, any = either.
// ============================================================================
Object.assign(TRAP_KINDS, {
  saw: { name: 'Sawblade', icon: '🪚', from: 4, spot: 11, at: 'any', noRing: 1, tip: 'A spinning blade that runs back and forth along a groove. Heavy damage and bleeding.' },
  tar: { name: 'Tar pit', icon: '🛢️', from: 5, spot: 7, at: 'any', noRing: 1, tip: 'Sticky black tar that slows you to a crawl. Fire nearby sets you alight.' },
  snare: { name: 'Root snare', icon: '🪤', from: 7, disarm: true, spot: 4, at: 'any', tip: 'Jaws that hold you in place and draw every monster nearby.' },
  pend: { name: 'Swinging axe', icon: '🪓', from: 6, spot: 12, at: 'cor', noRing: 1, tip: 'A great axe swinging across the corridor. Run through behind the swing.' },
  crush: { name: 'Crusher', icon: '🧱', from: 9, spot: 9, at: 'cor', tip: 'A block that slams down from the ceiling. Dust falls just before it drops.' },
  alarm: { name: 'Alarm bell', icon: '🔔', from: 10, disarm: true, spot: 4.5, at: 'room', tip: 'Wakes the whole area, and two ambushers join the fight.' },
  garg: { name: 'Gargoyle', icon: '🗿', from: 12, spot: 13, at: 'room', noRing: 1, tip: 'A stone head that spits fire at anyone in front of it. Its eyes light up first.' },
  boulder: { name: 'Boulder trap', icon: '🪨', from: 14, disarm: true, spot: 4, at: 'cor', tip: 'A pressure plate that sends a boulder rolling down the corridor. Run or dodge.' },
  blast: { name: 'Blast rune', icon: '💥', from: 15, disarm: true, spot: 5, at: 'room', tip: 'A burning rune with a short fuse. The explosion hurts monsters too.' },
  tesla: { name: 'Lightning pylons', icon: '⚡', from: 18, spot: 10, at: 'cor', noRing: 1, tip: 'Two pylons that arc across the corridor on a cycle. They crackle before they fire.' },
  warp: { name: 'Warp glyph', icon: '🌀', from: 20, disarm: true, spot: 3.6, at: 'any', tip: 'Throws you into a random room on the floor.' },
  wheel: { name: 'Fire wheel', icon: '🎡', from: 22, spot: 14, at: 'room', noRing: 1, tip: 'A pillar with two arms of flame that sweep round the room. Move with it.' },
});
Object.assign(TRAP_THEME, {
  crypt: { spike: 1.5, gas: 1.2, pend: 2, snare: 1.5, alarm: 1.5 }, tomb: { spike: 2, dart: 2, crush: 2, boulder: 2, garg: 1.5 }, frost: { frost: 3, pend: 1.3, crush: 1.3 }, sunken: { gas: 2, tar: 1.5, garg: 1.4 },
  grove: { gas: 1.5, dart: 1.3, snare: 2.5, tar: 1.5 }, cavern: { boulder: 2.5, pit: 1.4, crush: 1.6, tar: 1.4 }, nest: { snare: 2.5, gas: 2, tar: 1.4, dart: 1.4 }, magma: { flame: 3, wheel: 2.5, blast: 2, garg: 2 },
  crystal: { tesla: 2.5, warp: 2, blast: 1.4 }, ossuary: { spike: 2, alarm: 2, pend: 1.6 }, gilded: { pend: 1.8, saw: 1.8, dart: 1.6, alarm: 2 }, fungal: { gas: 3, snare: 1.6, tar: 1.6 }, forge: { saw: 3, crush: 2.5, flame: 2, tesla: 2 }, void: { warp: 3, tesla: 2, blast: 2, wheel: 1.6 },
});
// where a trap of each kind can sit; returns false when the cell doesn't suit it
function trapPlace(T, c, X) {
  const { isF, inRoom, rnd } = X, k = T.k, i = c.i, j = c.j;
  const run = (di, dj, m) => { let n = 0; while (n < m && isF(i + di * (n + 1), j + dj * (n + 1))) n++; return n; };
  if (k === 'pend' || k === 'tesla' || k === 'boulder' || k === 'crush') {
    const runZ = isF(i, j - 1) && isF(i, j + 1), runX = isF(i - 1, j) && isF(i + 1, j); if (runZ && runX && k !== 'crush') { const wx = run(-1, 0, 4) + run(1, 0, 4), wz = run(0, -1, 4) + run(0, 1, 4); if (Math.min(wx, wz) > 2 || wx === wz) return false; T.ax = wx < wz ? 'x' : 'z'; } else T.ax = runZ ? 'x' : 'z';   // axis that crosses the corridor
    const [di, dj] = T.ax === 'x' ? [1, 0] : [0, 1], lo = run(-di, -dj, 3), hi = run(di, dj, 3); if (lo + hi > 2) return false;
    const mid = (hi - lo) / 2; T.i += di * mid; T.j += dj * mid; T.w = (lo + hi + 1) * DCS;                                         // centred across the passage
    if (k === 'boulder') { const [ui, uj] = [dj, di], a = run(ui, uj, 7), b = run(-ui, -uj, 7); if (a + b < 6) return false; const s = a >= b ? 1 : -1; T.from = Math.max(a, b) * s; T.to = -Math.min(Math.max(a, b), Math.min(a, b)) * s; if (T.to === 0) T.to = 0; }
    if (k === 'crush') T.clear = 1.9;
  }
  if (k === 'saw') { const hx = Math.min(run(-1, 0, 2), run(1, 0, 2)), hz = Math.min(run(0, -1, 2), run(0, 1, 2)); if (Math.max(hx, hz) < 1) return false; T.ax = hx > hz || (hx === hz && rnd() < 0.5) ? 'x' : 'z'; T.amp = Math.max(hx, hz) * DCS + 0.4; T.clear = Math.max(hx, hz) * DCS * 0.7 + 1; }
  if (k === 'garg') { const W = [[1, 0, i - 1, j], [-1, 0, i + 1, j], [0, 1, i, j - 1], [0, -1, i, j + 1]].filter(w => !isF(w[2], w[3])); if (!W.length) return false; const w = W[(rnd() * W.length) | 0]; T.nx = w[0]; T.nz = w[1]; T.i -= w[0] * 0.5; T.j -= w[1] * 0.5; T.clear = 1.7; }
  if (k === 'wheel') { const r = inRoom(i, j); if (!r || r.w < 5 || r.h < 5 || i < r.x + 1 || j < r.z + 1 || i > r.x + r.w - 2 || j > r.z + r.h - 2) return false; T.clear = 4; T.len = 3.4; T.dir = rnd() < 0.5 ? 1 : -1; }
  if (k === 'tar') T.clear = 2.1;
  return true;
}
// ---------------- meshes ----------------
let TRAPM2 = null;
function trapMeshes2() {
  if (TRAPM2) return TRAPM2;
  const mk = (fn, sm) => { const mb = new MB(); mb.smooth = !!sm; fn(mb); mb.setM(null); return mb.build(); }, IR = [0.3, 0.28, 0.28], ST = [0.66, 0.66, 0.68], RUST = [0.42, 0.2, 0.1], M = {}, T = (mb, p, r, c, s = 5) => HD.tube(mb, p, r, c, s, 1, true);
  M.saw = mk(mb => { mb.mat(10); mb.setM(M4.trs(0, 0, 0, 0, 0, Math.PI / 2, 1, 1, 1)); mb.cyl(0, -0.03, 0, 0.72, 0.72, 0.06, 26, ST); mb.cyl(0, -0.07, 0, 0.2, 0.2, 0.14, 12, RUST); for (let q = 0; q < 18; q++) { const a = q / 18 * 6.283, b = a + 0.22, e = a + 0.36; mb.tri([Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7], [Math.cos(b) * 0.92, 0, Math.sin(b) * 0.92], [Math.cos(e) * 0.7, 0, Math.sin(e) * 0.7], ST); } mb.mat(0); for (let q = 0; q < 7; q++) mb.sphere(Math.cos(q * 2.4) * 0.6, 0.035, Math.sin(q * 2.4) * 0.6, 0.08, 0.01, 0.05, 5, [0.35, 0.02, 0.02]); });
  M.groove = mk(mb => { mb.mat(0).box(0, 0.008, 0, 0.16, 0.012, 1, [0.015, 0.013, 0.013]); mb.mat(10); for (const g of [-1, 1]) mb.box(g * 0.13, 0.008, 0, 0.07, 0.03, 1, IR); });
  M.axe = mk(mb => { mb.mat(10); T(mb, [[0, 0, 0], [0, -3.1, 0]], 0.055, IR, 6); mb.sphere(0, 0, 0, 0.16, 0.16, 0.16, 8, RUST); mb.box(0, -3.25, 0, 0.18, 0.35, 0.14, IR); for (const g of [-1, 1]) { const P = [[0.08, -2.95], [0.5, -2.75], [0.78, -2.72], [0.86, -3.15], [0.78, -3.58], [0.5, -3.52], [0.08, -3.3]]; for (let q = 1; q < P.length - 1; q++) for (const z of [-0.035, 0.035]) mb.tri([g * P[0][0], P[0][1], z], [g * P[q][0], P[q][1], q === 3 || q === 2 ? 0 : z], [g * P[q + 1][0], P[q + 1][1], q + 1 === 3 || q === 3 ? 0 : z], q > 1 && q < 5 ? ST : IR); } });
  M.beam = mk(mb => { mb.mat(8).box(0, -0.12, 0, 1, 0.26, 0.3, [0.32, 0.2, 0.12]); });
  M.crush = mk(mb => { mb.mat(9).bbox(0, 0.3, 0, 2.5, 1.3, 2.5, [0.42, 0.39, 0.37], 0.08); mb.mat(10); mb.box(0, 0.22, 0, 2.62, 0.16, 2.62, IR); mb.box(0, 1.45, 0, 2.62, 0.16, 2.62, IR); for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) mb.cyl(-1 + a * 0.5, 0.24, -1 + b * 0.5, 0.11, 0, -0.26, 5, ST); T(mb, [[0, 1.6, 0], [0, 5.5, 0]], 0.13, IR, 8); });
  M.crushPad = mk(mb => { mb.mat(9).box(0, 0.004, 0, 2.6, 0.012, 2.6, [0.2, 0.17, 0.16]); mb.mat(0); for (let q = 0; q < 9; q++) mb.sphere(Math.cos(q * 2.1) * 0.8, 0.018, Math.sin(q * 3.3) * 0.8, 0.22, 0.006, 0.14, 6, [0.26, 0.03, 0.025]); });
  M.boulder = mk(mb => { mb.mat(4).sphere(0, 0, 0, 1.15, 1.12, 1.15, 14, [0.46, 0.42, 0.38], 0.12, mulberry(5)); }, true);
  M.plate = mk(mb => { mb.mat(9).box(0, 0.005, 0, 1.7, 0.03, 1.7, [0.36, 0.33, 0.3]); mb.box(0, 0.03, 0, 1.3, 0.025, 1.3, [0.46, 0.42, 0.38]); mb.mat(0).box(0, 0.056, 0, 0.5, 0.004, 0.09, [0.12, 0.1, 0.1]); mb.box(0, 0.056, 0, 0.09, 0.004, 0.5, [0.12, 0.1, 0.1]); });
  M.pylon = mk(mb => { mb.mat(9); mb.cyl(0, 0, 0, 0.36, 0.28, 0.4, 10, [0.34, 0.32, 0.34]); mb.mat(10); mb.cyl(0, 0.4, 0, 0.12, 0.09, 1.6, 8, [0.5, 0.33, 0.18]); for (let q = 0; q < 5; q++) mb.cyl(0, 0.6 + q * 0.27, 0, 0.22 - q * 0.02, 0.22 - q * 0.02, 0.07, 10, [0.62, 0.4, 0.2]); mb.glow(0.9).sphere(0, 2.1, 0, 0.2, 0.2, 0.2, 10, [0.5, 0.75, 1]).glow(0); }, true);
  M.arcs = [1, 2, 3, 4].map(sd => mk(mb => { const r = mulberry(sd * 77); mb.glow(1); for (let w = 0; w < 3; w++) { const p = []; for (let q = 0; q <= 10; q++) { const e = q % 10 ? 1 : 0; p.push([q / 10 - 0.5, (r() - 0.5) * 0.5 * e, (r() - 0.5) * 0.5 * e]); } for (let q = 0; q < 10; q++) segm(mb, p[q], p[q + 1], w ? 0.018 : 0.04, w ? 0.018 : 0.04, w ? [0.45, 0.65, 1] : [0.85, 0.93, 1], 4, false); } }));
  M.snare = mk(mb => { mb.mat(10); mb.cyl(0, 0.005, 0, 0.22, 0.2, 0.05, 10, RUST); for (const g of [-1, 1]) { const p = []; for (let q = 0; q <= 10; q++) { const a = q / 10 * Math.PI; p.push([Math.cos(a) * 0.66, 0.05, g * Math.sin(a) * 0.62]); } T(mb, p, 0.035, IR, 5); for (let q = 1; q < 10; q++) mb.cyl(p[q][0], 0.05, p[q][2], 0.04, 0, 0.2, 4, ST); } });
  M.snareUp = mk(mb => { mb.mat(10); for (const g of [-1, 1]) { const p = []; for (let q = 0; q <= 10; q++) { const a = q / 10 * Math.PI; p.push([Math.cos(a) * 0.55, 0.05 + Math.sin(a) * 0.62, g * (0.32 - Math.sin(a) * 0.18)]); } T(mb, p, 0.035, IR, 5); for (let q = 1; q < 10; q++) segm(mb, p[q], [p[q][0], p[q][1], p[q][2] - g * 0.18], 0.035, 0, ST, 4, false); } });
  M.bell = mk(mb => { mb.mat(10); mb.cyl(0, 0, 0, 0.3, 0.12, 0.1, 10, IR); T(mb, [[0, 0, 0], [0, 1.9, 0], [0.05, 2.15, 0], [0.5, 2.2, 0]], 0.045, IR, 6); const Y = [2.08, 2.02, 1.85, 1.6, 1.5], Q = [0.06, 0.16, 0.2, 0.28, 0.35]; for (let k = 0; k < 4; k++) for (let q = 0; q < 14; q++) { const a = q / 14 * 6.283, b = (q + 1) / 14 * 6.283; mb.quad([0.5 + Math.cos(a) * Q[k], Y[k], Math.sin(a) * Q[k]], [0.5 + Math.cos(b) * Q[k], Y[k], Math.sin(b) * Q[k]], [0.5 + Math.cos(b) * Q[k + 1], Y[k + 1], Math.sin(b) * Q[k + 1]], [0.5 + Math.cos(a) * Q[k + 1], Y[k + 1], Math.sin(a) * Q[k + 1]], [0.85, 0.6, 0.2]); } mb.sphere(0.5, 1.5, 0, 0.07, 0.1, 0.07, 7, IR); }, true);
  const rune = (mb, c, n, st, R2) => { mb.glow(0.7); const ln = (a, b, w) => segm(mb, [a[0], 0.02, a[1]], [b[0], 0.02, b[1]], w, w, c, 4, false), p = (a, r) => [Math.cos(a) * r, Math.sin(a) * r]; for (const r of [R2, R2 * 0.8]) for (let q = 0; q < 22; q++) ln(p(q / 22 * 6.283, r), p((q + 1) / 22 * 6.283, r), 0.025); for (let q = 0; q < n; q++) ln(p(q / n * 6.283, R2 * 0.8), p((q + st) / n * 6.283, R2 * 0.8), 0.022); };
  M.blast = mk(mb => { rune(mb, [1, 0.35, 0.08], 3, 1, 1.05); rune(mb, [1, 0.6, 0.15], 6, 1, 0.45); }); M.warp = mk(mb => rune(mb, [0.55, 0.35, 1], 7, 3, 1.05));
  M.garg = mk(mb => { const c = [0.42, 0.4, 0.4], d = [0.3, 0.28, 0.29]; mb.mat(9); mb.box(0, 1.15, 0.06, 1.15, 1.3, 0.14, d); mb.mat(4); mb.sphere(0, 1.85, 0.28, 0.42, 0.4, 0.36, 12, c); mb.sphere(0, 1.7, 0.56, 0.26, 0.2, 0.24, 10, c); mb.sphere(0, 1.45, 0.5, 0.22, 0.1, 0.2, 9, c); mb.mat(0).sphere(0, 1.56, 0.66, 0.16, 0.08, 0.12, 8, [0.02, 0.01, 0.01]); mb.mat(4); for (const g of [-1, 1]) { T(mb, [[g * 0.28, 2.1, 0.25], [g * 0.52, 2.35, 0.15], [g * 0.48, 2.68, 0.2]], [0.1, 0.07, 0.015], d, 6); mb.sphere(g * 0.2, 2.02, 0.52, 0.17, 0.06, 0.1, 7, d); mb.sphere(g * 0.42, 1.8, 0.2, 0.09, 0.2, 0.14, 6, c); mb.mat(0); mb.cyl(g * 0.09, 1.6, 0.76, 0.03, 0, -0.13, 4, [0.85, 0.8, 0.68]); mb.mat(4); } }, true);
  M.gargEye = mk(mb => { mb.glow(1); for (const g of [-1, 1]) mb.sphere(g * 0.17, 1.92, 0.6, 0.07, 0.05, 0.05, 7, [1, 0.4, 0.08]); mb.sphere(0, 1.56, 0.62, 0.13, 0.07, 0.1, 7, [1, 0.45, 0.1]); });
  M.wheel = mk(mb => { mb.mat(9); mb.cyl(0, 0, 0, 0.62, 0.5, 0.35, 12, [0.36, 0.33, 0.32]); mb.cyl(0, 0.35, 0, 0.38, 0.3, 0.6, 12, [0.42, 0.39, 0.37]); mb.mat(10); mb.cyl(0, 0.92, 0, 0.45, 0.45, 0.12, 14, IR); mb.glow(0.95).sphere(0, 1.15, 0, 0.26, 0.22, 0.26, 10, [1, 0.5, 0.12]).glow(0); }, true);
  M.fireArm = mk(mb => { mb.mat(10); T(mb, [[0.4, 0.98, 0], [3.4, 0.98, 0]], 0.05, IR, 6); mb.glow(1); for (let q = 0; q < 9; q++) { const x = 0.7 + q * 0.34; mb.sphere(x, 1.06, 0, 0.16, 0.2, 0.15, 7, [1, 0.42, 0.06]); mb.sphere(x, 1.1, 0, 0.08, 0.15, 0.08, 6, [1, 0.88, 0.45]); } mb.glow(0); });
  M.tar = mk(mb => { mb.mat(18, 0.05); const c = [0.05, 0.042, 0.05], n = 24, p = a => 1.9 * (0.86 + 0.1 * Math.sin(a * 2) + 0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5)); for (let q = 0; q < n; q++) { const a = q / n * 6.283, b = (q + 1) / n * 6.283; mb.tri([0, 0.035, 0], [Math.cos(b) * p(b), 0.012, Math.sin(b) * p(b)], [Math.cos(a) * p(a), 0.012, Math.sin(a) * p(a)], c); } mb.mat(0); for (let q = 0; q < 6; q++) { const a = q * 1.9, d = 0.4 + (q % 3) * 0.4; mb.sphere(Math.cos(a) * d, 0.03, Math.sin(a) * d, 0.1 + (q % 2) * 0.06, 0.05, 0.1 + (q % 2) * 0.06, 7, [0.07, 0.06, 0.075]); } });
  return (TRAPM2 = M);
}
// ---------------- behaviour ----------------
const cyc = (t, per) => ((R.time + t.ph) % per + per) % per;
function trapHitCircle(t, x, z, r, frac, eff, knock) {
  t.hc = t.hc || new Map(); const now = R.time; let any = false;
  const go = e => { if (now - (t.hc.get(e) ?? -9) < 0.8) return; if (trapHurt(t, e, frac, eff)) { t.hc.set(e, now); any = true; if (knock) { const a = Math.atan2(e.x - x, e.z - z); if (e === P) { P.kx = Math.sin(a) * knock; P.kz = Math.cos(a) * knock; } else { e.kx = Math.sin(a) * knock; e.kz = Math.cos(a) * knock; } } } };
  if (P.hp > 0 && dist2(P.x, P.z, x, z) < (r + 0.3) ** 2) go(P);
  if (!NET.isGuest()) for (const e of G.ents) if (e.dun && !e.dead && !e.boss && e.team === 'enemy' && dist2(e.x, e.z, x, z) < (r + 0.3) ** 2) go(e);
  return any;
}
const sfxAt = (n, v, t) => AUDIO.sfx(n, v, { x: t.x, y: DUN_Y, z: t.z });
const sawPos = t => { const s = Math.sin((R.time + t.ph) * 1.5) * t.amp; return t.ax === 'x' ? [t.x + s, t.z] : [t.x, t.z + s]; };
const pendAng = t => Math.sin((R.time + t.ph) * 2.1) * 1.05;
const crushY = t => { const c = cyc(t, 4.6); return c < 2.9 ? 2.9 : c < 3.05 ? 2.9 * (1 - (c - 2.9) / 0.15) : c < 3.7 ? 0 : 2.9 * (c - 3.7) / 0.9; };
function traps2Tick(dt) {
  for (const t of DUNM.traps) {
    if (t.disarmed || !TRAP_KINDS[t.k].at) continue; const d2 = dist2(P.x, P.z, t.x, t.z); if (d2 > 45 * 45) continue; const near = d2 < 14 * 14;
    if (t.k === 'saw') { const [x, z] = sawPos(t); if (near && Math.random() < dt * 25) emit(x, DUN_Y + 0.06, z, 1, [1, 0.75, 0.3], { speed: 2.4, up: 2.2, life: 0.3, size: 0.07 }); if (trapHitCircle(t, x, z, 0.75, 0.08, { bleed: 5 }, 5)) sfxAt('hit', 0.9, t); }
    else if (t.k === 'pend') { const a = pendAng(t), s = Math.sin(a) * 3.2, x = t.ax === 'x' ? t.x + s : t.x, z = t.ax === 'z' ? t.z + s : t.z; if (near && Math.abs(a) < 0.12 && !t.wh) { t.wh = 1; sfxAt('swing', 0.7, t); } if (Math.abs(a) > 0.5) t.wh = 0; if (Math.abs(a) < 0.85 && trapHitCircle(t, x, z, 0.7, 0.1, { bleed: 5 }, 9)) sfxAt('hit', 1, t); }
    else if (t.k === 'crush') { const c = cyc(t, 4.6); if (near && c > 1.9 && c < 2.9 && Math.random() < dt * 30) emit(t.x + (Math.random() - 0.5) * 2.4, DUN_Y + 3, t.z + (Math.random() - 0.5) * 2.4, 1, [0.6, 0.55, 0.5], { speed: 0.2, up: -0.5, grav: 5, life: 0.8, size: 0.09 }); if (c > 3 && c < 3.2) { if (!t.sl) { t.sl = 1; if (near) { sfxAt('thud', 1, t); UI.shakeT = Math.max(UI.shakeT || 0, d2 < 50 ? 0.25 : 0); emit(t.x, DUN_Y + 0.15, t.z, 24, [0.55, 0.5, 0.45], { speed: 5, up: 1, life: 0.6, size: 0.24 }); } } for (const e of trapVictims(t, 1.45)) { t.hc = t.hc || new Map(); if (R.time - (t.hc.get(e) ?? -9) > 1.5 && trapHurt(t, e, 0.17, { slow: 2 })) t.hc.set(e, R.time); } } else t.sl = 0; }
    else if (t.k === 'tesla') { const c = cyc(t, 3.8), on = c > 2.8; if (near && c > 2 && !on && Math.random() < dt * 24) emit(t.x + (t.ax === 'x' ? (Math.random() < 0.5 ? -1 : 1) * (t.w / 2 - 0.4) : 0), DUN_Y + 2.1, t.z + (t.ax === 'z' ? (Math.random() < 0.5 ? -1 : 1) * (t.w / 2 - 0.4) : 0), 1, [0.6, 0.8, 1], { speed: 2, up: 1, life: 0.25, size: 0.1 }); if (on) { if (!t.zp) { t.zp = 1; if (near) AUDIO.cast('wind', { x: t.x, y: DUN_Y, z: t.z }, 0.7); } const hit = e => (t.ax === 'x' ? Math.abs(e.z - t.z) : Math.abs(e.x - t.x)) < 0.75 && (t.ax === 'x' ? Math.abs(e.x - t.x) : Math.abs(e.z - t.z)) < t.w / 2; t.hc = t.hc || new Map(); for (const e of [P, ...(NET.isGuest() ? [] : G.ents.filter(e => e.dun && !e.dead && !e.boss && e.team === 'enemy'))]) if (hit(e) && R.time - (t.hc.get(e) ?? -9) > 1 && trapHurt(t, e, 0.1, { slow: 1.5 })) t.hc.set(e, R.time); } else t.zp = 0; }
    else if (t.k === 'tar') { if (d2 < 1.75 * 1.75 && P.invuln <= 0) { P.status = P.status || {}; P.status.slow = Math.max(P.status.slow || 0, 0.5); if (Math.random() < dt * 5) emit(P.x, DUN_Y + 0.1, P.z, 1, [0.08, 0.07, 0.08], { speed: 0.6, up: 1, life: 0.6, size: 0.18 }); const hot = P.status.burn > 0 || DUNM.traps.some(q => (q.k === 'flame' || q.k === 'blast' && !q.armed || q.k === 'wheel') && dist2(q.x, q.z, t.x, t.z) < 16); if (hot && !(t.fire > R.time)) { t.fire = R.time + 3; applyStatus(P, { burn: 3 }, pStats().maxHp * 0.03, trapSrc(t)); emit(t.x, DUN_Y + 0.3, t.z, 40, [1, 0.5, 0.1], { speed: 3, up: 4, life: 0.8, size: 0.3 }); } } if (!NET.isGuest()) for (const e of G.ents) if (e.dun && !e.dead && !e.boss && e.team === 'enemy' && dist2(e.x, e.z, t.x, t.z) < 3) e.status.slow = Math.max(e.status.slow || 0, 0.4); }
    else if (t.k === 'garg') { t.gc = (t.gc ?? 2) - dt; const dx = P.x - t.x, dz = P.z - t.z, front = dx * t.nx + dz * t.nz; if (d2 > 15 * 15 || front < 0.8 || front < Math.sqrt(d2) * 0.35) { t.gc = Math.max(t.gc, 0.9); continue; } if (t.gc <= 0) { t.gc = 3.6; const a = Math.atan2(dx, dz), st = pStats(), dmg = st.maxHp * 0.07 * trapMult() * (60 + st.def) / 60; AUDIO.cast('fire', { x: t.x, y: DUN_Y, z: t.z }, 0.8); fireProj(trapSrc(t), t.x + t.nx * 0.9, DUN_Y + 1.2, t.z + t.nz * 0.9, a, { speed: 11, dmg, size: 0.42, element: 'fire', range: 17, eff: { burn: 2 } }); } }
    else if (t.k === 'wheel') { const a = (R.time * 0.95 + t.ph) * t.dir; for (const s of [0, Math.PI]) { const cx = Math.cos(a + s), cz = -Math.sin(a + s); if (near && Math.random() < dt * 22) { const l = 0.7 + Math.random() * 2.7; emit(t.x + cx * l, DUN_Y + 1.1, t.z + cz * l, 1, [1, 0.5 + Math.random() * 0.3, 0.12], { up: 1.6, speed: 0.4, life: 0.5, size: 0.2, grav: -1 }); } for (let l = 0.9; l < 3.5; l += 0.65) if (trapHitCircle(t, t.x + cx * l, t.z + cz * l, 0.28, 0.07, { burn: 3 }, 0)) break; } }
    else if (t.k === 'boulder') { if (t.armed) { if (onPlate(P, t, 0.95) && P.invuln <= 0) trapFire(t); } else { t.tt += dt; if (t.roll) { const L = Math.abs(t.to - t.from) * DCS, s = Math.sign(t.to - t.from), v = Math.max(0, t.tt - 0.7) * 9, u = t.from * DCS + s * v; if (v > L) { t.roll = 0; const [x, z] = bouldPos(t, t.to * DCS); emit(x, DUN_Y + 0.8, z, 40, [0.5, 0.46, 0.42], { speed: 5, up: 4, life: 0.8, size: 0.3 }); sfxAt('thud', 1, t); } else { t.u = u; const [x, z] = bouldPos(t, u); if (v > 0) { if (Math.random() < dt * 20) emit(x, DUN_Y + 0.1, z, 1, [0.5, 0.46, 0.42], { speed: 1.5, up: 1, life: 0.6, size: 0.2 }); if (trapHitCircle(t, x, z, 1.15, 0.16, { slow: 1.5 }, 10)) { UI.shakeT = 0.3; sfxAt('hit', 1, t); } } } } if (t.tt > 14) t.armed = true; } }
    else if (t.k === 'blast') { if (t.armed) { if (trapVictims(t, 1, true).length) trapFire(t); } else { const p0 = t.tt; t.tt += dt; if (p0 < 1.25 && Math.random() < dt * 40) emit(t.x, DUN_Y + 0.1, t.z, 1, [1, 0.45, 0.1], { spread: 1, up: 3, speed: 0.6, life: 0.4, size: 0.14 }); if (p0 < 1.25 && t.tt >= 1.25) { AUDIO.cast('fire', { x: t.x, y: DUN_Y, z: t.z }, 1.1); sfxAt('thud', 1, t); UI.shakeT = Math.max(UI.shakeT || 0, d2 < 100 ? 0.4 : 0); emit(t.x, DUN_Y + 0.5, t.z, 80, [1, 0.5, 0.12], { speed: 9, up: 5, life: 0.8, size: 0.34 }); for (const e of trapVictims(t, 3.2, true)) trapHurt(t, e, 0.16, { burn: 3 }); } if (t.tt > 16) t.armed = true; } }
    else if (t.k === 'snare') { if (t.armed) { if (dist2(P.x, P.z, t.x, t.z) < 0.7 && P.invuln <= 0) trapFire(t); } else { t.tt += dt; if (t.held > 0) { t.held -= dt; P.x = t.x; P.z = t.z; P.dash = null; if (Math.random() < dt * 8) emit(P.x, DUN_Y + 0.3, P.z, 1, [0.6, 0.1, 0.1], { speed: 1, up: 1, life: 0.4, size: 0.08 }); if (P.hp <= 0) t.held = 0; } if (t.tt > 20) t.armed = true; } }
    else if ((t.k === 'alarm' || t.k === 'warp') && t.armed && dist2(P.x, P.z, t.x, t.z) < 1 && P.invuln <= 0) trapFire(t);
    else if ((t.k === 'alarm' || t.k === 'warp') && !t.armed) { t.tt += dt; if (t.tt > (t.k === 'warp' ? 25 : 60)) t.armed = true; }
  }
}
const bouldPos = (t, u) => t.ax === 'x' ? [t.x, t.z + u] : [t.x + u, t.z];
{
  const _tf = trapFire;
  trapFire = function (t) {
    if (!TRAP_KINDS[t.k].at) return _tf.apply(this, arguments);
    t.armed = false; t.tt = 0; trapSpot(t, true); sfxAt('click', 0.9, t);
    if (t.k === 'boulder') { t.roll = 1; t.u = t.from * DCS; UI.float(P.x, P.y + 2.6, P.z, '🪨 Something is rolling…', '#ffb36a'); AUDIO.sfx('roar', 0.35); }
    if (t.k === 'snare') { t.held = trapMode() === 'mild' ? 0.8 : 1.7; trapHurt(t, P, 0.04, { bleed: 3 }); if (!NET.isGuest()) for (const e of G.ents) if (e.dun && !e.dead && !e.boss && e.team === 'enemy' && dist2(e.x, e.z, t.x, t.z) < 324) e.target = e.target || P; UI.float(P.x, P.y + 2.6, P.z, '🪤 Snared!', '#ff9a6a'); }
    if (t.k === 'alarm') { for (let q = 0; q < 4; q++) G.pending.push({ t: q * 0.35, fn: () => AUDIO.sfx('ach', 0.5) }); UI.toast('🔔 The alarm bell tolls — ambush!', '#ff9a6a'); if (!NET.isGuest() && G.dun) { for (const e of G.ents) if (e.dun && !e.dead && !e.boss && e.team === 'enemy' && dist2(e.x, e.z, t.x, t.z) < 625) e.target = P; const D = G.dun.D, f = G.dun.floor, kd = DUNM.F.kinds; if (trapMode() !== 'mild' && kd.length) for (let q = 0; q < 2; q++) { const [ty, el] = kd[(Math.random() * kd.length) | 0], a = Math.random() * 6.28; let x = t.x + Math.cos(a) * 3, z = t.z + Math.sin(a) * 3; const gi = Math.floor((x - D.ox) / DCS), gj = Math.floor((z - D.oz) / DCS); if (!DUNM.F.g[gi + gj * DN]) { x = t.x; z = t.z + 0.5; } const m = spawnMonster(ty, x, z, dunLv(D, f), MONSTERS[ty].noElement ? null : el, 'enemy', { elite: false }); m.dun = true; m.homeX = x; m.homeZ = z; m.target = P; emit(x, DUN_Y + 1, z, 30, [0.5, 0.3, 0.7], { speed: 3, up: 3, life: 0.7 }); } } }
    if (t.k === 'warp') { const F = DUNM.F, D = G.dun.D, rs = F.rooms.filter(r => !r.arena && (Math.abs(dwx(D, r.cx) - t.x) + Math.abs(dwz(D, r.cz) - t.z)) > 15); if (!rs.length) return; const r = rs[(Math.random() * rs.length) | 0]; emit(P.x, P.y + 1, P.z, 50, [0.6, 0.4, 1], { speed: 4, up: 4, life: 0.9 }); let x = dwx(D, r.cx) + 0.5, z = dwz(D, r.cz) + 0.5; for (let q = 0; q < 20 && DUNM.cols.some(c => dist2(c.x, c.z, x, z) < ((c.r || 1) + 0.7) ** 2); q++) { x = dwx(D, r.x + 1) + Math.random() * (r.w - 2) * DCS; z = dwz(D, r.z + 1) + Math.random() * (r.h - 2) * DCS; } P.x = x; P.z = z; P.invuln = Math.max(P.invuln || 0, 0.8); placePetsNearPlayer(); emit(P.x, P.y + 1, P.z, 50, [0.6, 0.4, 1], { speed: 4, up: 4, life: 0.9 }); AUDIO.cast('dark', null, 0.9); UI.toast('🌀 Warped to another part of the floor', '#c8b8ff'); }
  };
  const _tt = trapsTick;
  trapsTick = function (dt) { _tt.apply(this, arguments); if (DUNM && DUNM.traps) try { traps2Tick(dt); } catch (e) { if (!TRAPM2 || !TRAPM2.err) { console.error('traps2', e); if (TRAPM2) TRAPM2.err = 1; } } };
  const _bf = buildFloor;
  buildFloor = function () { const M = _bf.apply(this, arguments); for (const t of M.traps || []) if (t.k === 'wheel' || t.k === 'alarm') { const c = { x: t.x, z: t.z, r: t.k === 'wheel' ? 0.6 : 0.25 }; M.cols.push(c); addStatic(c); } else if (t.k === 'tesla') for (const g of [-1, 1]) { const o = g * (t.w / 2 - 0.4), c = { x: t.x + (t.ax === 'x' ? o : 0), z: t.z + (t.ax === 'z' ? o : 0), r: 0.35 }; M.cols.push(c); addStatic(c); } for (const t of M.traps || []) if (t.k === 'garg') M.torches.push({ x: t.x + t.nx, y: DUN_Y + 1.7, z: t.z + t.nz, r: 4, c: [1, 0.45, 0.12], i: 0.6 }); else if (t.k === 'wheel') M.torches.push({ x: t.x, y: DUN_Y + 1.6, z: t.z, r: 8, c: [1, 0.5, 0.15], i: 1.3 }); return M; };
  const _ds = drawStatics;
  drawStatics = function (target) {
    const r = _ds.apply(this, arguments); if (G.scene !== 'world' || !G.dun || !DUNM || !DUNM.traps) return r;
    const M = trapMeshes2(), y = DUN_Y, S = (x, yy, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => M4.trs(x, yy, z, rx, ry, rz, sx, sy, sz), shadow = R.pass === 'shadow';
    for (const t of DUNM.traps) {
      if (!TRAP_KINDS[t.k].at || dist2(t.x, t.z, target[0], target[2]) > 50 * 50) continue; const ry = t.ax === 'z' ? Math.PI / 2 : 0, show = t.found || t.disarmed;
      if (t.k === 'saw') { const [x, z] = sawPos(t); R.drawMesh(M.groove, S(t.x, y, t.z, 0, t.ax === 'x' ? Math.PI / 2 : 0, 0, 1, 1, t.amp * 2 + 1)); R.drawMesh(M.saw, M4.mul(S(x, y + 0.28, z, 0, t.ax === 'x' ? Math.PI / 2 : 0, 0), S(0, 0, 0, R.time * 14))); }
      else if (t.k === 'pend') { R.drawMesh(M.beam, S(t.x, y + 4.45, t.z, 0, ry, 0, t.w + 0.4, 1, 1)); R.drawMesh(M.axe, M4.mul(S(t.x, y + 4.35, t.z, 0, ry, 0), S(0, 0, 0, 0, 0, pendAng(t) * (t.ax === 'z' ? -1 : 1), 1, 1.02, 1))); }
      else if (t.k === 'crush') { R.drawMesh(M.crushPad, S(t.x, y, t.z)); R.drawMesh(M.crush, S(t.x, y + 0.02 + crushY(t), t.z)); }
      else if (t.k === 'boulder') { if (show || !t.armed) R.drawMesh(M.plate, S(t.x, y - (t.armed ? 0 : 0.03), t.z)); if (t.roll) { const [x, z] = bouldPos(t, t.u), a = t.u / 1.15, dp = t.tt < 0.7 ? (0.7 - t.tt) * 6 : 0; R.drawMesh(M.boulder, S(x, y + 1.1 + dp, z, t.ax === 'x' ? a : 0, 0, t.ax === 'x' ? 0 : -a)); } }
      else if (t.k === 'tesla') { for (const g of [-1, 1]) { const o = g * (t.w / 2 - 0.4); R.drawMesh(M.pylon, S(t.x + (t.ax === 'x' ? o : 0), y, t.z + (t.ax === 'z' ? o : 0))); } if (!shadow && cyc(t, 3.8) > 2.8) for (const h of [2.1, 1.2]) R.drawMesh(M.arcs[((R.time * 24 | 0) + (h | 0)) % 4], S(t.x, y + h, t.z, R.time * 9, ry, 0, t.w - 0.8, 1.2, 1.2)); }
      else if (t.k === 'tar') R.drawMesh(M.tar, S(t.x, y, t.z, 0, t.ph));
      else if (t.k === 'garg') { const m = S(t.x, y, t.z, 0, Math.atan2(t.nx, t.nz)); R.drawMesh(M.garg, m); if (t.gc != null && t.gc < 1.2) R.drawMesh(M.gargEye, m); }
      else if (t.k === 'wheel') { R.drawMesh(M.wheel, S(t.x, y, t.z)); if (!shadow) for (const s of [0, Math.PI]) R.drawMesh(M.fireArm, S(t.x, y, t.z, 0, (R.time * 0.95 + t.ph) * t.dir + s)); }
      else if (t.k === 'alarm') R.drawMesh(M.bell, S(t.x, y, t.z, 0, t.ph, t.armed ? 0 : Math.sin(R.time * 14) * 0.06 * Math.max(0, 1 - t.tt / 2)));
      else if (t.disarmed) continue;
      else if (t.k === 'snare') { if (show) R.drawMesh(t.held > 0 || !t.armed ? M.snareUp : M.snare, S(t.x, y, t.z, 0, t.ph)); }
      else if (show && !shadow && (t.armed || t.tt < 1.25)) R.drawMesh(t.k === 'blast' ? M.blast : M.warp, S(t.x, y, t.z, 0, R.time * (t.armed ? 0.3 : 4)));
    }
    return r;
  };
}
