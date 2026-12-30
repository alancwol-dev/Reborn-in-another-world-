// ============================================================================
//  DUNGEON TRAPS — floors are no longer a sprint to the stairs.
//  Spike plates, dart plates, flame vents, poison-gas vents, frost runes and
//  trapdoors that drop you back to the floor's entrance. Deeper floors hold
//  more traps and nastier kinds, and from floor 5 the stairs down may be
//  sealed until you find and pull the floor's levers.
//  Traps hidden until you get close (archers spot them from further away).
//  Walk up to a spotted trap and interact to try to disarm it; vents can't be
//  disarmed, only timed. Monsters that blunder into traps get hurt too.
//  Settings → "Dungeon traps" (On / Mild / Off).
// ============================================================================
const trapMode = () => (typeof SETTINGS !== 'undefined' && SETTINGS.traps) || 'on';
const TRAP_KINDS = {
  spike: { name: 'Spike trap', icon: '🗡️', from: 1, disarm: true, spot: 4.5 },
  dart: { name: 'Dart trap', icon: '🎯', from: 3, disarm: true, spot: 4.5 },
  flame: { name: 'Flame vent', icon: '🔥', from: 5, disarm: false, spot: 9 },
  frost: { name: 'Frost rune', icon: '❄️', from: 8, disarm: true, spot: 6 },
  gas: { name: 'Gas vent', icon: '☠️', from: 10, disarm: false, spot: 8 },
  pit: { name: 'Trapdoor', icon: '🕳️', from: 12, disarm: true, spot: 2.6 },
};
// some themes lean towards fitting traps
const TRAP_THEME = { tomb: { spike: 2, dart: 2 }, crypt: { spike: 1.5, gas: 1.2 }, frost: { frost: 3 }, sunken: { gas: 2.5 }, grove: { gas: 1.5, dart: 1.3 }, cavern: { flame: 2, pit: 1.4 } };

function genTraps(D, f, F, mode) {
  const out = { traps: [], levers: [] };
  if (mode === 'off' || F.rest || (D.arena)) return out;
  const rnd = mulberry(D.idx * 4241 + f * 7333 + 91), isF = (i, j) => i >= 0 && j >= 0 && i < DN && j < DN && F.g[i + j * DN] === 1;
  const inRoom = (i, j) => F.rooms.find(r => i >= r.x && i < r.x + r.w && j >= r.z && j < r.z + r.h);
  const st = F.start, far = (a, b, c, d, m) => (a - c) ** 2 + (b - d) ** 2 > m * m;
  const banned = (i, j) => (i >= st.x - 1 && i <= st.x + st.w && j >= st.z - 1 && j <= st.z + st.h) || !far(i, j, F.stairs.i, F.stairs.j, 2.5) || !far(i, j, F.up.i, F.up.j, 4) ||
    F.chests.some(c => !far(i, j, c.i, c.j, 1.6)) || (F.spring && !far(i, j, F.spring.cx, F.spring.cz, 3));
  const cells = [];
  for (let i = 1; i < DN - 1; i++) for (let j = 1; j < DN - 1; j++) if (isF(i, j) && !banned(i, j)) { const r = inRoom(i, j); if (r && r.arena) continue; cells.push({ i, j, cor: !r }); }
  // which kinds this depth allows, weighted by theme
  const tw = TRAP_THEME[dunStyleKey(D, f)] || TRAP_THEME[D.theme] || {}, nk = {}, kinds = Object.keys(TRAP_KINDS).filter(k => (f >= TRAP_KINDS[k].from || (tw[k] >= 2 && f >= Math.ceil(TRAP_KINDS[k].from / 2))) && !(mode === 'mild' && (k === 'pit' || k === 'warp' || k === 'alarm')));
  const pick = (cor) => { const ks = kinds.filter(k => { const at = TRAP_KINDS[k].at || (k === 'flame' || k === 'gas' || k === 'dart' ? 'cor' : 'any'); return at === 'any' || (at === 'cor') === !!cor; }); let tot = 0; const w = ks.map(k => (tot += (tw[k] || 1) * (k === 'pit' || k === 'warp' ? 0.5 : 1) / (1 + (nk[k] || 0) * 1.5))); const x = rnd() * tot; return ks[w.findIndex(v => x < v)]; };
  let n = F.boss ? 2 + Math.floor(f / 20) : Math.min(30, 4 + Math.floor(f * 0.32));
  if (mode === 'mild') n = Math.ceil(n * 0.6);
  let pits = 0;
  const used = [];
  for (let t = 0; t < 400 && out.traps.length < n && cells.length; t++) {
    const c = cells[(rnd() * cells.length) | 0];
    if (F.boss && !c.cor) continue;                          // boss floors: traps guard the approach only
    if (used.some(u => !far(u.i, u.j, c.i, c.j, 2.6))) continue;
    let k = F.boss ? ['flame', 'pend', 'crush', 'tesla'].filter(q => f >= TRAP_KINDS[q].from && !(nk[q] > 1))[(rnd() * 4) | 0] || 'flame' : pick(c.cor); if (!k) break;
    if (k === 'pit' && pits >= 1 + (f >= 40 ? 1 : 0)) continue;
    const T = { k, i: c.i + 0.5, j: c.j + 0.5, ph: rnd() * 6 };
    if (k === 'flame' || k === 'gas') {
      // vents span the whole 2-cell corridor so they have to be timed, not walked round
      const runZ = isF(c.i, c.j - 1) && isF(c.i, c.j + 1), runX = isF(c.i - 1, c.j) && isF(c.i + 1, c.j);
      let pi = c.i, pj = c.j;
      if (runZ && !runX) pi = isF(c.i + 1, c.j) && !inRoom(c.i + 1, c.j) ? c.i + 1 : c.i - 1; else if (runX && !runZ) pj = isF(c.i, c.j + 1) && !inRoom(c.i, c.j + 1) ? c.j + 1 : c.j - 1;
      else if (!c.cor) { } else continue;
      if (c.cor && isF(pi, pj) && (pi !== c.i || pj !== c.j)) T.pair = { i: pi + 0.5, j: pj + 0.5 };
    }
    if (k === 'dart') {
      // darts fly across a corridor from launchers set into the walls on both sides
      if (!c.cor) continue;
      const runZ = isF(c.i, c.j - 1) && isF(c.i, c.j + 1), runX = isF(c.i - 1, c.j) && isF(c.i + 1, c.j);
      if (runZ === runX) continue;                                         // junctions and dead ends: no
      const ax = runZ ? 'x' : 'z', step = (d) => runZ ? [c.i + d, c.j] : [c.i, c.j + d];
      let lo = 0, hi = 0; while (lo > -4 && isF(...step(lo - 1))) lo--; while (hi < 4 && isF(...step(hi + 1))) hi++;
      if (isF(...step(lo - 1)) || isF(...step(hi + 1))) continue;           // must end in walls on both sides
      T.dart = { ax, a: (ax === 'x' ? c.i : c.j) + lo, b: (ax === 'x' ? c.i : c.j) + hi + 1 };   // wall faces, in cells
    }
    if (TRAP_KINDS[k].at && !trapPlace(T, c, { isF, inRoom, rnd, F })) continue;
    if ((k === 'wheel' || k === 'saw' || k === 'tar') && used.some(u => !far(u.i, u.j, c.i, c.j, k === 'tar' ? 3 : 3.6))) continue;
    if (k === 'alarm' && nk.alarm > 1 || k === 'wheel' && nk.wheel > 1) continue;
    nk[k] = (nk[k] || 0) + 1;
    if (k === 'pit') pits++;
    used.push(c); out.traps.push(T);
  }
  // sealed stairs: levers hidden in other rooms
  if (!F.boss && mode === 'on' && f >= 5 && rnd() < Math.min(0.6, 0.3 + f * 0.004)) {
    const rooms = F.rooms.filter(r => r !== F.start && !(F.stairs.i >= r.x && F.stairs.i < r.x + r.w && F.stairs.j >= r.z && F.stairs.j < r.z + r.h));
    const want = f >= 40 ? 3 : 2;
    for (let t = 0; t < 60 && out.levers.length < want && rooms.length; t++) {
      const r = rooms[(rnd() * rooms.length) | 0]; if (out.levers.some(l => l.r === r)) continue;
      // pick an edge cell of the room whose outside neighbour is solid wall (not a doorway)
      const edges = [];
      for (let i = r.x; i < r.x + r.w; i++) { if (!isF(i, r.z - 1)) edges.push([i, r.z, 0, 1]); if (!isF(i, r.z + r.h)) edges.push([i, r.z + r.h - 1, 0, -1]); }
      for (let j = r.z; j < r.z + r.h; j++) { if (!isF(r.x - 1, j)) edges.push([r.x, j, 1, 0]); if (!isF(r.x + r.w, j)) edges.push([r.x + r.w - 1, j, -1, 0]); }
      if (!edges.length) continue;
      const [ei, ej, nx, nz] = edges[(rnd() * edges.length) | 0];
      // (nx,nz) points from the wall into the room; the lever sits just off the wall face
      const li = ei + 0.5 - nx * 0.45, lj = ej + 0.5 - nz * 0.45;
      if (F.chests.some(c => Math.abs(c.i - li) < 1.4 && Math.abs(c.j - lj) < 1.4)) continue;
      if (out.levers.some(l => Math.abs(l.i - li) < 3 && Math.abs(l.j - lj) < 3)) continue;
      out.levers.push({ r, i: li, j: lj, yaw: Math.atan2(nx, nz) });
    }
    if (out.levers.length < 2) out.levers = [];
  }
  return out;
}

// ---------------- meshes ----------------
let TRAPM = null;
const LEVER_UP = 0.55, LEVER_DOWN = 2.45;   // handle pitch about the plate's x axis (+ tilts the tip out of the wall)
function trapMeshes() {
  if (TRAPM) return TRAPM;
  const M = {}, mk = fn => { const mb = new MB(); mb.smooth = false; fn(mb); return mb.build(); };
  M.spikes = mk(mb => { mb.mat(10); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) mb.cyl(-0.9 + a * 0.6, 0, -0.9 + b * 0.6, 0.09, 0, 0.75, 5, [0.62, 0.6, 0.58]); });
  M.ring = mk(mb => { mb.mat(0); for (let q = 0; q < 16; q++) { const a = q / 16 * 6.283, b = (q + 1) / 16 * 6.283; segm(mb, [Math.cos(a), 0.04, Math.sin(a)], [Math.cos(b), 0.04, Math.sin(b)], 0.035, 0.035, [0.9, 0.15, 0.08], 4, false); } });
  M.hole = mk(mb => { mb.mat(0); mb.cyl(0, 0.01, 0, 1.25, 1.25, 0.02, 16, [0.01, 0.01, 0.012]); mb.cyl(0, -1.8, 0, 1.2, 1.2, 1.8, 16, [0.03, 0.03, 0.035]); });
  M.handle = mk(mb => { mb.mat(10); mb.cyl(0, 0, 0, 0.05, 0.05, 0.75, 6, [0.35, 0.3, 0.26]); mb.mat(0); mb.sphere(0, 0.78, 0, 0.1, 0.1, 0.1, 8, [0.75, 0.15, 0.1]); });
  M.seal = mk(mb => { mb.mat(0); mb.glow(1.3); for (let q = 0; q < 24; q++) { const a = q / 24 * 6.283, b = (q + 1) / 24 * 6.283; segm(mb, [Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5], [Math.cos(b) * 1.5, 0, Math.sin(b) * 1.5], 0.06, 0.06, [0.75, 0.3, 1], 4, false); }
    for (let q = 0; q < 5; q++) { const a = q / 5 * 6.283, b = (q + 2) / 5 * 6.283; segm(mb, [Math.cos(a) * 1.45, 0, Math.sin(a) * 1.45], [Math.cos(b) * 1.45, 0, Math.sin(b) * 1.45], 0.05, 0.05, [0.85, 0.45, 1], 4, false); } mb.glow(0); });
  return (TRAPM = M);
}
// static parts baked once per floor: plates, grates, runes, cracked floors, lever plates
function bakeTraps(D, T, th) {
  const mb = new MB(); mb.smooth = false; const y = DUN_Y, fc = hexRGB(th.floor);
  for (const t of T.traps) {
    const x = dwx(D, t.i), z = dwz(D, t.j);
    if (t.k === 'spike' || t.k === 'dart') {
      // a flagstone a shade darker than its neighbours, pierced with small holes
      mb.mat(th.fmat); mb.box(x, y - 0.27, z, 2.3, 0.3, 2.3, fc.map(v => v * 0.8));
      mb.mat(0); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) mb.cyl(x - 0.9 + a * 0.6, y + 0.031, z - 0.9 + b * 0.6, 0.07, 0.07, 0.01, 6, [0.04, 0.04, 0.04]);
      if (t.k === 'dart' && t.dart) for (const end of [t.dart.a, t.dart.b]) {
        // a carved stone face in the wall with three dark dart slits, facing across the corridor
        const sgn = end === t.dart.a ? 1 : -1, wx = t.dart.ax === 'x' ? dwx(D, end) : x, wz = t.dart.ax === 'z' ? dwz(D, end) : z;
        mb.setM(M4.trs(wx, y, wz, 0, t.dart.ax === 'x' ? (sgn > 0 ? Math.PI / 2 : -Math.PI / 2) : (sgn > 0 ? 0 : Math.PI), 0, 1, 1, 1));
        mb.mat(9); mb.box(0, 0.75, 0.04, 0.9, 0.7, 0.1, fc.map(v => v * 0.6)); mb.box(0, 1.42, 0.06, 0.6, 0.12, 0.14, fc.map(v => v * 0.5));
        mb.mat(0); for (let q = -1; q <= 1; q++) mb.box(q * 0.22, 1.0, 0.1, 0.1, 0.1, 0.02, [0.02, 0.02, 0.02]);
        mb.glow(0.5); mb.box(0, 0.86, 0.1, 0.12, 0.08, 0.02, [0.4, 0.9, 0.3]); mb.glow(0); mb.setM(null);
      }
    } else if (t.k === 'flame' || t.k === 'gas') {
      for (const p of [t, t.pair].filter(Boolean)) {
        const px = dwx(D, p.i), pz = dwz(D, p.j);
        mb.mat(10); mb.box(px, y - 0.25, pz, 2.2, 0.28, 2.2, t.k === 'flame' ? [0.22, 0.18, 0.16] : [0.2, 0.24, 0.18]);
        for (let q = -3; q <= 3; q++) mb.box(px + q * 0.3, y + 0.03, pz, 0.08, 0.04, 2.0, [0.12, 0.1, 0.09]);
        mb.mat(0); mb.glow(t.k === 'flame' ? 0.5 : 0.25); mb.box(px, y + 0.005, pz, 1.9, 0.02, 1.9, t.k === 'flame' ? [0.5, 0.15, 0.03] : [0.2, 0.4, 0.1]); mb.glow(0);
      }
    } else if (t.k === 'frost') {
      mb.mat(0); mb.glow(0.35);
      for (let q = 0; q < 6; q++) { const a = q / 6 * 6.283; segm(mb, [x, y + 0.035, z], [x + Math.cos(a) * 1.1, y + 0.035, z + Math.sin(a) * 1.1], 0.04, 0.03, [0.55, 0.85, 1], 4, false); }
      for (let q = 0; q < 12; q++) { const a = q / 12 * 6.283, b = (q + 1) / 12 * 6.283; segm(mb, [x + Math.cos(a) * 1.15, y + 0.035, z + Math.sin(a) * 1.15], [x + Math.cos(b) * 1.15, y + 0.035, z + Math.sin(b) * 1.15], 0.03, 0.03, [0.55, 0.85, 1], 4, false); }
      mb.glow(0);
    } else if (t.k === 'pit') {
      // cracks spidering across the flagstones
      const r = mulberry((t.i * 131 + t.j * 71) | 0); mb.mat(0);
      for (let q = 0; q < 9; q++) { const a = r() * 6.283, l = 0.5 + r() * 0.8; segm(mb, [x + Math.cos(a) * 0.15, y + 0.032, z + Math.sin(a) * 0.15], [x + Math.cos(a + (r() - 0.5) * 0.6) * l, y + 0.032, z + Math.sin(a + (r() - 0.5) * 0.6) * l], 0.03, 0.012, [0.05, 0.045, 0.04], 3, false); }
    }
  }
  for (const l of T.levers) {
    // local frame: +z points out of the wall into the room; the plate's back is flush with the wall face
    mb.setM(M4.trs(dwx(D, l.i), y, dwz(D, l.j), 0, l.yaw || 0, 0, 1, 1, 1));
    mb.mat(9); mb.box(0, 0.35, -0.1, 0.75, 1.15, 0.2, [0.32, 0.3, 0.3]); mb.box(0, 0, 0.05, 0.5, 0.35, 0.3, [0.28, 0.26, 0.26]);
    mb.mat(10); mb.box(0, 0.62, 0.02, 0.22, 0.26, 0.12, [0.25, 0.24, 0.26]);
    mb.mat(0); mb.glow(0.6); mb.box(0, 1.25, 0.005, 0.22, 0.22, 0.02, [0.8, 0.4, 1]); mb.glow(0); mb.setM(null);
  }
  return mb.build();
}

// ---------------- runtime ----------------
const trapMult = () => { const f = (G.dun && G.dun.floor) || 1, D = DIFFICULTY[P.difficulty || 'normal'] || {}; return (0.8 + Math.min(f, 100) / 100 * 0.7) * (D.dmg || 1) * (trapMode() === 'mild' ? 0.5 : 1); };
const trapSrc = t => ({ team: 'enemy', name: TRAP_KINDS[t.k].name, x: t.x, z: t.z, trap: true });
// hurt whoever is standing in a trap: you by a share of your max HP, monsters by a share of theirs
function trapHurt(t, e, frac, eff) {
  if (e === P) {
    if (P.invuln > 0) return false;
    const st = pStats(), base = st.maxHp * frac * trapMult() * (60 + st.def) / 60;
    if (trapMode() === 'mild' && P.hp - base * 60 / (60 + st.def) < 1) return false;     // mild traps never kill
    applyHit(trapSrc(t), P, base, { noCrit: true });
    if (eff && P.hp > 0) applyStatus(P, eff, st.maxHp * 0.02, trapSrc(t));
    return true;
  }
  if (e.dead || e.boss || e.mirror || e.pet || e.team !== 'enemy') return false;
  const d = Math.max(1, Math.round(e.maxHp * frac * 0.7)); e.hp -= d; e.flash = 0.15;
  dmgNumber(e.x, e.y + 1.6 + (e.r || 0.5), e.z, d, '#ff9a3a');
  if (eff && e.status) applyStatus(e, eff, e.maxHp * 0.02, null);
  if (e.hp <= 0) killEnt(e, dist2(e.x, e.z, P.x, P.z) < 30 * 30 ? P : null);   // lured them in: you get the kill
  return true;
}
const onPlate = (e, t, r = 1.2) => Math.abs(e.x - t.x) < r && Math.abs(e.z - t.z) < r;
function trapVictims(t, r, round) {
  const out = [];
  const inP = round ? dist2(P.x, P.z, t.x, t.z) < r * r || (t.px != null && dist2(P.x, P.z, t.px, t.pz) < r * r) : onPlate(P, t, r);
  if (inP && P.hp > 0 && G.scene === 'world') out.push(P);
  if (!NET.isGuest()) for (const e of G.ents) if (e.dun && !e.dead && !e.boss && e.team === 'enemy') {
    if (round ? dist2(e.x, e.z, t.x, t.z) < r * r || (t.px != null && dist2(e.x, e.z, t.px, t.pz) < r * r) : onPlate(e, t, r)) out.push(e);
  }
  return out;
}
function trapSpot(t, quiet) {
  if (t.found) return; t.found = true;
  if (!quiet) { UI.float(t.x, DUN_Y + 1.2, t.z, `⚠️ ${TRAP_KINDS[t.k].name}`, '#ffb36a'); AUDIO.sfx('tick', 0.5); }
}
function trapFire(t) { // a pressure trap goes off
  t.armed = false; t.tt = 0; t.hit = new Set(); trapSpot(t, true);
  AUDIO.sfx('click', 0.9, { x: t.x, y: DUN_Y, z: t.z });
  if (t.k === 'frost') {
    AUDIO.cast('water', { x: t.x, y: DUN_Y, z: t.z }, 0.9);
    emit(t.x, DUN_Y + 0.3, t.z, 50, [0.7, 0.9, 1], { speed: 4, up: 2.5, life: 1, size: 0.22 });
    for (const e of trapVictims(t, 2.4, true)) trapHurt(t, e, 0.04, { chill: 4, slow: 3 });
  }
  if (t.k === 'pit') pitFall(t);
}
function pitFall(t) {
  t.open = true; t.armed = false; t.found = true;
  if (!t.col) { t.col = { x: t.x, z: t.z, r: 1.15 }; DUNM.cols.push(t.col); addStatic(t.col); }   // the hole stays: walk round it now
  emit(t.x, DUN_Y + 0.2, t.z, 40, [0.45, 0.4, 0.35], { speed: 3, up: 2, life: 1, size: 0.25 });
  AUDIO.sfx('thud', 1); AUDIO.sfx('fail', 0.6);
  if (!onPlate(P, t, 1.4) || P.invuln > 0) return;
  trapHurt(t, P, 0.07);
  if (P.hp <= 0) return;
  // you drop through and come out by the floor's entrance
  P.x = DUNM.up.x; P.z = DUNM.up.z - 1.8; P.y = DUN_Y; P.rot = Math.PI; placePetsNearPlayer();
  emit(P.x, P.y + 1, P.z, 30, [0.5, 0.45, 0.4], { speed: 2, up: 3, life: 1 });
  UI.msg('🕳️ The floor gave way! You tumbled through a trapdoor and crawled back up by the stairs you came in by.', '#ffb36a');
  UI.toast('🕳️ Trapdoor — back to the entrance', '#ffb36a');
}
function trapsTick(dt) {
  if (!DUNM || !DUNM.traps) return;
  const tr = DUNM.traps, archer = P.cls === 'archer', now = R.time;
  for (const t of tr) {
    if (t.disarmed) continue;
    // spotting: close enough and looking (archers have trap sense)
    if (!t.found) { const r = TRAP_KINDS[t.k].spot * (archer ? 1.7 : 1); if (dist2(P.x, P.z, t.x, t.z) < r * r) trapSpot(t); }
    if (t.k === 'spike' || t.k === 'dart' || t.k === 'frost') {
      if (t.armed) { if (trapVictims(t, t.k === 'frost' ? 1.1 : 1.15, t.k === 'frost').length) trapFire(t); continue; }
      t.tt += dt;
      if (t.k === 'spike') {
        t.ext = t.tt < 0.4 ? 0 : t.tt < 0.5 ? (t.tt - 0.4) / 0.1 : t.tt < 1.4 ? 1 : t.tt < 1.8 ? 1 - (t.tt - 1.4) / 0.4 : 0;
        if (t.tt >= 0.4 && t.tt < 1.4) for (const e of trapVictims(t, 1.2)) if (!t.hit.has(e)) { t.hit.add(e); if (trapHurt(t, e, 0.1, { bleed: 5 }) && e === P) AUDIO.sfx('hit', 0.9); }
        if (t.tt > 0.4 && t.tt - dt <= 0.4) { AUDIO.sfx('swing', 0.9, { x: t.x, y: DUN_Y, z: t.z }); emit(t.x, DUN_Y + 0.3, t.z, 14, [0.7, 0.7, 0.7], { speed: 2, up: 3, life: 0.4, size: 0.1 }); }
        if (t.tt > 3) t.armed = true;
      } else if (t.k === 'dart') {
        if (t.tt - dt <= 0 && t.dart) for (const e of [t.dart.A, t.dart.B]) { const wx = t.dart.ax === 'x' ? e : t.x, wz = t.dart.ax === 'z' ? e : t.z; emit(wx, DUN_Y + 1.0, wz, 8, [0.5, 1, 0.35], { speed: 0.6, up: 0.6, life: 0.4, size: 0.08 }); }
        if (t.tt > 0.35 && t.tt - dt <= 0.35) fireDarts(t);
        if (t.tt > 3.5) t.armed = true;
      } else if (t.tt > 7) t.armed = true;
      continue;
    }
    if (t.k === 'flame' || t.k === 'gas') {
      // vents run on a cycle: quiet, a warning, then the blast
      const per = t.k === 'flame' ? 4.2 : 6, on = t.k === 'flame' ? 1.4 : 2.6, warn = 0.8;
      const c = ((now + t.ph) % per + per) % per, phase = c < per - on - warn ? 0 : c < per - on ? 1 : 2;
      const pts = [[t.x, t.z], ...(t.px != null ? [[t.px, t.pz]] : [])];
      const near = dist2(P.x, P.z, t.x, t.z) < 40 * 40;
      if (near) for (const [x, z] of pts) {
        if (phase === 1 && Math.random() < dt * 14) emit(x + (Math.random() - 0.5) * 1.6, DUN_Y + 0.1, z + (Math.random() - 0.5) * 1.6, 1, t.k === 'flame' ? [1, 0.6, 0.2] : [0.5, 0.8, 0.3], { up: 1.5, speed: 0.4, life: 0.5, size: 0.1 });
        if (phase === 2) {
          if (t.k === 'flame') { if (Math.random() < dt * 60) emit(x + (Math.random() - 0.5) * 1.6, DUN_Y + 0.2, z + (Math.random() - 0.5) * 1.6, 2, Math.random() < 0.5 ? [1, 0.45, 0.1] : [1, 0.8, 0.3], { up: 7, speed: 0.8, grav: -2, life: 0.55, size: 0.32 }); }
          else if (Math.random() < dt * 30) emit(x + (Math.random() - 0.5) * 2.6, DUN_Y + 0.4 + Math.random() * 1.2, z + (Math.random() - 0.5) * 2.6, 1, [0.45, 0.75, 0.25], { up: 0.4, speed: 0.5, grav: 0, drag: 0.5, life: 1.6, size: 0.6, alpha: 0.45 });
        }
      }
      if (phase === 2) {
        if (t.last !== 2 && near) { if (t.k === 'flame') AUDIO.cast('fire', { x: t.x, y: DUN_Y, z: t.z }, 0.8); else AUDIO.sfx('hiss', 0.8, { x: t.x, y: DUN_Y, z: t.z }); }
        t.tick = (t.tick || 0) - dt;
        if (t.tick <= 0) { t.tick = 0.5; for (const e of trapVictims(t, t.k === 'flame' ? 1.4 : 1.9, true)) trapHurt(t, e, t.k === 'flame' ? 0.05 : 0.025, t.k === 'flame' ? { burn: 3 } : { poison: 5 }); }
      } else t.tick = 0;
      t.last = phase;
      continue;
    }
    if (t.k === 'pit' && t.armed && onPlate(P, t, 1.05) && P.invuln <= 0) trapFire(t);
  }
}
// the volley: three darts from each wall launcher, flying across the corridor through the plate
function fireDarts(t) {
  AUDIO.sfx('bow', 0.9, { x: t.x, y: DUN_Y, z: t.z });
  const st = pStats(), dmg = st.maxHp * 0.022 * trapMult() * (60 + st.def) / 60, src = trapSrc(t);
  if (!t.dart) { for (const e of trapVictims(t, 1.5)) trapHurt(t, e, 0.06, { poison: 5 }); return; }
  const span = Math.abs(t.dart.B - t.dart.A) + 0.6;
  for (const [from, dir] of [[t.dart.A, 1], [t.dart.B, -1]]) for (let q = -1; q <= 1; q++) {
    const sx = t.dart.ax === 'x' ? from + dir * 0.15 : t.x + q * 0.55, sz = t.dart.ax === 'z' ? from + dir * 0.15 : t.z + q * 0.55;
    const ang = t.dart.ax === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
    G.pending.push({ t: (q + 1) * 0.06, fn: () => fireProj(src, sx, DUN_Y + 0.85 + (q + 1) * 0.18, sz, ang, { speed: 24, dmg: trapMode() === 'mild' ? dmg * 0.5 : dmg, size: 0.32, arrow: true, range: span, eff: { poison: 4 }, col: [0.45, 0.9, 0.3] }) });
  }
}
function trapDisarm(t) {
  const st = pStats(), archer = P.cls === 'archer', ch = archer ? 1 : Math.min(0.85, 0.45 + (st.agi || 0) * 0.008);
  if (Math.random() < ch) {
    t.disarmed = true; t.armed = false; AUDIO.sfx('craft', 0.9);
    const xp = Math.max(5, Math.round(dunLv(G.dun.D, G.dun.floor) * 2)); gainXP(xp);
    UI.float(t.x, DUN_Y + 1.4, t.z, `🔧 Disarmed  +${xp} XP`, '#9fe39f');
  } else {
    UI.msg(`Your hand slips — the ${TRAP_KINDS[t.k].name.toLowerCase()} goes off!`, '#ff9a9a');
    if (t.k === 'pit') { P.x = t.x; P.z = t.z; pitFall(t); }
    else { trapFire(t); if (t.k === 'spike' || t.k === 'dart') t.tt = 0.39; }
  }
}
function leverPull(l) {
  l.pulled = true; l.anim = 0; AUDIO.sfx('door', 0.9); AUDIO.sfx('thud', 0.6);
  const left = DUNM.levers.filter(q => !q.pulled).length;
  emit(l.x, DUN_Y + 1.2, l.z, 20, [0.8, 0.45, 1], { speed: 2, up: 2, life: 0.8 });
  if (left) UI.msg(`⚙️ Somewhere a seal cracks. ${left} more lever${left > 1 ? 's' : ''} to go.`, '#d8b8ff');
  else { UI.msg('⚙️ The last seal breaks — the stairs down are open!', '#d8b8ff'); UI.toast('🔓 Stairs unsealed', '#d8b8ff'); emit(DUNM.stairs.x, DUN_Y + 0.5, DUNM.stairs.z, 50, [0.8, 0.45, 1], { speed: 4, up: 3, life: 1.2 }); }
}
const stairsSealed = () => DUNM && DUNM.levers && DUNM.levers.length && DUNM.levers.some(l => !l.pulled);

{
  // add traps and levers to every floor as it is built
  const _bf = buildFloor;
  buildFloor = function (D, f) {
    const M = _bf.apply(this, arguments);
    const T = genTraps(D, f, M.F, trapMode()), th = M.style || DUN_THEMES[D.theme];
    M.traps = T.traps.map(t => Object.assign(t, { x: dwx(D, t.i), z: dwz(D, t.j), px: t.pair ? dwx(D, t.pair.i) : null, pz: t.pair ? dwz(D, t.pair.j) : null, armed: true, tt: 0, ext: 0, found: false }));
    M.levers = T.levers.map(l => ({ x: dwx(D, l.i), z: dwz(D, l.j), yaw: l.yaw || 0, pulled: false }));
    for (const t of M.traps) if (t.dart) { t.dart.A = t.dart.ax === 'x' ? dwx(D, t.dart.a) : dwz(D, t.dart.a); t.dart.B = t.dart.ax === 'x' ? dwx(D, t.dart.b) : dwz(D, t.dart.b); }
    if (M.traps.length || M.levers.length) M.trapMesh = bakeTraps(D, T, th);
    for (const l of M.levers) { const c = { x: l.x, z: l.z, r: 0.45 }; M.cols.push(c); addStatic(c); }
    return M;
  };
  const _cf = clearFloor;
  clearFloor = function () { if (DUNM && DUNM.trapMesh) freeMesh(DUNM.trapMesh); return _cf.apply(this, arguments); };
  const _ef = enterFloor;
  enterFloor = function (f) {
    const r = _ef.apply(this, arguments);
    if (DUNM && G.dun && !DUNM.F.rest) {
      const M = DUNM, nl = M.levers.length;
      if (nl) setTimeout(() => DUNM === M && UI.msg(`🔒 Runes seal the stairs down on this floor. Find and pull the ${nl} levers hidden in its rooms to break the seal.`, '#d8b8ff'), 900);
      else if (M.traps.length && f <= 3 && !(P.flags && P.flags.trapTip)) { P.flags = P.flags || {}; P.flags.trapTip = 1; setTimeout(() => DUNM === M && UI.msg('⚠️ This dungeon is trapped. Watch the floor: spotted traps glow red, and you can disarm some by walking up and interacting. Dodging keeps you safe from them.', '#ffb36a'), 900); }
    }
    return r;
  };
  const _dt = dungeonTick;
  dungeonTick = function (dt) { _dt.apply(this, arguments); if (G.dun && DUNM && inDun(P.x)) trapsTick(dt); };
  const _di = dunInteract;
  dunInteract = function () {
    const it = _di.apply(this, arguments);
    if (!DUNM) return it;
    if (it && it.type === 'ddown' && stairsSealed()) return { type: 'dsealed', label: `Sealed — ${DUNM.levers.filter(l => !l.pulled).length} lever(s) left to pull` };
    if (it) return it;
    for (const l of DUNM.levers || []) if (!l.pulled && dist2(l.x, l.z, P.x, P.z) < 2.2 * 2.2) return { type: 'dlever', l, label: 'Pull the lever' };
    let best = null, bd = 2.6 * 2.6;
    for (const t of DUNM.traps || []) if (t.found && !t.disarmed && !t.open && TRAP_KINDS[t.k].disarm && (t.armed || t.k === 'pit')) { const d = dist2(t.x, t.z, P.x, P.z); if (d < bd) { bd = d; best = t; } }
    if (best) { const st = pStats(), ch = P.cls === 'archer' ? 100 : Math.round(Math.min(0.85, 0.45 + (st.agi || 0) * 0.008) * 100); return { type: 'dtrap', t: best, label: `Disarm ${TRAP_KINDS[best.k].name.toLowerCase()} (${ch}%)` }; }
    return null;
  };
  const _do = doInteract;
  doInteract = function () {
    const it = G.interact;
    if (it && it.type === 'dlever') return leverPull(it.l);
    if (it && it.type === 'dtrap') return trapDisarm(it.t);
    if (it && it.type === 'dsealed') { if (NET.isGuest()) return UI.msg('The host leads the way down — the party descends together when they take the stairs.', '#c8b8ff'); return UI.msg(`Runes seal the stairs. Pull the ${DUNM.levers.filter(l => !l.pulled).length} remaining lever(s) on this floor to open them.`, '#d8b8ff'); }
    return _do.apply(this, arguments);
  };
  // draw: baked plates, then spikes, open pits, spotted-trap rings, levers and the stair seal
  const _ds = drawStatics;
  drawStatics = function (target, night) {
    const r = _ds.apply(this, arguments);
    if (G.scene !== 'world' || !G.dun || !DUNM || !DUNM.traps) return r;
    const M = trapMeshes(), y = DUN_Y, shadow = R.pass === 'shadow';
    if (DUNM.trapMesh) R.drawMesh(DUNM.trapMesh, M4.ident());
    for (const t of DUNM.traps) {
      if (dist2(t.x, t.z, target[0], target[2]) > 70 * 70) continue;
      if (t.k === 'spike' && t.ext > 0) R.drawMesh(M.spikes, M4.trs(t.x, y - 0.75 + t.ext * 0.78, t.z, 0, 0, 0, 1, 1, 1));
      if (t.k === 'pit' && t.open) R.drawMesh(M.hole, M4.trs(t.x, y, t.z, 0, 0, 0, 1, 1, 1));
      if (!shadow && t.found && !t.disarmed && !t.open && !TRAP_KINDS[t.k].noRing) { const s = t.k === 'flame' || t.k === 'gas' ? 1.05 : t.k === 'frost' ? 1.25 : 1.2, p = 0.75 + Math.sin(R.time * 4 + t.x) * 0.25; R.drawMesh(M.ring, M4.trs(t.x, y, t.z, 0, 0, 0, s, 1, s), null, [p * 0.6, p * 0.06, p * 0.02]); if (t.px != null) R.drawMesh(M.ring, M4.trs(t.px, y, t.pz, 0, 0, 0, s, 1, s), null, [p * 0.6, p * 0.06, p * 0.02]); }
    }
    for (const l of DUNM.levers || []) {
      if (l.pulled && (l.anim || 0) < 1) l.anim = Math.min(1, (l.anim || 0) + 0.06);
      // up (tilted away from the wall) until pulled, then it swings down
      const k = l.pulled ? (l.anim || 1) : 0, pitch = LEVER_UP + (LEVER_DOWN - LEVER_UP) * k;
      R.drawMesh(M.handle, M4.mul(M4.trs(l.x, y, l.z, 0, l.yaw || 0, 0, 1, 1, 1), M4.trs(0, 0.62, 0.1, pitch, 0, 0, 1, 1, 1)));
    }
    if (stairsSealed() && !shadow) R.drawMesh(M.seal, M4.trs(DUNM.stairs.x, y + 0.08 + Math.sin(R.time * 2) * 0.03, DUNM.stairs.z, 0, R.time * 0.4, 0, 1, 1, 1));
    return r;
  };
  // dungeon map: spotted traps and levers
  const _mm = UI.drawMinimap;
  UI.drawMinimap = function () {
    const r = _mm.apply(this, arguments);
    if (SETTINGS.miniSize === 'off' || G.scene !== 'world' || !G.dun || !DUNM || !DUNM.traps) return r;
    const ctx = this.miniCtx, W = 200, D = G.dun.D, sc = 2.2, cx = (P.x - D.ox) * sc, cz = (P.z - D.oz) * sc;
    const tm = (x, z) => [(x - D.ox) * sc - cx + W / 2, (z - D.oz) * sc - cz + W / 2];
    const seen = (x, z) => G.dun.seen[Math.floor((x - D.ox) / DCS) + Math.floor((z - D.oz) / DCS) * DN];
    ctx.save(); ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2 - 2, 0, 7); ctx.clip();
    for (const t of DUNM.traps) if (t.found && !t.disarmed) { const [a, b] = tm(t.x, t.z); ctx.fillStyle = t.open ? '#000' : '#ff5a3a'; ctx.beginPath(); ctx.arc(a, b, 2.6, 0, 7); ctx.fill(); }
    ctx.font = '11px sans-serif';
    for (const l of DUNM.levers || []) if (!l.pulled && seen(l.x, l.z)) { const [a, b] = tm(l.x, l.z); ctx.fillText('⚙️', a - 6, b + 4); }
    if (stairsSealed() && seen(DUNM.stairs.x, DUNM.stairs.z)) { const [a, b] = tm(DUNM.stairs.x, DUNM.stairs.z); ctx.fillText('🔒', a + 3, b - 2); }
    ctx.restore(); return r;
  };
}
