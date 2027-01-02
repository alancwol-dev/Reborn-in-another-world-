// ============================================================================
//  HOMES V — building with the new sets: dungeon-material sets, town-house
//  extensions and inside walls, upgrading a piece in place, copying, stacked
//  roofs, coloured light, room moods, the sculpted realm and the build menu
// ============================================================================
const DUNGEON_SETS = [ // tier = comfort level that unlocks the set
  { k: 'silk', name: 'Spider Silk', icon: '🕸️', tier: 1, cost: { spider_silk: 2, stone_chunk: 1 }, gold: 40, from: 'spider nests' },
  { k: 'bone', name: 'Ossuary', icon: '💀', tier: 1, cost: { bone_shard: 2, stone_chunk: 1 }, gold: 40, from: 'crypts and ossuaries' },
  { k: 'grove', name: 'Living Wood', icon: '🌿', tier: 2, cost: { living_wood: 1, timber: 1 }, gold: 60, from: 'groves' },
  { k: 'sand', name: 'Sun Tomb', icon: '🏺', tier: 2, cost: { scarab_shell: 2, stone_chunk: 1 }, gold: 70, from: 'desert tombs' },
  { k: 'frost', name: 'Everfrost', icon: '❄️', tier: 3, cost: { frost_crystal: 2 }, gold: 90, from: 'frozen dungeons' },
  { k: 'coral', name: 'Drowned Temple', icon: '🪸', tier: 3, cost: { coral_branch: 1, stone_chunk: 2 }, gold: 100, from: 'sunken dungeons' },
  { k: 'fungal', name: 'Glowcap', icon: '🍄', tier: 4, cost: { spore_cap: 3 }, gold: 130, from: 'fungal caves' },
  { k: 'magma', name: 'Magma Forge', icon: '🌋', tier: 5, cost: { obsidian_shard: 1, magma_core: 1 }, gold: 220, from: 'volcanic dungeons' },
  { k: 'prism', name: 'Prism Geode', icon: '🔮', tier: 6, cost: { geode: 2 }, gold: 280, from: 'crystal caverns' },
];
const ALL_SETS = MAT_TIERS.map((T, i) => ({ ...T, tier: i })).concat(DUNGEON_SETS), SET_BY = Object.fromEntries(ALL_SETS.map(s => [s.k, s]));
const SET_KINDS = {
  floor: { name: 'Floor', kind: 'floor', mul: 1, icon: '▦' }, wall: { name: 'Wall', kind: 'wall', mul: 1.5, icon: '🧱' }, window: { name: 'Window', kind: 'wall', mul: 1.5, icon: '🪟', window: true }, door: { name: 'Doorway', kind: 'wall', mul: 1.5, icon: '🚪', door: true },
  rail: { name: 'Railing', kind: 'wall', mul: 0.7, icon: '🚧', low: true }, pillar: { name: 'Pillar', kind: 'pillar', mul: 1, icon: '🏛️' }, ceil: { name: 'Ceiling / Upper Floor', kind: 'ceil', mul: 1.5, icon: '⬛' }, stair: { name: 'Stairs', kind: 'stair', mul: 3, icon: '🪜' }, roof: { name: 'Sloped Roof', kind: 'roof', mul: 1, icon: '🔺' },
};
for (const T of ALL_SETS) for (const tk in SET_KINDS) {
  const id = `t_${tk}_${T.k}`, K = SET_KINDS[tk]; if (BUILD_PIECES[id]) { if (tk === 'ceil') BUILD_PIECES[id].light = true; continue; }
  const cost = {}; for (const m in T.cost) cost[m] = Math.ceil(T.cost[m] * K.mul);
  BUILD_PIECES[id] = { name: `${T.name} ${K.name}`, icon: K.icon, cost, gold: Math.round(T.gold * K.mul), kind: K.kind, door: K.door, low: K.low, window: K.window, tier: T.tier, tset: T.k, tkind: tk, light: tk === 'ceil' || tk === 'pillar' ? true : undefined };
}
BUILD_PIECES.roof_wood.name = 'Flat Roof Tile'; BUILD_PIECES.roof_slate.name = 'Flat Slate Roof';
{ // the build lists: sets, blueprints and luminous pieces have their own tabs
  const _u = pieceUnlocked; pieceUnlocked = k => !(BUILD_PIECES[k] && BUILD_PIECES[k].lum) && _u(k);
  const _c = comfortUnlocksAt; comfortUnlocksAt = L => { const o = _c(L); for (const s of DUNGEON_SETS) if (s.tier === L) o.push(`${s.icon} ${s.name} building set`); for (const k in BUILD_PIECES) if (BUILD_PIECES[k].lum && BUILD_PIECES[k].creq === L) o.push(`${BUILD_PIECES[k].icon} ${BUILD_PIECES[k].name}`); return o; };
}
// ---------------- room finishes use the same surfaces ----------------
const hx3 = c => c.map(v => Math.round(clamp(v, 0, 1) * 255)).reduce((a, v) => a * 256 + v, 0);
const FIN_COST = { floor: [10, 900], wall: [12, 1000], ceiling: [10, 900] };
for (const s of DUNGEON_SETS) for (const kind of ['floor', 'wall', 'ceiling']) { const cost = {}; for (const m in s.cost) cost[m] = s.cost[m] * (kind === 'wall' ? 8 : 6); FINISHES[kind]['d_' + s.k] = { name: s.name, col: hx3(HD.mix(HSETS[s.k].c, HSETS[s.k].g, 0.3)), beam: 0x333333, mat: 9, cost, gold: 500 + s.tier * 650, tier: s.tier, gated: true }; }
const FIN_SET = { wood: 'oak', dark: 'oak', panel: 'oak', iron: 'iron', crystal_f: 'crystal', gilded_f: 'gilded', celestial_f: 'celestial', abyssal_f: 'abyssal', iron_w: 'iron', crystal_w: 'crystal', gilded_w: 'gilded', celestial_w: 'celestial', abyssal_w: 'abyssal' };
function finishSet(kind, id) { // [key, palette]
  const k = String(id || '').startsWith('d_') ? id.slice(2) : FIN_SET[id] || (HSETS[id] ? id : 'plaster'), S = HSETS[k];
  if (id === 'dark') return ['oak', { ...S, fc: [0.2, 0.125, 0.08] }];
  if (id === 'sage') return ['plaster', { ...S, c: [0.47, 0.57, 0.42], paper: [0.75, 0.8, 0.62] }]; if (id === 'royal') return ['plaster', { ...S, c: [0.16, 0.22, 0.46], d: [0.2, 0.12, 0.08], paper: [0.85, 0.66, 0.28] }];
  return [k, S];
}
// ---------------- meshes ----------------
const setMeshCache = {}, lowMeshCache = {};
function buildHomeMesh(id, v = 0) {
  const B = BUILD_PIECES[id], as = B && B.tset ? [B.tset, B.tkind] : PIECE_AS[id], mb = new HMB(), K = homeKit(mb, 11 + v * 57 + id.length * 7); K.v = v;
  if (as) HOME_KINDS[as[1]](K, HSETS[as[0]], as[0]); else HOME_HD[id](K);
  mb.setM(null); return mb.build();
}
{
  const _fm = furnitureMesh; let _MB = MB;
  furnitureMesh = function (id, v = 0) {
    const B = BUILD_PIECES[id];
    if (HOME_HD[id] || PIECE_AS[id] || (B && B.tset)) { const key = id + '|' + v; return setMeshCache[key] || (setMeshCache[key] = buildHomeMesh(id, v)); }
    if (furnMeshCache[id]) return furnMeshCache[id];
    _MB = MB; MB = HMB; try { return _fm(id); } finally { MB = _MB; }   // older models get softened edges and rounder shapes
  };
  lowHomeMesh = function (id) { // plain version for things far away
    if (lowMeshCache[id]) return lowMeshCache[id]; if (BUILD_PIECES[id] && BUILD_PIECES[id].tset) return (lowMeshCache[id] = lowSet(BUILD_PIECES[id]));
    const B = BUILD_PIECES[id], keep = furnMeshCache[id]; let m = null;
    if (HOME_MESH[id] || !B || !B.tset) { delete furnMeshCache[id]; try { m = _fm(id); } catch (e) { } if (keep) furnMeshCache[id] = keep; else delete furnMeshCache[id]; }
    if (!m || !m.count) m = furnitureMesh(id);
    return (lowMeshCache[id] = m);
  };
}
var lowHomeMesh;
function lowSet(B) { // the same piece in a few flat faces, same surface and colours
  const mb = new MB(), S = HSETS[B.tset], k = B.tkind, c = S.c, d = S.d[0] + S.d[1] < 0.3 ? S.d.map(v => v * 1.8) : S.d, cm = () => mb.mat(S.cm[0], S.cm[1]), dm = () => mb.mat(S.dm[0] || 9, S.dm[1]), hole = wallHole(k);
  if (k === 'floor') { cm(); mb.box(0, 0, 0, 2, 0.12, 2, c); } else if (k === 'ceil') { cm(); mb.box(0, 2.86, 0, 2, 0.15, 2, c); mb.glow(0.9).box(0, 2.35, 0, 0.2, 0.3, 0.2, S.g).glow(0); }
  else if (k === 'pillar') { cm(); mb.cyl(0, 0.2, 0, 0.27, 0.25, 2.6, 8, c); dm(); mb.box(0, 0, 0, 0.78, 0.25, 0.78, d); mb.box(0, 2.75, 0, 0.78, 0.25, 0.78, d); } else if (k === 'rail') { dm(); mb.box(0, 0, -0.9, 2, 1.02, B.tset === 'stone' || S.cm[0] > 14 ? 0.26 : 0.08, d); }
  else if (k === 'stair') { cm(); for (let i = 0; i < 6; i++) mb.box(0, 0, 1 - (i + 0.5) / 3, 1.7, (i + 1) * 0.5, 0.34, c); } else if (k === 'roof') { dm(); mb.setM(M4.trs(0, 3, 1, Math.atan2(1.2, 2), 0, 0, 1, 1, 1)); mb.box(0, -0.05, -1.166, 2, 0.14, 2.33, { oak: [0.42, 0.26, 0.15], stone: [0.3, 0.33, 0.38], gilded: [0.85, 0.6, 0.2] }[B.tset] || S.d.map((v, i) => v * 0.7 + c[i] * 0.3)); mb.setM(null); }
  else { cm(); if (!hole) mb.box(0, 0, -0.9, 2, 3, 0.26, c); else { for (const s of [-1, 1]) mb.box(s * 0.8, 0, -0.9, 0.4, 3, 0.26, c); mb.box(0, 2.3, -0.9, 1.2, 0.7, 0.26, c); if (k === 'window') { mb.box(0, 0, -0.9, 1.2, 0.92, 0.26, c); mb.glow(0.3).box(0, 0.92, -0.9, 1.16, 1.38, 0.04, S.lit > 0.3 ? S.g.map(v => v * 0.6) : [0.5, 0.45, 0.3]).glow(0); } } dm(); mb.box(0, 0, -0.9, k === 'door' ? 0.01 : 2.02, 0.16, 0.34, d); mb.box(0, 2.86, -0.9, 2.02, 0.17, 0.36, d); }
  mb.mat(0); return mb.build();
}
// ---------------- light ----------------
function homeLights(it, fp, y0) {
  const out = [], B = it.k === 'b' ? BUILD_PIECES[it.id] : null, add = (x, y, z, r, c, i) => { const p = M4.pt(M4.trs(fp.cx, y0, fp.cz, 0, fp.ry, 0, 1, 1, 1), x, y, z); out.push({ x: p[0], y: p[1], z: p[2], r, c, i }); };
  const L = HOME_LIT[it.id], as = B && B.tset ? [B.tset, B.tkind] : PIECE_AS[it.id];
  if (L) add(0, L[1] || 1.5, L[4] || 0, L[2] || 8, L[0], (L[3] ?? 1) * 0.8);
  else if (as) { const S = HSETS[as[0]], k = as[1]; if (k === 'ceil') add(0, 2.35, 0, 8.5, S.g, 1.1); else if (k === 'pillar') add(0, 1.8, 0, 6.5, S.g, 0.75); else if (k === 'door') add(0, 2.2, 0, 6, S.g, 0.6); else if (S.lit > 0.5) add(0, k === 'floor' ? 0.4 : 1.4, k === 'floor' ? 0 : -0.5, 5, S.g, 0.32 * S.lit); }
  else if ((B && B.light) || (it.k === 'f' && FURNITURE[it.id].light)) add(0, 1.5, 0, 8, [1, 0.72, 0.4], 0.9);
  return out;
}
function mergeLights(list) { // neighbours of one colour become one stronger light: only the nearest dozen can shine at once
  const out = []; for (const l of list) { const m = out.find(o => Math.abs(o.y - l.y) < 1.6 && Math.hypot(o.x - l.x, o.z - l.z) < 2.9 && Math.abs(o.c[0] - l.c[0]) + Math.abs(o.c[1] - l.c[1]) + Math.abs(o.c[2] - l.c[2]) < 0.35); if (!m) { out.push({ ...l }); continue; } const w = l.i / (l.i + m.i); m.x += (l.x - m.x) * w; m.y += (l.y - m.y) * w; m.z += (l.z - m.z) * w; m.r = Math.max(m.r, l.r) + 0.2; m.i = Math.min(1.9, Math.hypot(m.i, l.i)); }
  const at = o => out.reduce((v, l) => { const d = Math.hypot(l.x - o.x, l.z - o.z, l.y - o.y); return d < l.r ? v + l.i * (1 - d / l.r) ** 2 : v; }, 0), k = out.map(o => Math.min(1, 1.15 / at(o)));   // many lamps in one room share the work instead of whiting it out
  out.forEach((o, i) => { o.i *= k[i]; }); return out;
}
let ROOM_LIGHTS = [];
{
  const _rc = rebuildSceneColliders;
  rebuildSceneColliders = function () {
    _rc.apply(this, arguments); const hd = homeData(); if (!hd) return; const L = [];
    for (const it of hd.items) { if (it.k === 'f' ? !FURNITURE[it.id] : !BUILD_PIECES[it.id]) continue; L.push(...homeLights(it, itemFootprint(it), (it.ly || 0) * 3)); }
    sceneLights = mergeLights(L.concat(G.scene === 'house' ? ROOM_LIGHTS : []));
    const block = (it, r) => { const fp = itemFootprint(it); sceneColliders.push({ x: fp.cx, z: fp.cz, r, ly: it.ly || 0 }); };
    for (const it of hd.items) if (it.id === 'giant_shroom') block(it, 0.35); else if (it.id === 'dragon_statue') block(it, 0.85);
    if (G.scene === 'realm') realmDeco();
  };
}
// how bright the room is without its lamps
const HOUSE_MOODS = { bright: ['☀️ Bright', { sunCol: [0.55, 0.48, 0.38], sky: [0.5, 0.44, 0.4], ground: [0.32, 0.26, 0.2] }], evening: ['🌇 Evening', { sunCol: [0.34, 0.28, 0.23], sky: [0.34, 0.3, 0.3], ground: [0.22, 0.18, 0.15], exposure: 0.92 }], candle: ['🕯️ Lamplight', { sunCol: [0.17, 0.14, 0.14], sky: [0.19, 0.17, 0.2], ground: [0.12, 0.1, 0.1], exposure: 1 }], night: ['🌌 Glow only', { sunCol: [0.05, 0.055, 0.09], sky: [0.09, 0.09, 0.14], ground: [0.06, 0.055, 0.08], exposure: 1.08, grade: [1, 0.99, 1.04] }] };
function houseEnv() { const hd = homeData(); return (HOUSE_MOODS[hd && hd.mood] || HOUSE_MOODS.evening)[1]; }
// ---------------- the room itself ----------------
const HOUSE_SIZES = [
  { w: 14, d: 10, name: 'Cottage' },
  { w: 16, d: 12, name: 'Townhouse', cost: { timber: 30, stone_chunk: 20 }, gold: 3000, creq: 1 },
  { w: 20, d: 16, name: 'Large house', cost: { timber: 60, stone_chunk: 50, iron_ore: 20 }, gold: 12000, creq: 2 },
  { w: 24, d: 20, name: 'Manor', cost: { marble: 30, enchanted_wood: 20 }, gold: 45000, creq: 4 },
  { w: 28, d: 24, name: 'Great hall', cost: { marble: 50, gold_ingot: 15, celestial_shard: 6 }, gold: 140000, creq: 5 },
];
function applyHouseSize() { const hd = homeData(); if (G.scene !== 'house' || G.sceneCity === '__guild' || G.sceneCity === '__shop' || !hd) return; const z = HOUSE_SIZES[clamp(hd.size | 0, 0, HOUSE_SIZES.length - 1)]; ROOM.w = z.w; ROOM.d = z.d; }
function extendHouse() {
  const hd = homeData(), a = HOUSE_SIZES[hd.size | 0], b = HOUSE_SIZES[(hd.size | 0) + 1]; if (!b) return false;
  if (comfortTier() < b.creq) { UI.msg(`Reach ${COMFORT_LEVELS[b.creq].name} comfort first.`, '#ff9a9a'); return false; }
  if (!hasMats(b.cost) || P.gold < b.gold) { UI.msg('Not enough materials or gold.', '#ff9a9a'); return false; }
  takeMats(b.cost); P.gold -= b.gold; const dx = (b.w - a.w) / 2, dz = (b.d - a.d) / 2;
  for (const it of hd.items) if (it.k === 'f') { const fp = itemFootprint(it), sx = fp.cx - fp.w / 2 < -a.w / 2 + 0.6 ? -1 : fp.cx + fp.w / 2 > a.w / 2 - 0.6 ? 1 : 0, sz = fp.cz - fp.d / 2 < -a.d / 2 + 0.6 ? -1 : fp.cz + fp.d / 2 > a.d / 2 - 0.6 ? 1 : 0; it.gx += sx * dx; it.gz += sz * dz; }   // what stood against a wall stays against it
  hd.size = (hd.size | 0) + 1; applyHouseSize(); buildSceneMesh(); P.z = Math.min(P.z, ROOM.d / 2 - 1.5);
  UI.toast(`🏡 Your home is now a ${b.name} (${b.w} × ${b.d} m)!`, '#ffd34a'); AUDIO.sfx('ach', 0.7); return true;
}
{ const _eh = enterHouse; enterHouse = function (c) { const h = P.houses[c]; if (h) { const z = HOUSE_SIZES[clamp(h.size | 0, 0, 4)], r = _eh.apply(this, arguments); applyHouseSize(); if (z.w !== 14) { P.z = ROOM.d / 2 - 1.5; buildSceneMesh(); placePetsNearPlayer(); } return r; } return _eh.apply(this, arguments); }; }
function buildRoom() {
  const hd = homeData() || {}, W = ROOM.w, D = ROOM.d, [fk, FS] = finishSet('floor', hd.floor || 'wood'), [wk, WS] = finishSet('wall', hd.wall || 'plaster'), [ck, CS] = finishSet('ceiling', hd.ceiling || 'plaster');
  const mb = new HMB(), K = homeKit(mb, 77), big = W * D > 250; if (big) K.lite = true;
  const tile = (KK, fn) => { const nx = Math.round(W / 2), nz = Math.round(D / 2); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -W / 2 + 1 + i * 2, z = -D / 2 + 1 + j * 2; fn(x, z, i, j); } };
  // builders place things through K.at, which works in K.L space; raw calls use the current matrix
  tile(K, (x, z, i, j) => { K.base(K.tr(x, 0, z)); setFloor(K, FS, fk, -0.12, 0.12, i, j); if ((hd.floor || '') === 'carpet') { } });
  if (hd.floor === 'carpet') { K.base(K.tr(0, 0, 0)); mb.mat(0); mb.flat = 1; mb.box(0, 0.002, 0, W - 0.5, 0.02, D - 0.5, [0.8, 0.6, 0.25]); mb.box(0, 0.004, 0, W - 0.7, 0.022, D - 0.7, [0.42, 0.06, 0.1]); mb.flat = 0; K.grid(Math.round(W * 3), Math.round(D * 3), (u, v) => [(u - 0.5) * (W - 0.8), 0.028, (v - 0.5) * (D - 0.8)], (u, v) => { const i = Math.round(u * W * 3), j = Math.round(v * D * 3), q = (i % 6) + (j % 6); return i % 6 === 3 && j % 6 === 3 ? [0.85, 0.62, 0.25] : q === 3 || q === 9 || Math.abs((i % 6) - (j % 6)) === 3 ? [0.52, 0.1, 0.13] : [0.42, 0.055, 0.09]; }); }
  const run = (KK, m, len, x0, kinds) => { const n = Math.max(1, Math.round(len / 2)), s = len / (n * 2); for (let i = 0; i < n; i++) { const kd = kinds(i, n), L = M4.mul(m, M4.trs(x0 + (i + 0.5) * len / n, 0, 0, 0, 0, 0, s, 1, 1)); KK.base(L); KK.v = i; setFace(KK, WS, wk, kd, 3, 1); if (kd !== 'wall') { KK.base(M4.mul(L, KK.tr(0, 0, -0.06))); setLeaf(KK, WS, wk, kd); } } };
  ROOM_LIGHTS = []; const nb = Math.round(W / 2), ns = Math.round(D / 2), win = (i, n) => i === 1 || i === n - 2 || (n > 9 && (i === 4 || i === n - 5));
  run(K, K.tr(0, 0, -D / 2), W, -W / 2, (i, n) => win(i, n) ? 'window' : 'wall');
  run(K, K.tr(-W / 2, 0, 0, 0, Math.PI / 2), D, -D / 2, (i, n) => i === n >> 1 ? 'window' : 'wall'); run(K, K.tr(W / 2, 0, 0, 0, -Math.PI / 2), D, -D / 2, (i, n) => i === n >> 1 ? 'window' : 'wall');
  for (let i = 0; i < nb; i++) if (win(i, nb)) ROOM_LIGHTS.push({ x: -W / 2 + 1 + i * 2, y: 1.7, z: -D / 2 + 0.9, r: 5.5, c: WS.lit > 0.3 ? WS.g : [0.75, 0.85, 1], i: 0.5 }); for (const s of [-1, 1]) ROOM_LIGHTS.push({ x: s * (W / 2 - 0.9), y: 1.7, z: 0, r: 5.5, c: WS.lit > 0.3 ? WS.g : [0.75, 0.85, 1], i: 0.45 });
  if (WS.lit > 0.5) for (const [x, z] of [[-W / 4, -D / 2 + 0.7], [W / 4, -D / 2 + 0.7], [-W / 2 + 0.7, D / 4], [W / 2 - 0.7, D / 4]]) ROOM_LIGHTS.push({ x, y: 1.3, z, r: 7, c: WS.g, i: 0.5 * WS.lit });
  // outer shell, corner posts and the low front wall
  K.base(); mb.mat(WS.dm[0] || 9, WS.dm[1]); const tc = wk === 'abyssal' || wk === 'magma' ? K.mul(WS.d, 1.8) : WS.d, rough = K.mul(WS.c, 0.6);
  for (const sx of [-1, 1]) for (const z of [-D / 2, D / 2]) mb.box(sx * (W / 2), -0.1, z, 0.34, 3.14, 0.34, tc);
  mb.mat(9); mb.box(0, -0.12, -D / 2 - 0.3, W + 0.8, 3.2, 0.3, rough); for (const s of [-1, 1]) mb.box(s * (W / 2 + 0.3), -0.12, 0, 0.3, 3.2, D + 0.5, rough);
  mb.mat(WS.dm[0] || 9, WS.dm[1]); for (const s of [-1, 1]) { mb.box(s * (W / 4 + 0.35), -0.1, D / 2 + 0.16, W / 2 - 0.7, 0.55, 0.24, K.mul(WS.c, 0.9)); mb.box(s * (W / 4 + 0.35), 0.43, D / 2 + 0.16, W / 2 - 0.66, 0.08, 0.3, tc); } mb.mat(9).box(0, -0.16, D / 2 + 0.55, 1.9, 0.14, 1.1, [0.5, 0.46, 0.42]);
  // front wall, door and ceiling: only drawn when the camera is inside
  const sb = new HMB(), Q = homeKit(sb, 91); Q.lite = K.lite; const fm = Q.tr(0, 0, D / 2 + 0.02, 0, Math.PI);
  run(Q, fm, W / 2 - 1, -W / 2, (i, n) => i === n >> 1 ? 'window' : 'wall'); run(Q, fm, W / 2 - 1, 1, (i, n) => i === n >> 1 ? 'window' : 'wall'); Q.base(fm); setFace(Q, WS, wk, 'door', 3, 1);
  Q.base(M4.mul(fm, Q.tr(0, 0, -0.1))); sb.mat(8); for (let i = 0; i < 6; i++) sb.box(-0.5 + i * 0.2, 0, 0, 0.19, 2.3, 0.07, Q.sh([0.4, 0.25, 0.14], 0.8, 0.3)); sb.mat(10); for (const y of [0.35, 1.8]) sb.box(0, y, 0.045, 1.1, 0.08, 0.02, Q.IRON); Q.T(Array.from({ length: 11 }, (_, i) => [0.42 + Math.sin(i * 0.628) * 0.055, 1.1 + Math.cos(i * 0.628) * 0.055, 0.06]), 0.013, Q.GOLD, 5); sb.mat(9).box(0, -0.1, -0.2, W + 0.8, 3.2, 0.12, rough);
  tile(Q, (x, z, i, j) => { Q.base(Q.tr(x, 0, z)); setUnder(Q, CS, ck, 3.0, 0); }); Q.base(); sb.mat(9).box(0, 3.06, 0, W + 0.9, 0.12, D + 0.9, rough);
  freeMesh(sceneShell); sceneShell = sb.build(); return mb.build();
}
// ---------------- the realm island ----------------
let realmTiles = [], realmDecoT = [], realmSig = '';
const REALM_LOOK = { meadow: [6, [0.2, 0.31, 0.13]], autumn: [6, [0.4, 0.27, 0.12]], moss: [6, [0.12, 0.22, 0.12]], sand: [2, [0.85, 0.72, 0.5]], snow: [3, [0.6, 0.66, 0.74]], crimson: [6, [0.38, 0.11, 0.15]], crystal: [17, [0.4, 0.62, 0.84]], void: [15, [0.2, 0.16, 0.3], 0.125] };
function buildRealmGround() {
  const R0 = realmRadius(), key = (P.realm && P.realm.ground) || 'meadow', [gm, gc, gv] = REALM_LOOK[key] || REALM_LOOK.meadow, mb = new HMB(), K = homeKit(mb, 7 + P.realm.level), { mul, mix, R: R1, T } = K, lava = key === 'void', NA = Math.round(clamp(R0 * 3, 60, 150)), edge = a => R0 + 0.7 + 0.9 * vnoise(Math.cos(a) * 3.1 + 9, Math.sin(a) * 3.1 + 9, 4) + 0.5 * Math.sin(a * 7), g = (x, z) => mul(gc, 0.8 + 0.4 * vnoise(x * 0.35, z * 0.35, 5));
  for (const t of realmTiles) freeMesh(t.mesh); realmTiles = [];
  // top, in rings
  const rings = []; for (let r = 0; r < R0 - 2; r += Math.max(1.4, r * 0.07)) rings.push(r); rings.push(-2, -1, 0);
  mb.mat(gm, gv); K.grid(NA, rings.length - 1, (u, v) => { const a = u * 6.2832, q = rings[Math.round(v * (rings.length - 1))], e = edge(a), r = q === -2 ? R0 - 0.7 : q === -1 ? e - 0.35 : q === 0 && v > 0.5 ? e : q; return [Math.cos(a) * r, v > 0.99 ? -0.34 : q === -1 ? -0.06 : 0, Math.sin(a) * r]; }, (u, v) => { const a = u * 6.2832, r = rings[Math.round(v * (rings.length - 1))]; return g(Math.cos(a) * r, Math.sin(a) * r); });
  // the living rock beneath: strata, overhangs and hanging points
  const deep = 3 + R0 * 0.28, NR = 9; mb.mat(21); K.grid(NA, NR, (u, v) => { const a = u * 6.2832, e = edge(a), n = vnoise(Math.cos(a) * 5 + v * 3, Math.sin(a) * 5 - v * 2, 8), r = e * Math.pow(1 - v, 0.55) * (1.02 + (n - 0.5) * 0.35 * (v > 0.02 ? 1 : 0)); return [Math.cos(a) * r, -0.3 - v * deep * (0.75 + n * 0.5), Math.sin(a) * r]; }, (u, v) => K.sh(v < 0.12 ? [0.32, 0.22, 0.13] : mix([0.42, 0.36, 0.31], [0.24, 0.21, 0.3], v), 0.75, 0.45));
  for (let q = 0; q < Math.min(46, R0 * 1.6); q++) { const a = R1(0, 6.28), r = R0 * Math.sqrt(R1(0.15, 0.92)), y = -0.5 - deep * (1 - Math.pow(r / R0, 1.8)) * 0.75, h = R1(1, 3) * (1 + R0 / 40); mb.mat(21); T([[Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) * r * 0.98, y - h * 0.5, Math.sin(a) * r * 0.98], [Math.cos(a) * r * 0.97, y - h, Math.sin(a) * r * 0.97]], [h * 0.26, h * 0.14, 0.02], K.sh([0.38, 0.33, 0.32], 0.75, 0.5), 7); }
  const gl = lava ? [0.65, 0.3, 1] : key === 'crimson' ? [1, 0.35, 0.4] : key === 'autumn' ? [1, 0.65, 0.25] : [0.45, 0.75, 1];
  for (let q = 0; q < Math.min(34, R0 * 1.4); q++) { const a = R1(0, 6.28), e = edge(a) - R1(0.2, 0.8); for (let w = 0; w < 3; w++) K.crys(Math.cos(a + w * 0.03) * e, -0.8 - R1(0, 1.4), Math.sin(a + w * 0.03) * e, R1(0.5, 1.3), R1(0.07, 0.16), K.sh(gl, 0.7, 0.4), Math.sin(a) * 1.9, -Math.cos(a) * 1.9, 0.8); }
  // roots and falls over the brink
  for (let q = 0; q < Math.min(40, R0 * 1.6); q++) { const a = R1(0, 6.28), e = edge(a); mb.mat(11); T([[Math.cos(a) * (e - 0.5), -0.05, Math.sin(a) * (e - 0.5)], [Math.cos(a) * (e + 0.12), -0.4, Math.sin(a) * (e + 0.12)], [Math.cos(a + 0.03) * (e + 0.05), -R1(1.2, 3), Math.sin(a + 0.03) * (e + 0.05)]], [0.07, 0.06, 0.006], [0.27, 0.19, 0.12], 5); }
  for (const a of [2.3, 4.4]) { const e = edge(a), ca = Math.cos(a), sa = Math.sin(a), w = 0.9; mb.mat(18, lava ? 0.5 : 0.3); const c = lava ? [0.6, 0.25, 1] : [0.45, 0.78, 0.95]; K.grid(6, 12, (u, v) => { const s = (u - 0.5) * w * 2 * (1 + v * 0.25), r = v < 0.25 ? e - 2.6 + v * 11.2 : e + 0.22 + (v - 0.25) * 0.7, y = v < 0.25 ? 0.025 : 0.02 - (v - 0.25) * 9; return [ca * r - sa * s, y, sa * r + ca * s]; }, (u, v) => mul(mix(c, [0.95, 1, 1], Math.abs(Math.sin(u * 9 + v)) * 0.55), 1 - v * 0.3)); for (let q = 0; q < 8; q++) { const s = (q % 2 ? 1 : -1) * (w + 0.12), r = e - 2.7 + q * 0.38; mb.mat(4).sphere(ca * r - sa * s, 0.03, sa * r + ca * s, 0.24, 0.15, 0.2, 7, K.sh([0.48, 0.46, 0.43], 0.75, 0.4), 0.2, K.rnd); } }
  // rocks and bushes around the rim, islets drifting beyond it
  for (let q = 0; q < R0 * 2.2; q++) { const a = R1(0, 6.28), r = R0 + R1(-0.5, 0.7); mb.mat(4).sphere(Math.cos(a) * r, 0, Math.sin(a) * r, R1(0.15, 0.55), R1(0.12, 0.4), R1(0.15, 0.5), 8, K.sh([0.46, 0.44, 0.42], 0.7, 0.5), 0.25, K.rnd); }
  for (let q = 0; q < 12; q++) { const a = R1(0, 6.28), r = R0 + R1(9, 28), y = R1(-5, 5), s = R1(1.2, 3.4), x = Math.cos(a) * r, z = Math.sin(a) * r; mb.mat(21); K.grid(12, 5, (u, v) => { const b = u * 6.2832, n = 0.8 + 0.4 * vnoise(Math.cos(b) * 2 + q, Math.sin(b) * 2 + v * 3, 3), w = s * Math.pow(1 - v, 0.6) * n; return [x + Math.cos(b) * w, y - v * s * 1.7, z + Math.sin(b) * w]; }, (u, v) => K.sh([0.4, 0.35, 0.32], 0.7, 0.5)); mb.mat(gm, gv); K.grid(12, 2, (u, v) => { const b = u * 6.2832, n = 0.8 + 0.4 * vnoise(Math.cos(b) * 2 + q, Math.sin(b) * 2, 3); return [x + Math.cos(b) * s * n * v * 1.02, y + 0.12 * (1 - v), z + Math.sin(b) * s * n * v * 1.02]; }, () => K.sh(gc, 0.85, 0.3)); mb.mat(11); T([[x, y, z], [x + 0.1, y + s * 0.6, z]], [0.12 * s * 0.5, 0.05 * s * 0.5], [0.3, 0.22, 0.14], 6); mb.mat(12); for (let w = 0; w < 4; w++) mb.sphere(x + R1(-0.2, 0.2) * s, y + s * R1(0.6, 0.85), z + R1(-0.2, 0.2) * s, s * 0.26, s * 0.2, s * 0.26, 9, K.sh(key === 'snow' ? [0.7, 0.78, 0.85] : gm === 6 ? mul(gc, 0.9) : [0.2, 0.36, 0.16], 0.8, 0.4), 0.25, K.rnd); for (let w = 0; w < 40; w++) K.leaf(x + R1(-0.45, 0.45) * s * 0.7, y + s * R1(0.5, 1), z + R1(-0.45, 0.45) * s * 0.7, 0.3 * s * 0.5, R1(0, 6), 0.06, K.sh(key === 'snow' ? [0.8, 0.88, 0.95] : gm === 6 ? mul(gc, 0.95) : [0.3, 0.5, 0.25], 0.7, 0.6)); if (q % 2) K.cluster(x + s * 0.4, y, z, 0.9, 4, gl, 0.8); }
  mb.setM(null); realmTiles = mb.buildTiles(24); realmSig = '';
}
function realmDeco() { // grass and flowers wherever nothing has been built
  if (!P.realm || G.scene !== 'realm') return; const key = P.realm.ground || 'meadow', R0 = realmRadius(), occ = new Set(); for (const it of P.realm.items) { const fp = itemFootprint(it), w = it.k === 'f' ? Math.max(fp.w, fp.d) / 2 : 1; for (let x = Math.floor((fp.cx - w) / 2); x <= Math.floor((fp.cx + w - 0.01) / 2); x++) for (let z = Math.floor((fp.cz - w) / 2); z <= Math.floor((fp.cz + w - 0.01) / 2); z++) occ.add(x * 512 + z); }
  const sig = key + P.realm.level + '|' + [...occ].sort((a, b) => a - b).join(); if (sig === realmSig) return; realmSig = sig; for (const t of realmDecoT) freeMesh(t.mesh);
  const mb = new HMB(), K = homeKit(mb, 3), { R: R1 } = K, gc = (REALM_LOOK[key] || REALM_LOOK.meadow)[1], n = Math.min(K.lite ? 1500 : 6500, R0 * R0 * 3.2), fl = { meadow: [[1, 0.85, 0.35], [0.95, 0.95, 1], [0.9, 0.5, 0.75]], autumn: [[0.95, 0.45, 0.15], [1, 0.75, 0.25]], moss: [[0.6, 1, 0.7], [0.85, 0.75, 1]], crimson: [[1, 0.4, 0.45], [1, 0.75, 0.7]] }[key];
  for (let q = 0; q < n; q++) { const a = K.rnd() * 6.2832, r = Math.sqrt(K.rnd()) * (R0 - 0.3), x = Math.cos(a) * r, z = Math.sin(a) * r, u = K.rnd(), h = K.rnd(); if (occ.has(Math.floor(x / 2) * 512 + Math.floor(z / 2)) || x * x + (z + 1) ** 2 < 2.4 || (x - 3.4) ** 2 + (z + 2.4) ** 2 < 0.6) continue;
    if (fl) { mb.mat(12).swayW(0.25); for (let w = 0; w < 5; w++) { const b = w * 1.257 + u * 6, l = 0.16 + h * 0.24; mb.tri([x + Math.cos(b) * 0.02 - Math.sin(b) * 0.024, 0, z + Math.sin(b) * 0.02 + Math.cos(b) * 0.018], [x + Math.cos(b) * 0.02 + Math.sin(b) * 0.024, 0, z + Math.sin(b) * 0.02 - Math.cos(b) * 0.018], [x + Math.cos(b) * l * 0.5, l, z + Math.sin(b) * l * 0.5], K.mul(gc, 1.0 + ((w * 7 + q) % 5) * 0.2)); } if (q % 5 === 0) { const c = fl[q % fl.length], y = 0.15 + h * 0.15; mb.mat(key === 'moss' ? 0 : 0); if (key === 'moss') mb.glow(0.6); mb.flat = 1; for (let w = 0; w < 5; w++) mb.tri([x, y, z], [x + Math.cos(w * 1.257) * 0.055, y + 0.02, z + Math.sin(w * 1.257) * 0.055], [x + Math.cos(w * 1.257 + 0.9) * 0.055, y + 0.02, z + Math.sin(w * 1.257 + 0.9) * 0.055], c); mb.flat = 0; mb.glow(0); } mb.swayW(0); }
    else if (q % 6 === 0) { if (key === 'crystal' || key === 'void') K.cluster(x, 0, z, R1(0.15, 0.4), 3, key === 'void' ? [0.65, 0.3, 1] : [0.45, 0.8, 1], 0.85); else mb.mat(key === 'snow' ? 3 : 2).sphere(x, -0.02, z, R1(0.3, 0.8), R1(0.04, 0.12), R1(0.3, 0.7), 8, K.mul(gc, 1.02)); if (q % 18 === 0) mb.mat(4).sphere(x + 0.3, 0.02, z, 0.16, 0.1, 0.14, 7, [0.5, 0.48, 0.46], 0.2, K.rnd); } }
  mb.setM(null); realmDecoT = mb.v.length ? mb.buildTiles(16) : [];
}
{
  const _bs = buildSceneMesh;
  buildSceneMesh = function () {
    applyHouseSize();
    if (G.scene === 'house') { freeMesh(sceneMesh); sceneMesh = buildRoom(); rebuildSceneColliders(); return; }
    if (G.scene === 'realm') { const lv = P.realm.level, keep = realmGroundCol; _bs.apply(this, arguments); freeMesh(sceneMesh); sceneMesh = null; buildRealmGround(); realmDeco(); return; }
    return _bs.apply(this, arguments);
  };
  const _ls = leaveScene; leaveScene = function () { const r = _ls.apply(this, arguments); for (const t of realmTiles.concat(realmDecoT)) freeMesh(t.mesh); realmTiles = []; realmDecoT = []; realmSig = ''; return r; };
}
// ---------------- drawing ----------------
let gableMesh = {}, unitWall = {};
function roofInfo(items) { // sloped tiles in a row climb one another, so a roof can span any width
  const M = new Map(), key = (x, z, r, l) => x + ',' + z + ',' + r + ',' + l; for (const it of items) if (it.k === 'b' && BUILD_PIECES[it.id] && BUILD_PIECES[it.id].tkind === 'roof') M.set(key(it.gx, it.gz, it.rot, it.ly || 0), it); if (!M.size) return null;
  const out = new Map(); for (const it of M.values()) { const dx = Math.round(Math.sin(it.rot * Math.PI / 2)), dz = Math.round(Math.cos(it.rot * Math.PI / 2)), ly = it.ly || 0; let n = 0; while (n < 8 && M.has(key(it.gx + dx * (n + 1), it.gz + dz * (n + 1), it.rot, ly))) n++; const side = s => !M.has(key(it.gx + s * dz, it.gz - s * dx, it.rot, ly)); out.set(it, { h: n * 1.2, a: side(-1), b: side(1) }); } return out;
}
function drawHomeItem(it, hideRoof, cam, fwd, roofs) {
  const B = it.k === 'b' ? BUILD_PIECES[it.id] : null; if (it.k === 'f' ? !FURNITURE[it.id] : !B) return; const fp = itemFootprint(it), ly = it.ly || 0, dx = fp.cx - cam[0], dz = fp.cz - cam[2], d2 = dx * dx + dz * dz;
  if (R.pass !== 'shadow' && d2 > 36 && dx * fwd[0] + dz * fwd[1] < -5) return; if (R.pass === 'shadow' && dist2(fp.cx, fp.cz, P.x, P.z) > 34 * 34) return; if (B && B.kind === 'roof' && hideRoof) return;
  const far = d2 > (HOME_LITE() ? 15 : 26) ** 2, F = it.k === 'f' && FURNITURE[it.id], v = B && B.tset && !HOME_LITE() && (B.tkind === 'floor' || B.tkind === 'wall') ? ((it.gx * 7 + it.gz * 3) % 2 + 2) % 2 : 0;
  let y = ly * 3 + (F ? 0.02 : B.kind === 'floor' && !B.pond && !B.path ? -0.095 : -0.02); const m = far || (R.pass === 'shadow' && dist2(fp.cx, fp.cz, P.x, P.z) > 81) ? lowHomeMesh(it.id) : furnitureMesh(it.id, v);
  if (F && F.wall) { const o = G.scene === 'house' && !homeWallBehind(fp) ? -(FURNITURE[it.id].d / 2) + 0.09 : -(FURNITURE[it.id].d / 2) + 0.24; R.drawMesh(m, M4.mul(M4.trs(fp.cx, y, fp.cz, 0, fp.ry, 0, 1, 1, 1), M4.trs(0, 0, HOME_HD[it.id] ? o : o + 0.03, 0, 0, 0, 1, 1, 1))); return; }
  const rf = roofs && roofs.get(it); if (rf) { y += rf.h; }
  const mm = M4.trs(fp.cx, y, fp.cz, 0, fp.ry, 0, 1, 1, 1); R.drawMesh(m, mm);
  if (rf && !far) for (const [s, on] of [[-1, rf.a], [1, rf.b]]) if (on) { const k = B.tset; if (!gableMesh[k]) { const mb = new HMB(), K = homeKit(mb, 5); setGable(K, HSETS[k], k); gableMesh[k] = mb.build(); } R.drawMesh(gableMesh[k], M4.mul(mm, M4.trs(s * 0.9, 3, 0, 0, 0, 0, 1, 1, 1))); if (rf.h) { if (!unitWall[k]) { const mb = new HMB(); mb.flat = 1; mb.mat(HSETS[k].cm[0], HSETS[k].cm[1]).box(0, 0, 0, 0.14, 1, 2, HSETS[k].c); unitWall[k] = mb.build(); } R.drawMesh(unitWall[k], M4.mul(mm, M4.trs(s * 0.9, 3 - rf.h, 0, 0, 0, 0, 1, rf.h, 1))); } }
  if (it.id === 'farm_plot') drawPlot(`h-${G.scene}-${G.sceneCity || ''}-${Math.round(fp.cx * 10)}-${Math.round(fp.cz * 10)}`, fp.cx, 0.12, fp.cz, 0.58);
}
function homeWallBehind(fp) { const hd = homeData(), p = M4.pt(M4.trs(fp.cx, 0, fp.cz, 0, fp.ry, 0, 1, 1, 1), 0, 0, -0.75); return hd.items.some(o => { if (o.k !== 'b' || BUILD_PIECES[o.id].kind !== 'wall') return false; const q = itemFootprint(o), w = M4.pt(M4.trs(q.cx, 0, q.cz, 0, q.ry, 0, 1, 1, 1), 0, 0, -0.9); return Math.hypot(w[0] - p[0], w[2] - p[2]) < 1.1; }); }
{
  const _ds = drawScene;
  drawScene = function () {
    const hd = homeData(); if (!hd || G.scene === 'world') return _ds.apply(this, arguments);
    const items = hd.items; hd.items = []; try { _ds.apply(this, arguments); } finally { hd.items = items; }
    if (G.scene === 'realm') R.drawMesh(furnitureMesh('_portal'), M4.trs(0, 0, -1, 0, isTPS() ? 0 : 0, 0, 1, 1, 1)); const cam = R.cam || [P.x, 5, P.z], t = R.camTarget || [P.x, 0, P.z], l = Math.hypot(t[0] - cam[0], t[2] - cam[2]) || 1, fwd = [(t[0] - cam[0]) / l, (t[2] - cam[2]) / l], tps = isTPS();
    if (G.scene === 'realm') for (const q of realmTiles.concat(realmDecoT)) { if (R.pass === 'shadow' && dist2(q.cx, q.cz, P.x, P.z) > (q.r + 24) ** 2) continue; if (R.pass !== 'shadow' && (q.cx - cam[0]) * fwd[0] + (q.cz - cam[2]) * fwd[1] < -q.r - 6) continue; R.drawMesh(q.mesh, M4.ident()); }
    const lv = G.scene === 'realm' ? playerLevel() : 0, gx = Math.floor(P.x / 2), gz = Math.floor(P.z / 2), hideRoof = !tps && items.some(it => it.k === 'b' && BUILD_PIECES[it.id] && BUILD_PIECES[it.id].kind === 'roof' && Math.abs(it.gx - gx) <= 1 && Math.abs(it.gz - gz) <= 1), roofs = roofInfo(items);
    for (const it of items) { if (!tps && lv === 0 && ((it.ly || 0) || (it.k === 'b' && BUILD_PIECES[it.id] && BUILD_PIECES[it.id].kind === 'ceil'))) { const fp = itemFootprint(it); if (dist2(fp.cx, fp.cz, P.x, P.z) < 7.5 * 7.5) continue; } drawHomeItem(it, hideRoof, cam, fwd, roofs); }
    if (R.pass === 'main' && items.length) homeFx(items);
  };
  // the ghost sits where the piece will really stand; the copy tool shows a ring
  const _dg = drawGhost; drawGhost = function () { const pl = G.place; if (pl && pl.copy) { rings.flat(G.aim[0], 0.05, G.aim[2], 1.2, [0.4, 0.8, 1, 0.9]); return; } return _dg.apply(this, arguments); };
}
// embers, bubbles, motes and steam from the pieces that make them
const HOME_FX = { fireplace: [[1, 0.6, 0.2], 1.4, 0.9, 0.06, 0.3], dragon_hearth: [[1, 0.5, 0.15], 1.6, 0.8, 0.07, 0.4], obsidian_hearth: [[1, 0.4, 0.1], 1.4, 0.8, 0.06, 0.3], magma_brazier: [[1, 0.5, 0.15], 1.8, 1, 0.06, 0.2], magma_fountain: [[1, 0.45, 0.1], 1.6, 1.2, 0.07, 0.6], lava_channel: [[1, 0.5, 0.15], 1.2, 0.2, 0.06, 0.8], void_mirror: [[0.7, 0.4, 1], 0.5, 1.4, 0.07, 0.6], void_gate: [[0.7, 0.4, 1], 0.8, 1.4, 0.08, 0.7], star_well: [[1, 0.9, 0.55], 0.9, 0.9, 0.07, 0.6], star_table: [[0.75, 0.8, 1], 0.4, 1.3, 0.05, 0.6], world_tree: [[0.7, 1, 0.6], -0.2, 2, 0.06, 0.8], glowshroom_lamp: [[0.4, 1, 0.8], 0.5, 1, 0.05, 0.3], giant_shroom: [[0.4, 1, 0.85], 0.4, 2, 0.06, 0.9], glow_pool: [[0.6, 0.9, 1], 0.6, 0.2, 0.06, 0.7], fae_lantern: [[0.9, 0.8, 1], 0.3, 1.2, 0.05, 0.5], crystal_tree: [[0.75, 0.85, 1], -0.3, 2.3, 0.06, 0.8], rune_circle: [[0.5, 0.8, 1], 0.8, 0.2, 0.06, 0.6], waterfall: [[0.85, 0.95, 1], 0.7, 0.2, 0.09, 0.4], frost_throne: [[0.75, 0.92, 1], -0.2, 1.8, 0.05, 0.7], soul_pedestal: [[0.75, 0.5, 1], 0.6, 1.3, 0.05, 0.2] };
function homeFx(items) { for (let q = 0; q < 2; q++) { const it = items[(Math.random() * items.length) | 0], f = HOME_FX[it.id]; if (!f && it.id !== 'hot_spring') continue; const fp = itemFootprint(it); if (dist2(fp.cx, fp.cz, P.x, P.z) > 400) continue; const y = (it.ly || 0) * 3, r = f ? f[4] : 0.7, x = fp.cx + (Math.random() - 0.5) * r * 2, z = fp.cz + (Math.random() - 0.5) * r * 2; if (!f) emit(x, 0.3, z, 1, [0.92, 0.95, 1], { speed: 0.2, up: 1, life: 1.8, size: 0.25 }); else emit(x, y + f[2] + Math.random() * 0.4, z, 1, f[0], { speed: 0.25, up: f[1], life: 1.6, size: f[3], boost: 2.5 }); } }
// ---------------- placing: town houses, upgrading in place, copying ----------------
const HOUSE_KINDS = new Set(['floor', 'wall', 'pillar']), HOUSE_DECO = new Set(['crystal_spire', 'mushroom_ring', 'giant_shroom', 'dragon_statue', 'statue', 'fountain_big', 'crystal_lamp', 'lantern', 'flowerbed', 'pond', 'glow_pool', 'lava_channel']);
function houseAllows(id) { const B = BUILD_PIECES[id]; return !!B && (HOUSE_KINDS.has(B.kind) || HOUSE_DECO.has(id)); }
function replacedBy(it) { const hd = homeData(); if (it.k !== 'b' || !hd) return null; const B = BUILD_PIECES[it.id], ly = it.ly != null ? it.ly : G.scene === 'realm' ? playerLevel() : 0; return hd.items.find(o => o.k === 'b' && o.gx === it.gx && o.gz === it.gz && (o.ly || 0) === ly && BUILD_PIECES[o.id] && BUILD_PIECES[o.id].kind === B.kind && (B.kind !== 'wall' || o.rot === it.rot) && (o.id !== it.id || (B.kind !== 'wall' && o.rot !== it.rot && B.kind !== 'floor'))) || null; }
{
  const _pv = placementValid;
  const base = function (it) {
    if (G.scene === 'house' && it.k === 'b') {
      if (G.sceneCity === '__guild' || !houseAllows(it.id)) return false; const hd = homeData(), fp = itemFootprint(it), B = BUILD_PIECES[it.id]; if (Math.abs(fp.cx) + 1 > ROOM.w / 2 + 0.01 || Math.abs(fp.cz) + 1 > ROOM.d / 2 + 0.01) return false; if (B.kind !== 'floor' && B.kind !== 'wall' && Math.abs(fp.cx) < 1.6 && fp.cz > ROOM.d / 2 - 2.6) return false;
      return !hd.items.some(o => o.k === 'b' && o.gx === it.gx && o.gz === it.gz && BUILD_PIECES[o.id].kind === B.kind && (B.kind !== 'wall' || o.rot === it.rot));
    }
    return _pv.call(this, it);
  };
  placementValid = function (it) {
    if (base.call(this, it)) return true; const o = replacedBy(it); if (!o) return false;
    const hd = homeData(), keep = hd.items; hd.items = keep.filter(x => x !== o); try { return base.call(this, it); } finally { hd.items = keep; }
  };
  const _dp = doPlace;
  doPlace = function () {
    const pl = G.place; if (!pl) return; const hd = homeData();
    if (pl.copy) { let b = null, bd = 6; const lv = G.scene === 'realm' ? playerLevel() : 0; for (const it of hd.items) { if ((it.ly || 0) !== lv) continue; const fp = itemFootprint(it), d = dist2(fp.cx, fp.cz, G.aim[0], G.aim[2]); if (d < bd) { bd = d; b = it; } } if (!b) return; G.place = { k: b.k, id: b.id, rot: b.rot }; UI.msg(`Copied: ${(b.k === 'f' ? FURNITURE : BUILD_PIECES)[b.id].name}.`, '#9adfff'); return; }
    if (pl.k === 'b' && !(G.scene === 'house' && G.sceneCity === '__guild')) {
      const c = placementCell(), it = { k: 'b', id: pl.id, gx: c.gx, gz: c.gz, rot: pl.rot }, o = replacedBy(it);
      if (o && placementValid(it)) { const n = hd.items.length, B = BUILD_PIECES[o.id]; hd.items = hd.items.filter(x => x !== o); _dp.apply(this, arguments); if (homeData().items.length === n) { for (const k in B.cost) if (Math.floor(B.cost[k] / 2)) addItem(P, k, Math.floor(B.cost[k] / 2)); UI.msg(`Replaced ${B.name} (half its materials back).`, '#9adfff'); } else { hd.items.push(o); rebuildSceneColliders(); } return; }
    }
    return _dp.apply(this, arguments);
  };
}
// ---------------- the build menu ----------------
UI.buildPanel = function (tab) {
  const realm = G.scene === 'realm', guild = G.scene === 'house' && G.sceneCity === '__guild', shared = guild && ghShared(), hd = homeData(), T0 = comfortTier(); if (!hd) return;
  const tabs = [['furn', '🪑 Furniture']]; if (!guild) tabs.push(['sets', '🧱 Building sets'], ['dun', '🗝️ Dungeon sets'], ['basic', '🪵 Pieces']); tabs.push(['lum', '✨ Luminous']); if (realm) tabs.push(['bp', '📐 Blueprints'], ['size', '🌌 Realm']); else if (!shared) tabs.push(['room', '🏠 Room']);
  if (tab) this._bt = tab; if (!tabs.some(t => t[0] === this._bt)) this._bt = 'furn'; const T = this._bt; this._reopen = () => this.buildPanel();
  const d = h('div', 'list'), sect = (t, p) => { d.appendChild(h('h4', '', t)); if (p) d.appendChild(h('p', 'dim', p)); }, costT = (c, g) => Object.entries(c || {}).map(([m, n]) => `${ITEMS[m].icon}${n}`).join(' ') + (g ? ` ${fmtNum(g)}g` : '');
  const pick = (k, id) => { G.place = { k, id, rot: (G.place && G.place.rot) || 0 }; this.closeAll(); };
  d.appendChild(h('div', '', comfortMeterHtml(hd))); if (shared) d.appendChild(h('p', 'dim', '🏰 You\'re in your party leader\'s guild hall: add your own furniture here. You can only pick up what you placed.'));
  const tb = h('div', 'chips'); for (const [k, n] of tabs) tb.appendChild(this.btn(n, () => this.buildPanel(k), 'chip' + (T === k ? ' on' : ''))); d.appendChild(tb);
  const tools = h('div', 'chips'); tools.appendChild(this.btn('🧹 Remove tool', () => { G.place = { remove: true }; this.closeAll(); }, 'chip')); tools.appendChild(this.btn('🔍 Copy tool<small>Pick up more of what is there</small>', () => { G.place = { copy: true }; this.closeAll(); }, 'chip')); d.appendChild(tools);
  d.appendChild(h('p', 'dim', `Pick something, then ${this.padMode ? '✕ to place, R1 rotate, ○ cancel' : 'click to place, R to rotate, right-click to cancel'}. Placing over a piece of the same kind upgrades it and gives half its materials back.`));
  const pieceBtn = (k, label) => { const B = BUILD_PIECES[k], open = B.tier != null ? T0 >= B.tier : !B.creq || T0 >= B.creq, ok = open && hasMats(B.cost) && P.gold >= B.gold; return this.btn(`${B.icon} ${label || B.name}<small>${costT(B.cost, B.gold)}</small>`, () => { const need = B.tier ?? B.creq; if (!open) { UI.msg(`Reach ${COMFORT_LEVELS[need].icon} ${COMFORT_LEVELS[need].name} comfort to build with this.`, '#ff9a9a'); return; } pick('b', k); }, 'chip' + (ok ? '' : ' off')); };
  if (T === 'furn') {
    sect('🪑 Your furniture', 'Buy more from a Carpenter in any city. Wall pieces hang on the wall behind them.'); const c = h('div', 'chips'); for (const f in FURNITURE) { const n = P.furnInv[f] || 0; if (n) c.appendChild(this.btn(`${FURNITURE[f].icon} ${FURNITURE[f].name} ×${n}`, () => pick('f', f), 'chip')); } if (!c.children.length) c.appendChild(h('span', 'dim', 'None yet — visit a Carpenter.')); d.appendChild(c);
  }
  if (T === 'sets' || T === 'dun') {
    if (T === 'sets') sect('🧱 Building sets', realm ? 'From oak to the abyss. Ceilings double as walkable upper floors: place Stairs, add Ceilings beside the top step and walk up. Sloped Roofs in a row climb one another; turn them to face away from the middle to make a ridge.' : 'Divide your home into rooms with walls, windows, doorways and pillars.'); else sect('🗝️ Dungeon sets', 'Built from what you carry out of the dungeons. Most of them glow.');
    for (const s of T === 'sets' ? ALL_SETS.slice(0, 8) : DUNGEON_SETS) { const S = HSETS[s.k], open = T0 >= s.tier, box = h('div', ''); box.appendChild(h('div', 'dim', `<span class="sw" style="background:#${hx3(S.c).toString(16).padStart(6, '0')}"></span><span class="sw" style="background:#${hx3(S.g).toString(16).padStart(6, '0')}"></span> ${s.icon} <b>${s.name}</b>${s.from ? ` — from ${s.from}` : ''}${open ? '' : ` · 🔒 ${COMFORT_LEVELS[s.tier].icon} ${COMFORT_LEVELS[s.tier].name} comfort`}`)); const row = h('div', 'chips'); for (const tk in SET_KINDS) { const k = `t_${tk}_${s.k}`; if (!realm && !houseAllows(k)) continue; row.appendChild(pieceBtn(k, SET_KINDS[tk].name.split(' /')[0])); } box.appendChild(row); d.appendChild(box); }
  }
  if (T === 'basic') { sect('🪵 Single pieces'); const c = h('div', 'chips'); for (const k in BUILD_PIECES) if (pieceUnlocked(k) && (realm || houseAllows(k))) c.appendChild(pieceBtn(k)); d.appendChild(c); }
  if (T === 'lum') {
    if (!guild) { sect('✨ Luminous structures'); const c = h('div', 'chips'); for (const k in BUILD_PIECES) if (BUILD_PIECES[k].lum && (realm || houseAllows(k))) c.appendChild(pieceBtn(k)); d.appendChild(c); }
    sect('✨ Luminous furniture', 'Made from what dungeons give up. Have one made here, or at any Carpenter.');
    for (const f in FURNITURE) { const F = FURNITURE[f]; if (!F.lum) continue; const own = P.furnInv[f] || 0, open = T0 >= (F.creq || 0), row = h('div', 'row', `<span class="big">${F.icon}</span><div><b>${F.name}</b>${own ? ` ×${own}` : ''}<small>${costT(F.mats, F.price)} · comfort +${furnComfy(F)}${open ? '' : ` · 🔒 ${COMFORT_LEVELS[F.creq].name} comfort`}</small></div>`); if (own) row.appendChild(this.btn('Place', () => pick('f', f), 'gold')); row.appendChild(this.btn('Make', () => { if (!open) return UI.msg(`Reach ${COMFORT_LEVELS[F.creq].name} comfort first.`, '#ff9a9a'); if (!hasMats(F.mats) || P.gold < F.price) return UI.msg('Not enough materials or gold.', '#ff9a9a'); takeMats(F.mats); P.gold -= F.price; P.furnInv[f] = own + 1; AUDIO.sfx('coin', 0.5); UI.msg(`${F.icon} ${F.name} made.`, '#8fe38f'); this.buildPanel(); }, open && hasMats(F.mats) && P.gold >= F.price ? '' : 'off')); d.appendChild(row); }
  }
  if (T === 'bp') { sect('📐 Realmwright blueprints', 'Orrin the Realmwright, by the portal, sells more.'); const c = h('div', 'chips'); for (const k of Object.keys(REALM_BP).filter(bpOk)) c.appendChild(pieceBtn(k)); if (!c.children.length) c.appendChild(h('span', 'dim', 'None yet.')); d.appendChild(c); }
  if (T === 'size') { const L = P.realm.level, N = REALM_LEVELS[L + 1]; sect(`🌌 Realm size: ${REALM_LEVELS[L].r * 2} m (level ${L + 1}/${REALM_LEVELS.length})`); if (N && N.npc) d.appendChild(h('p', 'dim', '🧙 Talk to Orrin the Realmwright (by the portal) to expand the realm further, or to change its sky, ground and weather.')); if (N && !N.npc) { d.appendChild(h('p', '', `Expand to ${N.r * 2} m: ${Object.entries(N.cost).map(([m, n]) => `${ITEMS[m].icon}${ITEMS[m].name} ${countItem(P, m)}/${n}`).join(', ')} + ${fmtNum(N.gold)}g`)); d.appendChild(this.btn('Expand realm', () => { if (upgradeRealm()) this.buildPanel(); }, hasMats(N.cost) && P.gold >= N.gold ? 'gold' : 'off')); } }
  if (T === 'room') {
    if (!guild) { const z = hd.size | 0, N = HOUSE_SIZES[z + 1]; sect(`🏠 ${HOUSE_SIZES[z].name} — ${HOUSE_SIZES[z].w} × ${HOUSE_SIZES[z].d} m`); if (N) { d.appendChild(h('p', '', `Extend to a ${N.name} (${N.w} × ${N.d} m): ${Object.entries(N.cost).map(([m, n]) => `${ITEMS[m].icon}${ITEMS[m].name} ${countItem(P, m)}/${n}`).join(', ')} + ${fmtNum(N.gold)}g · needs ${COMFORT_LEVELS[N.creq].icon} ${COMFORT_LEVELS[N.creq].name} comfort`)); d.appendChild(this.btn('Extend the house', () => { if (extendHouse()) this.buildPanel(); }, hasMats(N.cost) && P.gold >= N.gold && T0 >= N.creq ? 'gold' : 'off')); } else d.appendChild(h('p', 'dim', 'As grand as a house in this town can be.')); }
    sect('💡 Mood', 'How light the room is without its lamps. Luminous pieces look best in lamplight.'); const mc = h('div', 'chips'); for (const k in HOUSE_MOODS) mc.appendChild(this.btn(HOUSE_MOODS[k][0], () => { hd.mood = k; this.buildPanel(); }, 'chip' + ((hd.mood || 'evening') === k ? ' on' : ''))); d.appendChild(mc);
    hd.floor = hd.floor || 'wood'; hd.wall = hd.wall || 'plaster'; hd.ceiling = hd.ceiling || 'plaster'; for (const [kind, nm] of [['floor', '▦ Floor'], ['wall', '🧱 Walls'], ['ceiling', '⬛ Ceiling']]) { sect(nm); const c = h('div', 'chips'); for (const k in FINISHES[kind]) { const F = FINISHES[kind][k], cur = hd[kind] === k; if (!finishUnlocked(kind, k) && !cur) continue; const ok = hasMats(F.cost) && P.gold >= F.gold; c.appendChild(this.btn(`<span class="sw" style="background:#${F.col.toString(16).padStart(6, '0')}"></span> ${F.name}<small>${cur ? 'Current' : costT(F.cost, F.gold) || 'Free'}</small>`, () => { if (cur) return; if (!ok) { UI.msg('Not enough materials or gold.', '#ff9a9a'); return; } takeMats(F.cost); P.gold -= F.gold; hd[kind] = k; buildSceneMesh(); if (guild) GH.rev++; UI.msg(`${nm.slice(nm.indexOf(' ') + 1)} changed to ${F.name}.`, '#8fe38f'); this.buildPanel(); }, 'chip' + (cur ? ' on' : ok ? '' : ' off'))); } d.appendChild(c); }
  }
  this.open(realm ? '🌌 Build your Realm' : guild ? '🏰 Decorate the Hall' : '🏡 Your Home', d, { pause: true, id: 'build', wide: true });
};
