// ============================================================================
//  DUNGEONS — entrances scattered across the world lead to 50-floor dungeons.
//  Each floor is generated from a seed (rooms + corridors), lit by torches,
//  stocked with themed creatures and loot chests; every 10th floor is a boss
//  arena. Floors are built in a sealed area far outside the map, so combat,
//  pets, skills, loot and saving all work exactly as in the open world.
// ============================================================================
const DUN_X0 = 6000, DUN_Z0 = 6000, DUN_Y = 3, DCS = 3, DN = 38, DUN_MAX = 100;
const inDun = x => x > 5500;
const DUN_THEMES = {
  crypt: { name: 'Crypt', floor: 0x5a5856, wall: 0x6e6a66, fmat: 9, wmat: 9, torch: [1, 0.62, 0.3], decor: 'crypt',
    fauna: [['wolf', 'dark'], ['spider', 'dark'], ['wisp', 'dark'], ['serpent', 'dark'], ['golem', 'dark'], ['bandit', null]], deep: [['drake', 'dark'], ['yeti', 'dark'], ['bear', 'dark']],
    bosses: [['wolf', 'dark', 'Gravewarden Fenrir'], ['golem', 'dark', 'The Bone Colossus'], ['drake', 'dark', 'Sepulchre Wyrm'], ['spider', 'dark', 'Mother of Shrouds'], ['yeti', 'dark', 'The Hollow King']] },
  cavern: { name: 'Caverns', floor: 0x5a4a3a, wall: 0x6a5846, fmat: 4, wmat: 4, torch: [1, 0.7, 0.35], decor: 'cavern',
    fauna: [['bear', 'earth'], ['spider', 'earth'], ['golem', 'earth'], ['boar', 'earth'], ['serpent', 'earth'], ['slime', 'earth']], deep: [['drake', 'fire'], ['golem', 'fire'], ['scorpion', 'fire']],
    bosses: [['bear', 'earth', 'Deepmaw the Cave Bear'], ['golem', 'earth', 'The Living Mountain'], ['drake', 'fire', 'Magmascale'], ['spider', 'earth', 'Queen of the Deep Webs'], ['golem', 'fire', 'The Molten Heart']] },
  frost: { name: 'Frost Halls', floor: 0x8a98aa, wall: 0x7a8aa0, fmat: 3, wmat: 4, torch: [0.55, 0.8, 1], decor: 'frost',
    fauna: [['yeti', 'water'], ['wolf', 'water'], ['wisp', 'water'], ['golem', 'water'], ['hawk', 'wind'], ['slime', 'water']], deep: [['drake', 'water'], ['bear', 'water'], ['serpent', 'water']],
    bosses: [['yeti', 'water', 'Rimeclaw the Frost Ogre'], ['wolf', 'water', 'Winterfang'], ['drake', 'water', 'Glacierwing'], ['golem', 'water', 'The Frozen Sentinel'], ['yeti', 'wind', 'The Blizzard Sovereign']] },
  tomb: { name: 'Sand Tomb', floor: 0xb89a68, wall: 0xc8aa78, fmat: 9, wmat: 9, torch: [1, 0.75, 0.35], decor: 'tomb',
    fauna: [['scorpion', 'earth'], ['serpent', 'fire'], ['golem', 'earth'], ['wisp', 'light'], ['scorpion', 'fire'], ['bandit_archer', null]], deep: [['drake', 'fire'], ['golem', 'light'], ['serpent', 'light']],
    bosses: [['scorpion', 'fire', 'Pharaoh\'s Stinger'], ['serpent', 'light', 'The Sun-Coiled Naga'], ['golem', 'earth', 'Guardian of the Sealed Gate'], ['drake', 'fire', 'Duneburner'], ['golem', 'light', 'The Eternal Pharaoh']] },
  sunken: { name: 'Sunken Ruins', floor: 0x4a5a48, wall: 0x56685a, fmat: 9, wmat: 9, torch: [0.75, 1, 0.82], decor: 'sunken',
    fauna: [['serpent', 'water'], ['slime', 'water'], ['spider', 'water'], ['boar', 'earth'], ['wolf', 'water'], ['wisp', 'water']], deep: [['drake', 'water'], ['yeti', 'water'], ['bear', 'water']],
    bosses: [['serpent', 'water', 'The Drowned Naga'], ['slime', 'water', 'The Bog Mother'], ['spider', 'water', 'Silkdrowner'], ['drake', 'water', 'Tidewyrm'], ['bear', 'water', 'The Sunken Titan']] },
  grove: { name: 'Overgrown Depths', floor: 0x4a3e2e, wall: 0x5a4a34, fmat: 5, wmat: 4, torch: [1, 0.85, 0.55], decor: 'grove',
    fauna: [['wolf', 'earth'], ['boar', 'earth'], ['bear', 'earth'], ['spider', 'wind'], ['hawk', 'wind'], ['wisp', 'light']], deep: [['drake', 'earth'], ['golem', 'earth'], ['yeti', 'wind']],
    bosses: [['bear', 'earth', 'The Thornback Ursa'], ['wolf', 'wind', 'Galehowl'], ['boar', 'earth', 'Rootripper the Elder Boar'], ['drake', 'earth', 'The Verdant Wyrm'], ['golem', 'wind', 'The Ancient Treant']] },
};
const BIOME_THEME = { forest: 'grove', plains: 'crypt', mountain: 'cavern', snow: 'frost', desert: 'tomb', swamp: 'sunken' };
const DUN_PREFIX = ['The Forgotten', 'The Whispering', 'The Shattered', 'The Endless', 'The Silent', 'The Sunless', 'The Cursed', 'The Ancient', 'The Hollow', 'The Deepest'];
function dunList() { return STRUCTS.filter(s => s.type === 'dungeon'); }
function dunInfo(s) {
  if (!s.dun) { const i = dunList().indexOf(s), th = BIOME_THEME[s.biome] || 'crypt';
    s.dun = { idx: i, theme: th, name: `${DUN_PREFIX[i % DUN_PREFIX.length]} ${DUN_THEMES[th].name}`, baseLv: Math.max(3, Math.round((1 + Math.hypot(s.x, s.z) / (14 * WORLD_K)) * 0.8)), ox: DUN_X0 + i * 300, oz: DUN_Z0 }; }
  return s.dun;
}
function dunProg(id) { if (!P.dungeons) P.dungeons = {}; return P.dungeons[id] || (P.dungeons[id] = { best: 0, bosses: [] }); }
let dunLv = (D, f) => Math.round(D.baseLv + f * 1.35);

// ---------------- floor generation ----------------
function genFloor(D, f) {
  const rnd = mulberry(D.idx * 7919 + f * 104729 + 13), g = new Uint8Array(DN * DN), rooms = [];
  const carve = (x0, z0, w, h) => { for (let i = x0; i < x0 + w; i++) for (let j = z0; j < z0 + h; j++) if (i > 0 && j > 0 && i < DN - 1 && j < DN - 1) g[i + j * DN] = 1; };
  const corridor = (a, b) => { // L-shaped, 2 cells wide
    let x = a.cx, z = a.cz; const hx = rnd() < 0.5;
    const stepX = () => { while (x !== b.cx) { carve(x, z, 2, 2); x += Math.sign(b.cx - x); } }, stepZ = () => { while (z !== b.cz) { carve(x, z, 2, 2); z += Math.sign(b.cz - z); } };
    if (hx) { stepX(); stepZ(); } else { stepZ(); stepX(); } carve(x, z, 2, 2);
  };
  const boss = f % 10 === 0;
  if (boss) {
    rooms.push({ x: 15, z: 30, w: 8, h: 6 }); rooms.push({ x: 10, z: 4, w: 18, h: 17, arena: true });
    for (const r of rooms) carve(r.x, r.z, r.w, r.h);
    carve(18, 20, 2, 11);
  } else {
    for (let t = 0; t < 140 && rooms.length < 9 + Math.min(4, f / 6); t++) {
      const w = 4 + ((rnd() * 6) | 0), h = 4 + ((rnd() * 6) | 0), x = 1 + ((rnd() * (DN - w - 2)) | 0), z = 1 + ((rnd() * (DN - h - 2)) | 0);
      if (rooms.some(r => x < r.x + r.w + 2 && x + w + 2 > r.x && z < r.z + r.h + 2 && z + h + 2 > r.z)) continue;
      rooms.push({ x, z, w, h });
    }
    for (const r of rooms) carve(r.x, r.z, r.w, r.h);
    for (const r of rooms) { r.cx = r.x + (r.w >> 1); r.cz = r.z + (r.h >> 1); }
    // connect each room to its nearest already-connected room (a tree), plus a couple of loops
    const done = [rooms[0]];
    for (const r of rooms.slice(1)) { let best = done[0]; for (const d of done) if (Math.hypot(d.cx - r.cx, d.cz - r.cz) < Math.hypot(best.cx - r.cx, best.cz - r.cz)) best = d; corridor(best, r); done.push(r); }
    for (let k = 0; k < 2; k++) corridor(rooms[(rnd() * rooms.length) | 0], rooms[(rnd() * rooms.length) | 0]);
  }
  for (const r of rooms) { r.cx = r.x + (r.w >> 1); r.cz = r.z + (r.h >> 1); }
  const start = rooms[0];
  let far = rooms[1]; for (const r of rooms) if (Math.hypot(r.cx - start.cx, r.cz - start.cz) > Math.hypot(far.cx - start.cx, far.cz - start.cz)) far = r;
  const th = DUN_THEMES[D.theme];
  // this floor's creatures: the theme's dungeon dwellers for this depth, a few from the tier above,
  // and now and then one of the surface beasts that wandered down
  const tiers = DUN_TIERS[D.theme], ti = Math.min(4, Math.floor((f - 1) / 20)), kinds = [];
  const pool = tiers[ti].concat(ti > 0 ? tiers[ti - 1] : []).concat(ti > 1 ? tiers[ti - 2].slice(0, 1) : []).map(t => [t, MONSTERS[t].el]);
  // a shuffled hand from this depth's dwellers, so neighbouring floors rarely share the same line-up
  const cur = tiers[ti].slice(); for (let i = cur.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [cur[i], cur[j]] = [cur[j], cur[i]]; }
  for (const t of cur.slice(0, 2 + (f > 3 ? 1 : 0) + (f > 30 ? 1 : 0))) kinds.push([t, MONSTERS[t].el]);
  if (rnd() < 0.45) { const k = pool[(rnd() * pool.length) | 0]; if (!kinds.some(q => q[0] === k[0])) kinds.push(k); }
  if (rnd() < 0.35) kinds.push((f > 12 ? th.deep : th.fauna)[(rnd() * (f > 12 ? th.deep : th.fauna).length) | 0]);
  // some floors are sanctuaries: no monsters, a healing spring and a reward chest
  const rest = !boss && f > 2 && f % 10 !== 9 && rnd() < 0.16;
  const spawns = [], chests = [];
  for (const r of rooms) {
    if (r === start || r.arena) continue;
    if (rest) continue;
    const n = 2 + ((rnd() * 2.5) | 0) + Math.floor(f / 9);
    for (let k = 0; k < n; k++) { const [type, el] = kinds[(rnd() * kinds.length) | 0]; spawns.push({ i: r.x + 1 + rnd() * (r.w - 2), j: r.z + 1 + rnd() * (r.h - 2), type, el, elite: rnd() < Math.min(0.55, 0.06 + f * 0.007) ? (f >= 15 && rnd() < 0.3 ? 2 : 1) : false }); }
    if (r !== far && rnd() < 0.42) chests.push({ i: r.x + 0.7 + rnd() * (r.w - 1.4), j: r.z + 0.6, rich: rnd() < 0.18 + f * 0.006 });
  }
  while (spawns.length > 24) spawns.splice((rnd() * spawns.length) | 0, 1); // keep floors playable on phones
  if (rest) { const r = rooms.filter(q => q !== start && q !== far).sort((a, b) => b.w * b.h - a.w * a.h)[0] || start; chests.push({ i: r.cx + 1.2, j: r.cz + 1.6, rich: true }); }
  if (!boss && chests.length < 2) { const r = rooms[1 + ((rnd() * (rooms.length - 1)) | 0)]; chests.push({ i: r.cx + 0.3, j: r.cz + 0.3, rich: false }); }
  const bossDef = boss ? (b => f > 50 ? [b[0], b[1], 'Ascended ' + b[2].replace(/^The /, '')] : b)(th.bosses[(f / 10 - 1) % th.bosses.length]) : null;
  return { g, rooms, start, stairs: boss ? { i: 19, j: 6 } : { i: far.cx, j: far.cz }, up: { i: start.cx, j: start.cz + 0.3 }, spawns, chests, kinds, boss, bossDef, arena: rooms.find(r => r.arena), rest, spring: rest ? (rooms.filter(q => q !== start && q !== far).sort((a, b) => b.w * b.h - a.w * a.h)[0] || start) : null };
}

// ---------------- build / clear ----------------
let DUNM = null; // { mesh, cols, torches, chests, ... }
const dwx = (D, i) => D.ox + i * DCS, dwz = (D, j) => D.oz + j * DCS;
function buildFloor(D, f) {
  const F = genFloor(D, f), th = DUN_THEMES[D.theme], rnd = mulberry(D.idx * 31 + f * 977);
  const isF = (i, j) => i >= 0 && j >= 0 && i < DN && j < DN && F.g[i + j * DN] === 1;
  const fc = hexRGB(th.floor), wc = hexRGB(th.wall), y = DUN_Y, H = 4.6;
  const mb = new MB(); mb.smooth = false; const cols = [], torches = [];
  const col = o => { o.r = o.r || Math.max(o.w || 0, o.d || 0) / 2 + 0.5; cols.push(o); addStatic(o); };
  // floor tiles (each 3x3 m tile is made of 2x2 flagstones of varied tone)
  mb.mat(th.fmat);
  for (let i = 0; i < DN; i++) for (let j = 0; j < DN; j++) if (isF(i, j)) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
    const k = 0.86 + rnd() * 0.22; mb.box(dwx(D, i) + 0.75 + a * 1.5, y - 0.3, dwz(D, j) + 0.75 + b * 1.5, 1.47, 0.3, 1.47, fc.map(v => v * k));
  }
  // walls on every floor edge that faces solid rock; torches every few metres
  mb.mat(th.wmat); let tcount = 0;
  const wall = (x, z, w, d, nx, nz) => {
    const k = 0.85 + rnd() * 0.25; mb.box(x, y - 0.3, z, w, H + 0.3, d, wc.map(v => v * k));
    mb.box(x, y + H, z, w + 0.05, 0.25, d + 0.05, wc.map(v => v * 0.6));           // dark cap
    col({ x, z, w, d });
    if (++tcount % 4 === 0) { const tx = x + nx * (Math.abs(nx) ? 0.45 : 0), tz = z + nz * (Math.abs(nz) ? 0.45 : 0); torches.push({ x: tx, z: tz, nx, nz }); }
  };
  for (let i = 0; i < DN; i++) for (let j = 0; j < DN; j++) if (isF(i, j)) {
    const x0 = dwx(D, i), z0 = dwz(D, j);
    if (!isF(i - 1, j)) wall(x0 - 0.4, z0 + DCS / 2, 0.8, DCS + 0.8, 1, 0);
    if (!isF(i + 1, j)) wall(x0 + DCS + 0.4, z0 + DCS / 2, 0.8, DCS + 0.8, -1, 0);
    if (!isF(i, j - 1)) wall(x0 + DCS / 2, z0 - 0.4, DCS + 0.8, 0.8, 0, 1);
    if (!isF(i, j + 1)) wall(x0 + DCS / 2, z0 + DCS + 0.4, DCS + 0.8, 0.8, 0, -1);
  }
  // torch sconces
  mb.mat(10);
  for (const t of torches) { mb.box(t.x, y + 2.3, t.z, 0.12, 0.5, 0.12, [0.25, 0.22, 0.2]); mb.cyl(t.x + t.nx * 0.12, y + 2.75, t.z + t.nz * 0.12, 0.09, 0.12, 0.18, 6, [0.3, 0.25, 0.2]); }
  mb.mat(0); mb.glow(1);
  for (const t of torches) { mb.sphere(t.x + t.nx * 0.12, y + 3.02, t.z + t.nz * 0.12, 0.1, 0.16, 0.1, 6, th.torch); mb.sphere(t.x + t.nx * 0.12, y + 3.12, t.z + t.nz * 0.12, 0.05, 0.12, 0.05, 5, [1, 0.95, 0.7]); }
  mb.glow(0);
  // room furnishings by theme
  const P0 = (i, j) => [dwx(D, i), dwz(D, j)];
  for (const r of F.rooms) {
    // corner pillars
    if (r.w >= 6 && r.h >= 6) for (const [a, b] of [[r.x + 1, r.z + 1], [r.x + r.w - 1, r.z + 1], [r.x + 1, r.z + r.h - 1], [r.x + r.w - 1, r.z + r.h - 1]]) {
      const [px, pz] = P0(a, b); mb.mat(th.wmat); mb.cyl(px, y, pz, 0.55, 0.5, H, 10, wc.map(v => v * 0.95)); mb.box(px, y, pz, 1.4, 0.4, 1.4, wc.map(v => v * 0.8)); mb.box(px, y + H - 0.4, pz, 1.4, 0.4, 1.4, wc.map(v => v * 0.8)); col({ x: px, z: pz, r: 0.75 });
    }
    if (r === F.start || r.arena) continue;
    const n = 2 + ((rnd() * 4) | 0);
    for (let k = 0; k < n; k++) {
      const [x, z] = P0(r.x + 0.8 + rnd() * (r.w - 1.6), r.z + 0.8 + rnd() * (r.h - 1.6)), d = th.decor;
      if (d === 'crypt' || d === 'tomb') {
        if (rnd() < 0.4) { mb.mat(9); const rot = rnd() < 0.5 ? 0 : Math.PI / 2; mb.setM(M4.trs(x, y, z, 0, rot, 0, 1, 1, 1)); mb.box(0, 0, 0, 1.1, 0.8, 2.2, d === 'tomb' ? [0.75, 0.62, 0.4] : [0.5, 0.48, 0.46]); mb.box(0, 0.8, 0, 1.25, 0.18, 2.35, d === 'tomb' ? [0.85, 0.7, 0.35] : [0.58, 0.56, 0.54]); mb.setM(null); col({ x, z, r: 1.2 }); }
        else { mb.mat(0); for (let b = 0; b < 4; b++) mb.cyl(x + (rnd() - 0.5), y + 0.05, z + (rnd() - 0.5), 0.04, 0.04, 0.5, 5, [0.88, 0.85, 0.76]); mb.sphere(x, y + 0.12, z, 0.14, 0.12, 0.16, 7, [0.9, 0.88, 0.8]); }
        if (d === 'tomb' && rnd() < 0.4) { mb.mat(10); mb.cyl(x + 1.2, y, z, 0.25, 0.3, 0.7, 10, [0.85, 0.65, 0.2]); mb.mat(0); col({ x: x + 1.2, z, r: 0.4 }); }
      } else if (d === 'cavern' || d === 'frost') {
        const c = d === 'frost' ? [0.75, 0.9, 1] : [0.55, 0.45, 0.35];
        if (rnd() < 0.5) { mb.mat(4); mb.cyl(x, y, z, 0.5 + rnd() * 0.4, 0, 1.6 + rnd() * 1.8, 7, c); col({ x, z, r: 0.6 }); }   // stalagmite
        else { const gc = d === 'frost' ? [0.5, 0.85, 1] : EL[['fire', 'water', 'light', 'earth'][(rnd() * 4) | 0]].col; mb.glow(0.8); for (let q = 0; q < 4; q++) { mb.setM(M4.trs(x + (rnd() - 0.5) * 0.6, y, z + (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.7, rnd() * 6, (rnd() - 0.5) * 0.7, 1, 1, 1)); mb.cyl(0, 0, 0, 0.14, 0, 0.6 + rnd() * 0.9, 5, gc); } mb.setM(null); mb.glow(0); torches.push({ x, z, nx: 0, nz: 0, col: gc, low: true }); col({ x, z, r: 0.5 }); }
      } else if (d === 'sunken') {
        if (rnd() < 0.5) { mb.mat(0); mb.cyl(x, y + 0.01, z, 1.2 + rnd(), 1.2, 0.02, 14, [0.12, 0.18, 0.16]); }                 // puddle
        else { mb.mat(9); mb.box(x, y, z, 0.9, 0.5 + rnd() * 1.6, 0.9, [0.4, 0.5, 0.42]); mb.mat(0); mb.box(x, y + 0.5, z, 1.0, 0.08, 1.0, [0.25, 0.45, 0.2]); col({ x, z, r: 0.6 }); }
      } else { // grove: roots and glowing mushrooms
        if (rnd() < 0.5) { mb.mat(11); for (let q = 0; q < 3; q++) { const a = rnd() * 6.28; segm(mb, [x, y + 0.6, z], [x + Math.cos(a) * 1.8, y - 0.1, z + Math.sin(a) * 1.8], 0.22, 0.05, [0.4, 0.3, 0.2], 6, false); } mb.mat(0); col({ x, z, r: 0.5 }); }
        else { mb.mat(0); for (let q = 0; q < 3; q++) { const mx = x + (rnd() - 0.5), mz = z + (rnd() - 0.5), h = 0.3 + rnd() * 0.5; mb.cyl(mx, y, mz, 0.05, 0.06, h, 6, [0.9, 0.88, 0.8]); mb.glow(0.7).sphere(mx, y + h, mz, 0.22, 0.1, 0.22, 8, [0.4, 0.9, 1]).glow(0); } torches.push({ x, z, nx: 0, nz: 0, col: [0.4, 0.9, 1], low: true }); }
      }
    }
  }
  // sanctuary spring on rest floors
  let spring = null;
  if (F.rest) {
    const r = F.spring, x = dwx(D, r.cx), z = dwz(D, r.cz);
    mb.mat(9); mb.cyl(x, y, z, 1.9, 2.0, 0.45, 18, [0.72, 0.72, 0.76]); mb.cyl(x, y + 0.45, z, 1.95, 1.95, 0.08, 18, [0.82, 0.82, 0.86]);
    mb.cyl(x, y, z, 0.35, 0.4, 1.4, 10, [0.78, 0.78, 0.82]); mb.mat(0).glow(1.4); mb.cyl(x, y + 0.4, z, 1.7, 1.7, 0.06, 18, [0.35, 0.85, 1]); mb.sphere(x, y + 1.6, z, 0.3, 0.3, 0.3, 10, [0.6, 1, 0.95]); mb.glow(0);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28, px = x + Math.cos(a) * 3.2, pz = z + Math.sin(a) * 3.2; mb.mat(9); mb.cyl(px, y, pz, 0.18, 0.2, 0.9, 8, [0.7, 0.7, 0.74]); mb.mat(0).glow(1.6).sphere(px, y + 1.0, pz, 0.12, 0.16, 0.12, 6, [0.6, 1, 0.9]).glow(0); }
    col({ x, z, r: 2.0 }); spring = { x, z };
    torches.push({ x, z, nx: 0, nz: 0, col: [0.45, 0.95, 1], low: true }, { x: x + 2, z: z + 2, nx: 0, nz: 0, col: [0.7, 1, 0.8], low: true });
  }
  // stairs down (a stepped well) and the way back up
  const [sx, sz] = [dwx(D, F.stairs.i), dwz(D, F.stairs.j)];
  mb.mat(th.wmat);
  for (let k = 0; k < 4; k++) { const s = 2.6 - k * 0.5; mb.box(sx, y - 0.02 - k * 0.35, sz, s, 0.36, s, wc.map(v => v * (0.75 - k * 0.12))); }
  mb.mat(0); mb.box(sx, y - 1.5, sz, 1.0, 0.1, 1.0, [0.01, 0.01, 0.01]);
  for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) { mb.mat(th.wmat); mb.box(sx + a, y, sz + b, 0.35, 1.1, 0.35, wc); }
  const [ux, uz] = [dwx(D, F.up.i), dwz(D, F.up.j)];
  mb.mat(th.wmat); for (let k = 0; k < 5; k++) mb.box(ux, y, uz + k * 0.42, 2.4, 0.3 * (k + 1), 0.42, wc.map(v => v * (0.95 - k * 0.06)));
  for (const sx of [-1.35, 1.35]) mb.box(ux + sx, y, uz + 1, 0.3, 2.2, 2.2, wc.map(v => v * 0.8));
  mb.mat(0); mb.glow(0.9).box(ux, y + 1.5, uz + 2.15, 2.0, 1.6, 0.08, [0.95, 0.9, 0.72]).glow(0); // daylight from the stairwell
  col({ x: ux, z: uz + 1.05, w: 3, d: 2.3 });
  // chests
  const chests = F.chests.map(c => ({ x: dwx(D, c.i), z: dwz(D, c.j), rich: c.rich, opened: false }));
  for (const c of chests) { bakeChest(mb, c.x, y, c.z, 0, c.rich); col({ x: c.x, z: c.z, r: 0.6 }); }
  const mesh = mb.build();
  return { F, mesh, cols, torches: torches.map(t => ({ x: t.x + t.nx * 0.2, y: y + (t.low ? 0.8 : 3.1), z: t.z + t.nz * 0.2, r: t.low ? 7 : 10, c: t.col || th.torch, i: t.low ? 0.9 : 1.35 })),
    chests, stairs: { x: sx, z: sz }, up: { x: ux, z: uz }, hoard: null, spring };
}
function clearFloor() {
  if (!DUNM) return;
  freeMesh(DUNM.mesh); if (DUNM.hoardMesh) freeMesh(DUNM.hoardMesh);
  for (const o of DUNM.cols) { const r = o.r || 1; for (let gx = Math.floor((o.x - r) / SGC); gx <= Math.floor((o.x + r) / SGC); gx++) for (let gz = Math.floor((o.z - r) / SGC); gz <= Math.floor((o.z + r) / SGC); gz++) { const l = staticGrid.get(sgKey(gx, gz)); if (l) { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); } } }
  for (const e of G.ents) if (!e.pet && (e.dun || (e.team === 'enemy' && inDun(e.x)))) { e.dead = true; e.silent = true; }
  G.loots = G.loots.filter(l => !inDun(l.x)); G.projs = G.projs.filter(p => !inDun(p.x));
  DUNM = null;
}
function spawnFloorMonsters(D, f) {
  if (NET.isGuest()) return;
  const F = DUNM.F;
  for (const s of F.spawns) { const e = spawnMonster(s.type, dwx(D, s.i), dwz(D, s.j), dunLv(D, f), MONSTERS[s.type].noElement ? null : s.el, 'enemy', { elite: s.elite }); e.dun = true; e.homeX = e.x; e.homeZ = e.z; }
  if (F.boss) {
    const [type, el, name] = F.bossDef, a = F.arena, bx = dwx(D, a.cx), bz = dwz(D, a.cz);
    const B = { id: `dun_${D.idx}_${f}`, biome: 'dungeon', type, element: el, name: `${name} (Floor ${f})`, scale: MONSTERS[type].humanoid ? 1.4 : 2.0 + Math.min(f, 100) / 100, x: bx, z: bz, dungeon: true };
    const e = makeBoss(B, dunLv(D, f) + 3); e.dun = true; e.homeX = bx; e.homeZ = bz;
    // bosses of deep floors bring guards
    for (let k = 0; k < Math.floor(f / 15); k++) { const [t2, e2] = F.kinds[k % F.kinds.length]; const g = spawnMonster(t2, bx + (k % 2 ? 6 : -6), bz + 5, dunLv(D, f), e2, 'enemy', { elite: 1 }); g.dun = true; g.homeX = g.x; g.homeZ = g.z; }
  }
}
function enterFloor(f) {
  const D = G.dun.D; clearFloor();
  G.dun.floor = f; G.dun.bossDead = false;
  DUNM = buildFloor(D, f);
  P.x = DUNM.up.x; P.z = DUNM.up.z - 1.8; P.y = DUN_Y; P.rot = Math.PI; G.camYaw = 0; P.climb = null; P.deck = null;
  placePetsNearPlayer(); spawnFloorMonsters(D, f);
  G.dun.seen = new Uint8Array(DN * DN);
  const pr = dunProg(D.id || D.idx); pr.best = Math.max(pr.best, f);
  const A = achData(); A.s.dunDeep = Math.max(A.s.dunDeep || 0, f);
  if (D.arena) { AUDIO.sfx('door', 1); return; }
  if (!DUNM.F.rest) UI.toast(`${DUNM.F.boss ? '💀' : '🕳️'} ${D.name} — Floor ${f}${DUNM.F.boss ? ' · BOSS' : ''}`, DUNM.F.boss ? '#ff8a5a' : '#c8b8ff');
  if (DUNM.F.boss) UI.msg('A terrible presence waits in the great hall ahead…', '#ff8a5a');
  else if (DUNM.F.rest) { UI.msg('🕊️ A sanctuary floor. No monsters dwell here — drink from the spring to recover, then press on.', '#8fe3ff'); UI.toast('🕊️ Sanctuary — a safe floor', '#8fe3ff'); }
  else UI.msg(`Creatures here: ${DUNM.F.kinds.map(([t, el]) => monName(t, el, 0)).join(', ')}. Find the stairs down ⬇️`, '#c8b8ff');
  if (!DUNM.F.rest && G.dun.restNext) G.dun.restNext = false;
  AUDIO.sfx('door', 1);
}
function enterDungeon(s, f = 1) {
  const D = dunInfo(s); D.id = s.id;
  if (NET.isGuest()) { const hd = NET.hostDun; if (!hd || hd[0] !== D.idx) { UI.msg('In multiplayer the host leads dungeon runs: once the host enters this dungeon, you can follow them in.', '#ff9a9a'); return; } f = hd[1]; }
  G.dun = { D, s, ret: [s.door.ox, s.door.oz] };
  UI.closeAll(); enterFloor(f); achEvent('dungeon');
}
function leaveDungeon(silent) {
  if (!G.dun) return;
  const ret = G.dun.ret; clearFloor(); G.dun = null;
  if (!silent) { P.x = ret[0]; P.z = ret[1]; P.y = groundY(P.x, P.z); placePetsNearPlayer(); UI.toast('☀️ Back to the surface', '#ffd34a'); }
}
function dunChest(c) {
  if (c.opened) { UI.msg('Empty.', '#aaaaaa'); return; }
  c.opened = true;
  const f = G.dun.floor, lv = dunLv(G.dun.D, f), rich = c.rich, hoard = c.hoard, items = [];
  const gold = Math.round((40 + lv * 9) * (hoard ? 5 : rich ? 2.5 : 1) * (0.75 + Math.random() * 0.5) * DIFF().gold);
  const mats = ['iron_ore', 'coal', 'leather', 'crystal', 'silver_ore', 'iron_ingot', 'mana_flower', 'healing_herb'].concat(lv >= 15 ? ['mithril_ore', 'gold_ingot'] : []).concat(lv >= 30 ? ['adamantite'] : []);
  for (let k = 0; k < (hoard ? 6 : rich ? 4 : 2); k++) { const m = mats[(Math.random() * mats.length) | 0]; if (ITEMS[m]) items.push([m, 1 + ((Math.random() * 3) | 0)]); }
  items.push([Math.random() < 0.5 ? 'hp_potion' : 'mp_potion', 1 + ((Math.random() * 3) | 0)]);
  const tl = DUN_LOOT[G.dun.D.theme], tierMobs = DUN_TIERS[G.dun.D.theme][Math.min(4, Math.floor((f - 1) / 20))];
  for (let k = 0; k < (hoard ? 4 : rich ? 2 : 1); k++) items.push([tl[(Math.random() * tl.length) | 0], 1 + ((Math.random() * (2 + f / 10)) | 0)]);
  { const M = MONSTERS[tierMobs[(Math.random() * tierMobs.length) | 0]], d = M.drops[0]; if (Math.random() < 0.6) items.push([d[0], 1 + ((Math.random() * 2) | 0)]); } // trophies of this depth's dwellers
  const relic = Math.random(), rk = hoard ? 3 : rich ? 1.6 : 1;
  if (relic < 0.35 * rk) items.push(['ancient_coin', 1 + ((Math.random() * (2 + f / 8)) | 0)]);
  if (relic < 0.08 * rk + f * 0.002) items.push(['jeweled_goblet', 1]);
  if (relic < 0.04 * rk + f * 0.0015) items.push(['golden_idol', 1]);
  if (hoard && f >= 30 && Math.random() < 0.3 + f / 200) items.push(['lost_crown', 1]);
  if (Math.random() < (rich || hoard ? 0.35 : 0.1)) items.push(['delver_elixir', 1]);
  const gear = hoard ? 3 : rich ? 1 + (Math.random() < 0.5 ? 1 : 0) : Math.random() < 0.45 ? 1 : 0;
  for (let k = 0; k < gear; k++) {
    const tier = clamp(Math.floor(lv / 6) + 1 + (rich || hoard ? 1 : 0) + (Math.random() < 0.15 ? 1 : 0), 1, MAX_TIER - 1), ws = CLASS_WEAPONS[P.cls], slots = ['head', 'body', 'feet', 'acc'].concat(CLASS_SHIELD[P.cls] ? ['shield'] : []);
    items.push([Math.random() < 0.45 ? makeWeapon(ws[(Math.random() * ws.length) | 0], tier) : makeArmor(slots[(Math.random() * slots.length) | 0], tier)]);
  }
  if (Math.random() < (hoard ? 0.9 : rich ? 0.3 : 0.1) * DIFF().book) items.push([randomBook({ lv, type: 'wolf', element: 'earth' })]);
  if (hoard) { const evo = Object.keys(EVOLUTIONS); items.push([makeBook('evo', evo[(Math.random() * evo.length) | 0])]); }
  dunExtraLoot(items, f, lv, rich, hoard, G.dun.D.theme);
  G.loots.push({ x: c.x, z: c.z + 1, y: DUN_Y, items, gold, t: 0, life: 600 });
  emit(c.x, DUN_Y + 0.9, c.z, 30, [1, 0.85, 0.4], { speed: 3, up: 3 }); AUDIO.sfx('chest', 1);
  UI.msg(`📦 ${hoard ? 'The boss\'s hoard' : rich ? 'A gilded chest' : 'A chest'}: ${gold}g and ${items.length} item${items.length > 1 ? 's' : ''}.`, '#ffd34a');
  achEvent('chest'); achEvent('dunChest');
}
function dunSpring() {
  const S = DUNM.spring; if (S.used) { UI.msg('The water has gone still. Its power is spent.', '#aaaaaa'); return; }
  S.used = true; const st = pStats(); P.hp = st.maxHp; P.mp = st.maxMp;
  for (const e of G.ents) if (e.pet) { e.faint = 0; e.pet.faint = 0; e.hp = e.maxHp; }
  P.status = {}; emit(S.x, DUN_Y + 1.5, S.z, 40, [0.5, 1, 0.95], { speed: 2, up: 3, life: 1.4 }); emit(P.x, P.y + 1, P.z, 30, [0.6, 1, 0.8], { speed: 1.5, up: 2 });
  AUDIO.sfx('potion', 1); AUDIO.sfx('light', 0.6); UI.msg('💧 The spring restores you and your companions completely.', '#8fe3ff'); UI.toast('💧 Fully restored', '#8fe3ff');
}
// per frame: boss death unlocks the way down, a hoard appears; leaving the area ends the run
function dungeonTick(dt) {
  if (!G.dun) return;
  if (!inDun(P.x)) { leaveDungeon(true); return; } // died / teleported away
  if (!DUNM) return;
  const F = DUNM.F;
  if (F.boss && !G.dun.bossDead && (NET.isGuest() ? G.dun.hostBossDead : !G.ents.some(e => e.dun && e.boss && !e.dead))) {
    G.dun.bossDead = true;
    const a = F.arena, D = G.dun.D, hx = dwx(D, a.cx), hz = dwz(D, a.cz) + 3;
    const c = { x: hx, z: hz, rich: true, hoard: true, opened: false }; DUNM.chests.push(c); DUNM.hoardMesh = (() => { const mb = new MB(); bakeChest(mb, hx, DUN_Y, hz, 0, true); return mb.build(); })();
    const pr = dunProg(D.id); if (!pr.bosses.includes(G.dun.floor)) pr.bosses.push(G.dun.floor);
    achEvent('dunBoss');
    UI.toast(`🏆 Floor ${G.dun.floor} conquered!`, '#ffd34a');
    UI.msg(G.dun.floor >= DUN_MAX ? 'You have conquered the deepest floor of this dungeon!' : `The way down is open. You can now start from floor ${G.dun.floor + 1} at the entrance. A hoard has appeared!`, '#ffd34a');
  }
  // reveal the map around the player
  const D = G.dun.D, ci = Math.floor((P.x - D.ox) / DCS), cj = Math.floor((P.z - D.oz) / DCS);
  for (let i = ci - 5; i <= ci + 5; i++) for (let j = cj - 5; j <= cj + 5; j++) if (i >= 0 && j >= 0 && i < DN && j < DN && (i - ci) ** 2 + (j - cj) ** 2 < 30) G.dun.seen[i + j * DN] = 1;
  // dust motes in the torchlight
  if (Math.random() < dt * 6) emit(P.x + (Math.random() - 0.5) * 16, DUN_Y + 0.5 + Math.random() * 3, P.z + (Math.random() - 0.5) * 14, 1, [1, 0.9, 0.7], { speed: 0.05, up: 0.02, grav: 0, drag: 0, life: 5, size: 0.04, alpha: 0.6 });
}
function dunInteract() {
  if (!DUNM) return null;
  const F = DUNM.F, near = (x, z, r) => dist2(x, z, P.x, P.z) < r * r;
  if (DUNM.spring && near(DUNM.spring.x, DUNM.spring.z, 3.2)) return { type: 'dspring', label: DUNM.spring.used ? 'The spring\'s glow has faded' : 'Drink from the sanctuary spring' };
  for (const c of DUNM.chests) if (!c.opened && near(c.x, c.z, 2.2)) return { type: 'dchest', c, label: c.hoard ? 'Open the hoard' : 'Open the chest' };
  if (near(DUNM.stairs.x, DUNM.stairs.z, 2.6)) {
    if (F.boss && !G.dun.bossDead) return { type: 'dlocked', label: 'Sealed — defeat the guardian' };
    if (G.dun.floor >= DUN_MAX) return { type: 'dleave', label: 'Return to the surface (dungeon conquered!)' };
    return { type: 'ddown', label: `Descend to floor ${G.dun.floor + 1}` };
  }
  if (near(DUNM.up.x, DUNM.up.z - 0.6, 2.2)) return { type: 'dleave', label: 'Climb back to the surface' };
  return null;
}
function dungeonMenu(s) {
  const D = dunInfo(s); D.id = s.id; const pr = dunProg(s.id), th = DUN_THEMES[D.theme];
  const d = h('div', 'list');
  d.appendChild(h('p', '', `<b>${th.name}</b> · ${DUN_MAX} floors · a guardian waits every 10 floors.<br><span class="dim">Recommended level ${dunLv(D, 1)}+ (floor 1) to ${dunLv(D, DUN_MAX)}+ (floor ${DUN_MAX}). Deepest floor reached: ${pr.best || '—'}</span>`));
  const tiers = DUN_TIERS[D.theme];
  d.appendChild(h('p', 'dim small', tiers.map((t, i) => `<b>Floors ${i * 20 + 1}–${i * 20 + 20}:</b> ${t.slice(0, 4).map(k => MONSTERS[k].name).join(', ')} and ${t.length - 4} more`).join('<br>') + '<br>Some floors are sanctuaries with no monsters and a healing spring. Mythic Codices lie only in the guardians\' hoards on floors 70 and deeper.'));
  const starts = [1].concat(pr.bosses.filter(b => b < DUN_MAX).sort((a, b) => a - b).map(b => b + 1));
  for (const f of starts) d.appendChild(UI.btn(`${f === 1 ? '🕳️ Enter at floor 1' : `⏬ Start at floor ${f}`} <small class="dim">(Lv ${dunLv(D, f)})</small>`, () => enterDungeon(s, f), f === starts[starts.length - 1] ? 'gold' : ''));
  if (NET.isGuest()) d.appendChild(h('p', 'warn', NET.hostDun && NET.hostDun[0] === D.idx ? `The host is on floor ${NET.hostDun[1]} — any start button takes you to them.` : 'The host leads co-op dungeon runs. Once they enter this dungeon you can follow them in; you\'ll move between floors together.'));
  UI.sub(`🕳️ ${D.name}`, d, { id: 'dungeon' });
}
// ---------------- hooks into the world ----------------
{
  const _gy = groundY; groundY = (x, z) => inDun(x) ? DUN_Y : _gy(x, z);
  const _th = terrainHeight; terrainHeight = (x, z) => inDun(x) ? DUN_Y : _th(x, z);
  const _uc = updateChunks; updateChunks = (x, z, r, b) => inDun(x) ? 0 : _uc(x, z, r, b);
  const _bd = bossDrops; bossDrops = function (e) { AUDIO.victory(); return _bd.apply(this, arguments); };
}
// achievements
for (const a of [
  { id: 'dun1', icon: '🕳️', name: 'Into the Dark', desc: 'Enter a dungeon.', goal: 1, prog: A => A.s.dungeon || 0, gold: 200, cat: 'Exploration' },
  { id: 'dun10', icon: '⬇️', name: 'Delver', desc: 'Reach floor 10 of a dungeon.', goal: 10, prog: A => A.s.dunDeep || 0, gold: 1000, cat: 'Exploration' },
  { id: 'dun25', icon: '⏬', name: 'Deep Delver', desc: 'Reach floor 25 of a dungeon.', goal: 25, prog: A => A.s.dunDeep || 0, gold: 4000, cat: 'Exploration' },
  { id: 'dun50', icon: '🌑', name: 'Abyss Walker', desc: 'Reach floor 50 of a dungeon.', goal: 50, prog: A => A.s.dunDeep || 0, gold: 15000, cat: 'Exploration' },
  { id: 'dun70', icon: '🌌', name: 'Mythic Depths', desc: 'Reach floor 70 of a dungeon.', goal: 70, prog: A => A.s.dunDeep || 0, gold: 30000, cat: 'Exploration' },
  { id: 'dun100', icon: '👑', name: 'Bottom of the World', desc: 'Reach floor 100 of a dungeon.', goal: 100, prog: A => A.s.dunDeep || 0, gold: 100000, cat: 'Exploration' },
  { id: 'dunboss', icon: '💀', name: 'Guardian Slayer', desc: 'Defeat a dungeon guardian.', goal: 1, prog: A => A.s.dunBoss || 0, gold: 1500, cat: 'Combat' },
  { id: 'dunboss10', icon: '☠️', name: 'Dungeon Master', desc: 'Defeat 10 dungeon guardians.', goal: 10, prog: A => A.s.dunBoss || 0, gold: 8000, cat: 'Combat' },
  { id: 'dunchest', icon: '🗝️', name: 'Treasure Hunter', desc: 'Open 25 dungeon chests.', goal: 25, prog: A => A.s.dunChest || 0, gold: 2500, cat: 'Exploration' },
]) { ACHIEVEMENTS.push(a); ACH[a.id] = a; }
