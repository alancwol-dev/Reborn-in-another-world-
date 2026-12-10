// ============================================================================
//  WILDLIFE & WORLD SITES — spawns the 100 new overworld enemies, gives camps
//  regional factions and three layouts, and adds nine new kinds of site:
//  shrines, graveyards, mines, shipwrecks, witch huts, obelisks, great nests,
//  wrecked caravans and fallen colossi — each with something to do.
// ============================================================================
// ---------------- spawning & naming ----------------
for (const b in WILD_BY_BIOME) { SPAWN_TABLE[b] = SPAWN_TABLE[b] || []; for (const [id, w] of WILD_BY_BIOME[b]) SPAWN_TABLE[b].push([id, w * 1.4]); }
{
  const _mn = monName; monName = function (type, el, stg) { const M = MONSTERS[type]; return M && M.wmob ? M.name : _mn.apply(this, arguments); };
  const _sm = spawnMonster;
  spawnMonster = function (type, x, z, lv, el, team, opts) { const M = MONSTERS[type]; if (M && M.wmob && !M.humanoid && M.el) el = M.el; return _sm.call(this, type, x, z, lv, el, team, opts); };
  const _tc = tryContract;
  tryContract = function () {
    let best = null, bd = 64; for (const e of G.ents) if (!e.dead && e.team === 'enemy' && !e.pet) { const d = dist2(e.x, e.z, P.x, P.z); if (d < bd) { bd = d; best = e; } }
    if (best && MONSTERS[best.type].wmob && P.cls === 'beastmaster') { UI.msg(`${best.name} is too wild to bind with a contract — but its parts make fine gear and food.`, '#ff9a9a'); return; }
    return _tc.apply(this, arguments);
  };
  // stat potions and antivenom
  const _ui = useItem;
  useItem = function (i) {
    const it = P.inv[i], I = it && ITEMS[it.id];
    if (I && I.wbuff) { addBuff(P.buffs, 'wild_' + it.id, I.wbuff, I.buffT || 300); UI.float(P.x, P.y + 2.4, P.z, `${I.icon} ${I.name}`, '#ffd34a'); }
    if (I && I.cure) { P.status = {}; }
    return _ui(i);
  };
}
// ---------------- regional camp factions ----------------
const FACTIONS = {
  forest: ['poacher', 'poacher', 'poacher_archer', 'bandit', 'poacher_archer', 'bandit_chief'],
  plains: ['highway_robber', 'highway_robber', 'robber_scout', 'bandit', 'robber_scout', 'bandit_chief'],
  desert: ['nomad_raider', 'nomad_raider', 'nomad_slinger', 'nomad_raider', 'nomad_slinger', 'bandit_chief'],
  snow: ['frost_raider', 'frost_raider', 'ice_archer', 'frost_raider', 'ice_archer', 'bandit_chief'],
  mountain: ['highland_bandit', 'highland_bandit', 'bandit_archer', 'highland_bandit', 'bandit_archer', 'bandit_chief'],
  swamp: ['marsh_hag', 'marsh_hag', 'swamp_witch', 'bandit', 'swamp_witch', 'bandit_chief'],
  jungle: ['jungle_tribesman', 'jungle_tribesman', 'blowgun_hunter', 'jungle_tribesman', 'blowgun_hunter', 'bandit_chief'],
  volcanic: ['ash_cultist', 'ash_cultist', 'flame_caller', 'ash_cultist', 'flame_caller', 'bandit_chief'],
  crystal: ['crystal_hunter', 'crystal_hunter', 'arcane_seer', 'crystal_hunter', 'arcane_seer', 'bandit_chief'],
  badlands: ['outlaw', 'outlaw', 'outlaw_marksman', 'outlaw', 'outlaw_marksman', 'bandit_chief'],
  blossom: ['ronin', 'ronin', 'shrine_archer', 'ronin', 'shrine_archer', 'bandit_chief'],
};
function campRoster(s) { const b = s.biome || biomeAt(s.x, s.z), R = FACTIONS[b]; if (!R || (s.seed || 0) % 5 === 0) return ['bandit', 'bandit', 'bandit_archer', 'bandit', 'bandit_archer', 'bandit_chief']; return R; }
const pickLocal = (x, z, filter) => { const L = (WILD_BY_BIOME[biomeAt(x, z)] || WILD_BY_BIOME.forest).map(a => a[0]).filter(id => !filter || filter(MONSTERS[id])); return rnd1(L.length ? L : ['wolf']); };

// ---------------- meshes for the new sites (and two new bandit layouts) ----------------
function bakeStructExtra(s, mb, rnd, y, col, chests, lights, fires) {
  const C = hexRGB, stone = C(0x8a847c), wood = C(0x6a4a2a), dark = C(0x3a2a1e), rot = rnd() * 6.28, m = M4.trs(s.x, y, s.z, 0, rot, 0, 1, 1, 1), P0 = (x, z) => M4.pt(m, x, 0, z);
  const ELC = { fire: [1, 0.5, 0.2], water: [0.4, 0.7, 1], earth: [0.6, 0.9, 0.4], wind: [0.7, 1, 0.8], light: [1, 0.95, 0.6], dark: [0.7, 0.4, 1] };
  if (s.type === 'bandit' && s.variant === 1) { // wagon-ring camp with a lookout and cages
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + 0.3, wx = s.x + Math.cos(a) * (s.r - 3), wz = s.z + Math.sin(a) * (s.r - 3); mb.setM(M4.trs(wx, y, wz, 0, -a, 0, 1, 1, 1)); mb.mat(8).bbox(0, 0.5, 0, 1.6, 0.8, 3.2, wood, 0.05); for (const sx of [-0.85, 0.85]) for (const sz of [-1, 1]) mb.cyl(sx, 0.45, sz, 0.45, 0.45, 0.12, 10, dark); mb.mat(0).roof(0, 1.3, 0, 1.8, 3.2, 0.9, C(0xd8c8a0)); mb.setM(null); col(wx, wz, 1.6); }
    const lx = s.x + 6, lz = s.z - 5; mb.setM(M4.trs(lx, y, lz, 0, 0.3, 0, 1, 1, 1)); mb.mat(8); for (const [px, pz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) mb.cyl(px, 0, pz, 0.14, 0.12, 4.2, 6, dark); mb.box(0, 4, 0, 2.2, 0.15, 2.2, wood); mb.mat(0).roof(0, 4.9, 0, 2.6, 2.6, 1, C(0x6a3a2a)); mb.setM(null); col(lx, lz, 1.3);
    for (let k = 0; k < 2; k++) { const cx = s.x - 5 + k * 2.4, cz = s.z + 5; mb.mat(10); mb.box(cx, y, cz, 1.6, 0.12, 1.6, C(0x4a4a50)); for (let b = 0; b < 5; b++) { mb.box(cx - 0.75 + b * 0.375, y, cz - 0.8, 0.06, 1.6, 0.06, C(0x5a5a62)); mb.box(cx - 0.75 + b * 0.375, y, cz + 0.8, 0.06, 1.6, 0.06, C(0x5a5a62)); } mb.box(cx, y + 1.6, cz, 1.6, 0.1, 1.6, C(0x4a4a50)); mb.mat(0); col(cx, cz, 1); }
  }
  if (s.type === 'bandit' && s.variant === 2) { // a broken stone fort
    const gapA = Math.atan2(-s.z, -s.x);
    for (let k = 0; k < 30; k++) { const a = k / 30 * 6.28; if (Math.abs(angDiff(a, gapA)) < 0.4) continue; if (rnd() < 0.18) continue; const px = s.x + Math.cos(a) * (s.r - 1), pz = s.z + Math.sin(a) * (s.r - 1), hh = 1.2 + rnd() * 2.4; mb.mat(9).setM(M4.trs(px, y - 0.2, pz, 0, -a, 0, 1, 1, 1)); mb.bbox(0, 0, 0, 0.9, hh, 2.6, stone.map(v => v * (0.85 + rnd() * 0.2)), 0.08); mb.setM(null); col(px, pz, 1.1); }
    for (const sd of [-1, 1]) { const a = gapA + sd * 0.5, px = s.x + Math.cos(a) * (s.r - 1), pz = s.z + Math.sin(a) * (s.r - 1); mb.mat(9).cyl(px, y - 0.2, pz, 1.2, 1.1, 5, 10, stone); mb.cyl(px, y + 4.8, pz, 1.35, 1.35, 0.4, 10, stone.map(v => v * 0.9)); col(px, pz, 1.4); }
    mb.mat(0);
  }
  if (s.type === 'shrine') {
    const el = { forest: 'earth', desert: 'fire', snow: 'water', mountain: 'earth', swamp: 'dark', plains: 'wind', jungle: 'earth', volcanic: 'fire', crystal: 'light', badlands: 'fire', blossom: 'light' }[s.biome] || 'light'; s.el = el;
    const ec = ELC[el];
    mb.setM(m); mb.mat(9); mb.cyl(0, -0.2, 0, 4.2, 4.4, 0.35, 16, stone.map(v => v * 0.85)); mb.cyl(0, 0.15, 0, 2.6, 2.8, 0.3, 14, stone);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28, px = Math.cos(a) * 3.6, pz = Math.sin(a) * 3.6; mb.bbox(px, 0, pz, 0.6, 2.4 + (k % 2) * 0.8, 0.6, stone.map(v => v * 0.92), 0.06); mb.mat(0).glow(1.2).box(px, 1.6, pz, 0.3, 0.3, 0.64, ec).glow(0).mat(9); }
    mb.bbox(0, 0.45, 0, 1.0, 1.0, 1.0, stone, 0.08); mb.mat(0).glow(2).sphere(0, 2.1, 0, 0.45, 0.6, 0.45, 8, ec).glow(0);
    if (s.biome === 'blossom') { mb.mat(8); mb.box(-2.2, 0, 2.6, 0.3, 3.4, 0.3, C(0xc02a2a)); mb.box(2.2, 0, 2.6, 0.3, 3.4, 0.3, C(0xc02a2a)); mb.box(0, 3.2, 2.6, 5.4, 0.3, 0.4, C(0xc02a2a)); mb.box(0, 2.7, 2.6, 4.6, 0.2, 0.3, C(0x2a2a2a)); }
    mb.setM(null); col(s.x, s.z, 1); lights.push({ x: s.x, y: y + 2.2, z: s.z, r: 9, c: ec, i: 1.4 });
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + rot; col(s.x + Math.cos(a) * 3.6, s.z + Math.sin(a) * 3.6, 0.45); }
  }
  if (s.type === 'graveyard') {
    mb.mat(10); const R0 = s.r - 1; for (let k = 0; k < 40; k++) { const a = k / 40 * 6.28; if (k % 10 === 0) continue; mb.box(s.x + Math.cos(a) * R0, y, s.z + Math.sin(a) * R0, 0.08, 1.4, 0.08, C(0x2a2a2e)); }
    mb.mat(9); for (let k = 0; k < 16; k++) { const a = rnd() * 6.28, r = 2 + rnd() * (s.r - 5), gx = s.x + Math.cos(a) * r, gz = s.z + Math.sin(a) * r; if (dist2(gx, gz, s.x + 4, s.z - 4) < 16) continue; mb.setM(M4.trs(gx, y, gz, (rnd() - 0.5) * 0.25, rnd() * 0.6, (rnd() - 0.5) * 0.2, 1, 1, 1)); if (rnd() < 0.5) mb.rbox(0, 0, 0, 0.7, 1.0, 0.18, stone.map(v => v * 0.8), 0.4); else { mb.box(0, 0, 0, 0.14, 1.3, 0.14, stone.map(v => v * 0.75)); mb.box(0, 0.85, 0, 0.7, 0.14, 0.14, stone.map(v => v * 0.75)); } mb.mat(0).box(0, 0, 0.5, 0.6, 0.06, 1.2, C(0x4a3a2a)).mat(9); mb.setM(null); }
    // mausoleum
    const mx = s.x + 4, mz = s.z - 4; mb.setM(M4.trs(mx, y, mz, 0, rot, 0, 1, 1, 1)); mb.bbox(0, 0, 0, 3.4, 2.6, 3.4, stone.map(v => v * 0.7), 0.08); mb.mat(0).roof(0, 2.6, 0, 4, 4, 1.4, C(0x3a3a44)); mb.box(0, 0, 1.72, 1.2, 1.9, 0.05, C(0x0a0a0c)); mb.glow(1).box(0, 2.1, 1.74, 0.3, 0.3, 0.04, [0.6, 1, 0.7]).glow(0); mb.setM(null); col(mx, mz, 2.2);
    const cp = M4.pt(M4.trs(mx, y, mz, 0, rot, 0, 1, 1, 1), 0, 0, 2.6); chests.push({ x: cp[0], z: cp[2], rot, rich: true, guard: 'night' });
    lights.push({ x: s.x, y: y + 1.5, z: s.z, r: 12, c: [0.5, 0.9, 0.6], i: 0.6 });
  }
  if (s.type === 'mine') {
    mb.setM(m); mb.mat(9); mb.sphere(0, 0, -2.4, 6, 4.2, 4, 10, stone.map(v => v * 0.8), 0.3, rnd, 0);
    mb.mat(0).box(0, 0, -0.9, 2.6, 3, 1, C(0x050405)); mb.mat(8); mb.box(-1.4, 0, 0.1, 0.35, 3.3, 0.35, wood); mb.box(1.4, 0, 0.1, 0.35, 3.3, 0.35, wood); mb.box(0, 3.1, 0.1, 3.4, 0.4, 0.4, wood);
    mb.mat(10); for (const sx of [-0.45, 0.45]) mb.box(sx, 0.02, 3, 0.08, 0.08, 7, C(0x5a5a62)); for (let k = 0; k < 8; k++) mb.box(0, 0, 0 + k * 0.9, 1.3, 0.06, 0.18, wood);
    mb.mat(8).bbox(0, 0.3, 4.5, 1.2, 0.8, 1.6, C(0x5a4a3a), 0.05); mb.mat(9); for (let k = 0; k < 6; k++) mb.sphere((rnd() - 0.5) * 0.8, 1.1, 4.5 + (rnd() - 0.5) * 1, 0.22, 0.18, 0.22, 6, C(0x4a4442)); for (const sx of [-0.55, 0.55]) for (const sz of [4, 5]) mb.mat(10).cyl(sx, 0.2, sz, 0.22, 0.22, 0.1, 8, C(0x3a3a40));
    mb.mat(0); mb.glow(2.2).sphere(-1.4, 2.6, 0.4, 0.15, 0.2, 0.15, 6, [1, 0.7, 0.3]).sphere(1.4, 2.6, 0.4, 0.15, 0.2, 0.15, 6, [1, 0.7, 0.3]).glow(0);
    // ore veins in the rock face
    s.veins = []; for (let k = 0; k < 4; k++) { const vx = -3.5 + k * 2.3 + (rnd() - 0.5), vz = -0.6 - rnd() * 1.4, vc = [C(0xc08a5a), C(0xd8d8e8), C(0x8ae0ff), C(0xffd34a)][k]; mb.mat(9).sphere(vx, 0.5, vz + 1.2, 0.7, 0.6, 0.6, 7, stone.map(v => v * 0.7)); mb.mat(0).glow(0.6); for (let q = 0; q < 4; q++) mb.box(vx + (rnd() - 0.5) * 0.8, 0.3 + rnd() * 0.6, vz + 1.75, 0.18, 0.18, 0.08, vc); mb.glow(0); const p = P0(vx, vz + 1.9); s.veins.push({ x: p[0], z: p[2], k }); }
    mb.setM(null); const a = P0(0, -2.4); col(a[0], a[2], 4.5); for (const sx of [-1.4, 1.4]) { const p = P0(sx, 0.1); col(p[0], p[2], 0.4); lights.push({ x: p[0], y: y + 2.6, z: p[2], r: 7, c: [1, 0.7, 0.35], i: 1.1 }); }
    const cp = P0(2.6, 3); chests.push({ x: cp[0], z: cp[2], rot: rot + 0.4, rich: false });
  }
  if (s.type === 'wreck') {
    const hull = C(0x5a3e28);
    mb.setM(M4.trs(s.x, y - 0.4, s.z, 0.18, rot, 0.25, 1, 1, 1)); mb.mat(8);
    for (let k = 0; k < 9; k++) { const z0 = -5 + k * 1.2, w = 2.6 * Math.sin(Math.PI * (k + 0.5) / 9) + 0.4; mb.box(-w, 0, z0, 0.2, 2 + Math.sin(k) * 0.3, 1.1, hull.map(v => v * (0.85 + (k % 2) * 0.1))); if (k % 3) mb.box(w, 0, z0, 0.2, 1.2 + (k % 2), 1.1, hull.map(v => v * 0.9)); }
    for (let k = 0; k < 8; k++) mb.box(0, 0, -4.6 + k * 1.3, 5, 0.15, 0.25, hull.map(v => v * 0.7));
    mb.setM(M4.mul(M4.trs(s.x, y - 0.4, s.z, 0.18, rot, 0.25, 1, 1, 1), M4.trs(0.4, 0, -0.5, 0.9, 0, 0.25, 1, 1, 1))); mb.cyl(0, 0, 0, 0.22, 0.18, 7.5, 8, dark); mb.box(0, 5.5, 0, 3.2, 0.14, 0.14, dark); mb.mat(0); mb.quad([-1.5, 5.4, 0.1], [1.5, 5.4, 0.1], [1.2, 3, 0.3], [-1.3, 3.2, 0.3], C(0xd8ccb0));
    mb.setM(null); mb.mat(8); for (let k = 0; k < 5; k++) { const a = rnd() * 6.28, r = 4 + rnd() * 5; mb.setM(M4.trs(s.x + Math.cos(a) * r, y, s.z + Math.sin(a) * r, 0, rnd() * 6, 0, 1, 1, 1)); if (rnd() < 0.5) mb.bbox(0, 0, 0, 0.8, 0.7, 0.8, C(0x8a6a44), 0.05); else { mb.cyl(0, 0, 0, 0.4, 0.4, 0.9, 10, C(0x6a4a2a)); mb.mat(10).cyl(0, 0.2, 0, 0.42, 0.42, 0.08, 10, C(0x3a3a3a)).mat(8); } mb.setM(null); }
    mb.mat(0); col(s.x, s.z, 3.2); const cp = P0(3, 3); chests.push({ x: cp[0], z: cp[2], rot: rot + 1, rich: true });
  }
  if (s.type === 'witch_hut') {
    mb.setM(m); mb.mat(8); for (const [px, pz] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) mb.cyl(px, -0.5, pz, 0.18, 0.15, 2.6, 6, dark);
    mb.box(0, 2, 0, 4.6, 0.2, 4.6, wood); mb.bbox(0, 2.2, 0, 3.6, 2.4, 3.6, C(0x5a4a32), 0.04); mb.mat(0).roof(0, 4.6, 0, 4.4, 4.4, 2.2, C(0x4a5a2a)); mb.cyl(1.2, 5, 1.2, 0.25, 0.2, 1.6, 6, stone);
    mb.box(0, 2.2, 1.82, 1, 1.7, 0.05, C(0x1a1410)); mb.glow(1.6).box(-1, 3.4, 1.82, 0.6, 0.5, 0.04, [1, 0.8, 0.3]).box(1, 3.4, 1.82, 0.6, 0.5, 0.04, [0.6, 1, 0.5]).glow(0);
    mb.mat(8); for (let k = 0; k < 6; k++) { mb.box(0, 0.1 + k * 0.35, 4.1 - k * 0.3, 1, 0.1, 0.35, wood); mb.box(0, 0, 4.1 - k * 0.3, 0.08, 0.1 + k * 0.35, 0.08, dark); }
    for (const sx of [-0.55, 0.55]) { mb.setM(M4.mul(m, M4.trs(sx, 1.0, 3.35, 0.86, 0, 0, 1, 1, 1))); mb.box(0, 0, 0, 0.08, 0.12, 2.4, wood); } mb.setM(m);
    mb.mat(10).cyl(-2.2, 0, 4, 0.7, 0.55, 0.9, 10, C(0x2a2a2e)); mb.mat(0).glow(1.4).cyl(-2.2, 0.85, 4, 0.6, 0.6, 0.05, 10, [0.3, 0.9, 0.3]).glow(0);
    for (let k = 0; k < 4; k++) mb.sphere(2.6, 0.2 + k * 0.05, 3.4 + k * 0.4, 0.14, 0.18, 0.14, 6, [[0.9, 0.85, 0.8], [0.4, 0.8, 0.3], [0.8, 0.3, 0.6], [0.3, 0.5, 0.9]][k]);
    mb.setM(null); col(s.x, s.z, 2.8); const c = P0(-2.2, 4); col(c[0], c[2], 0.8); fires.push([c[0], y + 0.9, c[2]]); lights.push({ x: c[0], y: y + 1.5, z: c[2], r: 8, c: [0.4, 1, 0.4], i: 1.2 });
    const w = P0(0, 4.4); s.vendor = { x: w[0], z: w[2] };
  }
  if (s.type === 'obelisk') {
    mb.setM(m); mb.mat(9); mb.bbox(0, -0.2, 0, 5, 0.5, 5, stone.map(v => v * 0.75), 0.1); mb.bbox(0, 0.3, 0, 3.4, 0.4, 3.4, stone.map(v => v * 0.85), 0.08);
    mb.cyl(0, 0.7, 0, 0.9, 0.55, 6.5, 4, C(0x3a3640)); mb.cyl(0, 7.2, 0, 0.55, 0, 1, 4, C(0x3a3640));
    mb.mat(0).glow(1.5); for (let k = 0; k < 8; k++) mb.box(0, 1.4 + k * 0.7, 0.72 - k * 0.04, 0.3, 0.3, 0.04, [0.6, 0.5, 1]); mb.glow(0);
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.78; mb.mat(9).bbox(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2, 0.6, 1.4, 0.6, stone, 0.06); mb.mat(0).glow(1).sphere(Math.cos(a) * 3.2, 1.6, Math.sin(a) * 3.2, 0.2, 0.2, 0.2, 6, [0.6, 0.5, 1]).glow(0); }
    mb.setM(null); col(s.x, s.z, 1.1); lights.push({ x: s.x, y: y + 4, z: s.z, r: 10, c: [0.6, 0.5, 1], i: 1 });
    const cp = P0(0, -2.6); chests.push({ x: cp[0], z: cp[2], rot: rot + Math.PI, rich: true, guard: 'trial' });
  }
  if (s.type === 'nest') {
    const tw = C(0x6a5034); mb.mat(8);
    for (let k = 0; k < 60; k++) { const a = k / 60 * 6.28 * 3, r = 3.2 + Math.sin(k) * 0.6, hh = 0.3 + (k % 7) * 0.12; mb.setM(M4.trs(s.x + Math.cos(a) * r, y + hh, s.z + Math.sin(a) * r, (rnd() - 0.5) * 0.6, a, 1.57 + (rnd() - 0.5) * 0.5, 1, 1, 1)); mb.cyl(0, -1.4, 0, 0.09, 0.06, 2.8, 5, tw.map(v => v * (0.8 + rnd() * 0.3))); }
    mb.setM(null); mb.mat(0).cyl(s.x, y + 0.2, s.z, 3, 2.6, 0.3, 14, C(0x4a3a24)); for (let k = 0; k < 5; k++) mb.sphere(s.x + Math.cos(k * 1.3) * 1.1, y + 0.75, s.z + Math.sin(k * 1.3) * 1.1, 0.42, 0.55, 0.42, 9, [0.92, 0.88, 0.78].map(v => v - (k % 2) * 0.1));
    for (let k = 0; k < 10; k++) { const a = rnd() * 6.28, r = 4 + rnd() * 4; mb.sphere(s.x + Math.cos(a) * r, y + 0.05, s.z + Math.sin(a) * r, 0.12, 0.05, 0.35, 5, [0.92, 0.9, 0.82]); }
    col(s.x, s.z, 3.4);
  }
  if (s.type === 'caravan') {
    const cloth = [C(0xb0402a), C(0x3a6aa0), C(0xd0a040)][(s.seed || 0) % 3];
    for (let k = 0; k < 2; k++) { mb.setM(M4.mul(m, M4.trs(-2.5 + k * 5, 0, k ? 0.5 : -0.5, k ? 1.35 : 0, k ? 0.4 : -0.2, 0, 1, 1, 1))); mb.mat(8).bbox(0, 0.6, 0, 1.8, 0.9, 3.4, wood, 0.05); for (const sx of [-0.95, 0.95]) for (const sz of [-1.1, 1.1]) mb.cyl(sx, 0.55, sz, 0.55, 0.55, 0.12, 10, dark); mb.mat(0); for (let q = 0; q < 4; q++) { mb.setM(M4.mul(m, M4.mul(M4.trs(-2.5 + k * 5, 0, k ? 0.5 : -0.5, k ? 1.35 : 0, k ? 0.4 : -0.2, 0, 1, 1, 1), M4.trs(0, 1.5, -1.3 + q * 0.86, Math.PI / 2, 0, 0, 1, 1, 1)))); mb.cyl(0, 0, 0, 1.0, 1.0, 0.08, 10, cloth.map(v => v * 0.9)); } }
    mb.setM(m); mb.mat(8); for (let k = 0; k < 8; k++) { const a = rnd() * 6.28, r = 2 + rnd() * 5; mb.bbox(Math.cos(a) * r, 0, Math.sin(a) * r, 0.7, 0.6, 0.7, C(0xa07a4a), 0.05); }
    mb.mat(0); for (let k = 0; k < 12; k++) mb.sphere((rnd() - 0.5) * 8, 0.1, (rnd() - 0.5) * 8, 0.15, 0.12, 0.15, 5, [[0.9, 0.3, 0.2], [0.95, 0.8, 0.3], [0.5, 0.8, 0.3]][k % 3]);
    mb.setM(null); for (const sx of [-2.5, 2.5]) { const p = P0(sx, 0); col(p[0], p[2], 1.8); }
    const cp = P0(0, 2.6); chests.push({ x: cp[0], z: cp[2], rot, rich: true, guard: 'ambush' });
  }
  if (s.type === 'statue') {
    const sc = stone.map(v => v * 0.95);
    mb.setM(M4.mul(m, M4.trs(0, 0.6, 0, 0.3, 0, 1.2, 1, 1, 1))); mb.mat(9); mb.sphere(0, 2.2, 0, 2.6, 3, 2.6, 10, sc, 0.08, rnd, 0); mb.box(-1, 2.6, 2.3, 0.7, 0.35, 0.3, sc.map(v => v * 0.7)); mb.box(1, 2.6, 2.3, 0.7, 0.35, 0.3, sc.map(v => v * 0.7)); mb.box(0, 1.4, 2.4, 0.5, 1.2, 0.6, sc); mb.box(0, 4.6, 0, 3.6, 0.6, 3.6, C(0xb08a3a));
    for (let k = 0; k < 5; k++) mb.box(-1.6 + k * 0.8, 5.2, 0, 0.3, 1 + (k % 2) * 0.6, 0.3, C(0xb08a3a));
    mb.setM(m); mb.bbox(-6, 0, 1, 1.4, 1.4, 5, sc, 0.1); mb.bbox(-6, 0, 4.5, 1.6, 1.0, 2, sc, 0.1); mb.bbox(5, 0, -2, 2.2, 1.2, 2.2, sc, 0.1); mb.bbox(6.5, 0, 1, 1, 3.5, 1, sc, 0.1);
    mb.mat(0); for (let k = 0; k < 18; k++) mb.sphere((rnd() - 0.5) * 16, 0.15, (rnd() - 0.5) * 16, 0.3 + rnd() * 0.4, 0.25, 0.3 + rnd() * 0.4, 6, sc.map(v => v * 0.85));
    mb.setM(null); col(s.x, s.z, 3.4); for (const [px, pz, r] of [[-6, 1, 1], [5, -2, 1.4], [6.5, 1, 0.7]]) { const p = P0(px, pz); col(p[0], p[2], r); }
    const cp = P0(1.5, -3.4); chests.push({ x: cp[0], z: cp[2], rot, rich: true });
  }
}

// ---------------- interactions ----------------
const SHRINE_BUFFS = { fire: [{ str: 0.15 }, '+15% attack'], water: [{ def: 0.2 }, '+20% defence'], earth: [{ def: 0.12, str: 0.06 }, '+12% defence, +6% attack'], wind: [{ spd: 0.15, aspd: 0.08 }, '+15% speed, faster attacks'], light: [{ crit: 0.08 }, '+8% critical chance'], dark: [{ drain: 0.05 }, '5% lifesteal'] };
const WITCH_STOCK = [['grand_hp_potion', 260], ['grand_mp_potion', 260], ['antivenom', 50], ['vampire_draught', 220], ['swamp_ichor', 40], ['wisp_lantern', 90], ['jungle_venom', 45], ['growth_tonic', 70], ['fertilizer', 18], ['bait', 20]];
function siteNear(type, r = 6) { for (const s of STRUCTS) if (s.type === type && s.built && dist2(s.x, s.z, P.x, P.z) < (s.r + r) ** 2) return s; return null; }
function siteGuardCleared(s) { const st = siteState()[s.id] || {}; return st.cleared && nowH() - st.cleared < 48; }
{
  const _oc = openChest;
  openChest = function (s, ci) {
    const c = s.chests[ci];
    if (c.guard === 'trial' && !siteGuardCleared(s)) { UI.msg('The chest is sealed by the obelisk — complete its trial first.', '#c8b8ff'); return; }
    if (c.guard === 'ambush' && (s.live || []).some(e => !e.dead)) { UI.msg('Deal with the raiders first!', '#ff9a9a'); return; }
    if (c.guard === 'night' && (s.live || []).some(e => !e.dead)) { UI.msg('The dead guard their crypt…', '#9fe3b0'); return; }
    const n = G.loots.length; const r = _oc.apply(this, arguments);
    const bag = G.loots.length > n ? G.loots[G.loots.length - 1] : null;
    if (bag) {
      const extra = { wreck: [['drowned_doubloon', 2], ['pearl', 1], ['crab_meat', 2]], graveyard: [['grave_dust', 2], ['ectoplasm', 1], ['cursed_cloth', 1]], mine: [['iron_ore', 4], ['coal', 3], ['silver_ore', 2]], obelisk: [[`gem_${rnd1(Object.keys(GEM_KINDS))}_2`, 1], ['arcane_dust', 4]], caravan: [['ancient_coin', 2], ['silk', 1], [rnd1(['strawberry', 'melon', 'corn', 'grape']), 4]], statue: [['ancient_coin', 3], ['golden_idol', 1]] }[s.type];
      if (extra) for (const [id, n2] of extra) if (ITEMS[id] && Math.random() < 0.7) bag.items.push([id, n2]);
      if (s.type !== 'bandit' && s.type !== 'camp' && Math.random() < 0.2) bag.items.push([makeTreasureMap()]);
    }
    return r;
  };
  const _fi = findInteract;
  findInteract = function () {
    const r = _fi();
    if (r && r.type !== 'companion' && r.type !== 'fish') return r;
    if (G.scene !== 'world' || G.dun) return r;
    for (const s of STRUCTS) {
      if (!s.built || dist2(s.x, s.z, P.x, P.z) > (s.r + 6) ** 2) continue;
      const st = siteState()[s.id] || {};
      if (s.type === 'shrine' && dist2(s.x, s.z, P.x, P.z) < 3.2 * 3.2) return { type: 'site', s, act: 'pray', label: st.prayed === G.day ? `⛩️ ${EL[s.el].name} Shrine — you already prayed today` : `⛩️ Pray at the ${EL[s.el].name} Shrine (${SHRINE_BUFFS[s.el][1]})` };
      if (s.type === 'mine') for (const v of s.veins || []) if (dist2(v.x, v.z, P.x, P.z) < 2.2 * 2.2) return { type: 'site', s, v, act: 'mine', label: (st.veins || {})[v.k] === G.day ? '⛏️ Vein exhausted — returns tomorrow' : '⛏️ Mine the ore vein' };
      if (s.type === 'witch_hut' && s.vendor && dist2(s.vendor.x, s.vendor.z, P.x, P.z) < 3 * 3) return { type: 'site', s, act: 'witch', label: '🧙 Trade with the Hedge Witch' };
      if (s.type === 'obelisk' && dist2(s.x, s.z, P.x, P.z) < 3.4 * 3.4 && !s.trial) return { type: 'site', s, act: 'trial', label: siteGuardCleared(s) ? '🗿 The obelisk is quiet (trial complete)' : '🗿 Touch the obelisk — begin its trial' };
      if (s.type === 'nest' && dist2(s.x, s.z, P.x, P.z) < 4 * 4) return { type: 'site', s, act: 'eggs', label: st.eggs === G.day ? '🪺 No eggs left today' : (s.live || []).some(e => !e.dead) ? '🪺 The guardian is watching…' : '🪺 Take a giant egg' };
    }
    return r;
  };
  const _di = doInteract;
  doInteract = function () {
    const it = G.interact; if (!it || it.type !== 'site') return _di();
    const s = it.s, S = siteState(), st = S[s.id] || (S[s.id] = {});
    if (it.act === 'pray') { if (st.prayed === G.day) return UI.msg('The shrine is silent until tomorrow.', '#aaaaaa'); st.prayed = G.day; const [b, txt] = SHRINE_BUFFS[s.el]; addBuff(P.buffs, 'shrine', b, 600); emit(s.x, s.y + 2, s.z, 50, EL[s.el].col, { speed: 3, up: 4, life: 1.2 }); AUDIO.sfx('ult', 0.5); UI.toast(`⛩️ Blessing of ${EL[s.el].name}: ${txt} for 10 minutes`, '#ffd34a'); achEvent('shrine'); return; }
    if (it.act === 'mine') {
      st.veins = st.veins || {}; if (st.veins[it.v.k] === G.day) return UI.msg('This vein is exhausted. Come back tomorrow.', '#aaaaaa');
      st.veins[it.v.k] = G.day; const lv = areaLevel(s.x, s.z), ore = [['iron_ore', 3], ['silver_ore', 2], ['crystal', 2], ['mithril_ore', lv > 20 ? 2 : 1]][it.v.k];
      addItem(P, ore[0], ore[1] + ((Math.random() * 2) | 0)); if (Math.random() < 0.25) addItem(P, `gem_${rnd1(Object.keys(GEM_KINDS))}_1`, 1); if (Math.random() < 0.4) addItem(P, 'coal', 2);
      craftXp('smith', 4); emit(it.v.x, s.y + 1, it.v.z, 20, [0.8, 0.7, 0.6], { speed: 3, up: 3, life: 0.6 }); AUDIO.sfx('craft', 0.6); UI.msg(`⛏️ You mined ${ore[1]}+ ${ITEMS[ore[0]].name}.`, '#ffd34a'); return;
    }
    if (it.act === 'witch') return UI.witchShop(s);
    if (it.act === 'trial') { if (siteGuardCleared(s)) return UI.msg('The runes are dark. Return in a couple of days.', '#aaaaaa'); s.trial = { wave: 0, t: 1.5 }; UI.toast('🗿 The obelisk awakens — survive three waves!', '#c8b8ff'); AUDIO.sfx('boom', 0.7); return; }
    if (it.act === 'eggs') { if (st.eggs === G.day) return UI.msg('You took the last egg today.', '#aaaaaa'); if ((s.live || []).some(e => !e.dead)) return UI.msg('Defeat the nest\'s guardian first!', '#ff9a9a'); st.eggs = G.day; addItem(P, 'giant_egg', 1 + (Math.random() < 0.4 ? 1 : 0)); AUDIO.sfx('pickup'); UI.msg('🥚 You took a Giant Egg. (Cook it into a Giant Omelette!)', '#ffd34a'); return; }
  };
}
UI.witchShop = function (s) {
  const d = h('div', 'list'); d.appendChild(h('p', '', '<i>"Mind the cauldron, dearie. Everything here bites back a little."</i>'));
  for (const [id, price] of WITCH_STOCK) { if (!ITEMS[id]) continue; const I = ITEMS[id], row = h('div', 'row' + (P.gold < price ? ' off' : ''), `<span class="big">${I.icon}</span><div><b>${I.name}</b><small>${I.desc || ''}</small></div><span class="price">${price}g</span>`); row.appendChild(this.qty(Math.min(Math.floor(P.gold / price), bagRoomFor(id)), n => { P.gold -= price * n; addItem(P, id, n); AUDIO.sfx('buy'); this.witchShop(s); }, { label: 'Buy', key: 'wt:' + id })); d.appendChild(row); }
  const sell = h('div', 'row', '<span class="big">🗺️</span><div><b>Treasure Map</b><small>"Found it in a frog."</small></div><span class="price">900g</span>'); sell.appendChild(this.btn('Buy', () => { if (P.gold < 900) return UI.msg('Not enough gold.', '#ff9a9a'); if (addItem(P, makeTreasureMap())) return UI.msg('Bag full.', '#ff9a9a'); P.gold -= 900; this.witchShop(s); }, 'small gold')); d.appendChild(sell);
  this.open('🧙 Hedge Witch', d, { pause: true, id: 'shop' });
};

// ---------------- site encounters ----------------
function siteSpawn(s, type, lv, elite, r = 5) { const a = Math.random() * 6.28, rr = 2 + Math.random() * r, e = spawnMonster(type, s.x + Math.cos(a) * rr, s.z + Math.sin(a) * rr, lv, null, 'enemy', { elite }); e.camp = s; e.homeX = s.x; e.homeZ = s.z; (s.live = s.live || []).push(e); return e; }
function wildSitesTick(dt) {
  if (NET.isGuest() || G.scene !== 'world' || G.dun) return;
  const players = playersInWorld(); if (!players.length) return;
  const S = siteState(), night = isNight(G.time);
  for (const s of STRUCTS) {
    if (!STRUCT_DEF[s.type] || ['bandit', 'camp', 'ruins', 'tower', 'lair', 'fields', 'dungeon'].includes(s.type)) continue;
    const near = players.some(p => dist2(p.x, p.z, s.x, s.z) < 45 * 45), far = players.every(p => dist2(p.x, p.z, s.x, s.z) > 110 * 110);
    s.live = (s.live || []).filter(e => !e.dead);
    if (far) { for (const e of s.live) e.dead = e.silent = true; s.live = []; s.spawnedDay = null; s.trial = null; continue; }
    const st = S[s.id] || (S[s.id] = {}), lv = scaledLevel(s.x, s.z) + 1;
    if (!near) continue;
    const once = key => { if (s[key] === G.day) return false; s[key] = G.day; return true; };
    if (s.type === 'graveyard' && night && once('spawnedDay')) { for (let k = 0; k < 4; k++) siteSpawn(s, rnd1(['skeleton', 'skeleton', 'bone_archer', 'marsh_hag']), lv, k === 0 ? 1 : 0, 7); UI.msg('🪦 The dead stir in the old graveyard…', '#9fe3b0'); }
    if (s.type === 'mine' && once('spawnedDay')) for (let k = 0; k < 3; k++) siteSpawn(s, pickLocal(s.x, s.z, M => ['golem', 'spider', 'slime', 'yeti', 'scorpion'].includes(M.base)), lv, k === 0 ? 1 : 0, 6);
    if (s.type === 'wreck' && once('spawnedDay')) { for (let k = 0; k < 3; k++) siteSpawn(s, rnd1(['mudshell_crab', 'deep_fishman', 'kelp_serpent'].filter(t => MONSTERS[t])), lv, 0, 6); }
    if (s.type === 'nest' && once('spawnedDay') && st.eggs !== G.day) { const g = siteSpawn(s, pickLocal(s.x, s.z, M => M.base === 'hawk' || M.base === 'drake') , lv + 3, 2, 2); g.name = `Nest Guardian ${g.name}`; UI.msg('🪺 A great beast guards its nest!', '#ffb070'); }
    if (s.type === 'caravan' && once('spawnedDay')) { const R = campRoster(s); for (let k = 0; k < 4; k++) siteSpawn(s, R[k % 3], lv, k === 0 ? 1 : 0, 6); UI.msg('🛒 Raiders are picking over a wrecked caravan!', '#ff9a6a'); }
    if (s.type === 'obelisk' && s.trial) {
      const T = s.trial; T.t -= dt;
      if (T.t <= 0 && !s.live.length) {
        if (T.wave >= 3) { s.trial = null; st.cleared = nowH(); UI.toast('🗿 Trial complete! The sealed chest opens.', '#c8b8ff'); AUDIO.sfx('ach'); achEvent('obelisk'); }
        else { T.wave++; T.t = 2; const n = 2 + T.wave; for (let k = 0; k < n; k++) siteSpawn(s, pickLocal(s.x, s.z), lv + T.wave, T.wave === 3 && k === 0 ? 2 : k === 0 ? 1 : 0, 6); UI.toast(`🗿 Wave ${T.wave} of 3`, '#c8b8ff'); emit(s.x, s.y + 5, s.z, 50, [0.6, 0.5, 1], { speed: 6, up: 3, life: 1 }); }
      }
    }
  }
}
{
  const _up = updateProjs;
  updateProjs = function (dt) { const r = _up.apply(this, arguments); try { if (G.started && P) wildSitesTick(dt); } catch (e) { console.error(e); } return r; };
}

// ---------------- wildcraft smithing tab ----------------
function doWildcraft(R) {
  if (craftSkill('smith').lv < R.lv) return UI.msg(`Needs Smithing level ${R.lv}.`, '#ff9a9a');
  if (!hasMats(R.need)) return UI.msg('Missing materials.', '#ff9a9a');
  takeMats(R.need);
  const tier = clamp(Math.floor(P.lv / 7) + 1, 1, MAX_TIER - 1);
  let it;
  if (R.slot === 'weapon') { const ws = CLASS_WEAPONS[P.cls], w = ws[0]; it = makeWeapon(w, tier); it.name = `${R.name} ${(WEAPON_DEFS[it.wtype] && WEAPON_DEFS[it.wtype].label) || 'Weapon'}`; if (it.atk) it.atk = Math.round(it.atk * 1.12); }
  else { it = makeArmor(R.slot, tier); it.name = R.name; if (it.def) it.def = Math.round(it.def * 1.1); }
  it.bonus = Object.assign({}, it.bonus || {}); for (const k in R.bonus) it.bonus[k] = (it.bonus[k] || 0) + R.bonus[k] + Math.floor(tier / 2);
  it.crafted = P.name; it.wild = R.id; it.desc = R.desc;
  if (addItem(P, it)) dropAtFeet(it, 1);
  craftXp('smith', 14 + R.lv * 4); achEvent('smith'); AUDIO.sfx('craft');
  UI.toast(`⚒️ Crafted ${it.name}!`, '#ffd34a');
}
{
  const _sp = UI.smithPanel;
  UI.smithPanel = function (tab) {
    const t = tab || this._smithTab || 'forge';
    if (t !== 'wild') { _sp.call(this, tab); const tabs = this.modal.querySelector('.subtabs'); if (tabs) tabs.appendChild(this.btn('🐾 Wildcraft', () => this.smithPanel('wild'))); return; }
    _sp.call(this, 'smelt'); this._smithTab = 'wild';
    const d = this.modal.querySelector('.list.craft'); if (!d) return;
    while (d.children.length > 2) d.removeChild(d.lastChild);
    const tabs = d.querySelector('.subtabs'); if (tabs) { for (const b of tabs.querySelectorAll('button')) b.classList.remove('on'); const w = this.btn('🐾 Wildcraft', () => this.smithPanel('wild'), 'on'); tabs.appendChild(w); }
    d.appendChild(h('p', 'dim', `Turn the parts of wild beasts into trophy gear. Pieces come out at <b>${TIERS[clamp(Math.floor(P.lv / 7) + 1, 1, MAX_TIER - 1)].name}</b> tier (rises with your level) with bonus stats. Tan hides into Wild Leather and smelt Magma/Prism Ingots in "Smelt & tan".`));
    for (const R of WILDCRAFT) {
      const ok = hasMats(R.need) && craftSkill('smith').lv >= R.lv;
      const icon = R.slot === 'weapon' ? '⚔️' : { head: '⛑️', body: '🦺', feet: '👢', acc: '📿', shield: '🛡️' }[R.slot];
      const row = h('div', 'row' + (ok ? '' : ' off'), `<span class="big">${icon}</span><div><b>${R.name}${R.slot === 'weapon' ? ' (your class weapon)' : ''}</b><small>${R.desc} · ${Object.entries(R.bonus).map(([k, v]) => `${k.toUpperCase()} +${v}`).join(', ')} · Smithing ${R.lv}</small><small>${needHTML(R.need)}</small></div>`);
      row.appendChild(this.btn('Craft', () => { doWildcraft(R); this.smithPanel('wild'); }, 'small' + (ok ? ' gold' : '')));
      d.appendChild(row);
    }
    this._reopen = () => this.smithPanel('wild');
  };
}
