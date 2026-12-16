// =====================================================================
//  HOMES II — material building sets (floors, walls, doorways, ceilings, stairs),
//  the comfort system, Orrin the Realmwright and the party guild hall
// =====================================================================

// ---------------- material tiers ----------------
// tier index == comfort level needed to build with it
const MAT_TIERS = [
  { k: 'oak', name: 'Oak', icon: '🪵', col: 0xa87848, col2: 0x5a3a22, mat: 8, pat: 'plank', cost: { timber: 2 }, gold: 10 },
  { k: 'stone', name: 'Stone', icon: '🪨', col: 0x9a948c, col2: 0x6a645c, mat: 9, pat: 'tile', cost: { stone_chunk: 2 }, gold: 20 },
  { k: 'iron', name: 'Iron', icon: '⚙️', col: 0x7c828a, col2: 0x3e444c, mat: 10, pat: 'plate', cost: { iron_ore: 2, stone_chunk: 1 }, gold: 45 },
  { k: 'marble', name: 'Marble', icon: '🏛️', col: 0xeae6e0, col2: 0xb4aca2, mat: 9, pat: 'check', cost: { marble: 2 }, gold: 70 },
  { k: 'crystal', name: 'Crystal', icon: '💎', col: 0x9fd4f0, col2: 0xd8ecf6, mat: 10, pat: 'glass', glow: 0.35, cost: { crystal_glass: 2, enchanted_wood: 1 }, gold: 120 },
  { k: 'gilded', name: 'Gilded', icon: '👑', col: 0xf2eee6, col2: 0xd8b04a, mat: 10, pat: 'inlay', cost: { marble: 2, gold_ingot: 1 }, gold: 200 },
  { k: 'celestial', name: 'Celestial', icon: '🌟', col: 0x262c5c, col2: 0xffe39a, mat: 10, pat: 'star', glow: 0.6, cost: { celestial_shard: 1, crystal_glass: 1 }, gold: 320 },
  { k: 'abyssal', name: 'Abyssal', icon: '🟣', col: 0x1c1424, col2: 0xb060ff, mat: 10, pat: 'rune', glow: 0.75, cost: { obsidian: 2, abyssal_essence: 1 }, gold: 500 },
];
const TIER_KINDS = {
  floor: { name: 'Floor', kind: 'floor', mul: 1, icon: '▦' },
  wall: { name: 'Wall', kind: 'wall', mul: 1.5, icon: '🧱' },
  door: { name: 'Doorway', kind: 'wall', mul: 1.5, icon: '🚪', door: true },
  ceil: { name: 'Ceiling / Upper Floor', kind: 'ceil', mul: 1.5, icon: '⬛' },
  stair: { name: 'Stairs', kind: 'stair', mul: 3, icon: '🪜' },
};
MAT_TIERS.forEach((T, ti) => {
  for (const tk in TIER_KINDS) {
    const K = TIER_KINDS[tk], cost = {};
    for (const m in T.cost) cost[m] = Math.ceil(T.cost[m] * K.mul);
    BUILD_PIECES[`t_${tk}_${T.k}`] = { name: `${T.name} ${K.name}`, icon: K.icon, cost, gold: Math.round(T.gold * K.mul), kind: K.kind, door: K.door, tier: ti, tset: T.k, tkind: tk, light: (tk === 'ceil' && T.glow) ? true : undefined };
  }
});
const TIER_BY_KEY = Object.fromEntries(MAT_TIERS.map((T, i) => [T.k, i]));

// ---------------- comfort ----------------
const COMFORT_LEVELS = [
  { at: 0, name: 'Bare', icon: '🪨' }, { at: 20, name: 'Cosy', icon: '🕯️' }, { at: 50, name: 'Comfy', icon: '🛋️' }, { at: 90, name: 'Homely', icon: '🏡' },
  { at: 140, name: 'Charming', icon: '🌸' }, { at: 200, name: 'Luxurious', icon: '💎' }, { at: 280, name: 'Palatial', icon: '🏰' }, { at: 380, name: 'Legendary', icon: '👑' },
];
function comfortLevelOf(s) { let L = 0; COMFORT_LEVELS.forEach((c, i) => { if (s >= c.at) L = i; }); return L; }
function furnComfy(F) { return F.comfy != null ? F.comfy : clamp(Math.round(Math.sqrt(F.price || 100) / 4), 1, 14); }
function comfortScore(hd) {
  if (!hd || !hd.items) return 0;
  let s = 0; const seen = {}, lights = { n: 0 };
  let pieces = 0;
  for (const it of hd.items) {
    if (it.k === 'f') {
      const F = FURNITURE[it.id]; if (!F) continue;
      seen[it.id] = (seen[it.id] || 0) + 1;
      s += furnComfy(F) / seen[it.id];            // duplicates matter less and less
      if (F.light) lights.n++;
    } else {
      const B = BUILD_PIECES[it.id]; if (!B) continue;
      if (pieces >= 160) continue; pieces++;
      s += B.tier != null ? 0.35 + B.tier * 0.3 : B.bp ? 4 + (B.creq || 0) : B.kind === 'deco' ? 1.5 : 0.3;
      if (B.light) lights.n++;
    }
  }
  s += Object.keys(seen).length * 2;                 // variety
  s += Math.min(10, lights.n) * 1.2;                 // a well-lit home
  for (const kind of ['floor', 'wall', 'ceiling']) { const k = hd[kind]; const F = k && FINISHES[kind] && FINISHES[kind][k]; if (F) s += (F.tier || 0) * 6 + (F.gold ? 3 : 0); }
  return Math.round(s);
}
function allHomes() { const L = []; for (const c in (P.houses || {})) if (P.houses[c]) L.push(P.houses[c]); if (P.realm) L.push(P.realm); if (P.guildHall) L.push(P.guildHall); return L; }
function comfortBest() { if (P.comfortBest == null) P.comfortBest = Math.max(0, ...allHomes().map(comfortScore)); return P.comfortBest; }
function comfortTier() { return comfortLevelOf(comfortBest()); }
function recomputeComfort() {
  const before = comfortTier(); P.comfortBest = null; const L = comfortTier();
  if (L > before) {
    const C = COMFORT_LEVELS[L]; AUDIO.sfx('ach', 0.8);
    UI.toast(`${C.icon} Comfort level ${L}: ${C.name}! New building options unlocked.`, '#ffd34a');
    UI.msg(`🛋️ Unlocked: ${comfortUnlocksAt(L).join(', ') || 'more space'}`, '#ffd34a');
  }
}
function comfortUnlocksAt(L) {
  const out = [];
  const T = MAT_TIERS[L]; if (T && L > 0) out.push(`${T.icon} ${T.name} building set`);
  for (const f in FURNITURE) if (FURNITURE[f].creq === L) out.push(`${FURNITURE[f].icon} ${FURNITURE[f].name}`);
  for (const kind in FINISHES) for (const k in FINISHES[kind]) if (FINISHES[kind][k].tier === L && FINISHES[kind][k].gated) out.push(`${FINISHES[kind][k].name} ${kind}`);
  for (const b in BUILD_PIECES) if (BUILD_PIECES[b].bp && BUILD_PIECES[b].creq === L) out.push(`📐 ${BUILD_PIECES[b].name} blueprint`);
  for (const R of REALM_LEVELS) if (R.npc && R.creq === L) out.push(`🌌 realm expansion to ${R.r * 2} m`);
  return out;
}
function furnUnlocked(f) { const F = FURNITURE[f]; return !F || !F.creq || comfortTier() >= F.creq; }
function finishUnlocked(kind, k) { const F = FINISHES[kind] && FINISHES[kind][k]; return !F || !F.gated || comfortTier() >= F.tier; }
function pieceUnlocked(k) { const B = BUILD_PIECES[k]; if (!B) return false; if (B.tier != null || B.bp) return false; /* shown in their own sections */ return true; }
function tierPieceOk(k) { const B = BUILD_PIECES[k]; return B && comfortTier() >= B.tier; }
function bpOk(k) { const B = BUILD_PIECES[k]; return B && B.bp && P.realm && P.realm.unlocks && P.realm.unlocks['bp_' + k] && comfortTier() >= (B.creq || 0); }

// house finishes for every tier (new ones are comfort-gated; older ones stay open)
Object.assign(FINISHES.floor, {
  iron: { name: 'Riveted Iron', col: 0x7c828a, mat: 10, cost: { iron_ore: 16 }, gold: 500, tier: 2, gated: true },
  crystal_f: { name: 'Crystal Glass', col: 0x9fd4f0, mat: 10, cost: { crystal_glass: 10, enchanted_wood: 4 }, gold: 1400, tier: 4, gated: true },
  gilded_f: { name: 'Gilded Marble', col: 0xf2e6c8, mat: 10, cost: { marble: 12, gold_ingot: 4 }, gold: 2400, tier: 5, gated: true },
  celestial_f: { name: 'Celestial Starstone', col: 0x2e3466, mat: 10, cost: { celestial_shard: 6, crystal_glass: 6 }, gold: 4000, tier: 6, gated: true },
  abyssal_f: { name: 'Abyssal Runestone', col: 0x221a2c, mat: 10, cost: { obsidian: 10, abyssal_essence: 4 }, gold: 6500, tier: 7, gated: true },
});
Object.assign(FINISHES.wall, {
  iron_w: { name: 'Iron Plating', col: 0x6e747c, mat: 10, cost: { iron_ore: 18 }, gold: 500, tier: 2, gated: true },
  crystal_w: { name: 'Crystal Panes', col: 0xa8d8f0, mat: 10, cost: { crystal_glass: 12, enchanted_wood: 4 }, gold: 1500, tier: 4, gated: true },
  gilded_w: { name: 'Gilded Panelling', col: 0xe8d8a8, mat: 10, cost: { marble: 10, gold_ingot: 5 }, gold: 2600, tier: 5, gated: true },
  celestial_w: { name: 'Night-Sky Silk', col: 0x2a3070, mat: 7, cost: { celestial_shard: 6, silk: 6 }, gold: 4200, tier: 6, gated: true },
  abyssal_w: { name: 'Abyssal Stone', col: 0x1e1626, mat: 10, cost: { obsidian: 12, abyssal_essence: 4 }, gold: 7000, tier: 7, gated: true },
});
FINISHES.ceiling = {
  plaster: { name: 'Plaster', col: 0xd8ccb4, beam: 0x5a3a22, mat: 7, cost: {}, gold: 0, tier: 0 },
  oak: { name: 'Oak Boards', col: 0x9a6a3e, beam: 0x4a2e1a, mat: 8, cost: { timber: 16 }, gold: 150, tier: 0 },
  stone: { name: 'Vaulted Stone', col: 0x8a847c, beam: 0x5e5850, mat: 9, cost: { stone_chunk: 18 }, gold: 300, tier: 1, gated: true },
  iron: { name: 'Iron Girders', col: 0x6e747c, beam: 0x33383e, mat: 10, cost: { iron_ore: 16 }, gold: 500, tier: 2, gated: true },
  marble: { name: 'Coffered Marble', col: 0xe6e0d6, beam: 0xc0b6a8, mat: 9, cost: { marble: 12 }, gold: 900, tier: 3, gated: true },
  crystal: { name: 'Crystal Skylight', col: 0xbfe6fa, beam: 0x8ab0c8, mat: 10, cost: { crystal_glass: 12 }, gold: 1500, tier: 4, gated: true },
  gilded: { name: 'Gilded Fresco', col: 0xf0e2b8, beam: 0xd8b04a, mat: 10, cost: { gold_ingot: 5, marble: 6 }, gold: 2600, tier: 5, gated: true },
  celestial: { name: 'Starry Vault', col: 0x1e2450, beam: 0xffe39a, mat: 10, cost: { celestial_shard: 6 }, gold: 4200, tier: 6, gated: true },
  abyssal: { name: 'Abyssal Dome', col: 0x1a1222, beam: 0xb060ff, mat: 10, cost: { abyssal_essence: 4, obsidian: 8 }, gold: 7000, tier: 7, gated: true },
};

// comfort-gated furniture
Object.assign(FURNITURE, {
  armchair: { name: 'Armchair', price: 350, icon: '💺', w: 1, d: 1, creq: 1, comfy: 7, desc: 'Deep and soft.' },
  sofa: { name: 'Sofa', price: 650, icon: '🛋️', w: 3, d: 1, creq: 1, comfy: 10 },
  tea_table: { name: 'Tea Table', price: 300, icon: '🫖', w: 1, d: 1, creq: 1, comfy: 6 },
  potted_palm: { name: 'Potted Palm', price: 280, icon: '🌴', w: 1, d: 1, creq: 1, comfy: 6 },
  grandfather_clock: { name: 'Grandfather Clock', price: 900, icon: '🕰️', w: 1, d: 1, creq: 2, comfy: 10, mats: { timber: 6, iron_ore: 2 } },
  globe: { name: 'Explorer\'s Globe', price: 800, icon: '🌍', w: 1, d: 1, creq: 2, comfy: 9 },
  tapestry: { name: 'Woven Tapestry', price: 700, icon: '🧶', w: 2, d: 1, wall: true, creq: 2, comfy: 9, mats: { silk: 2 } },
  piano: { name: 'Grand Piano', price: 2600, icon: '🎹', w: 2, d: 2, creq: 3, comfy: 16, mats: { enchanted_wood: 3 } },
  bathtub: { name: 'Claw-foot Bathtub', price: 1800, icon: '🛁', w: 2, d: 1, creq: 3, comfy: 14, mats: { marble: 3, gold_ingot: 1 } },
  hearth_rug: { name: 'Hearth Rug', price: 900, icon: '🟫', w: 3, d: 2, flat: true, creq: 3, comfy: 8, mats: { silk: 3 } },
  harp: { name: 'Golden Harp', price: 3200, icon: '🪕', w: 1, d: 1, creq: 4, comfy: 16, mats: { gold_ingot: 2 } },
  moon_lamp: { name: 'Moon Lamp', price: 2400, icon: '🌕', w: 1, d: 1, creq: 4, comfy: 14, light: true, mats: { crystal_glass: 3 } },
  gold_hoard: { name: 'Dragon\'s Hoard', price: 9000, icon: '💰', w: 2, d: 2, creq: 5, comfy: 20, mats: { gold_ingot: 6 } },
  royal_sofa: { name: 'Royal Chaise', price: 6000, icon: '🛋️', w: 3, d: 1, creq: 5, comfy: 20, mats: { silk: 4, gold_ingot: 2 } },
  celestial_globe: { name: 'Celestial Orrery', price: 14000, icon: '🪐', w: 1, d: 1, creq: 6, comfy: 24, light: true, mats: { celestial_shard: 3, gold_ingot: 2 } },
  void_aquarium: { name: 'Void Aquarium', price: 22000, icon: '🐙', w: 2, d: 1, creq: 7, comfy: 28, light: true, mats: { abyssal_essence: 2, crystal_glass: 4 } },
});

// ---------------- Realmwright blueprints & expansions ----------------
const REALM_BP = {
  fish_pond: { name: 'Fishing Pond', icon: '🎣', cost: { stone_chunk: 10 }, gold: 300, creq: 1, price: 2500, desc: 'A stocked pond. You can fish in your realm!' },
  garden_bridge: { name: 'Garden Bridge', icon: '🌉', cost: { timber: 8 }, gold: 150, creq: 1, price: 1500 },
  gazebo: { name: 'Gazebo', icon: '⛩️', cost: { timber: 12, marble: 2 }, gold: 400, creq: 2, price: 4000 },
  windmill: { name: 'Windmill', icon: '🌬️', cost: { timber: 20, stone_chunk: 10 }, gold: 600, creq: 3, price: 7000 },
  waterfall: { name: 'Waterfall Rock', icon: '💦', cost: { stone_chunk: 20, crystal_glass: 2 }, gold: 800, creq: 3, price: 8000 },
  hot_spring: { name: 'Hot Spring', icon: '♨️', cost: { stone_chunk: 15, marble: 4 }, gold: 1200, creq: 4, price: 12000, desc: 'Soak to fully heal and become Rested.' },
  crystal_tree: { name: 'Crystal Tree', icon: '🌳', cost: { crystal_glass: 6, enchanted_wood: 4 }, gold: 1500, creq: 4, price: 15000, light: true },
  sky_lantern: { name: 'Sky Lanterns', icon: '🏮', cost: { silk: 3, gold_ingot: 1 }, gold: 900, creq: 5, price: 20000, light: true },
  star_well: { name: 'Star Well', icon: '✨', cost: { celestial_shard: 3, marble: 6 }, gold: 2500, creq: 6, price: 40000, light: true, desc: 'Draw a wish once a day.' },
  void_gate: { name: 'Void Gate', icon: '🌀', cost: { abyssal_essence: 3, obsidian: 8 }, gold: 5000, creq: 7, price: 80000, light: true },
};
for (const k in REALM_BP) { const B = REALM_BP[k]; BUILD_PIECES[k] = { name: B.name, icon: B.icon, cost: B.cost, gold: B.gold, kind: 'deco', bp: true, creq: B.creq, light: B.light }; }
REALM_LEVELS.push(
  { r: 24, cost: { timber: 250, stone_chunk: 250, adamantite: 10 }, gold: 45000, npc: true, creq: 3 },
  { r: 28, cost: { marble: 40, crystal_glass: 20, celestial_shard: 5 }, gold: 80000, npc: true, creq: 4 },
  { r: 32, cost: { gold_ingot: 20, celestial_shard: 12, obsidian: 20 }, gold: 150000, npc: true, creq: 5 },
  { r: 36, cost: { abyssal_essence: 8, celestial_shard: 20, gold_ingot: 30 }, gold: 300000, npc: true, creq: 6 },
);
const REALM_SKIES = {
  twilight: { name: 'Twilight (default)', price: 0, env: null },
  dawn: { name: 'Rose Dawn', price: 3000, env: { sky: [0.88, 0.64, 0.56], fog: [0.55, 0.38, 0.4], sunCol: [1, 0.82, 0.62], ground: [0.32, 0.25, 0.24], grade: [1.08, 0.98, 0.94], exposure: 0.95 } },
  day: { name: 'Endless Summer', price: 5000, env: { sky: [0.55, 0.75, 1.0], fog: [0.62, 0.76, 0.92], sunCol: [1, 0.97, 0.9], ground: [0.3, 0.32, 0.25], grade: [1, 1, 1], exposure: 1.0, sat: 1.05 } },
  starlit: { name: 'Starlit Night', price: 6000, env: { sky: [0.05, 0.07, 0.18], fog: [0.03, 0.04, 0.1], sunCol: [0.45, 0.52, 0.85], ground: [0.08, 0.08, 0.15], grade: [0.95, 0.98, 1.1], exposure: 0.85 } },
  aurora: { name: 'Aurora', price: 12000, env: { sky: [0.12, 0.34, 0.38], fog: [0.05, 0.16, 0.2], sunCol: [0.55, 0.95, 0.82], ground: [0.1, 0.18, 0.2], grade: [0.95, 1.08, 1.05], exposure: 0.95 } },
  ember: { name: 'Ember Sunset', price: 12000, env: { sky: [0.5, 0.18, 0.12], fog: [0.28, 0.08, 0.06], sunCol: [1, 0.58, 0.32], ground: [0.22, 0.1, 0.08], grade: [1.1, 0.95, 0.88], exposure: 0.95 } },
};
const REALM_GROUNDS = { meadow: ['Meadow', 0x5aa04a, 0], autumn: ['Autumn Gold', 0x9a7a40, 2000], moss: ['Deep Moss', 0x3e6a3a, 2000], sand: ['Sun Sand', 0xd8c08a, 3000], snow: ['Fresh Snow', 0xe8eef2, 4000], crimson: ['Crimson Bloom', 0x9a3040, 6000], crystal: ['Crystal Frost', 0x8ab8e0, 9000], void: ['Void Velvet', 0x2e2448, 14000] };
const REALM_WEATHER = { none: ['Clear', 0, null], fireflies: ['Fireflies', 2500, [1, 0.9, 0.4]], petals: ['Falling Petals', 3500, [1, 0.6, 0.75]], snow: ['Gentle Snow', 4000, [0.95, 0.97, 1]], embers: ['Drifting Embers', 6000, [1, 0.55, 0.2]], motes: ['Arcane Motes', 9000, [0.7, 0.5, 1]] };
function realmU() { if (!P.realm) P.realm = { level: 0, items: [] }; if (!P.realm.unlocks) P.realm.unlocks = {}; return P.realm.unlocks; }
function realmGroundCol() { const g = P && P.realm && P.realm.ground; return (REALM_GROUNDS[g] || REALM_GROUNDS.meadow)[1]; }
function realmSkyEnv() { const s = P && P.realm && P.realm.sky; return s && REALM_SKIES[s] ? REALM_SKIES[s].env : null; }

// ---------------- meshes ----------------
const HOME_MESH = {};
function tierTiles(mb, T, y, th) {
  const c = hexRGB(T.col), c2 = hexRGB(T.col2); mb.mat(T.mat);
  switch (T.pat) {
    case 'plank': for (let i = 0; i < 5; i++) mb.box(-0.8 + i * 0.4, y, 0, 0.38, th, 2, c.map(v => v * (0.86 + (i % 2) * 0.14 + (i === 2 ? 0.05 : 0)))); mb.box(0, y, -0.5, 2, th + 0.005, 0.03, c2); mb.box(0, y, 0.5, 2, th + 0.005, 0.03, c2); break;
    case 'tile': mb.box(0, y, 0, 2, th * 0.8, 2, c2); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) mb.box(-0.5 + i, y, -0.5 + j, 0.95, th, 0.95, c.map(v => v * (0.9 + ((i + j) % 2) * 0.1))); break;
    case 'plate': mb.box(0, y, 0, 2, th, 2, c); for (const sx of [-1, 1]) { mb.box(sx * 0.5, y, 0, 0.04, th + 0.01, 2, c2); mb.box(0, y, sx * 0.5, 2, th + 0.01, 0.04, c2); } for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) mb.cyl(-0.85 + i * 0.567, y + th, -0.85 + j * 0.567, 0.04, 0.04, 0.02, 5, c2); break;
    case 'check': for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) mb.box(-0.75 + i * 0.5, y, -0.75 + j * 0.5, 0.5, th, 0.5, (i + j) % 2 ? c : c2); break;
    case 'glass': mb.box(0, y, 0, 2, th * 0.8, 2, c2); mb.glow(T.glow || 0); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) mb.box(-0.5 + i, y, -0.5 + j, 0.9, th, 0.9, c); mb.glow(0); break;
    case 'inlay': mb.box(0, y, 0, 2, th, 2, c); mb.mat(10); for (const s of [-1, 1]) { mb.box(s * 0.9, y, 0, 0.08, th + 0.01, 2, c2); mb.box(0, y, s * 0.9, 2, th + 0.01, 0.08, c2); } mb.setM(M4.trs(0, y, 0, 0, Math.PI / 4, 0, 1, 1, 1)); mb.box(0, 0, 0, 0.6, th + 0.012, 0.6, c2); mb.box(0, 0, 0, 0.4, th + 0.016, 0.4, c); mb.setM(null); break;
    case 'star': { mb.box(0, y, 0, 2, th, 2, c); mb.glow(T.glow || 0); const r = mulberry(31); for (let i = 0; i < 9; i++) { const s = 0.04 + r() * 0.05; mb.box(-0.85 + r() * 1.7, y, -0.85 + r() * 1.7, s, th + 0.01, s, c2); } mb.glow(0); for (const s of [-1, 1]) { mb.box(s * 0.97, y, 0, 0.06, th + 0.005, 2, c2.map(v => v * 0.7)); } break; }
    case 'rune': mb.box(0, y, 0, 2, th, 2, c); mb.glow(T.glow || 0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; mb.box(Math.cos(a) * 0.62, y, Math.sin(a) * 0.62, 0.1, th + 0.01, 0.1, c2); } mb.box(0, y, 0, 0.9, th + 0.008, 0.05, c2); mb.box(0, y, 0, 0.05, th + 0.008, 0.9, c2); mb.glow(0); break;
  }
  mb.mat(0);
}
function tierWall(mb, T, door) {
  const c = hexRGB(T.col), c2 = hexRGB(T.col2), z = -0.9, gl = T.glow || 0;
  const seg = (x0, x1, y0, y1, col, depth = 0.24) => mb.box((x0 + x1) / 2, y0, z, x1 - x0, y1 - y0, depth, col);
  mb.mat(T.mat);
  const spans = door ? [[-1, -0.6], [0.6, 1]] : [[-1, 1]];
  for (const [x0, x1] of spans) {
    switch (T.pat) {
      case 'plank': { const n = Math.round((x1 - x0) / 0.4); for (let i = 0; i < n; i++) seg(x0 + i * (x1 - x0) / n, x0 + (i + 1) * (x1 - x0) / n - 0.01, 0, 3, c.map(v => v * (0.86 + (i % 2) * 0.14))); break; }
      case 'tile': for (let r = 0; r < 5; r++) { const off = (r % 2) * 0.25; let x = x0 - off; while (x < x1) { const a = Math.max(x0, x), b = Math.min(x1, x + 0.5); if (b - a > 0.05) seg(a + 0.01, b - 0.01, r * 0.6 + 0.01, r * 0.6 + 0.59, c.map(v => v * (0.88 + hash2(Math.round(x * 4), r, 3) * 0.16)), 0.28); x += 0.5; } seg(x0, x1, r * 0.6, r * 0.6 + 0.6, c2, 0.2); } break;
      default: seg(x0, x1, 0, 3, c);
    }
  }
  if (door) { seg(-1, 1, 2.3, 3, T.pat === 'tile' ? c.map(v => v * 0.95) : c, 0.26); mb.mat(T.mat === 10 ? 10 : 9); seg(-0.62, -0.56, 0, 2.3, c2, 0.3); seg(0.56, 0.62, 0, 2.3, c2, 0.3); seg(-0.62, 0.62, 2.24, 2.32, c2, 0.3); }
  // trims & accents
  mb.mat(T.mat === 7 ? 9 : T.mat);
  seg(-1.02, 1.02, 2.84, 3, c2, 0.3);
  for (const [x0, x1] of spans) seg(x0, x1, 0, 0.16, c2, 0.3);
  if (T.pat === 'plate') for (const [x0, x1] of spans) { seg(x0, x1, 1.0, 1.06, c2, 0.27); seg(x0, x1, 2.0, 2.06, c2, 0.27); for (let x = x0 + 0.15; x < x1; x += 0.3) for (const y of [0.5, 1.5, 2.5]) mb.cyl(x, y, z + 0.13, 0.035, 0.035, 0.03, 5, c2); }
  if (T.pat === 'check') for (const [x0, x1] of spans) { seg(x0, x1, 0, 1.0, c2.map(v => v * 1.05), 0.28); seg(x0, x1, 1.0, 1.06, c2.map(v => v * 0.85), 0.3); }
  if (T.pat === 'glass') { mb.glow(gl); for (const [x0, x1] of spans) seg(x0 + 0.08, x1 - 0.08, 0.3, 2.7, c, 0.26); mb.glow(0); for (const [x0, x1] of spans) { seg(x0, x0 + 0.08, 0, 3, c2, 0.3); seg(x1 - 0.08, x1, 0, 3, c2, 0.3); seg(x0, x1, 1.45, 1.53, c2, 0.3); } }
  if (T.pat === 'inlay') { mb.mat(10); for (const [x0, x1] of spans) { seg(x0, x1, 1.0, 1.08, c2, 0.3); seg(x0, x0 + 0.1, 0, 3, c2, 0.3); seg(x1 - 0.1, x1, 0, 3, c2, 0.3); } if (!door) { mb.setM(M4.trs(0, 1.9, z + 0.13, 0, 0, Math.PI / 4, 1, 1, 1)); mb.box(0, -0.18, 0, 0.36, 0.36, 0.04, c2); mb.setM(null); } }
  if (T.pat === 'star') { mb.glow(gl); const r = mulberry(door ? 9 : 17); for (let i = 0; i < 12; i++) { const x = -0.9 + r() * 1.8, y = 0.3 + r() * 2.4; if (door && Math.abs(x) < 0.65 && y < 2.3) continue; const s = 0.03 + r() * 0.05; mb.box(x, y, z + 0.13, s, s, 0.02, c2); } mb.glow(0); }
  if (T.pat === 'rune') { mb.glow(gl); if (!door) { mb.box(0, 0.4, z + 0.13, 0.05, 2.2, 0.02, c2); mb.setM(M4.trs(0, 1.5, z + 0.13, 0, 0, Math.PI / 4, 1, 1, 1)); mb.box(0, -0.25, 0, 0.5, 0.5, 0.02, c2); mb.setM(null); } else { mb.box(-0.6, 0.2, z + 0.14, 0.04, 2.1, 0.02, c2); mb.box(0.6, 0.2, z + 0.14, 0.04, 2.1, 0.02, c2); mb.box(0, 2.6, z + 0.14, 1.4, 0.04, 0.02, c2); } mb.glow(0); }
  mb.mat(0);
}
function tierCeil(mb, T) {
  const c = hexRGB(T.col), c2 = hexRGB(T.col2);
  mb.mat(T.mat).box(0, 2.84, 0, 2, 0.14, 2, c.map(v => v * 0.8));
  tierTiles(mb, T, 2.96, 0.05);
  mb.mat(T.mat === 7 ? 9 : T.mat); mb.box(0, 2.72, 0, 2, 0.12, 0.18, c2); mb.box(0, 2.72, 0, 0.18, 0.12, 2, c2); mb.mat(0);
  if (T.glow) { mb.glow(1.0); mb.sphere(0, 2.5, 0, 0.16, 0.16, 0.16, 8, c2); mb.glow(0); mb.cyl(0, 2.6, 0, 0.02, 0.02, 0.15, 4, c2); }
}
function tierStair(mb, T) {
  const c = hexRGB(T.col), c2 = hexRGB(T.col2);
  mb.mat(T.mat);
  for (let s = 0; s < 6; s++) { const zc = 1 - (s + 0.5) / 3, hgt = (s + 1) * 0.5; mb.box(0, 0, zc, 1.6, hgt, 0.34, c.map(v => v * (0.86 + (s % 2) * 0.12))); mb.box(0, hgt - 0.05, zc + 0.02, 1.62, 0.06, 0.34, c2); }
  mb.mat(T.mat === 10 ? 10 : 8);
  for (const sx of [-0.88, 0.88]) {
    mb.cyl(sx, 0, 0.9, 0.06, 0.06, 1.1, 6, c2); mb.cyl(sx, 3, -0.9, 0.06, 0.06, 1.0, 6, c2);
    mb.setM(M4.trs(sx, 2.0, 0, Math.atan2(3, 2), 0, 0, 1, 1, 1)); mb.box(0, 0, 0, 0.08, 0.08, 3.5, c2); mb.setM(null);
    for (let s = 0; s < 6; s++) mb.box(sx, (s + 1) * 0.5, 1 - (s + 0.5) / 3, 0.04, 0.9, 0.04, c2);
  }
  if (T.glow) { mb.glow(T.glow); for (let s = 0; s < 6; s++) mb.box(0, (s + 1) * 0.5 - 0.02, 1 - (s + 1) / 3 + 0.02, 1.3, 0.025, 0.03, c2); mb.glow(0); }
  mb.mat(0);
}
MAT_TIERS.forEach(T => {
  HOME_MESH[`t_floor_${T.k}`] = mb => tierTiles(mb, T, 0, 0.12);
  HOME_MESH[`t_wall_${T.k}`] = mb => tierWall(mb, T, false);
  HOME_MESH[`t_door_${T.k}`] = mb => tierWall(mb, T, true);
  HOME_MESH[`t_ceil_${T.k}`] = mb => tierCeil(mb, T);
  HOME_MESH[`t_stair_${T.k}`] = mb => tierStair(mb, T);
});
const HX = hexRGB;
Object.assign(HOME_MESH, {
  armchair(mb) { const cl = HX(0x7a3a3a), w = HX(0x5a3a22); mb.mat(8); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box(sx * 0.32, 0, sz * 0.3, 0.08, 0.2, 0.08, w); mb.mat(0); mb.bbox(0, 0.2, 0, 0.8, 0.28, 0.78, cl, 0.08); mb.bbox(0, 0.48, 0.05, 0.62, 0.12, 0.62, cl.map(v => v * 1.12), 0.05); mb.bbox(0, 0.48, -0.32, 0.8, 0.62, 0.16, cl, 0.07); for (const sx of [-1, 1]) mb.bbox(sx * 0.36, 0.48, 0, 0.12, 0.26, 0.78, cl.map(v => v * 0.92), 0.05); },
  sofa(mb) { const cl = HX(0x3e5a7a), w = HX(0x4a3020); mb.mat(8); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box(sx * 1.3, 0, sz * 0.3, 0.08, 0.16, 0.08, w); mb.mat(0); mb.bbox(0, 0.16, 0, 2.8, 0.3, 0.82, cl, 0.08); for (let i = 0; i < 3; i++) mb.bbox(-0.88 + i * 0.88, 0.46, 0.06, 0.84, 0.14, 0.64, cl.map(v => v * 1.12), 0.06); mb.bbox(0, 0.46, -0.33, 2.8, 0.6, 0.18, cl, 0.07); for (const sx of [-1, 1]) mb.bbox(sx * 1.32, 0.46, 0, 0.16, 0.28, 0.82, cl.map(v => v * 0.9), 0.06); mb.bbox(-0.9, 0.6, -0.12, 0.35, 0.3, 0.12, HX(0xe0c060), 0.06); },
  tea_table(mb) { const w = HX(0x6a4428); mb.mat(8).cyl(0, 0, 0, 0.2, 0.25, 0.05, 8, w); mb.cyl(0, 0.05, 0, 0.05, 0.05, 0.55, 6, w); mb.cyl(0, 0.6, 0, 0.42, 0.42, 0.05, 14, w); mb.mat(9); mb.sphere(0, 0.76, 0, 0.12, 0.1, 0.12, 8, HX(0xf0f0f4)); mb.cyl(0.12, 0.76, 0, 0.02, 0.03, 0.12, 4, HX(0xf0f0f4)); for (const a of [1.2, 3.6]) mb.cyl(Math.cos(a) * 0.26, 0.65, Math.sin(a) * 0.26, 0.05, 0.04, 0.06, 8, HX(0xf0f0f4)); mb.mat(0); },
  potted_palm(mb) { mb.cyl(0, 0, 0, 0.26, 0.32, 0.5, 8, HX(0xc0703a)); mb.cyl(0, 0.5, 0, 0.06, 0.05, 1.3, 6, HX(0x7a5a3a)); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; mb.setM(M4.trs(0, 1.75, 0, 0.9, a, 0, 1, 1, 1)); mb.box(0, 0, 0.35, 0.16, 0.02, 0.75, HX(0x3a8a3a).map(v => v * (0.9 + (i % 2) * 0.15))); mb.setM(null); } },
  grandfather_clock(mb) { const w = HX(0x4a2a18), g = HX(0xd8b04a); mb.mat(8).box(0, 0, 0, 0.62, 2.2, 0.42, w); mb.box(0, 2.2, 0, 0.7, 0.25, 0.46, w.map(v => v * 0.8)); mb.mat(0); mb.cyl(0, 1.62, 0.22, 0.24, 0.24, 0.02, 14, HX(0xf4ecd8)); mb.setM(M4.trs(0, 1.62, 0.22, Math.PI / 2, 0, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.26, 0.26, 0.015, 14, g); mb.setM(null); mb.box(0, 1.62, 0.24, 0.02, 0.18, 0.01, [0.1, 0.1, 0.1]); mb.box(0.05, 1.62, 0.24, 0.12, 0.02, 0.01, [0.1, 0.1, 0.1]); mb.box(0, 0.3, 0.215, 0.4, 1.0, 0.01, HX(0x2a1a10)); mb.mat(10).box(0, 0.5, 0.22, 0.02, 0.7, 0.02, g); mb.cyl(0, 0.42, 0.22, 0.1, 0.1, 0.03, 10, g); mb.mat(0); },
  globe(mb) { const w = HX(0x5a3a22), g = HX(0xd8b04a); mb.mat(8).cyl(0, 0, 0, 0.3, 0.3, 0.06, 10, w); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28; mb.setM(M4.trs(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15, 0, -a, 0.2, 1, 1, 1)); mb.box(0, 0, 0, 0.05, 0.75, 0.05, w); mb.setM(null); } mb.mat(0); mb.sphere(0, 1.05, 0, 0.34, 0.34, 0.34, 12, HX(0x3a7ac0)); const r = mulberry(5); for (let i = 0; i < 6; i++) { const a = r() * 6.28, e = r() - 0.5; mb.sphere(Math.cos(a) * Math.cos(e) * 0.3, 1.05 + Math.sin(e) * 0.3, Math.sin(a) * Math.cos(e) * 0.3, 0.12, 0.09, 0.12, 6, HX(0x5aa04a)); } mb.mat(10); mb.setM(M4.trs(0, 1.05, 0, 0, 0, 0.4, 1, 1, 1)); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; mb.box(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0, 0.04, 0.04, 0.04, g); } mb.setM(null); mb.mat(0); },
  tapestry(mb) { const g = HX(0xd8b04a); mb.mat(10).cyl(-1, 2.5, 0.06, 0.03, 0.03, 0, 4, g); mb.setM(M4.trs(0, 2.55, 0.06, 0, 0, Math.PI / 2, 1, 1, 1)); mb.cyl(0, -1, 0, 0.035, 0.035, 2, 6, g); mb.setM(null); mb.mat(0); mb.box(0, 0.6, 0.05, 1.7, 1.9, 0.03, HX(0x8a2a3a)); mb.box(0, 0.75, 0.065, 1.5, 1.6, 0.02, HX(0xc04848)); for (let i = 0; i < 4; i++) mb.box(0, 0.95 + i * 0.35, 0.078, 1.3, 0.06, 0.01, g); mb.setM(M4.trs(0, 1.55, 0.08, 0, 0, Math.PI / 4, 1, 1, 1)); mb.box(0, -0.2, 0, 0.4, 0.4, 0.01, HX(0x3a5a9a)); mb.setM(null); for (let i = 0; i < 9; i++) mb.box(-0.8 + i * 0.2, 0.5, 0.05, 0.03, 0.12, 0.02, g); },
  piano(mb) { const k = HX(0x141218), w = [0.96, 0.95, 0.92]; mb.mat(10); for (const p of [[-0.75, -0.6], [0.75, -0.6], [0, 0.7]]) mb.box(p[0], 0, p[1], 0.1, 0.72, 0.1, k); mb.bbox(0, 0.72, 0, 1.8, 0.36, 1.7, k, 0.12); mb.setM(M4.trs(0, 1.08, -0.75, -0.55, 0, 0, 1, 1, 1)); mb.box(0, 0, 0.8, 1.78, 0.04, 1.6, k); mb.setM(null); mb.cyl(0.8, 1.08, -0.6, 0.015, 0.015, 0.9, 4, HX(0xd8b04a)); mb.mat(0); mb.box(0, 0.9, 0.86, 1.6, 0.06, 0.22, w); for (let i = 0; i < 16; i++) if (i % 7 !== 2 && i % 7 !== 6) mb.box(-0.72 + i * 0.1, 0.95, 0.8, 0.05, 0.04, 0.12, [0.05, 0.05, 0.05]); mb.mat(8).box(0, 0, 1.35, 0.9, 0.45, 0.36, k); mb.mat(0); },
  bathtub(mb) { const g = HX(0xd8b04a); mb.mat(10); for (const sx of [-0.75, 0.75]) for (const sz of [-0.3, 0.3]) mb.sphere(sx, 0.08, sz, 0.08, 0.1, 0.08, 6, g); mb.mat(9); mb.bbox(0, 0.12, 0, 1.9, 0.62, 0.9, HX(0xf4f2ee), 0.25); mb.mat(0); mb.glow(0.15).box(0, 0.6, 0, 1.6, 0.08, 0.66, HX(0x8ad0f0)).glow(0); for (let i = 0; i < 6; i++) mb.sphere(-0.5 + i * 0.2, 0.7, (i % 2 - 0.5) * 0.3, 0.1, 0.07, 0.1, 6, [1, 1, 1]); mb.mat(10).cyl(0.8, 0.7, 0, 0.03, 0.03, 0.3, 5, g); mb.mat(0); },
  hearth_rug(mb) { mb.box(0, 0, 0, 2.9, 0.04, 1.9, HX(0x6a3a2a)); mb.box(0, 0.006, 0, 2.6, 0.04, 1.6, HX(0xc08a4a)); mb.box(0, 0.012, 0, 2.2, 0.04, 1.2, HX(0x8a3a2a)); for (let i = 0; i < 5; i++) mb.box(-0.8 + i * 0.4, 0.018, 0, 0.18, 0.04, 0.9, HX(0xe0c070)); for (let i = 0; i < 14; i++) for (const s of [-1, 1]) mb.box(-1.3 + i * 0.2, 0, s * 1.0, 0.04, 0.02, 0.14, HX(0xe0c070)); },
  harp(mb) { const g = HX(0xd8b04a); mb.mat(10); mb.box(-0.2, 0, 0, 0.5, 0.1, 0.3, g); mb.setM(M4.trs(-0.35, 0.1, 0, 0, 0, -0.08, 1, 1, 1)); mb.box(0, 0, 0, 0.1, 1.7, 0.1, g); mb.setM(null); mb.setM(M4.trs(-0.1, 0.1, 0, 0, 0, -0.62, 1, 1, 1)); mb.box(0, 0, 0, 0.09, 1.0, 0.09, g); mb.setM(null); mb.sphere(0.0, 1.75, 0, 0.36, 0.1, 0.08, 8, g); mb.mat(0); mb.glow(0.3); for (let i = 0; i < 8; i++) { const x = -0.28 + i * 0.07; mb.box(x, 0.12 + i * 0.07, 0, 0.008, 1.5 - i * 0.12, 0.008, [1, 0.95, 0.8]); } mb.glow(0); },
  moon_lamp(mb) { const s = HX(0x8a8aa0); mb.mat(10).cyl(0, 0, 0, 0.25, 0.3, 0.08, 10, s); mb.cyl(0, 0.08, 0, 0.04, 0.04, 1.1, 6, s); mb.setM(M4.trs(0, 1.2, 0, 0, 0, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.1, 0.06, 0.1, 8, s); mb.setM(null); mb.mat(0); mb.glow(1.1).sphere(0, 1.55, 0, 0.32, 0.32, 0.32, 12, HX(0xf0f0ff)).glow(0); mb.sphere(0.1, 1.62, 0.25, 0.06, 0.06, 0.03, 6, HX(0xc8c8d8)); mb.sphere(-0.12, 1.45, 0.26, 0.05, 0.05, 0.03, 6, HX(0xc8c8d8)); },
  gold_hoard(mb) { const g = HX(0xe8c050), r = mulberry(41); mb.mat(10); mb.sphere(0, 0, 0, 0.95, 0.55, 0.95, 10, g, 0.15, r); for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = r() * 0.9; mb.cyl(Math.cos(a) * d, 0.3 * (1 - d) + r() * 0.15, Math.sin(a) * d, 0.08, 0.08, 0.02, 7, g.map(v => v * (0.9 + r() * 0.2))); } mb.bbox(0.35, 0.25, -0.35, 0.6, 0.4, 0.45, HX(0x5a3a22), 0.05); mb.box(0.35, 0.62, -0.35, 0.62, 0.06, 0.47, g); mb.mat(0); mb.glow(0.7); const gc = [0xe04050, 0x40a0e0, 0x50c070, 0xa060e0]; for (let i = 0; i < 8; i++) { const a = r() * 6.28, d = r() * 0.7; mb.sphere(Math.cos(a) * d, 0.35 * (1 - d) + 0.12, Math.sin(a) * d, 0.07, 0.07, 0.07, 5, HX(gc[i % 4])); } mb.glow(0); mb.mat(10).setM(M4.trs(-0.3, 0.45, 0.25, 0.3, 0.4, 0.5, 1, 1, 1)); mb.cyl(0, 0, 0, 0.12, 0.16, 0.3, 8, g); mb.setM(null); mb.mat(0); },
  royal_sofa(mb) { const cl = HX(0x5a2a7a), g = HX(0xd8b04a); mb.mat(10); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.sphere(sx * 1.3, 0.08, sz * 0.32, 0.07, 0.1, 0.07, 6, g); mb.mat(0); mb.bbox(0, 0.16, 0, 2.8, 0.3, 0.86, cl, 0.1); mb.bbox(0.3, 0.46, 0.05, 2.1, 0.14, 0.7, cl.map(v => v * 1.15), 0.07); mb.setM(M4.trs(-1.2, 0.46, 0, 0, 0, 0.4, 1, 1, 1)); mb.bbox(0, 0, 0, 0.3, 0.75, 0.86, cl, 0.12); mb.setM(null); mb.bbox(-0.2, 0.46, -0.36, 2.0, 0.5, 0.14, cl, 0.07); mb.mat(10); mb.box(0, 0.44, 0.43, 2.82, 0.05, 0.02, g); mb.box(-0.2, 0.95, -0.36, 2.0, 0.05, 0.16, g); mb.mat(0); mb.bbox(0.8, 0.6, -0.15, 0.36, 0.3, 0.12, g, 0.06); },
  celestial_globe(mb) { const g = HX(0xd8b04a); mb.mat(10).cyl(0, 0, 0, 0.3, 0.22, 0.12, 10, HX(0x2a2e5a)); mb.cyl(0, 0.12, 0, 0.04, 0.04, 0.6, 6, g); mb.mat(0); mb.glow(1.0).sphere(0, 1.1, 0, 0.16, 0.16, 0.16, 10, HX(0xffe39a)).glow(0); mb.mat(10); for (let k = 0; k < 3; k++) { mb.setM(M4.trs(0, 1.1, 0, k * 0.9, k * 0.7, 0, 1, 1, 1)); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28; mb.box(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42, 0.04, 0.03, 0.04, g); } mb.setM(null); } mb.mat(0); mb.glow(0.6); for (let k = 0; k < 4; k++) { const a = k * 1.7; mb.sphere(Math.cos(a) * 0.42, 1.1 + Math.sin(a * 2) * 0.2, Math.sin(a) * 0.42, 0.05 + k * 0.01, 0.05 + k * 0.01, 0.05 + k * 0.01, 6, HX([0x9adfff, 0xff9a7a, 0xb08aff, 0x9aff9a][k])); } mb.glow(0); },
  void_aquarium(mb) { mb.mat(10).box(0, 0, 0, 1.9, 0.7, 0.8, HX(0x1a1222)); mb.box(0, 1.7, 0, 1.94, 0.08, 0.84, HX(0x1a1222)); mb.mat(0); mb.glow(0.35).box(0, 0.7, 0, 1.8, 1.0, 0.7, HX(0x3a1a6a)).glow(0); mb.box(0, 0.7, 0, 1.7, 0.1, 0.6, HX(0x2a2030)); mb.glow(0.9); const r = mulberry(3); for (let i = 0; i < 6; i++) mb.sphere(-0.7 + r() * 1.4, 0.95 + r() * 0.6, -0.2 + r() * 0.4, 0.07, 0.05, 0.12, 6, HX(i % 2 ? 0xb060ff : 0x60ffd0)); mb.glow(0); mb.sphere(0.4, 1.0, 0, 0.16, 0.14, 0.16, 8, HX(0x8a3aa0)); for (let i = 0; i < 6; i++) mb.cyl(0.4 + Math.cos(i) * 0.1, 0.75, Math.sin(i) * 0.1, 0.02, 0.01, 0.28, 4, HX(0x8a3aa0)); },
  // ---- realm blueprints (2x2 cells) ----
  fish_pond(mb) { const s = HX(0x8a847c); mb.mat(9); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; mb.sphere(Math.cos(a) * 0.9, 0.08, Math.sin(a) * 0.9, 0.22, 0.14, 0.2, 6, s.map(v => v * (0.9 + (i % 3) * 0.06))); } mb.mat(0); mb.glow(0.1).cyl(0, -0.05, 0, 0.82, 0.82, 0.14, 16, HX(0x2a7ac0)).glow(0); mb.cyl(-0.3, 0.1, 0.3, 0.2, 0.2, 0.01, 8, HX(0x3a9a3a)); mb.sphere(-0.3, 0.13, 0.3, 0.05, 0.04, 0.05, 5, HX(0xf0a0c0)); for (const p of [[0.3, -0.2], [0.1, 0.4]]) mb.box(p[0], 0.1, p[1], 0.18, 0.03, 0.06, HX(0xff8030)); mb.mat(8); for (let i = 0; i < 4; i++) mb.cyl(0.85, 0, -0.5 + i * 0.12, 0.015, 0.015, 0.7 + i * 0.08, 3, HX(0x5a8a3a)); mb.mat(0); },
  garden_bridge(mb) { const w = HX(0xa04a3a); mb.mat(8); for (let i = 0; i < 9; i++) { const t = -1 + i * 0.25, y = 0.5 * (1 - t * t); mb.box(0, y, t, 1.3, 0.08, 0.24, HX(0x9a6a3e)); } for (const sx of [-0.62, 0.62]) { for (let i = 0; i < 5; i++) { const t = -1 + i * 0.5; mb.box(sx, 0.5 * (1 - t * t), t, 0.08, 0.6, 0.08, w); } for (let i = 0; i < 8; i++) { const t = -1 + i * 0.25 + 0.125; mb.box(sx, 0.5 * (1 - t * t) + 0.55, t, 0.06, 0.06, 0.27, w); } } mb.mat(0); mb.glow(0.1).box(0, 0, 0, 2, 0.04, 2, HX(0x3a8ad0)).glow(0); },
  gazebo(mb) { const w = HX(0xf0ece4), rf = HX(0x5a7a9a); mb.mat(9).cyl(0, 0, 0, 0.98, 0.98, 0.15, 8, HX(0xc8c0b8)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; mb.cyl(Math.cos(a) * 0.85, 0.15, Math.sin(a) * 0.85, 0.06, 0.06, 2.4, 6, w); } mb.mat(0); mb.cyl(0, 2.55, 0, 1.15, 0.1, 0.7, 6, rf); mb.sphere(0, 3.3, 0, 0.1, 0.1, 0.1, 6, HX(0xd8b04a)); mb.mat(8); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.52; mb.box(Math.cos(a) * 0.82, 0.6, Math.sin(a) * 0.82, 0.08, 0.08, 0.08, w); } mb.mat(0); mb.cyl(0, 0.15, 0, 0.35, 0.35, 0.05, 8, HX(0x8a5a33)); mb.cyl(0, 0.2, 0, 0.05, 0.05, 0.5, 5, HX(0x8a5a33)); },
  windmill(mb) { const s = HX(0xd8d0c0), w = HX(0x7a4a2a); mb.mat(9).cyl(0, 0, 0, 0.9, 0.6, 3.2, 8, s); mb.mat(0); mb.cyl(0, 3.2, 0, 0.75, 0.05, 0.9, 8, HX(0x8a3a2e)); mb.box(0, 0, 0.62, 0.5, 1.0, 0.1, w); mb.box(0, 1.9, 0.68, 0.35, 0.35, 0.05, HX(0xbfe0ff)); mb.setM(M4.trs(0, 2.9, 0.85, 0, 0, 0.3, 1, 1, 1)); mb.cyl(0, 0, 0, 0.12, 0.12, 0.2, 8, w); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; mb.setM(M4.trs(0, 2.9, 0.92, 0, 0, a + 0.3, 1, 1, 1)); mb.box(0, 0.1, 0, 0.08, 1.6, 0.04, w); mb.box(0.18, 0.5, 0, 0.3, 1.15, 0.02, [0.95, 0.92, 0.85]); } mb.setM(null); },
  waterfall(mb) { const s = HX(0x7a7470), r = mulberry(13); mb.mat(9); mb.sphere(0, 0.9, -0.3, 1.0, 1.0, 0.7, 8, s, 0.25, r); mb.sphere(-0.6, 0.5, 0, 0.5, 0.5, 0.5, 6, s.map(v => v * 0.9), 0.25, r); mb.sphere(0.6, 0.4, 0.1, 0.45, 0.4, 0.45, 6, s.map(v => v * 1.05), 0.25, r); mb.mat(0); mb.glow(0.35); mb.box(0, 0.2, 0.4, 0.5, 1.6, 0.05, HX(0x9adfff)); mb.glow(0.1).cyl(0, 0, 0.6, 0.7, 0.7, 0.1, 12, HX(0x3a8ad0)); mb.glow(0); for (let i = 0; i < 5; i++) mb.sphere(-0.3 + i * 0.15, 0.12, 0.45 + (i % 2) * 0.1, 0.1, 0.06, 0.1, 5, [1, 1, 1]); mb.sphere(0, 1.8, -0.3, 0.6, 0.25, 0.5, 6, HX(0x3a8a3a), 0.3, r); },
  hot_spring(mb) { const s = HX(0x6a6460); mb.mat(9); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; mb.sphere(Math.cos(a) * 0.92, 0.12, Math.sin(a) * 0.92, 0.22, 0.2, 0.22, 6, s.map(v => v * (0.85 + (i % 3) * 0.08))); } mb.mat(0); mb.glow(0.3).cyl(0, 0, 0, 0.85, 0.85, 0.2, 16, HX(0x6ad0d8)).glow(0); mb.cyl(0, 0, 0, 0.95, 0.95, 0.05, 16, HX(0x4a4440)); },
  crystal_tree(mb) { mb.mat(10).cyl(0, 0, 0, 0.22, 0.12, 1.8, 6, HX(0xc8d8e8)); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; mb.setM(M4.trs(0, 1.2 + i * 0.15, 0, 0, a, 0.7, 1, 1, 1)); mb.cyl(0, 0, 0, 0.06, 0.03, 0.8, 5, HX(0xc8d8e8)); mb.setM(null); } mb.mat(0); mb.glow(0.8); const r = mulberry(21); for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 0.3 + r() * 0.7, y = 1.6 + r() * 1.3; mb.setM(M4.trs(Math.cos(a) * d, y, Math.sin(a) * d, r(), r() * 6, r(), 1, 1, 1)); mb.cyl(0, 0, 0, 0.12, 0, 0.35, 5, HX(i % 3 ? 0x9adfff : 0xd0a0ff)); mb.cyl(0, 0, 0, 0.12, 0, -0.2, 5, HX(i % 3 ? 0x9adfff : 0xd0a0ff)); mb.setM(null); } mb.glow(0); },
  sky_lantern(mb) { mb.mat(8); for (const sx of [-0.8, 0.8]) mb.cyl(sx, 0, 0, 0.06, 0.06, 2.6, 5, HX(0x5a3a22)); mb.box(0, 2.5, 0, 1.8, 0.08, 0.08, HX(0x5a3a22)); mb.mat(0); mb.glow(1.0); for (let i = 0; i < 3; i++) { const x = -0.5 + i * 0.5, y = 1.75 - (i % 2) * 0.25; mb.cyl(x, y, 0, 0.16, 0.18, 0.4, 8, HX(i % 2 ? 0xff8040 : 0xffc040)); mb.box(x, y + 0.4, 0, 0.01, 2.5 - y - 0.4, 0.01, HX(0x3a2a1a)); } mb.glow(0); },
  star_well(mb) { const m = HX(0xe8e4de), g = HX(0xd8b04a); mb.mat(9).cyl(0, 0, 0, 0.8, 0.8, 0.75, 12, m); mb.mat(10).cyl(0, 0.75, 0, 0.84, 0.84, 0.08, 12, g); for (const sx of [-0.7, 0.7]) mb.cyl(sx, 0.75, 0, 0.06, 0.06, 1.4, 6, g); mb.setM(M4.trs(0, 2.15, 0, 0, 0, Math.PI / 2, 1, 1, 1)); mb.cyl(0, -0.8, 0, 0.05, 0.05, 1.6, 6, g); mb.setM(null); mb.mat(0); mb.cyl(0, 2.2, 0, 0.95, 0.1, 0.5, 6, HX(0x2a3070)); mb.glow(1.0).cyl(0, 0.6, 0, 0.66, 0.66, 0.08, 12, HX(0xffe39a)).glow(0); mb.box(0, 1.2, 0, 0.01, 0.95, 0.01, HX(0x8a7a5a)); mb.mat(10).cyl(0, 1.0, 0, 0.12, 0.1, 0.2, 8, g); mb.mat(0); },
  void_gate(mb) { const o = HX(0x1e1626), p = HX(0xb060ff); mb.mat(10); for (const sx of [-0.85, 0.85]) mb.bbox(sx, 0, 0, 0.35, 2.8, 0.45, o, 0.05); mb.bbox(0, 2.8, 0, 2.1, 0.4, 0.5, o, 0.06); mb.mat(0); mb.glow(1.2); mb.box(0, 0.05, 0, 1.3, 2.7, 0.04, HX(0x5a1a9a)); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; mb.box(Math.cos(a) * 0.45, 1.4 + Math.sin(a) * 0.9, 0.04, 0.1, 0.1, 0.02, p); } for (const sx of [-0.85, 0.85]) for (let k = 0; k < 4; k++) mb.box(sx, 0.4 + k * 0.6, 0.24, 0.12, 0.25, 0.02, p); mb.glow(0); },
});
// trophies for legendary fish
for (const k in LEGEND_FISH) {
  const id = LEGEND_FISH[k], col = { fresh: 0x5a8a4a, swamp: 0x4a5a3a, snow: 0x9ac8e0, desert: 0xe0a040, ocean: 0x3a3a8a }[k];
  HOME_MESH['trophy_' + id] = mb => { mb.mat(8).bbox(0, 0.9, 0, 1.6, 0.8, 0.08, HX(0x4a2e1a), 0.04); mb.mat(10).box(0, 0.9, 0.05, 0.4, 0.1, 0.02, HX(0xd8b04a)); mb.mat(0); mb.sphere(0, 1.35, 0.14, 0.6, 0.24, 0.12, 10, HX(col)); mb.setM(M4.trs(0.62, 1.35, 0.14, 0, 0, 0, 1, 1, 1)); mb.cyl(0, -0.2, 0, 0.02, 0.22, 0.4, 4, HX(col).map(v => v * 0.8)); mb.setM(null); mb.sphere(-0.42, 1.4, 0.22, 0.04, 0.04, 0.03, 5, [0.05, 0.05, 0.05]); mb.box(-0.1, 1.55, 0.14, 0.4, 0.12, 0.03, HX(col).map(v => v * 0.8)); };
}
{
  const _fm = furnitureMesh;
  furnitureMesh = function (id) {
    if (furnMeshCache[id]) return furnMeshCache[id];
    const g = HOME_MESH[id];
    if (g) { const mb = new MB(); try { g(mb); } catch (e) { console.warn('mesh', id, e); } mb.setM(null); mb.mat(0); mb.glow(0); return furnMeshCache[id] = mb.build(); }
    return _fm.apply(this, arguments);
  };
}

// ---------------- upper floors: stairs & ceilings ----------------
let SCENE_LV = new Map();   // "gx,gz" -> { stair: [ux,uz], ceil: true }
function lvKey(gx, gz) { return gx + ',' + gz; }
function buildLevelMap() {
  SCENE_LV = new Map(); const hd = homeData(); if (!hd || G.scene !== 'realm') return;
  for (const it of hd.items) {
    if (it.k !== 'b' || (it.ly || 0)) continue; const B = BUILD_PIECES[it.id]; if (!B) continue;
    if (B.kind !== 'stair' && B.kind !== 'ceil') continue;
    const k = lvKey(it.gx, it.gz), e = SCENE_LV.get(k) || {};
    if (B.kind === 'ceil') e.ceil = true;
    else { const p = M4.pt(M4.trs(0, 0, 0, 0, it.rot * Math.PI / 2, 0, 1, 1, 1), 0, 0, -1); e.stair = [p[0], p[2]]; }
    SCENE_LV.set(k, e);
  }
}
function playerLevel() { return P.y > 2.0 ? 1 : 0; }
{
  const _sg = sceneGround;
  sceneGround = function (x, z, cy) {
    if (G.scene !== 'realm' || !SCENE_LV.size) return _sg.apply(this, arguments);
    if (cy === undefined) cy = P ? P.y : 0;
    const gx = Math.floor(x / 2), gz = Math.floor(z / 2), e = SCENE_LV.get(lvKey(gx, gz));
    if (!e) return 0;
    if (e.stair) { const dx = x - (gx * 2 + 1), dz = z - (gz * 2 + 1), t = clamp(dx * e.stair[0] + dz * e.stair[1], -1, 1), hgt = (t + 1) * 1.5; if (!(e.ceil && cy > 2.4 && hgt < 2.2)) return hgt; }
    if (e.ceil && cy > 2.0) return 3;
    return 0;
  };
}
// colliders only block on their own level; scene items can sit on an upper floor
{
  const _rc = rebuildSceneColliders;
  rebuildSceneColliders = function () {
    _rc.apply(this, arguments);
    const hd = homeData();
    if (hd) {
      // rebuild with level tags (upper-floor pieces only block upstairs)
      sceneColliders = []; sceneLights = [];
      for (const it of hd.items) {
        const fp = itemFootprint(it), ly = it.ly || 0, y0 = ly * 3;
        if (it.k === 'f') {
          const F = FURNITURE[it.id]; if (!F) continue;
          if (!F.flat && !F.wall) sceneColliders.push({ x: fp.cx, z: fp.cz, w: fp.w - 0.15, d: fp.d - 0.15, ly });
          if (F.light) sceneLights.push({ x: fp.cx, y: 1.6 + y0, z: fp.cz, r: 9, c: [1, 0.7, 0.35], i: 1 });
        } else {
          const B = BUILD_PIECES[it.id]; if (!B) continue;
          if (B.kind === 'wall' && !B.door && !B.low) { const odd = it.rot % 2 === 1; const p = M4.pt(M4.trs(fp.cx, 0, fp.cz, 0, fp.ry, 0, 1, 1, 1), 0, 0, -0.9); sceneColliders.push({ x: p[0], z: p[2], w: odd ? 0.35 : 2.1, d: odd ? 2.1 : 0.35, ly }); }
          if (B.kind === 'wall' && B.door) { const odd = it.rot % 2 === 1; for (const s of [-0.8, 0.8]) { const p = M4.pt(M4.trs(fp.cx, 0, fp.cz, 0, fp.ry, 0, 1, 1, 1), s, 0, -0.9); sceneColliders.push({ x: p[0], z: p[2], w: odd ? 0.35 : 0.42, d: odd ? 0.42 : 0.35, ly }); } }
          if (B.kind === 'wall' && B.low) { const odd = it.rot % 2 === 1; const p = M4.pt(M4.trs(fp.cx, 0, fp.cz, 0, fp.ry, 0, 1, 1, 1), 0, 0, -0.9); sceneColliders.push({ x: p[0], z: p[2], w: odd ? 0.35 : 2.1, d: odd ? 2.1 : 0.35, ly }); }
          if (B.kind === 'pillar') sceneColliders.push({ x: fp.cx, z: fp.cz, w: 0.7, d: 0.7, ly });
          if (it.id === 'tree' || it.id === 'windmill' || it.id === 'crystal_tree') sceneColliders.push({ x: fp.cx, z: fp.cz, r: it.id === 'windmill' ? 0.9 : 0.3, ly });
          if (it.id === 'star_well' || it.id === 'void_gate') sceneColliders.push({ x: fp.cx, z: fp.cz, r: 0.8, ly });
          if (B.light) sceneLights.push({ x: fp.cx, y: (B.kind === 'ceil' ? 2.4 : 1.5) + y0, z: fp.cz, r: 10, c: B.tset ? hexRGB(MAT_TIERS[TIER_BY_KEY[B.tset]].col2) : [1, 0.75, 0.4], i: 1 });
        }
      }
    }
    buildLevelMap();
    if (hd && !(hd.remote)) { hd.comfort = comfortScore(hd); recomputeComfort(); }
    if (G.scene === 'house' && G.sceneCity === '__guild' && !ghShared()) GH.rev++;
  };
  const _scol = sceneCollide;
  sceneCollide = function (x, z, r) {
    const lv = playerLevel(), keep = sceneColliders;
    sceneColliders = keep.filter(o => (o.ly || 0) === lv);
    try { return _scol.call(this, x, z, r); } finally { sceneColliders = keep; }
  };
}
// drawing on two levels; hide what's above you in the top-down view
{
  const _ds = drawScene;
  drawScene = function () {
    const hd = homeData();
    if (!hd || G.scene !== 'realm' || !hd.items.some(it => it.ly || (BUILD_PIECES[it.id] && BUILD_PIECES[it.id].kind === 'ceil'))) { _ds.apply(this, arguments); return realmExtras(); }
    // temporarily draw level items ourselves
    const items = hd.items, low = [], high = [];
    const hide = !isTPS() && playerLevel() === 0;
    for (const it of items) { const B = it.k === 'b' && BUILD_PIECES[it.id]; ((it.ly || 0) || (B && B.kind === 'ceil')) ? high.push(it) : low.push(it); }
    hd.items = low; try { _ds.apply(this, arguments); } finally { hd.items = items; }
    for (const it of high) {
      const fp = itemFootprint(it);
      if (hide && dist2(fp.cx, fp.cz, P.x, P.z) < 7.5 * 7.5) continue;
      R.drawMesh(furnitureMesh(it.id), M4.trs(fp.cx, (it.ly ? 3 : 0) + (it.k === 'f' ? 0 : -0.02), fp.cz, 0, fp.ry, 0, 1, 1, 1));
    }
    realmExtras();
  };
}
// placement on the upper floor
{
  const _pv = placementValid;
  placementValid = function (it) {
    const hd = homeData();
    if (G.scene === 'realm' && hd) {
      if (dist2(itemFootprint(it).cx, itemFootprint(it).cz, ORRIN.x, ORRIN.z) < 1.6 * 1.6) return false;
      const ly = it.ly != null ? it.ly : playerLevel(), B = it.k === 'b' ? BUILD_PIECES[it.id] : null;
      if (ly && B && (B.kind === 'ceil' || B.kind === 'stair' || B.kind === 'floor')) return false;
      if (ly) { const fp = itemFootprint(it), e = SCENE_LV.get(lvKey(Math.floor(fp.cx / 2), Math.floor(fp.cz / 2))); if (!e || !e.ceil) return false; }
      const items = hd.items; hd.items = items.filter(o => (o.ly || 0) === ly);
      try { return _pv.call(this, it); } finally { hd.items = items; }
    }
    return _pv.apply(this, arguments);
  };
  const _dp = doPlace;
  doPlace = function () {
    const pl = G.place; if (!pl) return;
    if (G.scene === 'house' && G.sceneCity === '__guild' && ghShared()) return ghGuestPlace();
    if (G.scene === 'realm') {
      const lv = playerLevel(), hd = homeData();
      if (pl.remove) {   // only pick from your own level
        const items = hd.items, keep = items.filter(o => (o.ly || 0) !== lv), mine = items.filter(o => (o.ly || 0) === lv);
        hd.items = mine; try { _dp.call(this); } finally { const left = hd.items; hd.items = keep.concat(left); }
        rebuildSceneColliders(); return;
      }
      if (lv === 1) {
        const n = hd.items.length; _dp.call(this);
        if (hd.items.length > n) { hd.items[hd.items.length - 1].ly = 1; rebuildSceneColliders(); }
        return;
      }
    }
    if (G.scene === 'house' && G.sceneCity === '__guild' && pl.remove) {   // host removing a guest's piece refunds the guest
      const hd = homeData(), before = hd.items.slice(); _dp.call(this);
      const gone = before.filter(o => !hd.items.includes(o));
      for (const o of gone) if (o.o) { P.furnInv[o.id] = Math.max(0, (P.furnInv[o.id] || 1) - 1); const k = peerByName(o.o); if (k) socSend('ghref', k, o.id); else UI.msg(`${o.o} isn't here; their ${FURNITURE[o.id].name} went to you instead.`, '#ffd34a'), P.furnInv[o.id] = (P.furnInv[o.id] || 0) + 1; }
      return;
    }
    return _dp.apply(this, arguments);
  };
  const _dg = drawGhost;
  drawGhost = function () {
    if (G.scene === 'realm' && playerLevel() === 1 && G.place && !G.place.remove) {
      const pl = G.place, c = placementCell(), it = { k: pl.k, id: pl.id, gx: c.gx, gz: c.gz, rot: pl.rot, ly: 1 }, fp = itemFootprint(it), ok = placementValid(it);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      R.drawMesh(furnitureMesh(pl.id), M4.trs(fp.cx, 3.02, fp.cz, 0, fp.ry, 0, 1, 1, 1), ok ? [0.3, 1, 0.4, 0.5] : [1, 0.25, 0.25, 0.6], null, 0.65);
      gl.disable(gl.BLEND); return;
    }
    return _dg.apply(this, arguments);
  };
}

// ---------------- Orrin the Realmwright ----------------
const ORRIN = { x: 3.4, z: -2.4, rot: 0, model: null, walk: 0, phase: 0 };
function realmExtras() {
  if (G.scene !== 'realm' || R.pass !== 'main') return;
  // weather
  const w = P.realm && P.realm.weather, W = w && REALM_WEATHER[w];
  if (W && W[2] && Math.random() < 0.7) {
    const x = P.x + (Math.random() - 0.5) * 24, z = P.z + (Math.random() - 0.5) * 24;
    if (w === 'snow' || w === 'petals') emit(x, 6 + Math.random() * 3, z, 1, W[2], { speed: 0.3, up: -1.2, life: 4, size: w === 'snow' ? 0.07 : 0.09 });
    else if (w === 'embers') emit(x, 0.3, z, 1, W[2], { speed: 0.4, up: 1.4, life: 2.5, size: 0.06, boost: 2 });
    else emit(x, 0.6 + Math.random() * 2, z, 1, W[2], { speed: 0.35, up: 0.2, life: 2.2, size: 0.08, boost: 2.5 });
  }
  // steam from hot springs, sparkles from wells
  const hd = homeData(); if (hd && Math.random() < 0.4) for (const it of hd.items) {
    if (it.id === 'hot_spring' && Math.random() < 0.3) { const fp = itemFootprint(it); emit(fp.cx + (Math.random() - 0.5) * 1.2, 0.3, fp.cz + (Math.random() - 0.5) * 1.2, 1, [0.92, 0.95, 1], { speed: 0.2, up: 1.0, life: 1.8, size: 0.25 }); }
    if ((it.id === 'star_well' || it.id === 'void_gate' || it.id === 'waterfall') && Math.random() < 0.25) { const fp = itemFootprint(it); emit(fp.cx + (Math.random() - 0.5), it.id === 'waterfall' ? 0.2 : 1.2, fp.cz + (Math.random() - 0.5), 1, it.id === 'void_gate' ? [0.7, 0.4, 1] : it.id === 'waterfall' ? [0.85, 0.95, 1] : [1, 0.9, 0.5], { speed: 0.5, up: 1, life: 1, size: 0.08, boost: 2 }); }
  }
}
{
  const _da = drawActors;
  drawActors = function (list) {
    if (G.scene === 'realm' && G.started) {
      if (!ORRIN.model) { ORRIN.model = buildHumanoid({ cls: 'mage', fem: false, skin: 0xe8c0a0, hair: 0xe8e8f0, hairStyle: 3, eye: 0x5a8ad0, outfit: 0x3a3a7a, outfit2: 0x22224a, accent: 0xd8b04a, hat: 'wizard', race: 'human', weapon: 'staff', weaponTier: 4 }); ORRIN.model.isHuman = true; }
      const near = dist2(ORRIN.x, ORRIN.z, P.x, P.z) < 6 * 6;
      ORRIN.rot += angDiff(ORRIN.rot, near ? Math.atan2(P.x - ORRIN.x, P.z - ORRIN.z) : 0.6) * 0.08;
      ORRIN.phase += 0.016;
      animHumanoid(ORRIN.model, 0, ORRIN.phase, 0); ORRIN.model.pos = [ORRIN.x, sceneGround(ORRIN.x, ORRIN.z, 0), ORRIN.z]; ORRIN.model.rot[1] = ORRIN.rot;
      list = list.concat([{ node: ORRIN.model }]);
      if (R.pass === 'main') { decals.flat(ORRIN.x, 0.05, ORRIN.z, 0.45, [0, 0, 0, 0.22]); if (Math.random() < 0.06) emit(ORRIN.x + (Math.random() - 0.5) * 0.6, 2.2, ORRIN.z + (Math.random() - 0.5) * 0.6, 1, [0.7, 0.6, 1], { speed: 0.2, up: 0.6, life: 1.2, size: 0.07, boost: 2 }); }
    }
    return _da.call(this, list);
  };
  const _fi = findInteract;
  findInteract = function () {
    if (G.scene === 'realm' && playerLevel() === 0) {
      if (dist2(ORRIN.x, ORRIN.z, P.x, P.z) < 2.6 * 2.6) return { type: 'orrin', label: '🧙 Talk to Orrin the Realmwright' };
      const hd = homeData();
      if (hd) for (const it of hd.items) {
        if ((it.ly || 0) || it.k !== 'b') continue; const fp = itemFootprint(it), d = dist2(fp.cx, fp.cz, P.x, P.z);
        if (it.id === 'hot_spring' && d < 2.4 * 2.4) return { type: 'spring', label: '♨️ Soak in the hot spring' };
        if (it.id === 'star_well' && d < 2.4 * 2.4) return { type: 'starwell', label: (P.realm.wellDay === dayNum() ? '✨ The well rests until tomorrow' : '✨ Draw a wish from the Star Well') };
      }
    }
    if (G.scene === 'house' && G.sceneCity === '__guild' && dist2(0, -ROOM.d / 2 + 1, P.x, P.z) < 2.4 * 2.4) return { type: 'ghboard', label: '🏰 Guild hall banner & ledger' };
    const r = _fi.apply(this, arguments);
    if (r && G.scene === 'house' && G.sceneCity === '__guild' && r.type === 'chest') return { type: 'ghchest', label: '🧰 Open the party chest' };
    return r;
  };
  const _di = doInteract;
  doInteract = function () {
    const it = G.interact;
    if (it && it.type === 'orrin') { ORRIN.rot = Math.atan2(P.x - ORRIN.x, P.z - ORRIN.z); return UI.realmwrightPanel(); }
    if (it && it.type === 'spring') { const st = pStats(); P.hp = st.maxHp; P.mp = st.maxMp; giveRested(true); AUDIO.sfx('splash', 0.5); UI.float(P.x, P.y + 2.4, P.z, '♨️ Ahh…', '#9adfff'); return; }
    if (it && it.type === 'starwell') {
      if (P.realm.wellDay === dayNum()) { UI.msg('✨ The Star Well is still gathering light. Come back tomorrow.', '#dddddd'); return; }
      P.realm.wellDay = dayNum(); const roll = Math.random();
      if (roll < 0.35) { const g = 500 + P.lv * 40; P.gold += g; UI.toast(`✨ The well grants ${fmtNum(g)} gold!`, '#ffd34a'); }
      else if (roll < 0.65) { addItem(P, 'celestial_shard', 2); UI.toast('✨ The well grants 2 Celestial Shards!', '#ffe39a'); }
      else if (roll < 0.85) { addItem(P, `gem_${rnd1(Object.keys(GEM_KINDS))}_3`, 1); UI.toast('✨ The well grants a fine gem!', '#b08aff'); }
      else { gainXP(Math.round(typeof xpNeed === 'function' ? xpNeed(P.lv) * 0.25 : 300 + P.lv * 30)); UI.toast('✨ The well fills you with insight!', '#7fd4ff'); }
      emit(P.x, 1.5, P.z, 30, [1, 0.9, 0.5], { speed: 2, up: 2.5, boost: 2 }); AUDIO.sfx('ach', 0.7); return;
    }
    if (it && it.type === 'ghboard') return UI.guildHallPanel();
    if (it && it.type === 'ghchest') { if (NET.online()) return UI.partyChestPanel(); UI.msg('Guild chests open the party chest when you\'re in a party.', '#dddddd'); return; }
    return _di.apply(this, arguments);
  };
}
function dayNum() { return Math.floor(Date.now() / 86400000); }
function giveRested(spring) {
  const L = Math.max(spring ? 3 : 0, comfortLevelOf(homeData() ? comfortScore(homeData()) : 0));
  if (L < 1) return;
  const fellow = G.scene === 'house' && G.sceneCity === '__guild' && NET.online() && Object.values(NET.remote).some(r => r.proxy && r.proxy.sc === 'guild');
  addBuff(P.buffs, 'rested', { xp: 0.02 * L + (fellow ? 0.05 : 0), hpr: 0.001 * L }, 600 + L * 150);
  UI.float(P.x, P.y + 2.6, P.z, `😌 Rested (${COMFORT_LEVELS[L].name})${fellow ? ' + Fellowship' : ''}`, '#9adfff');
}
{
  const _ls = leaveScene;
  leaveScene = function () {
    const was = G.scene, guild = G.scene === 'house' && G.sceneCity === '__guild';
    if (was !== 'world') giveRested(false);
    const r = _ls.apply(this, arguments);
    if (guild) { ROOM.w = 14; ROOM.d = 10; }
    SCENE_LV = new Map();
    return r;
  };
  const _eh = enterHouse;
  enterHouse = function () { ROOM.w = 14; ROOM.d = 10; return _eh.apply(this, arguments); };
}

// realm water for fishing
{
  const _wa = waterAhead;
  waterAhead = function () {
    if (G.scene === 'realm') {
      const hd = homeData(); if (!hd || playerLevel()) return null;
      for (const d of [1.6, 2.4, 3.2]) { const x = P.x + Math.sin(P.rot) * d, z = P.z + Math.cos(P.rot) * d; for (const it of hd.items) if ((it.id === 'fish_pond' || it.id === 'pond') && !(it.ly || 0)) { const fp = itemFootprint(it); if (dist2(fp.cx, fp.cz, x, z) < 0.9 * 0.9) return [fp.cx, fp.cz]; } }
      return null;
    }
    return _wa.apply(this, arguments);
  };
  const _sf = startFishing;
  startFishing = function () { const r = _sf.apply(this, arguments); if (G.scene === 'realm' && G.fishing) G.fishing.realm = true; return r; };
  const _fi = findInteract;
  findInteract = function () {
    const r = _fi.apply(this, arguments);
    if (G.scene === 'realm' && !G.fishing && (!r || r.type === 'companion') && typeof hasRod === 'function' && hasRod() && waterAhead()) return { type: 'fish', label: '🎣 Cast your line' };
    return r;
  };
}

// ---------------- the guild hall ----------------
const GH = { rev: 1, q: [], qt: 0, asm: null, reqT: 0, have: 0 };
function ghMine() { if (!P.guildHall) P.guildHall = { name: `${cleanName(P.name || 'Hero')}'s Guild`, items: [], floor: 'stone', wall: 'stone', ceiling: 'oak', banner: 0 }; return P.guildHall; }
function ghShared() { return typeof NET !== 'undefined' && NET.isGuest() && !!NET.hostPeer(); }
function ghData() { if (ghShared()) return G.ghRemote || (G.ghRemote = { name: 'Guild Hall', items: [], floor: 'stone', wall: 'stone', ceiling: 'oak', banner: 0, remote: true }); return ghMine(); }
function netScene() { if (G.scene === 'world') return 'world'; if (G.scene === 'house' && G.sceneCity === '__guild') return 'guild'; return `${G.scene}:${G.sceneCity || ''}:${cleanName(P.name || '')}`; }
function peerByName(nm) { for (const k in NET.remote) if (cleanName(NET.remote[k].p.name) === nm) return k; return null; }
const BANNER_COLS = [0x3a5a9a, 0xa03a3a, 0x3a8a4a, 0x8a3a9a, 0xd8a030, 0x2a2a2a, 0xe8e8e8, 0x3a9aa0];
{
  const _hd = homeData;
  homeData = function () { if (G.scene === 'house' && G.sceneCity === '__guild') return ghData(); return _hd.apply(this, arguments); };
}
function enterGuildHall() {
  if (G.scene === 'world') { if (P.combatT > 0) { UI.msg("You can't do that during combat.", '#ff9a9a'); return; } G.returnPos = [P.x, P.z]; }
  ROOM.w = 24; ROOM.d = 16;
  G.scene = 'house'; G.sceneCity = '__guild'; P.x = 0; P.z = ROOM.d / 2 - 1.5; P.rot = Math.PI; P.y = 0;
  ghMine(); buildSceneMesh(); placePetsNearPlayer(); UI.closeAll();
  if (ghShared()) { GH.have = 0; ghRequest(true); }
  UI.toast(`🏰 ${esc(ghData().name)}`, '#ffd34a');
  UI.msg(ghShared() ? 'Your party leader\'s guild hall. Press B to add your own furniture.' : 'Your guild hall — your party shares it when you host. Press B to decorate. The banner at the back opens the ledger.', '#dddddd');
}
function ghRequest(force) {
  const h = NET.hostPeer(); if (!h) return;
  if (!force && performance.now() - GH.reqT < 4000) return; GH.reqT = performance.now();
  socSend('ghreq', h.peer);
}
function ghItemsArr(hd) { return hd.items.filter(it => it.k === 'f' && FURNITURE[it.id]).slice(0, 200).map(it => [it.id, it.gx, it.gz, it.rot, it.o || '']); }
function ghQueueSnapshot(to) {
  const hd = ghMine(), arr = ghItemsArr(hd);
  GH.q = GH.q.filter(m => m[1] !== to);
  GH.q.push(['ghh', to, GH.rev, hd.name, hd.floor, hd.wall, hd.ceiling || 'plaster', hd.banner | 0, arr.length]);
  for (let i = 0; i < arr.length; i += 8) GH.q.push(['ghc', to, GH.rev, i, arr.slice(i, i + 8)]);
}
function ghGuestPlace() {
  const pl = G.place, hd = ghData(), me = cleanName(P.name), h = NET.hostPeer(); if (!h) return;
  if (pl.remove) {
    let best = -1, bd = 2.2 * 2.2;
    hd.items.forEach((it, i) => { if (it.o !== me) return; const fp = itemFootprint(it); const d = dist2(fp.cx, fp.cz, G.aim[0], G.aim[2]); if (d < bd) { bd = d; best = i; } });
    if (best < 0) { UI.msg('You can only pick up furniture you placed here.', '#ff9a9a'); return; }
    const it = hd.items.splice(best, 1)[0]; socSend('ghrm', h.peer, it.id, it.gx, it.gz); rebuildSceneColliders(); return;
  }
  if (pl.k !== 'f') { UI.msg('Only furniture can go in the guild hall.', '#ff9a9a'); return; }
  const c = placementCell(), it = { k: 'f', id: pl.id, gx: c.gx, gz: c.gz, rot: pl.rot, o: me };
  if (!placementValid(it)) { UI.msg("Can't place that there.", '#ff9a9a'); return; }
  if (!(P.furnInv[pl.id] > 0)) { UI.msg(`You don't own a ${FURNITURE[pl.id].name}.`, '#ff9a9a'); return; }
  P.furnInv[pl.id]--; if (!P.furnInv[pl.id]) G.place = null;
  hd.items.push(it); socSend('ghadd', h.peer, it.id, it.gx, it.gz, it.rot); rebuildSceneColliders();
  emit(itemFootprint(it).cx, 0.3, itemFootprint(it).cz, 15, [1, 0.9, 0.6], { speed: 2, up: 2 });
}
{
  const _hs = handleSoc;
  handleSoc = function (from, r, kind, a) {
    if (!kind.startsWith('gh')) return _hs.apply(this, arguments);
    const nm = cleanName(r.p.name);
    if (NET.isHost()) {
      const hd = ghMine();
      if (kind === 'ghreq') ghQueueSnapshot(from);
      if (kind === 'ghadd') {
        const id = String(a[0]); if (!FURNITURE[id] || hd.items.length >= 200) { if (FURNITURE[id]) socSend('ghref', from, id); return; }
        hd.items.push({ k: 'f', id, gx: clamp(num(a[1]) | 0, -20, 20), gz: clamp(num(a[2]) | 0, -20, 20), rot: (num(a[3]) | 0) & 3, o: nm });
        if (G.scene === 'house' && G.sceneCity === '__guild') rebuildSceneColliders(); else GH.rev++;
      }
      if (kind === 'ghrm') {
        const id = String(a[0]), gx = num(a[1]) | 0, gz = num(a[2]) | 0, i = hd.items.findIndex(it => it.id === id && it.gx === gx && it.gz === gz && it.o === nm);
        if (i >= 0) { hd.items.splice(i, 1); socSend('ghref', from, id); if (G.scene === 'house' && G.sceneCity === '__guild') rebuildSceneColliders(); else GH.rev++; }
      }
      return;
    }
    if (r.p.role !== 'host') return;
    if (kind === 'ghref') { const id = String(a[0]); if (FURNITURE[id]) { P.furnInv[id] = (P.furnInv[id] || 0) + 1; UI.msg(`🏰 ${FURNITURE[id].name} returned to you.`, '#8fe38f'); } }
    if (kind === 'ghh') GH.asm = { rev: num(a[0]), name: cleanName(String(a[1] || 'Guild Hall')).slice(0, 40), floor: String(a[2]), wall: String(a[3]), ceiling: String(a[4]), banner: clamp(num(a[5]) | 0, 0, BANNER_COLS.length - 1), n: clamp(num(a[6]) | 0, 0, 200), items: [], t: performance.now() };
    if (kind === 'ghc' && GH.asm && num(a[0]) === GH.asm.rev) {
      for (const x of (Array.isArray(a[2]) ? a[2] : [])) if (Array.isArray(x) && FURNITURE[String(x[0])]) GH.asm.items.push({ k: 'f', id: String(x[0]), gx: num(x[1]) | 0, gz: num(x[2]) | 0, rot: (num(x[3]) | 0) & 3, o: x[4] ? cleanName(String(x[4])) : undefined });
      if (GH.asm.items.length >= GH.asm.n) ghApplyRemote();
    }
    if (kind === 'ghh' && GH.asm && GH.asm.n === 0) ghApplyRemote();
  };
}
function ghApplyRemote() {
  const A = GH.asm; GH.asm = null; GH.have = A.rev;
  G.ghRemote = { name: A.name, items: A.items, floor: FINISHES.floor[A.floor] ? A.floor : 'stone', wall: FINISHES.wall[A.wall] ? A.wall : 'stone', ceiling: FINISHES.ceiling[A.ceiling] ? A.ceiling : 'oak', banner: A.banner, remote: true };
  if (G.scene === 'house' && G.sceneCity === '__guild') buildSceneMesh();
}
{
  const _pl = NET.payload;
  NET.payload = function () { const g = _pl.apply(this, arguments); if (g && this.isHost()) g.ghr = GH.rev; return g; };
  const _up = NET.update;
  NET.update = function (dt) {
    _up.apply(this, arguments);
    try {
      if (!this.online() || !P) return;
      if (this.isHost() && GH.q.length && (GH.qt -= dt) <= 0) { GH.qt = 0.35; const m = GH.q.shift(); socSend(m[0], m[1], ...m.slice(2)); }
      if (this.isGuest() && G.scene === 'house' && G.sceneCity === '__guild') { if (GH.asm && performance.now() - GH.asm.t > 6000) GH.asm = null; const h = this.hostPeer(); if (h && h.p.ghr && h.p.ghr !== GH.have && !GH.asm) ghRequest(false); }
    } catch (e) { }
  };
}
// banner at the back wall
{
  const _ds2 = drawScene;
  drawScene = function () {
    _ds2.apply(this, arguments);
    if (G.scene === 'house' && G.sceneCity === '__guild') {
      const hd = ghData(), c = BANNER_COLS[hd.banner | 0] || BANNER_COLS[0];
      if (!GH.bmesh || GH.bcol !== c) { if (GH.bmesh) freeMesh(GH.bmesh); const mb = new MB(), g = HX(0xd8b04a); mb.mat(10).cyl(-1.1, 3.0, 0, 0.04, 0.04, 0, 4, g); mb.setM(M4.trs(0, 3.05, 0, 0, 0, Math.PI / 2, 1, 1, 1)); mb.cyl(0, -1.2, 0, 0.05, 0.05, 2.4, 6, g); mb.setM(null); mb.mat(0); mb.box(0, 0.9, 0, 1.8, 2.1, 0.04, HX(c)); mb.tri([-0.9, 0.9, 0.02], [0.9, 0.9, 0.02], [0, 0.4, 0.02], HX(c)); mb.mat(10); mb.box(0, 2.6, 0.03, 1.8, 0.1, 0.02, g); mb.box(0, 0.95, 0.03, 1.8, 0.06, 0.02, g); mb.mat(0); mb.glow(0.4); mb.setM(M4.trs(0, 1.9, 0.04, 0, 0, Math.PI / 4, 1, 1, 1)); mb.box(0, -0.3, 0, 0.6, 0.6, 0.02, g); mb.setM(null); mb.glow(0); mb.mat(8).box(0, 0, 0.6, 1.4, 1.0, 0.6, HX(0x4a2e1a)); mb.mat(0); mb.box(0, 1.0, 0.6, 1.2, 0.04, 0.45, HX(0xf0e6c8)); GH.bmesh = mb.build(); GH.bcol = c; }
      R.drawMesh(GH.bmesh, M4.trs(0, 0, -ROOM.d / 2 + 0.05, 0, 0, 0, 1, 1, 1));
    }
  };
}

// ---------------- UI ----------------
function comfortMeterHtml(hd) {
  const s = comfortScore(hd), L = comfortLevelOf(s), C = COMFORT_LEVELS[L], N = COMFORT_LEVELS[L + 1];
  const best = comfortBest(), BL = comfortLevelOf(best);
  const pct = N ? Math.round((s - C.at) / (N.at - C.at) * 100) : 100;
  return `<div class="comfy"><div><b>${C.icon} Comfort ${s}</b> — ${C.name}${N ? ` <small>(${N.at - s} more for ${N.icon} ${N.name})</small>` : ' <small>(max!)</small>'}</div><div class="cbar"><div style="width:${clamp(pct, 0, 100)}%"></div></div><small>Your best home sets your unlocks: <b>${COMFORT_LEVELS[BL].icon} ${COMFORT_LEVELS[BL].name}</b> (${best}). Comfort comes from furniture (variety beats duplicates), lights, finishes and fancier materials.</small>${COMFORT_LEVELS[BL + 1] ? `<small class="dim">Next unlocks at ${COMFORT_LEVELS[BL + 1].name}: ${comfortUnlocksAt(BL + 1).slice(0, 6).join(', ')}${comfortUnlocksAt(BL + 1).length > 6 ? '…' : ''}</small>` : ''}</div>`;
}
{
  const _bp = UI.buildPanel;
  UI.buildPanel = function () {
    _bp.apply(this, arguments);
    const body = $('#modal .pbody'); if (!body) return;
    const hd = homeData(); if (!hd) return;
    if (ghShared() && G.scene === 'house' && G.sceneCity === '__guild') { for (const h4 of body.querySelectorAll('h4')) if (/Floors/.test(h4.textContent)) h4.parentNode.remove(); body.insertBefore(h('p', 'dim', '🏰 You\'re in your party leader\'s guild hall: add or pick up your own furniture. Finishes are up to the leader.'), body.firstChild); }
    body.insertBefore(h('div', '', comfortMeterHtml(hd)), body.firstChild);
    if (G.scene !== 'realm') return;
    const T0 = comfortTier(), sec = h('div', 'list');
    sec.appendChild(h('h4', '', '🧱 Material sets — floors, walls, doorways, ceilings & stairs'));
    sec.appendChild(h('p', 'dim', 'Ceilings double as walkable upper floors: place Stairs (the high end points the way you face when you rotate), add Ceilings next to the top step and walk up. Things you build while upstairs go on the upper floor.'));
    MAT_TIERS.forEach((T, ti) => {
      const open = T0 >= ti, row = h('div', 'chips');
      row.appendChild(h('span', 'dim', `${T.icon} <b>${T.name}</b>${open ? '' : ` 🔒 ${COMFORT_LEVELS[ti].name}`}`));
      for (const tk in TIER_KINDS) {
        const k = `t_${tk}_${T.k}`, B = BUILD_PIECES[k], ok = open && hasMats(B.cost) && P.gold >= B.gold;
        row.appendChild(this.btn(`${B.icon} ${TIER_KINDS[tk].name.split(' /')[0]}<small>${Object.entries(B.cost).map(([m, n]) => `${ITEMS[m].icon}${n}`).join(' ')} ${B.gold}g</small>`, () => { if (!open) { UI.msg(`Reach ${COMFORT_LEVELS[ti].name} comfort to build with ${T.name}.`, '#ff9a9a'); return; } G.place = { k: 'b', id: k, rot: 0 }; this.closeAll(); }, 'chip' + (ok ? '' : ' off')));
      }
      sec.appendChild(row);
    });
    const bps = Object.keys(REALM_BP).filter(bpOk);
    if (bps.length) {
      sec.appendChild(h('h4', '', '📐 Realmwright blueprints'));
      const row = h('div', 'chips');
      for (const k of bps) { const B = BUILD_PIECES[k], ok = hasMats(B.cost) && P.gold >= B.gold; row.appendChild(this.btn(`${B.icon} ${B.name}<small>${Object.entries(B.cost).map(([m, n]) => `${ITEMS[m].icon}${n}`).join(' ')} ${B.gold}g</small>`, () => { G.place = { k: 'b', id: k, rot: 0 }; this.closeAll(); }, 'chip' + (ok ? '' : ' off'))); }
      sec.appendChild(row);
    } else sec.appendChild(h('p', 'dim', '📐 Orrin the Realmwright (by the portal) sells blueprints for ponds, gazebos, hot springs and more.'));
    body.appendChild(sec);
  };
}
UI.realmwrightPanel = function (tab = 'expand') {
  const d = h('div', 'list'), U = realmU(), T0 = comfortTier();
  d.appendChild(h('p', '', '"Ah, a fellow lover of pocket worlds! I can stretch your realm further than any amulet, paint its sky, change its soil and draw up blueprints. Mind you — a realm grows best when it\'s <i>loved</i>. Make it comfy and I\'ll have more to offer."'));
  d.appendChild(h('div', '', comfortMeterHtml(P.realm)));
  const tabs = h('div', 'chips');
  for (const [k, n] of [['expand', '🌌 Expand'], ['blueprints', '📐 Blueprints'], ['sky', '🌅 Sky'], ['ground', '🌱 Ground'], ['weather', '🌨️ Weather']]) tabs.appendChild(this.btn(n, () => this.realmwrightPanel(k), 'chip' + (tab === k ? ' on' : '')));
  d.appendChild(tabs);
  const costTxt = (c, g) => Object.entries(c || {}).map(([m, n]) => `${ITEMS[m] ? ITEMS[m].icon : '?'}${n}`).join(' ') + (g ? ` ${fmtNum(g)}g` : '');
  if (tab === 'expand') {
    const L = P.realm.level, N = REALM_LEVELS[L + 1];
    d.appendChild(h('p', '', `Your realm is <b>${realmRadius()} m</b> across from the portal (level ${L + 1}/${REALM_LEVELS.length}).`));
    if (!N) d.appendChild(h('p', 'dim', 'Your realm is as vast as I can make it!'));
    else if (!N.npc) d.appendChild(h('p', 'dim', 'The first expansions come from the Build menu (B). Come back once those are done.'));
    else {
      const ok = T0 >= N.creq, row = h('div', 'row', `<span class="big">🌌</span><div><b>Expand to ${N.r * 2} m</b><small>${costTxt(N.cost, N.gold)}${ok ? '' : ` · needs ${COMFORT_LEVELS[N.creq].icon} ${COMFORT_LEVELS[N.creq].name} comfort`}</small></div>`);
      row.appendChild(this.btn('Expand', () => { if (!ok) { UI.msg(`Orrin: "Make your homes ${COMFORT_LEVELS[N.creq].name} first!"`, '#ff9a9a'); return; } if (upgradeRealm()) { buildSceneMesh(); UI.toast(`🌌 Your realm now reaches ${N.r * 2} m!`, '#b48aff'); } this.realmwrightPanel('expand'); }, ok && hasMats(N.cost) && P.gold >= N.gold ? 'gold' : 'off'));
      d.appendChild(row);
    }
  }
  if (tab === 'blueprints') for (const k in REALM_BP) {
    const B = REALM_BP[k], have = U['bp_' + k], ok = T0 >= B.creq;
    const row = h('div', 'row', `<span class="big">${B.icon}</span><div><b>${B.name}</b><small>${B.desc || 'A unique realm build piece.'} ${have ? '· <b>Owned</b> — find it in the Build menu' : ok ? `· ${fmtNum(B.price)}g` : `· 🔒 ${COMFORT_LEVELS[B.creq].name} comfort`}</small></div>`);
    if (!have) row.appendChild(this.btn('Buy', () => { if (!ok) return UI.msg(`Reach ${COMFORT_LEVELS[B.creq].name} comfort first.`, '#ff9a9a'); if (P.gold < B.price) return UI.msg('Not enough gold.', '#ff9a9a'); P.gold -= B.price; U['bp_' + k] = true; AUDIO.sfx('ach', 0.6); UI.toast(`📐 Blueprint learned: ${B.name}`, '#ffd34a'); this.realmwrightPanel('blueprints'); }, ok && P.gold >= B.price ? 'gold' : 'off'));
    d.appendChild(row);
  }
  const pick = (title, table, key, getName, getPrice, apply) => {
    const chips = h('div', 'chips');
    for (const k in table) {
      const nm = getName(k), pr = getPrice(k), own = !pr || U[key + '_' + k], cur = (P.realm[key] || Object.keys(table)[0]) === k;
      chips.appendChild(this.btn(`${nm}<small>${cur ? 'Current' : own ? 'Owned' : fmtNum(pr) + 'g'}</small>`, () => {
        if (!own) { if (P.gold < pr) return UI.msg('Not enough gold.', '#ff9a9a'); P.gold -= pr; U[key + '_' + k] = true; }
        P.realm[key] = k; apply && apply(); this.realmwrightPanel(key === 'sky' ? 'sky' : key === 'ground' ? 'ground' : 'weather');
      }, 'chip' + (cur ? ' on' : own || P.gold >= pr ? '' : ' off')));
    }
    d.appendChild(h('h4', '', title)); d.appendChild(chips);
  };
  if (tab === 'sky') pick('🌅 Realm sky', REALM_SKIES, 'sky', k => REALM_SKIES[k].name, k => REALM_SKIES[k].price);
  if (tab === 'ground') pick('🌱 Realm ground', REALM_GROUNDS, 'ground', k => `<span class="sw" style="background:#${REALM_GROUNDS[k][1].toString(16).padStart(6, '0')}"></span> ${REALM_GROUNDS[k][0]}`, k => REALM_GROUNDS[k][2], () => buildSceneMesh());
  if (tab === 'weather') pick('🌨️ Realm weather', REALM_WEATHER, 'weather', k => REALM_WEATHER[k][0], k => REALM_WEATHER[k][1]);
  this.open('🧙 Orrin the Realmwright', d, { pause: true, id: 'shop', wide: true });
};
UI.guildHallPanel = function () {
  const d = h('div', 'list'), remote = ghShared(), hd = ghData();
  d.appendChild(h('p', '', `<b>${esc(hd.name)}</b> ${remote ? '— hosted by your party leader.' : '— your guild hall. When you host a party, everyone shares it.'}`));
  d.appendChild(h('div', '', comfortMeterHtml(hd)));
  const here = Object.values(NET.remote || {}).filter(r => r.proxy && r.proxy.sc === 'guild').map(r => esc(cleanName(r.p.name)));
  d.appendChild(h('p', 'dim', `In the hall: you${here.length ? ', ' + here.join(', ') : ''}. Leaving a comfy hall makes you Rested — with friends here you also get +5% XP Fellowship.`));
  if (!remote) {
    const row = h('div', 'row', '<span class="big">✏️</span><div><b>Rename the hall</b></div>');
    row.appendChild(this.btn('Rename', () => { const n = prompt('Guild hall name', hd.name); if (n) { hd.name = cleanName(n).slice(0, 40) || hd.name; GH.rev++; this.guildHallPanel(); } }));
    d.appendChild(row);
    const chips = h('div', 'chips');
    BANNER_COLS.forEach((c, i) => chips.appendChild(this.btn(`<span class="sw" style="background:#${c.toString(16).padStart(6, '0')}"></span>`, () => { hd.banner = i; GH.rev++; this.guildHallPanel(); }, 'chip' + ((hd.banner | 0) === i ? ' on' : ''))));
    d.appendChild(h('h4', '', '🚩 Banner colour')); d.appendChild(chips);
  }
  if (NET.online()) d.appendChild(this.btn('🧰 Party chest', () => this.partyChestPanel()));
  d.appendChild(this.btn('🔨 Decorate (B)', () => { this.closeAll(); this.buildPanel(); }));
  this.open('🏰 Guild Hall', d, { pause: true, id: 'shop' });
};
{
  const _gp = UI.guildPanel;
  UI.guildPanel = function (city) {
    const r = _gp.apply(this, arguments);
    const body = $('#modal .pbody');
    if (body && P.guild && P.guild.reg) { const b = this.btn('🏰 Enter the Guild Hall', () => enterGuildHall(), 'gold'); b.style.marginBottom = '8px'; body.insertBefore(b, body.firstChild); }
    return r;
  };
}
// keep comfort numbers fresh in saves made before this update
setTimeout(() => { try { if (P) P.comfortBest = null; } catch (e) { } }, 0);
