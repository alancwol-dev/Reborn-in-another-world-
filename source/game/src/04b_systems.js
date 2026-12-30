// ============================================================================
//  SYSTEMS — enemy level scaling, humanoid enemies, bandit camps, world bosses,
//  loot chests, shields & blocking, farming, smithing and alchemy.
// ============================================================================

// ---------------- level scaling ----------------
// Wild enemies never fall far behind the strongest player nearby.
function areaLevel(x, z) { const d = Math.sqrt(x * x + z * z); return Math.max(1, Math.round(1 + d / (14 * WORLD_K) + (isNight(G.time) ? 1 : 0) + (d > 85 ? DIFF().lvl : 0))); }
function partyLevel(x, z) {
  let lv = 0;
  if (G.scene === 'world' && dist2(P.x, P.z, x, z) < 140 * 140) lv = P.lv;
  if (NET.isHost()) for (const a of NET.agents()) if (dist2(a.x, a.z, x, z) < 140 * 140) lv = Math.max(lv, a.lv || 1);
  return lv || P.lv;
}
function scaledLevel(x, z) {
  const area = areaLevel(x, z), pl = partyLevel(x, z), d = Math.sqrt(x * x + z * z);
  if (d < 60 && pl < 5) return Math.min(area, 2);              // gentle start near the clearing
  return clamp(Math.max(area, pl - (pl < 12 ? 2 : 1) + Math.floor(Math.random() * 3)), 1, 99);
}

// ---------------- humanoid enemies & bosses ----------------
const BANDIT_SKINS = [0xf0c8a0, 0xd8a878, 0xb07a50, 0x8a5a3a, 0xf4d0b0];
const BANDIT_HAIR = [0x2a1a10, 0x4a2e1a, 0x6a4a2a, 0x1a1a1a, 0x8a6a3a, 0xa04020];
function buildEnemyModel(type, element, evolved = false, opts = {}) {
  const M = MONSTERS[type];
  if (!M.humanoid) return buildMonster(type, element, evolved);
  // humanoid foes use the hero-quality body: six looks per kind, each built once and shared
  if (typeof skinnedRig === 'function' && !opts.raw) { const look = 1 + ((opts.seed || (Math.random() * 1e6) | 0) % 6); return skinnedRig(['h', type, look, hdQ()].join('|'), null, () => buildEnemyModel(type, element, evolved, { seed: look * 7919, raw: 1 })); }
  const r = mulberry(opts.seed || (Math.random() * 1e6) | 0), fem = r() < 0.3;
  const t = M.armorTier || 1;
  const m = buildHumanoid({
    hd: 'lite', cls: M.cls || (M.weapon === 'bow' ? 'archer' : 'fighter'), fem, skin: M.skin ?? BANDIT_SKINS[(r() * 5) | 0], hair: M.hair ?? BANDIT_HAIR[(r() * 6) | 0], hairStyle: M.bald ? 0 : (r() * 4) | 0, eye: 0x4a3a2a,
    outfit: M.outfit, outfit2: M.outfit2, accent: 0x8a7a5a, hat: M.hat, cape: M.cape, race: 'human',
    armor: t >= 2 ? { body: t, head: t >= 3 ? t : undefined, feet: 1 } : { feet: 0 }, weapon: M.weapon, weaponTier: Math.max(1, t), shield: M.shield ? Math.max(1, t) : undefined,
  });
  m.isHuman = true;
  return m;
}
function animEnemy(e) {
  if (e.model.isHuman) animHumanoid(e.model, e.walk, e.phase, e.attackT);
  else animMonster(e.model, e.type, e.walk, e.phase, e.attackT);
}
function bossStats(B, lv) {
  const st = monStats(B.type, lv, false, true);
  const big = MONSTERS[B.type].humanoid ? 0.8 : 1;
  return { maxHp: Math.round(st.maxHp * lerp(20, 13, clamp((lv - 20) / 50, 0, 1)) * big), atk: st.atk * lerp(2.1, 1.15, clamp((lv - 25) / 75, 0, 1)),   // deep bosses rely on mechanics, not on swings
    def: st.def * 1.6, xp: Math.round(st.xp * 18) };
}
function makeBoss(B, lv, nid) {
  const e = spawnMonster(B.type, B.x, B.z, lv, B.element, 'enemy', { elite: false, nid });
  const st = bossStats(B, lv);
  Object.assign(e, { boss: B, name: B.name, hp: st.maxHp, maxHp: st.maxHp, atk: st.atk, def: st.def, xp: st.xp, r: e.r * B.scale * 0.85, spd: e.spd * 0.85, slamCd: 6, summoned: 0, homeX: B.x, homeZ: B.z });
  e.model.scl = [B.scale, B.scale, B.scale];
  return e;
}

// ---------------- camps, chests and boss lairs (host / single player) ----------------
const nowH = () => G.day * 24 + G.time;        // absolute game hours
function siteState() { if (!P.sites) P.sites = {}; return P.sites; }
function updateWorldSites(dt) {
  if (NET.isGuest() || G.scene !== 'world') return;
  ensureStructsNear(P.x, P.z);
  for (const a of NET.isHost() ? NET.agents() : []) ensureStructsNear(a.x, a.z);
  const players = playersInWorld(); if (!players.length) return;
  const S = siteState(), H = nowH();
  for (const s of STRUCTS) {
    const near = players.some(p => dist2(p.x, p.z, s.x, s.z) < 75 * 75), far = players.every(p => dist2(p.x, p.z, s.x, s.z) > 110 * 110);
    if (s.type === 'bandit') {
      const st = S[s.id] || (S[s.id] = {});
      const was = s.live || []; s.live = was.filter(e => !e.dead);
      if (s.active && !s.live.length && s.spawned && was.length && was.every(e => e.silent)) { s.active = false; s.spawned = false; }
      if (s.active && !s.live.length && s.spawned) { s.active = false; s.spawned = false; st.cleared = H; UI.msg(`⛺ ${STRUCT_DEF.bandit.name} cleared! Their loot chest is unlocked.`, '#ffd34a'); achEvent('camp'); }
      if (far && s.active) { for (const e of s.live) e.dead = e.silent = true; s.live = []; s.active = false; s.spawned = false; }
      if (near && !s.active && !(st.cleared && H - st.cleared < 30)) {
        s.active = true; s.spawned = true;
        const lv = scaledLevel(s.x, s.z) + 1, gx = s.x, gz = s.z;
        const roster = typeof campRoster === 'function' ? campRoster(s) : ['bandit', 'bandit', 'bandit_archer', 'bandit', 'bandit_archer', 'bandit_chief'];
        const n = roster.length - (lv < 6 ? 2 : 0);
        for (let i = 0; i < n; i++) {
          const t = roster[roster.length - n + i], a = i / n * 6.28, r = 3 + Math.random() * 6;
          const e = spawnMonster(t, gx + Math.cos(a) * r, gz + Math.sin(a) * r, lv + (t === 'bandit_chief' ? 2 : 0), null, 'enemy', { elite: t === 'bandit_chief' });
          e.camp = s; e.homeX = gx; e.homeZ = gz; s.live.push(e);
        }
      }
    }
    if (s.type === 'lair') {
      const B = s.boss, st = S[B.id] || (S[B.id] = {});
      if (s.bossEnt && s.bossEnt.dead) { if (!s.bossEnt.silent) { st.killed = H; } s.bossEnt = null; }
      if (s.bossEnt && far) { s.bossEnt.dead = s.bossEnt.silent = true; s.bossEnt = null; }
      if (!s.bossEnt && near && !(st.killed && H - st.killed < 48)) {
        const lv = Math.max(areaLevel(B.x, B.z) + 6, partyLevel(B.x, B.z) + 3);
        s.bossEnt = makeBoss(B, lv);
        UI.msg(`💀 ${B.name} stirs nearby… (Lv ${lv} world boss)`, '#ff7a6a');
      }
    }
  }
}
// boss special moves: telegraphed ground slams and reinforcements
G.telegraphs = [];
function bossTick(e, dt) {
  const t = e.target; if (!t) return;
  e.slamCd -= dt;
  const d = Math.sqrt(dist2(t.x, t.z, e.x, e.z));
  if (e.slamCd <= 0 && d < 14) {
    e.slamCd = 6.5 + Math.random() * 2; e.attackT = 1;
    const R0 = 3.2 + e.boss.scale * 1.3, tx = d < 7 ? e.x : t.x, tz = d < 7 ? e.z : t.z;
    G.telegraphs.push({ x: tx, z: tz, r: R0, t: 1.3, max: 1.3, el: e.element });
    G.pending.push({ t: 1.3, fn: () => {
      if (e.dead) return;
      emit(tx, groundY(tx, tz) + 0.3, tz, 50, e.element ? EL[e.element].col : [0.8, 0.7, 0.5], { speed: 9, up: 4, life: 0.7, size: 0.3 });
      UI.shakeT = Math.max(UI.shakeT || 0, 0.45);
      for (const v of targetsNear(tx, tz, R0, 'enemy')) applyHit(e, v, e.atk * 1.6, { element: e.element || 'none', knock: 7, dir: Math.atan2(v.x - tx, v.z - tz) });
    } });
  }
  const f = e.hp / e.maxHp;
  if ((f < 0.66 && e.summoned === 0) || (f < 0.33 && e.summoned === 1)) {
    e.summoned++;
    const adds = MONSTERS[e.type].humanoid ? ['bandit', 'bandit_archer'] : [e.type, e.type];
    for (const ty of adds) { const a = Math.random() * 6.28; spawnMonster(ty, e.x + Math.cos(a) * 4, e.z + Math.sin(a) * 4, Math.max(1, e.lv - 4), MONSTERS[ty].noElement ? null : e.element, 'enemy', { elite: false }); }
    UI.msg(`${e.name} calls for help!`, '#ff9a6a');
  }
}
function bossDrops(e) {
  const out = [], tier = clamp(Math.floor(e.lv / 6) + 2, 2, MAX_TIER - 1);
  const evoTypes = Object.keys(EVOLUTIONS);
  out.push([makeBook('evo', MONSTERS[e.type].humanoid ? evoTypes[(Math.random() * evoTypes.length) | 0] : e.type)]);
  if (Math.random() < 0.5) out.push([makeBook('evo', evoTypes[(Math.random() * evoTypes.length) | 0])]);
  const ws = CLASS_WEAPONS[P.cls];
  out.push([makeWeapon(ws[(Math.random() * ws.length) | 0], tier)]);
  const slots = ['head', 'body', 'feet', 'acc'].concat(CLASS_SHIELD[P.cls] ? ['shield'] : []);
  out.push([makeArmor(slots[(Math.random() * slots.length) | 0], tier)]);
  if (Math.random() < 0.5) out.push([makeArmor(slots[(Math.random() * slots.length) | 0], Math.min(MAX_TIER - 1, tier + 1))]);
  out.push(['dragon_scale', 1 + ((Math.random() * 2) | 0)], ['boss_trophy', 1], ['crystal', 3 + ((Math.random() * 3) | 0)], ['coin_pouch', 3 + ((Math.random() * 3) | 0)]);
  if (e.lv >= 14) out.push(['mithril_ore', 2 + ((Math.random() * 3) | 0)]);
  if (Math.random() < 0.35) out.push([randomBook(e)]);
  return out;
}
// loot chests at camps and ruins (each refills after two game days)
function chestState(id) { const S = siteState(); return S['c_' + id] || (S['c_' + id] = {}); }
function openChest(s, ci) {
  const c = s.chests[ci], id = s.id + '_' + ci, st = chestState(id), H = nowH();
  if (c.camp) { const cs = siteState()[s.id]; if (s.active || !cs || !cs.cleared) { UI.msg('The chest is guarded — defeat the bandits first!', '#ff9a9a'); return; } }
  if (st.opened && H - st.opened < 48) { UI.msg('Empty. Come back in a couple of days.', '#aaaaaa'); return; }
  st.opened = H;
  const lv = Math.max(areaLevel(s.x, s.z), P.lv), rich = c.rich, items = [];
  const gold = Math.round((20 + lv * 6) * (rich ? 2.5 : 1) * (0.7 + Math.random() * 0.6) * DIFF().gold);
  const mats = ['iron_ore', 'coal', 'leather', 'healing_herb', 'mana_flower', 'crystal', 'silver_ore', 'iron_ingot', 'seed_herb', 'seed_wheat', 'seed_berry'];
  for (let k = 0; k < (rich ? 4 : 2); k++) items.push([mats[(Math.random() * mats.length) | 0], 1 + ((Math.random() * 3) | 0)]);
  items.push([Math.random() < 0.5 ? 'hp_potion' : 'mp_potion', 1 + ((Math.random() * 2) | 0)]);
  if (lv >= 12 && Math.random() < 0.4) items.push(['mithril_ore', 1 + ((Math.random() * 2) | 0)]);
  if (Math.random() < (rich ? 0.6 : 0.25)) { const tier = clamp(Math.floor(lv / 6) + 1, 1, MAX_TIER - 1), ws = CLASS_WEAPONS[P.cls], slots = ['head', 'body', 'feet', 'acc'].concat(CLASS_SHIELD[P.cls] ? ['shield'] : []); items.push([Math.random() < 0.5 ? makeWeapon(ws[(Math.random() * ws.length) | 0], tier) : makeArmor(slots[(Math.random() * slots.length) | 0], tier)]); }
  if (Math.random() < (rich ? 0.25 : 0.08) * DIFF().book) items.push([randomBook({ lv, type: 'wolf', element: 'earth' })]);
  G.loots.push({ x: c.x, z: c.z + 0.9, y: groundY(c.x, c.z + 0.9), items, gold, t: 0, life: 300 });
  emit(c.x, groundY(c.x, c.z) + 0.9, c.z, 24, [1, 0.85, 0.4], { speed: 3, up: 3 });
  UI.msg(`📦 Opened the chest: ${gold}g and ${items.length} item${items.length > 1 ? 's' : ''}.`, '#ffd34a');
  achEvent('chest');
}

// ---------------- shields ----------------
function shieldMesh(tier) {
  const mb = new MB(), T = TIERS[clamp(tier, 0, MAX_TIER)], mc = hexRGB(T.col), wood = hexRGB(0x7a5530), rim = tier >= 2 ? mc : hexRGB(0x5a5a5e);
  const _ps = MB.autoSmooth; MB.autoSmooth = true;
  try {
    const face = tier <= 1 ? wood : mixRGB(mc, hexRGB(0x7a2a2a), tier >= 5 ? 0.2 : 0.45);
    mb.mat(tier >= 2 ? 10 : 8);
    // heater shield: rounded top, pointed bottom
    const pts = []; for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10; pts.push([Math.cos(a) * 0.32, 0.18 + Math.sin(a) * 0.1]); }
    pts.push([0.3, -0.12], [0.16, -0.38], [0, -0.5], [-0.16, -0.38], [-0.3, -0.12]);
    for (const zz of [0.03, -0.03]) for (let k = 0; k < pts.length; k++) { const a = pts[k], b = pts[(k + 1) % pts.length]; mb.tri([0, 0, zz * 1.6], [a[0], a[1], zz], [b[0], b[1], zz], zz > 0 ? face : face.map(v => v * 0.7)); }
    for (let k = 0; k < pts.length; k++) { const a = pts[k], b = pts[(k + 1) % pts.length]; mb.quad([a[0] * 1.06, a[1] * 1.04, 0.045], [b[0] * 1.06, b[1] * 1.04, 0.045], [b[0] * 1.06, b[1] * 1.04, -0.045], [a[0] * 1.06, a[1] * 1.04, -0.045], rim); }
    mb.mat(10).sphere(0, 0, 0.06, 0.09, 0.09, 0.05, 10, tier >= 2 ? mc.map(v => Math.min(1, v * 1.2)) : hexRGB(0x8a8a8e));
    mb.box(0, -0.45, 0.04, 0.04, 0.8, 0.02, rim); mb.box(0, 0.02, 0.04, 0.5, 0.04, 0.02, rim);
    if (T.glow) mb.glow(0.8).sphere(0, 0, 0.1, 0.05, 0.05, 0.03, 8, hexRGB(T.glow)).glow(0);
    mb.mat(0);
    return mb.build();
  } finally { MB.autoSmooth = _ps; }
}
function setShield(model, tier) {
  const p = model.parts; if (!p || !p.foreL) return;
  if (p.shield) { p.foreL.children = p.foreL.children.filter(c => c !== p.shield); freeNode(p.shield); p.shield = null; }
  if (tier == null) return;
  const s = new Node(shieldMesh(tier)); s.pos = [-0.14, -0.22, 0.02]; s.rot = [1.05, -0.75, -0.5]; s.scl = [1.15, 1.15, 1.15];
  p.foreL.add(s); p.shield = s;
}
// chance to block a frontal hit
function tryBlock(tgt, src) {
  let chance = 0;
  if (tgt === P) { const sh = P.eq.shield; if (!sh || !canShield(P.cls, P.eq.weapon && P.eq.weapon.wtype)) return false; chance = sh.block || 0.15; }
  else if (tgt.kind === 'mon' && MONSTERS[tgt.type] && MONSTERS[tgt.type].shield) chance = 0.22;
  if (!chance || !src || src.x == null) return false;
  const a = Math.atan2(src.x - tgt.x, src.z - tgt.z);
  if (Math.abs(angDiff(tgt.rot || 0, a)) > 1.3) return false;
  if (Math.random() > chance) return false;
  if (tgt.model) tgt.model.blockAt = R.time;
  emit(tgt.x + Math.sin(a) * 0.6, (tgt.y || 0) + 1.1, tgt.z + Math.cos(a) * 0.6, 10, [1, 0.95, 0.7], { speed: 4, up: 2, life: 0.35, size: 0.12 });
  return true;
}

// ---------------- crafting skills ----------------
function craftSkill(k) { if (!P.craft) P.craft = {}; return P.craft[k] || (P.craft[k] = { lv: 1, xp: 0 }); }
function craftXp(k, amt) {
  const c = craftSkill(k); c.xp += amt;
  while (c.xp >= craftXpNeed(c.lv) && c.lv < 50) { c.xp -= craftXpNeed(c.lv); c.lv++; UI.toast(`${CRAFT_SKILLS[k].icon} ${CRAFT_SKILLS[k].name} rose to level ${c.lv}!`, '#ffd34a'); }
}
const takeNeed = takeMats;
function smithNeed(slot, st) {
  const units = SMITH_UNITS[slot] || 3, need = { [st.mat]: units };
  for (const k in st.extra) need[k] = (need[k] || 0) + st.extra[k];
  if (st.tier === 5) need.mithril_ingot = units + 1;
  return need;
}
function doSmelt(r) {
  if (craftSkill('smith').lv < r.lv) return UI.msg(`Needs Smithing level ${r.lv}.`, '#ff9a9a');
  if (!hasMats(r.need)) return UI.msg('Missing materials.', '#ff9a9a');
  takeNeed(r.need); const left = addItem(P, r.out, r.n); if (left) dropAtFeet(r.out, left);
  craftXp('smith', r.xp); achEvent('smith');
  UI.msg(`🔥 Made ${r.n} × ${ITEMS[r.out].name}.`, '#ffb070');
  return true;
}
function doSmith(slot, wtype, st) {
  const lvl = craftSkill('smith').lv;
  if (lvl < st.lv) return UI.msg(`Needs Smithing level ${st.lv}.`, '#ff9a9a');
  const need = smithNeed(slot, st);
  if (!hasMats(need)) return UI.msg('Missing materials.', '#ff9a9a');
  takeNeed(need);
  const it = slot === 'weapon' ? makeWeapon(wtype, st.tier) : makeArmor(slot, st.tier);
  // skilled smiths make finer pieces
  const fine = Math.random() < clamp((lvl - st.lv) * 0.04 + 0.1, 0.1, 0.6);
  if (fine) { it.name = 'Fine ' + it.name; if (it.atk) it.atk = Math.round(it.atk * 1.15); if (it.def) it.def = Math.round(it.def * 1.15); const b = BONUS_STATS[(Math.random() * 4) | 0]; it.bonus[b] = (it.bonus[b] || 0) + Math.max(1, st.tier); it.value = Math.round(it.value * 1.4); }
  it.crafted = P.name;
  if (addItem(P, it)) dropAtFeet(it, 1);
  craftXp('smith', 10 + st.tier * 8); achEvent('smith');
  UI.msg(`⚒️ Forged ${it.name}!`, '#ffd34a');
  return true;
}
function doBrew(r) {
  const lvl = craftSkill('alch').lv;
  if (lvl < r.lv) return UI.msg(`Needs Alchemy level ${r.lv}.`, '#ff9a9a');
  if (!hasMats(r.need)) return UI.msg('Missing ingredients.', '#ff9a9a');
  takeNeed(r.need);
  const bonus = Math.random() < clamp((lvl - r.lv) * 0.05, 0, 0.4) ? 1 : 0, n = r.n + bonus;
  const left = addItem(P, r.out, n); if (left) dropAtFeet(r.out, left);
  craftXp('alch', r.xp); achEvent('brew');
  UI.msg(`⚗️ Brewed ${n} × ${ITEMS[r.out].name}${bonus ? ' (a bonus dose!)' : ''}.`, '#c69aff');
  return true;
}
function dropAtFeet(it, n) { G.loots.push({ x: P.x, z: P.z + 0.6, y: groundY(P.x, P.z), items: [[it, n]], gold: 0, t: 0, life: 300 }); UI.msg('Bag full — dropped at your feet.', '#ffd34a'); }

// ---------------- farming ----------------
function farmState() { if (!P.farm) P.farm = {}; return P.farm; }
function plotInfo(id) {
  const f = farmState()[id]; if (!f) return { empty: true };
  const C = CROPS[f.crop]; if (!C) return { empty: true };
  const need = C.hours * (f.watered ? 0.7 : 1) * (1 - Math.min(0.3, (craftSkill('farm').lv - 1) * 0.015));
  const p = clamp((nowH() - f.t0) / need, 0, 1);
  return { f, C, p, ripe: p >= 1, stage: p >= 1 ? 3 : p > 0.6 ? 2 : p > 0.25 ? 1 : 0, left: Math.max(0, need - (nowH() - f.t0)) };
}
function plantCrop(id, seed) {
  const crop = ITEMS[seed] && ITEMS[seed].crop, C = CROPS[crop]; if (!C) return;
  if (craftSkill('farm').lv < C.lv) return UI.msg(`Needs Farming level ${C.lv}.`, '#ff9a9a');
  if (countItem(P, seed) < 1) return; removeItem(P, seed, 1);
  farmState()[id] = { crop, t0: nowH(), watered: false };
  craftXp('farm', 2); UI.msg(`🌱 Planted ${C.name}. Ready in about ${Math.round(C.hours)} hours.`, '#9fe39f');
}
function waterPlot(id) { const i = plotInfo(id); if (i.empty || i.f.watered) return; i.f.watered = true; craftXp('farm', 1); UI.msg('💧 Watered — it will grow faster.', '#7fd4ff'); }
function harvestPlot(id, x, z) {
  const i = plotInfo(id); if (!i.ripe) return;
  const lv = craftSkill('farm').lv, C = i.C;
  let n = C.n[0] + Math.floor(Math.random() * (C.n[1] - C.n[0] + 1)) + Math.floor(lv / 8);
  const left = addItem(P, C.item, n); if (left) dropAtFeet(C.item, left);
  if (Math.random() < 0.35 + lv * 0.01) addItem(P, C.seed, 1 + (Math.random() < 0.2 ? 1 : 0));
  delete farmState()[id];
  craftXp('farm', 6 + C.lv * 3); achEvent('harvest');
  UI.float(x, groundY(x, z) + 1.2, z, `+${n} ${ITEMS[C.item].name}`, '#9fe39f');
  emit(x, groundY(x, z) + 0.4, z, 16, hexRGB(C.col), { speed: 2, up: 3 });
}
const _cropMeshes = {};
function cropMesh(crop, stage) {
  const k = crop + stage; if (_cropMeshes[k]) return _cropMeshes[k];
  const C = CROPS[crop], mb = new MB(), green = hexRGB(0x4a9a3a), col = hexRGB(C.col), rnd = mulberry(k.length * 99 + stage);
  const s = [0.25, 0.55, 0.85, 1][stage];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const x = -1.0 + c * 1.0 + (rnd() - 0.5) * 0.2, z = -1.35 + r * 0.9;
    mb.swayW(0.5);
    if (crop === 'wheat') { for (let k2 = 0; k2 < 5; k2++) { const ox = x + (rnd() - 0.5) * 0.5, oz = z + (rnd() - 0.5) * 0.3; mb.box(ox, 0.1, oz, 0.03, 0.9 * s, 0.03, stage === 3 ? hexRGB(0xc8a040) : green); if (stage >= 2) mb.box(ox, 0.1 + 0.85 * s, oz, 0.06, 0.22, 0.06, stage === 3 ? col : hexRGB(0x9ab050)); } }
    else if (crop === 'pumpkin') { mb.sphere(x, 0.15, z, 0.35 * s + 0.1, 0.1, 0.35 * s + 0.1, 6, green); if (stage >= 2) mb.sphere(x, 0.2, z + 0.1, 0.28 * s, 0.22 * s, 0.28 * s, 9, stage === 3 ? col : hexRGB(0x9ab040)); }
    else if (crop === 'berry') { mb.sphere(x, 0.15 + 0.3 * s, z, 0.38 * s, 0.34 * s, 0.38 * s, 8, hexRGB(0x3a7a2a)); if (stage === 3) for (let k2 = 0; k2 < 7; k2++) mb.sphere(x + (rnd() - 0.5) * 0.6 * s, 0.2 + rnd() * 0.5 * s, z + (rnd() - 0.5) * 0.6 * s, 0.06, 0.06, 0.06, 5, col); }
    else if (crop === 'glow') { for (let k2 = 0; k2 < 3; k2++) { const ox = x + (rnd() - 0.5) * 0.4, oz = z + (rnd() - 0.5) * 0.3; mb.cyl(ox, 0.1, oz, 0.04, 0.035, 0.25 * s, 6, [0.9, 0.9, 0.85]); mb.glow(stage === 3 ? 1.4 : 0.4).sphere(ox, 0.1 + 0.25 * s, oz, 0.12 * s, 0.07 * s, 0.12 * s, 8, col).glow(0); } }
    else { for (let k2 = 0; k2 < 3; k2++) { const ox = x + (rnd() - 0.5) * 0.4, oz = z + (rnd() - 0.5) * 0.3; mb.box(ox, 0.1, oz, 0.04, 0.5 * s, 0.04, green); mb.sphere(ox + 0.08, 0.1 + 0.25 * s, oz, 0.1 * s, 0.04, 0.06 * s, 5, green); if (stage >= 2) mb.glow(crop === 'moon' && stage === 3 ? 0.6 : 0).sphere(ox, 0.1 + 0.5 * s, oz, 0.1 * s + 0.03, 0.07 * s + 0.02, 0.1 * s + 0.03, 7, stage === 3 ? col : col.map(v => v * 0.6 + 0.2)).glow(0); } }
    mb.swayW(0);
  }
  return _cropMeshes[k] = mb.build();
}
function drawPlot(id, x, y, z, s = 1) {
  const i = plotInfo(id); if (i.empty) return;
  R.drawMesh(cropMesh(i.f.crop, i.stage), M4.trs(x, y, z, 0, 0, 0, s, s, s));
  if (i.f.watered && i.stage < 3) { /* darker soil hint drawn by decal below */ }
}

// ---------------- level 70 ultimates ----------------
function checkUltUnlock(silent) {
  if (!P || P.lv < ULT_LEVEL) return;
  let fresh = false;
  for (const id of CLASS_ULTS[P.cls]) if (!P.skills[id]) { P.skills[id] = { lv: 1, xp: 0 }; fresh = true; }
  if (fresh) {
    UI.buildHUD();
    if (!silent) {
      ultBanner('ULTIMATE AWAKENED', `${SKILLS[CLASS_ULTS[P.cls][0]].name} · ${SKILLS[CLASS_ULTS[P.cls][1]].name}`);
      UI.msg(`🌟 Level ${ULT_LEVEL}! You learned ${CLASS_ULTS[P.cls].map(id => SKILLS[id].name).join(' and ')} — ${keyLabel(kbBind('ult1'))} / ${keyLabel(kbBind('ult2'))}.`, '#ffd34a');
      if (P.cls === 'beastmaster') UI.msg('Your beasts have awakened their elemental ultimates too!', '#ffd34a');
    }
  }
}
function ultBanner(title, sub) {
  const el = document.createElement('div'); el.className = 'ultbanner'; el.innerHTML = `${esc(title)}<small>${esc(sub)}</small>`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 1700);
}
function useUlt(i) {
  if (G.scene !== 'world') return;
  if (P.lv < ULT_LEVEL) { UI.msg(`Ultimates unlock at level ${ULT_LEVEL}.`, '#aaaaaa'); return; }
  checkUltUnlock(true);
  const id = CLASS_ULTS[P.cls][i], s = P.skills[id], sk = skillAt(id, s.lv);
  if ((P.cds[id] || 0) > 0) { UI.msg(`${SKILLS[id].name} is recharging (${Math.ceil(P.cds[id])}s).`, '#aaaaaa'); return; }
  if (P.mp < sk.mp) { UI.msg('Not enough MP!', '#6ab0ff'); return; }
  if (SKILLS[id].kind === 'wildhunt' && !G.ents.some(e => e.pet && !e.faint)) { UI.msg('You need a beast at your side for the Wild Hunt.', '#aaaaaa'); return; }
  P.mp -= sk.mp; P.cds[id] = sk.cd;
  tpsFaceAim();
  NET.reportFx('sk', id, P.rot, G.aim[0], G.aim[2], s.lv);
  ultBanner(SKILLS[id].name.toUpperCase(), '');
  castSkill(P, id, s.lv, { ang: P.rot, x: G.aim[0], z: G.aim[2] });
}
// big wind-up and shockwave visuals shared by every ultimate
function ultFx(caster, sk, aim) {
  const col = sk.element ? EL[sk.element].col : [1, 0.85, 0.5];
  const ground = sk.kind === 'ground', x = ground ? aim.x : caster.x, z = ground ? aim.z : caster.z, y = groundY(x, z);
  for (let k = 0; k < 3; k++) G.fx.push({ x, z, r: sk.r * (0.5 + k * 0.3), t: 0.5 + k * 0.25, max: 0.5 + k * 0.25, col, ring: true });
  emit(caster.x, (caster.y || 0) + 1, caster.z, 60, col, { speed: 2, up: 9, life: 0.9, size: 0.3, boost: 2.5 });
  emit(x, y + 0.3, z, 140, col, { spread: (sk.r || 6) * 2, speed: 2, up: 7, life: 1.3, size: 0.35, boost: 2 });
  for (let k = 0; k < 24; k++) { const a = k / 24 * 6.28; emit(x, y + 0.4, z, 1, col, { speed: 0, vx: Math.cos(a) * 22, vz: Math.sin(a) * 22, up: 1, grav: 0, life: 0.6, size: 0.5, boost: 3 }); }
  UI.shake(0.7);
  if (R.lights) G.flash = { x, y: y + 3, z, r: (sk.r || 8) * 2.2, c: col, t: 0.6 };
}
function castWildHunt(caster, sk) {
  let n = 0;
  for (const e of G.ents) {
    if (!e.pet || e.faint) continue;
    const t = e.target && !e.target.dead ? e.target : nearestHostile(e, 18, x => x.team === 'enemy');
    castPetUlt(e, t, true); addBuff(e.buffs, 'wildhunt', sk.buff, sk.dur); n++;
  }
  if (n) UI.msg(`🐾 The Wild Hunt! ${n} beast${n > 1 ? 's' : ''} unleash their ultimates!`, '#ffd34a');
}
function castPetUlt(e, t, forced) {
  const id = PET_ULT(e.element), aim = t ? { ang: Math.atan2(t.x - e.x, t.z - e.z), x: t.x, z: t.z } : { ang: e.rot, x: e.x, z: e.z };
  e.ultCd = SKILLS[id].cd; e.attackT = 1;
  castSkill(e, id, 1 + Math.floor(e.lv / 10) + (e.evolved ? 2 : 0), aim);
  UI.float(e.x, e.y + 2.8, e.z, `${SKILLS[id].icon} ${SKILLS[id].name}!`, '#ffd34a');
}
function petUltTick(e, dt) {
  if (P.cls !== 'beastmaster' || P.lv < ULT_LEVEL || !e.target || e.target.dead || G.scene !== 'world') return;
  e.ultCd = (e.ultCd ?? 8) - dt;
  if (e.ultCd > 0) return;
  if (dist2(e.target.x, e.target.z, e.x, e.z) > 12 * 12) return;
  castPetUlt(e, e.target);
}
