// ============================================================================
//  GAME — state, player, monsters, pets, combat, skills, loot, quests
// ============================================================================
const G = {
  scene: 'world', time: 8, day: 1, ents: [], projs: [], pending: [], loots: [], npcs: [], fx: [],
  cityData: [], started: false, paused: false, aim: [0, 0, 0], spawnTimer: 0, lastTarget: null, biome: 'forest',
  camYaw: 0, camZoom: 1, contract: null, interact: null,
};
let P = null; // player

// ---------------- player ----------------
function newPlayer(name, cls, look, skillIds) {
  const C = CLASSES[cls];
  const p = {
    name, cls, look, lv: 1, xp: 0, statPts: 0, stats: Object.assign({}, C.base), hp: 1, mp: 1, gold: 50,
    inv: [], eq: { weapon: makeWeapon(C.weaponType, 0), head: null, body: makeArmor('body', 0), feet: null, acc: null, ring: null, shield: cls === 'fighter' ? makeArmor('shield', 0) : null },
    skills: {}, slots: [null, null, null, null], cds: {}, buffs: [], pets: [], evoKnown: {}, quests: [], guild: { reg: false, pts: 0 },
    houses: {}, realm: null, furnInv: {}, storage: [], lastInn: 'elderwood', kills: 0, homeCity: null,
    x: 0, z: 0, y: 0, rot: 0, invuln: 0, atkCd: 0, attackT: 0, phase: 0, walk: 0, dash: null, combatT: 0, petUid: 1,
  };
  skillIds.forEach((id, i) => { p.skills[id] = { lv: 1, xp: 0 }; p.slots[i] = id; });
  addItem(p, 'hp_potion', 6); addItem(p, 'mp_potion', 2);
  if (cls === 'beastmaster') addItem(p, 'beast_treat', 2);
  return p;
}
function pStats(p = P) {
  const s = Object.assign({}, p.stats);
  let wAtk = 0, def = 0;
  for (const k in p.eq) { const it = p.eq[k]; if (!it) continue; if (it.atk) wAtk += it.atk; if (it.def) def += it.def; for (const b in it.bonus || {}) s[b] += it.bonus[b]; }
  const bf = { str: 0, def: 0, crit: 0, aspd: 0, spd: 0, shield: 0 };
  for (const b of p.buffs) for (const k in b.v) bf[k] = (bf[k] || 0) + b.v[k];
  const C = p.cls;
  let atk = wAtk + (C === 'fighter' ? s.str * 2 : C === 'archer' ? s.agi * 1.6 + s.str * 0.5 : C === 'mage' ? s.int * 2.2 : C === 'alchemist' ? s.int * 1.7 + s.agi * 0.7 : C === 'shadowblade' ? s.str * 1.7 + s.agi * 0.6 : C === 'assassin' ? s.agi * 1.9 + s.str * 0.6 : C === 'chronomancer' ? s.int * 2.1 : C === 'summoner' ? s.int * 1.7 + s.str * 0.6 + s.agi * 0.3 : s.str * 1.5 + s.int * 0.5 + s.agi * 0.5);
  atk *= 1 + bf.str;
  return {
    ...s, atk, def: (def + s.vit * 0.5) * (1 + bf.def), maxHp: Math.round(40 + s.vit * 12 + p.lv * 4), maxMp: Math.round(20 + s.int * 8 + p.lv * 2),
    crit: Math.min(0.6, 0.05 + s.agi * 0.004 + bf.crit), spd: Math.min(9.5, 6 + s.agi * 0.03) * (1 + bf.spd), aspd: Math.min(0.6, s.agi * 0.005 + bf.aspd), shield: bf.shield > 0,
    mpRegen: 1 + s.int * 0.12, hpRegen: 0.5 + s.vit * 0.08,
  };
}
const xpNeed = lv => Math.floor(26 * Math.pow(lv, 1.75)); // slower levelling (was 20·lv^1.6)
function gainXP(amount) {
  P.xp += amount;
  while (P.xp >= xpNeed(P.lv)) {
    P.xp -= xpNeed(P.lv); P.lv++;
    const g = CLASSES[P.cls].grow; for (const k in g) P.stats[k] += g[k];
    P.statPts += 3;
    const st = pStats(); P.hp = st.maxHp; P.mp = st.maxMp;
    if (P.lv === ULT_LEVEL) setTimeout(() => checkUltUnlock(), 600);
    UI.toast(`LEVEL UP! Lv ${P.lv}`, '#ffd34a'); UI.msg(`You reached level ${P.lv}. +3 stat points to spend (C).`, '#ffd34a');
    emit(P.x, P.y + 1, P.z, 40, [1, 0.85, 0.3], { speed: 4, up: 5, life: 1.2, size: 0.25 });
  }
}
function bagCap(p = P) { return BASE_BAG + (p.eq.ring ? RINGS[p.eq.ring.id].slots : 0) + (p.eq.amulet ? RINGS[p.eq.amulet.id].slots || 0 : 0); }
// older saves wore the realm ring in the ring slot: move it to the amulet slot
function migrateEq(p = P) { if (p && p.eq && p.eq.ring && RINGS[p.eq.ring.id] && RINGS[p.eq.ring.id].amulet) { if (!p.eq.amulet) p.eq.amulet = p.eq.ring; else p.inv.push(p.eq.ring); p.eq.ring = null; } }
function isStack(id) { return typeof id === 'string' && !!ITEMS[id]; }
const STACK_MAX = 999;
// merge stacks that were split under the old 99 limit
function compactStacks(inv) {
  if (!Array.isArray(inv)) return;
  const tot = new Map(), first = new Map();
  inv.forEach((it, i) => { if (it && it.id && typeof it.n === 'number') { tot.set(it.id, (tot.get(it.id) || 0) + it.n); if (!first.has(it.id)) first.set(it.id, i); } });
  const out = [];
  inv.forEach((it, i) => {
    if (!(it && it.id && typeof it.n === 'number')) { out.push(it); return; }
    if (first.get(it.id) !== i) return;
    let n = tot.get(it.id); while (n > 0) { const a = Math.min(n, STACK_MAX); out.push({ ...it, n: a }); n -= a; }
  });
  inv.length = 0; inv.push(...out);
}
function addItem(p, id, n = 1) {
  // returns number that didn't fit
  if (isStack(id)) {
    const s = p.inv.find(i => i.id === id && i.n < STACK_MAX);
    if (s) { const a = Math.min(n, STACK_MAX - s.n); s.n += a; n -= a; }
    while (n > 0) { if (p.inv.length >= bagCap(p)) return n; const a = Math.min(n, STACK_MAX); p.inv.push({ id, n: a }); n -= a; }
    return 0;
  }
  if (p.inv.length >= bagCap(p)) return 1;
  p.inv.push(id); return 0; // object item
}
function countItem(p, id) { return p.inv.reduce((a, i) => a + (i.id === id ? i.n : 0), 0); }
function removeItem(p, id, n = 1) {
  for (let i = p.inv.length - 1; i >= 0 && n > 0; i--) { const s = p.inv[i]; if (s.id !== id) continue; const a = Math.min(n, s.n); s.n -= a; n -= a; if (s.n <= 0) p.inv.splice(i, 1); }
  return n === 0;
}
function hasMats(mats) { for (const k in mats) if (countItem(P, k) < mats[k]) return false; return true; }
function takeMats(mats) { for (const k in mats) removeItem(P, k, mats[k]); }
function itemName(it) { return typeof it === 'string' ? ITEMS[it]?.name : it.id && ITEMS[it.id] ? ITEMS[it.id].name : it.name; }
function itemValue(it) { if (it.id && ITEMS[it.id]) return ITEMS[it.id].value; if (it.cat === 'ring') return Math.floor(RINGS[it.id].price * 0.3); return it.value || 1; }

// ---------------- entity creation ----------------
function monStats(type, lv, evolved, wild = false) {
  const M = MONSTERS[type], ev = 1 + 0.6 * evoStage(evolved), D = wild ? DIFF() : DIFFICULTY.normal;
  // growth outpaces linear so high-level players still meet a fair fight
  const L = lv - 1, atkG = 1 + 0.21 * L + 0.003 * L * L, defG = 1 + 0.16 * L + 0.002 * L * L, hpOld = 1 + 0.32 * L + 0.0045 * L * L;
  // wild monsters: soft for the first ten levels; later on they hit harder but are no longer walls of health
  const hpG = wild ? (1 + 0.32 * L + 0.0014 * L * L) * clamp(0.8 + L * 0.022, 0.8, 1) : hpOld, bite = wild ? clamp(0.62 + L * 0.042, 0.62, 1) * (1 + 0.4 * clamp((lv - 14) / 40, 0, 1)) * (1 - 0.3 * clamp((lv - 90) / 60, 0, 1)) : 1, pay = wild ? Math.pow(hpG / hpOld, lv < 11 ? 0 : 0.8) : 1;
  // big creatures already start with big numbers: at high level their edge over ordinary ones is evened out
  const sq = wild ? clamp((lv - 25) / 35, 0, 1) : 0, bHp = M.hp > 120 ? lerp(M.hp, 120 + (M.hp - 120) * 0.35, sq) : M.hp, bAtk = M.atk > 10 ? lerp(M.atk, 10 + (M.atk - 10) * 0.3, sq) : M.atk;
  return { maxHp: Math.round(bHp * hpG * ev * D.hp), atk: bAtk * atkG * bite * ev * D.dmg, def: M.def * defG * ev * (wild ? 1 - 0.72 * clamp((lv - 55) / 75, 0, 1) : 1), xp: Math.round(M.xp * (1 + 0.3 * L) * pay * D.xp) };
}
function monName(type, element, evolved) {
  if (evolved && EVOLUTIONS[type]) return evoName(type, element, evoStage(evolved));
  const M = MONSTERS[type]; return M.passive || M.noElement || M.dungeon || !EL[element] ? M.name : `${EL[element].name} ${M.name}`;
}
let _nid = 1;
function spawnMonster(type, x, z, lv, element, team = 'enemy', opts = {}) {
  const M = MONSTERS[type];
  if (M.passive) { element = null; team = 'neutral'; }
  const elite = rollEliteRank(M, lv, opts.elite), aff = elite ? (opts.affix || rollAffixes(elite, lv)) : null;
  if (elite) lv += ELITE_RANKS[elite].lv;
  const st = monStats(type, lv, opts.stage || 0, true);
  if (elite) eliteStats(st, elite, aff);
  const e = {
    kind: 'mon', type, element, lv, evolved: opts.stage || 0, name: monName(type, element, opts.stage || 0), team,
    hp: st.maxHp, maxHp: st.maxHp, atk: st.atk, def: st.def, xp: st.xp, spd: M.spd, r: M.size * 0.55,
    x, z, y: groundY(x, z), rot: Math.random() * 6.28, homeX: x, homeZ: z, wanderT: 0, wx: x, wz: z,
    target: null, atkCd: 1 + Math.random(), skillCd: 3 + Math.random() * 3, status: {}, phase: 0, walk: 0, attackT: 0, flash: 0, fleeT: 0, charge: 0,
    model: buildEnemyModel(type, element, opts.stage || 0), buffs: [], elite: 0, nid: opts.nid || _nid++,
  };
  if (elite) applyEliteToEnt(e, elite, aff);
  G.ents.push(e); return e;
}
function spawnPet(pd) {
  const st = monStats(pd.type, pd.lv, pd.evolved), M = MONSTERS[pd.type], stg = evoStage(pd.evolved), sc = stg ? 1.15 + 0.15 * stg : 1;
  const e = {
    kind: 'mon', type: pd.type, element: pd.element, lv: pd.lv, evolved: pd.evolved, name: pd.name, team: 'ally', pet: pd,
    hp: Math.min(pd.hp ?? st.maxHp, st.maxHp), maxHp: st.maxHp, atk: st.atk, def: st.def, xp: 0, spd: M.spd * 1.1, r: M.size * 0.55 * sc,
    x: P.x + (Math.random() - 0.5) * 3, z: P.z - 2, y: P.y, rot: 0, target: null, atkCd: 1, skillCds: {}, status: {}, phase: 0, walk: 0, attackT: 0, flash: 0,
    model: buildMonster(pd.type, pd.element, pd.evolved), buffs: [], faint: pd.faint || 0,
  };
  if (stg) e.model.scl = [sc, sc, sc];
  e.y = sceneGround(e.x, e.z);
  G.ents.push(e); return e;
}
function refreshPets() {
  G.ents = G.ents.filter(e => !e.pet);
  for (const pd of P.pets) spawnPet(pd);
}
function petEnt(pd) { return G.ents.find(e => e.pet === pd); }
function petXpNeed(lv) { return Math.floor(18 * Math.pow(lv, 1.55)); }
function petGainXP(pd, amount) {
  pd.xp += amount; let up = false;
  while (pd.xp >= petXpNeed(pd.lv)) { pd.xp -= petXpNeed(pd.lv); pd.lv++; up = true; }
  if (up) {
    const e = petEnt(pd); UI.msg(`${pd.name} grew to Lv ${pd.lv}!`, '#8fe38f');
    if (e) { const st = monStats(pd.type, pd.lv, pd.evolved); e.maxHp = st.maxHp; e.hp = st.maxHp; e.atk = st.atk; e.def = st.def; e.lv = pd.lv; emit(e.x, e.y + 1, e.z, 25, [0.5, 1, 0.5], { speed: 3, up: 4 }); }
    const nx = evoStage(pd.evolved) + 1, E = evoStep(pd.type, nx); if (E && pd.lv === E.lv && evoStage(P.evoKnown[pd.type]) >= nx) UI.msg(`${pd.name} is ready to evolve! Open Beasts (B).`, '#ffd34a');
  }
}

// ---------------- combat core ----------------
function dmgNumber(x, y, z, v, col, big) { UI.float(x, y, z, v, col, big); }
function isAlly(e) { return !!e && (e === P || e.team === 'ally'); }
function hostileTo(a, b) { // can a damage b?
  if (b.dead || b.faint) return false;
  if (isAlly(a)) return b !== P && (b.team === 'enemy' || b.team === 'neutral');
  return isAlly(b);
}
function entPos(e) { return e; }
function applyHit(src, tgt, base, opt = {}) {
  if (!tgt || tgt.dead || tgt.faint) return 0;
  if (src && src.visual) return 0; // replayed remote action: visuals only
  if (tgt.model) tgt.model.hitAt = R.time; // flinch animation
  const el = opt.element || 'none';
  let dmg = base * (0.9 + Math.random() * 0.2);
  if (src && src.status && src.status.weaken > 0) dmg *= 0.6;
  let crit = false;
  if (isAlly(src) && !opt.noCrit) { const c = src === P ? pStats().crit : 0.08; if (Math.random() < c) { crit = true; dmg *= 1.8; } }
  // online: a guest's hit on a host-owned monster is reported, not applied
  if (tgt.mirror) {
    NET.reportHit(tgt, dmg, opt);
    const shown = Math.max(1, Math.round(dmg * 60 / (60 + tgt.def) * elemMult(el, tgt.element)));
    tgt.flash = 0.15; dmgNumber(tgt.x, tgt.y + 1.6 + tgt.r, tgt.z, crit ? shown + '!' : shown, crit ? '#ffd34a' : '#ffffff', crit);
    emit(tgt.x, tgt.y + 0.8, tgt.z, 6, el !== 'none' ? EL[el].col : [1, 0.9, 0.8], { speed: 3, up: 2.5, life: 0.4 });
    if (src === P || (src && src.pet)) G.lastTarget = tgt;
    if (src === P) P.combatT = 6;
    if (opt.eff && opt.eff.drain && src) healEnt(src, shown * opt.eff.drain, true);
    return shown;
  }
  // host: a monster hitting a remote player → send it to them
  if (tgt.kind === 'remote') { NET.queueDmg(tgt.peer, dmg, opt); dmgNumber(tgt.x, tgt.y + 2.2, tgt.z, Math.round(dmg * 0.7), '#ff9a9a'); return dmg; }
  if (tryBlock(tgt, src)) { dmg *= tgt === P ? 0.25 : 0.35; UI.float(tgt.x, (tgt.y || 0) + 2.6, tgt.z, '🛡️ Block', '#ffd34a'); }
  if (tgt === P) {
    if (P.invuln > 0 || G.scene !== 'world') return 0;
    const st = pStats(); dmg *= 60 / (60 + st.def);
    dmg = Math.max(1, Math.round(dmg));
    if (st.shield && P.mp > 0) { const a = Math.min(P.mp, dmg); P.mp -= a; dmg -= a; dmgNumber(P.x, P.y + 2.2, P.z, Math.round(a), '#6ab0ff'); if (dmg <= 0) return 0; }
    P.hp -= dmg; P.combatT = 6; UI.hurt();
    dmgNumber(P.x, P.y + 2.2, P.z, dmg, '#ff5050');
    if (opt.eff) applyStatus(P, opt.eff, base, src);
    if (P.hp <= 0) playerDie();
    return dmg;
  }
  dmg *= 60 / (60 + tgt.def * (1 + buffSum(tgt, 'def'))) * elemMult(el, tgt.element);
  if (opt.execute && tgt.hp / tgt.maxHp < 0.3) dmg *= 3;
  dmg = Math.max(1, Math.round(dmg));
  tgt.hp -= dmg; tgt.flash = 0.15;
  const em = elemMult(el, tgt.element);
  dmgNumber(tgt.x, tgt.y + 1.6 + tgt.r, tgt.z, crit ? dmg + '!' : dmg, tgt.team === 'ally' ? '#ff9a9a' : crit ? '#ffd34a' : em > 1 ? '#ff9a3a' : em < 1 ? '#aaaaaa' : '#ffffff', crit);
  emit(tgt.x, tgt.y + 0.8, tgt.z, 6, el !== 'none' ? EL[el].col : [1, 0.9, 0.8], { speed: 3, up: 2.5, life: 0.4 });
  if (opt.eff) applyStatus(tgt, opt.eff, base, src);
  if (opt.knock && opt.dir !== undefined) { tgt.kx = Math.sin(opt.dir) * opt.knock; tgt.kz = Math.cos(opt.dir) * opt.knock; }
  if (opt.eff && opt.eff.drain && src) healEnt(src, dmg * opt.eff.drain, true);
  if (isAlly(src)) {
    if (src === P || src.pet) G.lastTarget = tgt;
    if (tgt.team === 'neutral') tgt.fleeT = 5, tgt.fleeFrom = src;
    else tgt.target = src;
    if (src === P) P.combatT = 6;
  } else if (tgt.team === 'ally' && src) tgt.target = src;
  if (tgt.hp <= 0) killEnt(tgt, src);
  return dmg;
}
function applyStatus(t, eff, base, src) {
  const s = t === P ? (P.status || (P.status = {})) : t.status;
  if (eff.burn) { s.burn = eff.burn; s.burnDps = base * 0.25; s.burnSrc = src; }
  if (eff.poison) { s.poison = eff.poison; s.poisonDps = base * 0.2; s.poisonSrc = src; }
  if (eff.slow) s.slow = Math.max(s.slow || 0, eff.slow);
  if (eff.stun && t !== P) s.stun = Math.max(s.stun || 0, eff.stun * (t.type === 'golem' ? 0.5 : 1));
  if (eff.weaken) s.weaken = eff.weaken;
  if (eff.knock && t !== P && src) { const a = Math.atan2(t.x - src.x, t.z - src.z); t.kx = Math.sin(a) * eff.knock; t.kz = Math.cos(a) * eff.knock; }
}
function healEnt(e, amt, silent) {
  amt = Math.round(amt); if (amt <= 0) return;
  if (e === P) { const st = pStats(); P.hp = Math.min(st.maxHp, P.hp + amt); }
  else { if (e.dead || e.faint) return; e.hp = Math.min(e.maxHp, e.hp + amt); }
  if (!silent) { dmgNumber(e.x, e.y + 2, e.z, '+' + amt, '#6aff8a'); emit(e.x, e.y + 0.5, e.z, 12, [0.4, 1, 0.5], { speed: 1.5, up: 3, life: 0.8 }); }
}
function killEnt(e, src) {
  if (e.summon) { e.dead = true; emit(e.x, e.y + 0.6, e.z, 26, MONSTERS[e.type].emis ? MONSTERS[e.type].emis.map(v => Math.min(1, v * 2 + 0.3)) : [0.7, 0.7, 1], { speed: 3, up: 3, life: 0.8, size: 0.2 }); return; }
  if (e.pet) { e.faint = 45; e.pet.faint = 45; e.hp = 0; UI.msg(`${e.name} fainted! It will recover in 45s (or rest at an inn).`, '#ff9a9a'); emit(e.x, e.y + 0.5, e.z, 20, [0.6, 0.6, 0.6]); return; }
  e.dead = true;
  emit(e.x, e.y + 0.6, e.z, 30, e.element ? EL[e.element].col : [0.8, 0.7, 0.6], { speed: 4, up: 4, life: 0.9, size: 0.22 });
  if (NET.isHost()) NET.queueKill(e);
  const farFromMe = src && src.kind === 'remote' && (G.scene !== 'world' || dist2(e.x, e.z, P.x, P.z) > 45 * 45);
  if (!farFromMe && (isAlly(src) || (src && src.kind === 'proj'))) {
    const xp = e.xp; gainXP(xp); if (typeof skillKillXp === 'function') skillKillXp(e); UI.float(e.x, e.y + 2.5, e.z, `+${xp} XP`, '#b48aff');
    for (const pd of P.pets) if (!pd.faint) petGainXP(pd, Math.round(xp * 0.7));
    P.kills++; achEvent('kill', { type: e.type, element: e.element, elite: e.elite, x: e.x, z: e.z, boss: e.boss && e.boss.id });
    if (e.elite && !e.boss) UI.msg(`${ELITE_RANKS[e.elite].icon} ${e.name} defeated!`, e.elite === 2 ? '#ff8a5a' : '#ffd34a');
    for (const q of P.quests) if (q.type === 'hunt' && q.target === e.type && q.prog < q.n) { q.prog++; if (q.prog === q.n) UI.msg(`Quest ready: ${q.title} — return to any Guild.`, '#7fd4ff'); }
    dropLoot(e);
  }
}
function rollDrops(e) {
  if (e.boss) return bossDrops(e);
  const out = [], M = MONSTERS[e.type];
  for (const d of M.drops) { if (Math.random() < d[1]) { const n = d[2] ? d[2] + Math.floor(Math.random() * ((d[3] || d[2]) - d[2] + 1)) : 1; out.push([d[0], n]); } }
  if (M.passive) return out;
  const D = DIFF();
  for (const o of out) if (ITEMS[o[0]] && Math.random() > D.mat) o[1] = 0;
  for (let i = out.length - 1; i >= 0; i--) if (out[i][1] === 0) out.splice(i, 1);
  const tier = clamp(Math.floor(e.lv / 6) + 1 + (Math.random() < 0.15 ? 1 : 0) + (e.elite || 0), 1, MAX_TIER - 1);
  // late-game materials
  const lm = (id, ch) => { if (Math.random() < ch * D.mat) out.push([id, 1]); };
  if (e.lv >= 25 && (e.type === 'golem' || e.elite)) lm('adamantite', e.elite ? 0.35 : 0.12);
  if (e.lv >= 30 && e.element === 'light' && (e.elite || e.type === 'wisp')) lm('celestial_shard', e.elite ? 0.3 : 0.08);
  if (e.lv >= 34 && e.element === 'dark' && e.elite) lm('abyssal_essence', 0.3);
  if (e.elite === 2) { lm('adamantite', 0.5); lm('gold_ingot', 0.5); lm('crystal', 1); if (e.lv >= 30) lm(['celestial_shard', 'abyssal_essence'][(Math.random() * 2) | 0], 0.3); }
  if (e.elite) { lm(['marble', 'gold_ingot', 'crystal_glass', 'enchanted_wood', 'obsidian', 'silk'][(Math.random() * 6) | 0], 0.45); lm('crystal', 0.6); }
  for (let k = e.elite === 2 ? 2 : 1; k--;) if (Math.random() < (e.elite === 2 ? 0.75 : e.elite ? 0.35 : 0.07)) {
    const ws = CLASS_WEAPONS[P.cls];
    if (Math.random() < 0.45) out.push([makeWeapon(Math.random() < 0.65 ? ws[(Math.random() * ws.length) | 0] : ['sword', 'bow', 'staff', 'whip'][(Math.random() * 4) | 0], tier)]);
    else out.push([makeArmor(['head', 'body', 'feet', 'acc', 'shield'][(Math.random() * (CLASS_SHIELD[P.cls] ? 5 : 4.3)) | 0], tier)]);
  }
  const bookChance = (0.035 + (e.evolved ? 0.05 : 0) + (e.elite ? 0.08 * e.elite : 0)) * D.book;
  if (Math.random() < bookChance) out.push([randomBook(e)]);
  if (EVOLUTIONS[e.type] && Math.random() < (e.elite ? 0.06 * e.elite : 0.015) * D.book) out.push([makeBook('evo', e.type)]);
  return out;
}
function randomBook(e) {
  const r = Math.random();
  if (r < 0.3 || (P.cls === 'beastmaster' && r < 0.55)) {
    const pool = Object.keys(SKILLS).filter(k => SKILLS[k].cls === 'beast' && !SKILLS[k].dungeon && (SKILLS[k].element === e.element || Math.random() < 0.3));
    return makeBook('beast', pool[(Math.random() * pool.length) | 0] || 'rock_throw');
  }
  // class books: favour own class; mage books favour monster element school
  const own = Math.random() < 0.65 ? P.cls : Object.keys(CLASSES)[(Math.random() * Object.keys(CLASSES).length) | 0];
  let pool = Object.keys(SKILLS).filter(k => SKILLS[k].cls === own && !SKILLS[k].dungeon && !SKILLS[k].jester && !SKILLS[k].ult);
  if (own === 'mage' && Math.random() < 0.6) { const el = pool.filter(k => SKILLS[k].school === e.element); if (el.length) pool = el; }
  return makeBook('skill', pool[(Math.random() * pool.length) | 0]);
}
function dropLoot(e) {
  const items = rollDrops(e), gold = MONSTERS[e.type].passive ? 0 : Math.round((e.lv * 2 + Math.random() * e.lv * 3 + 2) * DIFF().gold * (e.elite ? ELITE_RANKS[e.elite].gold : 1));
  if (!items.length && !gold) return;
  G.loots.push({ x: e.x, z: e.z, y: groundY(e.x, e.z), items, gold, t: 0, life: 180 });
}
function pickupLoot(l) {
  if (l.gold) { P.gold += l.gold; UI.float(P.x, P.y + 2.4, P.z, `+${l.gold}g`, '#ffd34a'); l.gold = 0; }
  for (let i = l.items.length - 1; i >= 0; i--) {
    const [it, n] = l.items[i];
    const left = addItem(P, it, n || 1);
    if (left === 0) { l.items.splice(i, 1); UI.msg(`Picked up ${itemName(it)}${n > 1 ? ' ×' + n : ''}`, typeof it === 'object' ? '#7fd4ff' : '#dddddd'); if (typeof it === 'object' && it.cat === 'book') UI.toast(`📖 ${it.name}`, '#7fd4ff'); }
    else { if (left < n) l.items[i][1] = left; if (!l.full) UI.msg('Your bag is full! Sell items or buy a storage ring.', '#ff9a9a'); l.full = true; }
  }
  return l.items.length === 0;
}

// ---------------- projectiles & AoE ----------------
function fireProj(owner, x, y, z, ang, o) {
  G.projs.push({
    owner, x, y, z, vx: Math.sin(ang) * o.speed, vz: Math.cos(ang) * o.speed, ang, dmg: o.dmg, element: o.element || 'none', pierce: !!o.pierce,
    life: o.life || (o.range || 20) / o.speed, size: o.size || 0.45, eff: o.eff, explode: o.explode, hit: new Set(), tick: o.tick, tickT: {},
    col: o.col || (o.element && o.element !== 'none' ? EL[o.element].col : [1, 1, 1]), arrow: !!o.arrow, team: isAlly(owner) ? 'ally' : 'enemy', execute: o.execute, src: o.src,
  });
}
function targetsNear(x, z, r, team) {
  const out = [];
  if (team === 'enemy') { if (dist2(P.x, P.z, x, z) < (r + 0.5) ** 2) out.push(P); for (const e of G.ents) if (e.team === 'ally' && !e.faint && dist2(e.x, e.z, x, z) < (r + e.r) ** 2) out.push(e); if (NET.isHost()) for (const a of NET.agents()) if (dist2(a.x, a.z, x, z) < (r + 0.5) ** 2) out.push(a); }
  else for (const e of G.ents) if (!e.dead && (e.team === 'enemy' || e.team === 'neutral') && dist2(e.x, e.z, x, z) < (r + e.r) ** 2) out.push(e);
  return out;
}
function updateProjs(dt) {
  for (let i = G.projs.length - 1; i >= 0; i--) {
    const p = G.projs[i];
    p.x += p.vx * dt; p.z += p.vz * dt; p.life -= dt;
    if (!p.arrow) sprites.sprite(p.x, p.y, p.z, p.size, [...p.col, 0.9]);
    if (Math.random() < 0.7) emit(p.x, p.y, p.z, 1, p.col, { speed: 0.4, up: 0.2, life: 0.35, size: p.size * 0.5, grav: 0 });
    let done = p.life <= 0;
    const hits = targetsNear(p.x, p.z, p.size, p.team);
    for (const t of hits) {
      if (p.tick) { const k = t === P ? 'P' : G.ents.indexOf(t); if ((p.tickT[k] || 0) > R.time) continue; p.tickT[k] = R.time + p.tick; }
      else if (p.hit.has(t)) continue;
      p.hit.add(t);
      applyHit(p.owner, t, p.dmg, { element: p.element, eff: p.eff, knock: p.eff?.knock, dir: p.ang, execute: p.execute });
      if (p.src && p.owner === P) skillHit(p.src);
      if (p.explode) { explodeAt(p, t); done = true; break; }
      if (!p.pierce && !p.tick) { done = true; break; }
    }
    if (done) { if (p.explode && p.life <= 0) explodeAt(p, null); G.projs.splice(i, 1); }
  }
}
function explodeAt(p, direct) {
  emit(p.x, p.y, p.z, 40, p.col, { speed: p.explode * 3, up: 3, life: 0.6, size: 0.3 });
  G.fx.push({ x: p.x, z: p.z, r: p.explode, t: 0.35, max: 0.35, col: p.col });
  for (const t of targetsNear(p.x, p.z, p.explode, p.team)) if (t !== direct) applyHit(p.owner, t, p.dmg * 0.7, { element: p.element, eff: p.eff });
}
function groundAoE(owner, x, z, sk, atk, element) {
  const hits = sk.hits || 1, delay = sk.delay || 0.15;
  G.fx.push({ x, z, r: sk.r, t: delay + hits * 0.25, max: delay + hits * 0.25, col: element !== 'none' ? EL[element].col : [1, 0.9, 0.6], ring: true });
  for (let h = 0; h < hits; h++) {
    G.pending.push({
      t: delay + h * 0.25, fn: () => {
        const y = groundY(x, z), col = element !== 'none' ? EL[element].col : [1, 0.9, 0.7];
        emit(x, y + 0.2, z, Math.round(18 * sk.r), col, { spread: sk.r * 1.5, speed: 1.5, up: sk.id === 'meteor' ? 8 : 5, life: 0.7, size: 0.3 });
        if (sk.id === 'arrow_rain') for (let k = 0; k < 6; k++) emit(x + (Math.random() - 0.5) * sk.r * 2, y + 6, z + (Math.random() - 0.5) * sk.r * 2, 1, [0.9, 0.85, 0.7], { vy: -25, up: 0, grav: 0, life: 0.25, size: 0.12 });
        let n = 0; for (const t of targetsNear(x, z, sk.r, isAlly(owner) ? 'ally' : 'enemy')) { applyHit(owner, t, atk * sk.pow, { element, eff: sk.eff, execute: sk.execute }); n++; }
        if (owner === P && n) skillHit(sk.id);
        if (sk.id === 'meteor' || sk.id === 'judgment') UI.shake(0.4);
      },
    });
  }
}

// ---------------- skills ----------------
function skillHit(id) { if (SKILLS[id] && SKILLS[id].chainOf) id = SKILLS[id].chainOf; if (!P.skills[id]) return; const s = P.skills[id]; s.hitXp = (s.hitXp || 0) + 1; if (s.hitXp <= 8) addSkillXp(id, 1); }
function addSkillXp(id, amt) {
  const s = P.skills[id]; if (!s || s.lv >= SKILL_MAX_LV) return;
  // catch-up: skills far below your character level learn much faster
  s.xp += amt * (1 + Math.max(0, P.lv / 10 - s.lv) * 0.6);
  while (s.lv < SKILL_MAX_LV && s.xp >= skillXpNeed(s.lv)) { s.xp -= skillXpNeed(s.lv); s.lv++; UI.toast(`${SKILLS[id].icon} ${SKILLS[id].name} → Lv ${s.lv}`, '#b48aff'); UI.msg(`${SKILLS[id].name} reached Lv ${s.lv}${s.lv === 5 || s.lv === 10 ? ' — milestone unlocked!' : ''}`, '#b48aff'); }
}
function addBuff(list, id, v, dur) { const ex = list.find(b => b.id === id); if (ex) { ex.t = dur; ex.v = v; } else list.push({ id, v, t: dur, max: dur }); }
function castSkill(caster, id, lv, aim) {
  const sk = skillAt(id, lv), isP = caster === P;
  const atk = isP ? pStats().atk * (typeof spellMult === 'function' ? spellMult(id) : 1) : caster.atk * (1 + buffSum(caster, 'str'));
  const element = sk.element || 'none';
  const dir = aim.ang, cx = caster.x, cz = caster.z, cy = (caster.y || 0) + 1.1;
  const col = element !== 'none' ? EL[element].col : [1, 0.95, 0.8];
  if (isP) { P.attackT = 1; if (P.skills[id]) { P.skills[id].hitXp = 0; addSkillXp(id, 5); } }
  else caster.attackT = 1;
  if (sk.ult) ultFx(caster, sk, aim);
  switch (sk.kind) {
    case 'wildhunt': { if (!caster.visual) castWildHunt(caster, sk); break; }
    case 'melee': {
      const hits = sk.hits || 1;
      for (let h = 0; h < hits; h++) G.pending.push({
        t: h * 0.14, fn: () => {
          slashFx(caster.x, caster.y, caster.z, dir, sk.r, col);
          for (const t of targetsNear(caster.x, caster.z, sk.r, isAlly(caster) ? 'ally' : 'enemy')) {
            const a = Math.atan2(t.x - caster.x, t.z - caster.z);
            if (Math.abs(angDiff(dir, a)) <= (sk.arc || 1.2) / 2 + 0.25) { applyHit(caster, t, atk * sk.pow, { element, eff: sk.eff, knock: sk.eff?.knock, dir, execute: sk.execute }); if (isP) skillHit(id); }
          }
        },
      });
      break;
    }
    case 'proj': {
      const n = sk.n || 1, sp = sk.spread || 0;
      for (let k = 0; k < n; k++) {
        const a = n === 1 ? dir : sp >= 6 ? dir + k / n * Math.PI * 2 : dir - sp / 2 + sp * k / (n - 1);
        fireProj(caster, cx + Math.sin(a) * 0.6, cy, cz + Math.cos(a) * 0.6, a, { speed: sk.speed, dmg: atk * sk.pow, element, pierce: sk.pierce, eff: sk.eff, explode: sk.explode, tick: sk.tick, life: sk.life, size: sk.size || (isP && P.cls === 'archer' && element === 'none' ? 0.3 : 0.4), arrow: isP && P.cls === 'archer', range: 22, src: isP ? id : null });
      }
      break;
    }
    case 'ground': {
      let tx = aim.x, tz = aim.z; const d = Math.hypot(tx - cx, tz - cz), rng = sk.range || 14;
      if (d > rng) { tx = cx + (tx - cx) / d * rng; tz = cz + (tz - cz) / d * rng; }
      groundAoE(caster, tx, tz, sk, atk, element);
      break;
    }
    case 'nova': {
      const hits = sk.hits || 1;
      for (let h = 0; h < hits; h++) G.pending.push({
        t: h * 0.22, fn: () => {
          G.fx.push({ x: caster.x, z: caster.z, r: sk.r, t: 0.3, max: 0.3, col });
          emit(caster.x, caster.y + 0.5, caster.z, 30, col, { speed: sk.r * 2.5, up: 1.5, life: 0.5, grav: 0 });
          for (const t of targetsNear(caster.x, caster.z, sk.r, isAlly(caster) ? 'ally' : 'enemy')) { applyHit(caster, t, atk * sk.pow, { element, eff: sk.eff, knock: sk.eff?.knock, dir: Math.atan2(t.x - caster.x, t.z - caster.z) }); if (isP) skillHit(id); }
        },
      });
      break;
    }
    case 'buff': {
      if (caster.visual) { emit(caster.x, caster.y + 1, caster.z, 20, col, { speed: 2, up: 3 }); break; }
      const targets = sk.party ? [P, ...G.ents.filter(e => e.pet && !e.faint)] : [caster];
      for (const t of targets) { addBuff(t.buffs, id, sk.buff, sk.dur); emit(t.x, t.y + 1, t.z, 20, col, { speed: 2, up: 3 }); }
      if (isP) UI.msg(`${sk.name}!`, '#ffd34a');
      break;
    }
    case 'petbuff': {
      if (caster.visual) { emit(caster.x, caster.y + 1, caster.z, 20, [1, 0.6, 0.3], { speed: 2, up: 3 }); break; }
      for (const e of G.ents) if (e.pet && !e.faint) { addBuff(e.buffs, id, sk.buff, sk.dur); emit(e.x, e.y + 1, e.z, 20, [1, 0.6, 0.3], { speed: 2, up: 3 }); }
      if (!P.pets.length && isP) UI.msg('You have no beasts to empower.', '#aaaaaa');
      break;
    }
    case 'heal': {
      if (caster.visual) { emit(caster.x, caster.y + 0.5, caster.z, 24, [0.4, 1, 0.5], { speed: 1.5, up: 3, life: 0.8 }); break; }
      const base = (isP ? (P.cls === 'mage' || P.cls === 'chronomancer' ? pStats().int * 3 + 20 : pStats().maxHp * 0.12 + 10) : caster.atk * 2 + 10) * sk.pow;
      if (sk.pets) { for (const e of G.ents) if (e.pet && !e.faint) healEnt(e, base * 2); healEnt(P, base * 0.4); }
      else { healEnt(P, base); for (const e of G.ents) if (e.pet && !e.faint && dist2(e.x, e.z, caster.x, caster.z) < 100) healEnt(e, base * 0.7); }
      break;
    }
    case 'dash': {
      const dur = 0.22, d = sk.dist;
      const st = { vx: Math.sin(dir) * d / dur, vz: Math.cos(dir) * d / dur, t: dur, hit: new Set(), sk, atk, element };
      if (isP) { P.dash = st; P.invuln = Math.max(P.invuln, sk.invuln || dur); P.rot = dir; } else caster.dash = st;
      break;
    }
  }
}
function buffSum(e, k) { let s = 0; for (const b of e.buffs || []) s += b.v[k] || 0; return s; }
function slashFx(x, y, z, dir, r, col) {
  for (let i = 0; i < 9; i++) { const a = dir - 0.8 + i / 8 * 1.6; emit(x + Math.sin(a) * r * 0.8, y + 1, z + Math.cos(a) * r * 0.8, 1, col, { speed: 0.5, up: 0.3, life: 0.25, size: 0.25, grav: 0 }); }
}

// player basic attack
function playerAttack() {
  if (P.atkCd > 0 || G.scene !== 'world') return;
  const st = pStats(), C = Object.assign({}, CLASSES[P.cls], WEAPON_ATTACK[P.eq.weapon && P.eq.weapon.wtype] || {});
  P.atkCd = C.cd * (1 - st.aspd); P.attackT = 1;
  tpsFaceAim();
  const dir = P.rot;
  NET.reportFx('atk', '', dir, G.aim[0], G.aim[2], 1);
  if (C.attack === 'melee' || C.attack === 'whip') {
    slashFx(P.x, P.y, P.z, dir, C.range, C.attack === 'whip' ? [0.9, 0.7, 0.4] : [1, 1, 1]);
    for (const t of targetsNear(P.x, P.z, C.range, 'ally')) { const a = Math.atan2(t.x - P.x, t.z - P.z); if (Math.abs(angDiff(dir, a)) < 1.0) applyHit(P, t, st.atk, { knock: 1.5, dir }); }
  } else if (C.attack === 'arrow') fireProj(P, P.x + Math.sin(dir) * 0.6, P.y + 1.2, P.z + Math.cos(dir) * 0.6, dir, { speed: 30, dmg: st.atk, size: 0.3, arrow: true, range: C.range });
  else fireProj(P, P.x + Math.sin(dir) * 0.6, P.y + 1.3, P.z + Math.cos(dir) * 0.6, dir, { speed: 24, dmg: st.atk * 1.15, size: 0.42, col: [0.7, 0.6, 1], range: C.range, mbolt: true });
}
function useSlot(i) {
  const id = P.slots[i]; if (!id || G.scene !== 'world') return;
  const s = P.skills[id], sk = skillAt(id, s.lv);
  if ((P.cds[id] || 0) > 0) return;
  if (P.mp < sk.mp) { UI.msg('Not enough MP!', '#6ab0ff'); return; }
  P.mp -= sk.mp; P.cds[id] = sk.cd;
  tpsFaceAim();
  NET.reportFx('sk', id, P.rot, G.aim[0], G.aim[2], s.lv);
  castSkill(P, id, s.lv, { ang: P.rot, x: G.aim[0], z: G.aim[2] });
}

// ---------------- contracts (beastmaster) ----------------
function tryContract() {
  if (P.cls !== 'beastmaster') { UI.msg('Only a Beastmaster can form contracts.', '#aaaaaa'); return; }
  if (G.contract) return;
  if (P.pets.length >= 3) { UI.msg('You already have 3 beasts. Release one in the Beasts menu (B).', '#ff9a9a'); return; }
  let best = null, bd = 64;
  for (const e of G.ents) { if (e.dead || e.team !== 'enemy') continue; const d = dist2(e.x, e.z, P.x, P.z); if (d < bd) { bd = d; best = e; } }
  if (!best) { UI.msg('No monster close enough to contract (get within 8m).', '#aaaaaa'); return; }
  if (MONSTERS[best.type].dungeon && !best.boss) { UI.msg('Dungeon creatures are bound to the dark — they can\'t be contracted.', '#ff9a9a'); return; }
  if (MONSTERS[best.type].humanoid || best.boss) { UI.msg(best.boss ? 'A world boss can\'t be contracted!' : 'People can\'t be contracted — only beasts.', '#ff9a9a'); return; }
  const frac = best.hp / best.maxHp, stunned = (best.status.stun || 0) > 0;
  if (frac > 0.4 && !(stunned && frac < 0.6)) { UI.msg(`${best.name} is too strong — weaken it below 40% HP first.`, '#ff9a9a'); return; }
  G.contract = { e: best, t: 1.4, max: 1.4 };
  UI.msg(`Forming a contract with ${best.name}...`, '#ffd34a');
}
function finishContract() {
  const c = G.contract; G.contract = null; const e = c.e;
  if (e.dead) return;
  const frac = e.hp / e.maxHp;
  const chance = clamp(0.45 + (0.4 - frac) * 1.2 + (P.lv - e.lv) * 0.05 + ((e.status.stun || 0) > 0 ? 0.15 : 0), 0.12, 0.95);
  if (Math.random() < chance) {
    const pd = { uid: P.petUid++, type: e.type, element: e.element, name: e.name, lv: e.lv, xp: 0, evolved: e.evolved || 0, skills: [], hp: e.maxHp * 0.5 };
    const innate = Object.keys(SKILLS).filter(k => SKILLS[k].cls === 'beast' && !SKILLS[k].dungeon && SKILLS[k].element === e.element);
    pd.skills.push(innate[(Math.random() * innate.length) | 0]);
    P.pets.push(pd); e.dead = true; e.silent = true; achEvent('contract');
    emit(e.x, e.y + 1, e.z, 50, [1, 0.85, 0.4], { speed: 3, up: 5, life: 1.2 });
    spawnPet(pd).x = e.x;
    UI.toast(`🤝 Contract formed: ${pd.name}!`, '#ffd34a');
    UI.msg(`${pd.name} joined you and knows ${SKILLS[pd.skills[0]].name}.`, '#8fe38f');
  } else {
    UI.msg(`The contract failed! ${e.name} resists. (${Math.round(chance * 100)}% chance)`, '#ff9a9a');
    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.1); e.target = P;
  }
}
function evolvePet(pd) {
  const cur = evoStage(pd.evolved), nx = cur + 1, E = evoStep(pd.type, nx);
  if (!E || evoStage(P.evoKnown[pd.type]) < nx || pd.lv < E.lv || !hasMats(E.mats)) return false;
  takeMats(E.mats); pd.evolved = nx;
  const oldName = pd.name; if (pd.name === monName(pd.type, pd.element, cur)) pd.name = monName(pd.type, pd.element, nx);
  refreshPets();
  const e = petEnt(pd); if (e) { e.hp = e.maxHp; emit(e.x, e.y + 1, e.z, 80, EL[pd.element].col, { speed: 5, up: 6, life: 1.5, size: 0.3 }); }
  UI.toast(`✨ ${oldName} evolved into ${pd.name}! (stage ${nx}/${evoMax(pd.type)})`, '#ffd34a'); achEvent('evolve'); if (nx >= 3) ultBanner('ASCENSION', pd.name);
  return true;
}

// ---------------- AI ----------------
function moveEnt(e, tx, tz, spd, dt) {
  const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
  if (d < 0.05) { e.walk = lerp(e.walk, 0, dt * 8); return d; }
  const step = Math.min(d, spd * dt);
  let nx = e.x + dx / d * step, nz = e.z + dz / d * step;
  if (G.scene === 'world') {
    // monsters won't wade into deep water or enter towns (unless allies)
    const gy = groundY(nx, nz);
    if (gy < -0.6 && !MONSTERS[e.type].fly) { e.wanderT = 0; return d; }
    if (e.team !== 'ally' && nearCity(nx, nz, CITY_R + 2)) { e.target = null; e.wanderT = 0; return d; }
    [nx, nz] = resolveCollision(nx, nz, e.r);
  } else[nx, nz] = sceneCollide(nx, nz, e.r);
  e.x = nx; e.z = nz;
  e.rot += angDiff(e.rot, Math.atan2(dx, dz)) * Math.min(1, dt * 10);
  e.walk = lerp(e.walk, 1, dt * 8);
  return d;
}
function tickStatus(e, dt) {
  const s = e.status || (e.status = {});
  for (const k of ['stun', 'slow', 'weaken']) if (s[k] > 0) s[k] -= dt;
  if (s.burn > 0) { s.burn -= dt; s.burnTick = (s.burnTick || 0) - dt; if (s.burnTick <= 0) { s.burnTick = 0.5; applyHit(s.burnSrc, e, s.burnDps * 0.5, {}); emit(e.x, (e.y || 0) + 1, e.z, 4, EL.fire.col, { up: 2, life: 0.5 }); } }
  if (s.poison > 0) { s.poison -= dt; s.poisonTick = (s.poisonTick || 0) - dt; if (s.poisonTick <= 0) { s.poisonTick = 0.5; applyHit(s.poisonSrc, e, s.poisonDps * 0.5, {}); emit(e.x, (e.y || 0) + 1, e.z, 3, [0.5, 1, 0.3], { up: 1.5, life: 0.5 }); } }
  if (e.buffs) for (let i = e.buffs.length - 1; i >= 0; i--) { e.buffs[i].t -= dt; if (e.buffs[i].t <= 0) e.buffs.splice(i, 1); }
}
function nearestHostile(e, maxD, filter) {
  let best = null, bd = maxD * maxD;
  const consider = (t) => { if (!hostileTo(e, t)) return; if (filter && !filter(t)) return; const d = dist2(t.x, t.z, e.x, e.z); if (d < bd) { bd = d; best = t; } };
  if (!isAlly(e)) { if (!P.hid) consider(P); if (NET.isHost()) for (const a of NET.agents()) if (!a.hid) consider(a); }
  for (const t of G.ents) consider(t);
  return best;
}
function updateMonster(e, dt) {
  tickStatus(e, dt); if (e.dead) return;
  const M = MONSTERS[e.type];
  if (e.elite) eliteTick(e, dt);
  e.atkCd -= dt; e.skillCd -= dt; e.attackT = Math.max(0, e.attackT - dt * 3); e.flash = Math.max(0, e.flash - dt);
  if (e.kx) { e.x += e.kx * dt * 4; e.z += e.kz * dt * 4; e.kx *= 0.8; e.kz *= 0.8; if (Math.abs(e.kx) < 0.05) e.kx = e.kz = 0;[e.x, e.z] = resolveCollision(e.x, e.z, e.r); }
  if (e.status.stun > 0) { e.walk = 0; return; }
  const spd = e.spd * (e.status.slow > 0 ? 0.5 : 1);
  if (M.passive) {
    if (e.fleeT > 0) { e.fleeT -= dt; const f = e.fleeFrom || P; const a = Math.atan2(e.x - f.x, e.z - f.z); moveEnt(e, e.x + Math.sin(a) * 5, e.z + Math.cos(a) * 5, spd, dt); }
    else wander(e, dt, spd * 0.35);
    return;
  }
  // targeting
  const aggro = M.aggro * (isNight(G.time) ? 1.3 : 1);
  if (e.target && (e.target.dead || e.target.faint || (e.target === P && G.scene !== 'world') || (e.target.hid && !e.boss) || dist2(e.target.x, e.target.z, e.homeX, e.homeZ) > 45 * 45)) e.target = null;
  if (!e.target) e.target = nearestHostile(e, aggro);
  if (!e.target) { wander(e, dt, spd * 0.4); return; }
  const t = e.target, d = Math.sqrt(dist2(t.x, t.z, e.x, e.z));
  if (e.boss) bossTick(e, dt);
  // elemental special
  if (e.skillCd <= 0 && (e.lv >= 4 || M.ranged) && d < 12 && d > 2.5 && !M.passive && !M.noElement) {
    e.skillCd = 4 + Math.random() * 3; e.attackT = 1;
    const a = Math.atan2(t.x - e.x, t.z - e.z);
    if (NET.isHost()) NET.queueMonShot(e, a);
    fireProj(e, e.x, e.y + 1 + (M.fly ? 0.5 : 0), e.z, a, { speed: 14, dmg: e.atk * 1.2, element: e.element, size: 0.4, range: 14, eff: e.element === 'water' ? { slow: 1.5 } : e.element === 'fire' ? { burn: 2 } : null });
  }
  if (M.charge && e.charge <= 0 && d > 5 && d < 10 && e.atkCd <= 0) { e.charge = 0.9; e.atkCd = 2.5; }
  if (e.charge > 0) {
    e.charge -= dt; moveEnt(e, t.x, t.z, spd * 2.6, dt);
    if (d < e.r + 1) { applyHit(e, t, e.atk * 1.5, { knock: 6, dir: e.rot }); e.charge = 0; }
    return;
  }
  const range = (M.range || 1.6) + (t.r || 0.4);
  if (M.ranged) { if (d > range * 0.8) moveEnt(e, t.x, t.z, spd, dt); else if (d < 5) { const a = Math.atan2(e.x - t.x, e.z - t.z); moveEnt(e, e.x + Math.sin(a) * 3, e.z + Math.cos(a) * 3, spd * 0.7, dt); } else e.walk = lerp(e.walk, 0, dt * 6); }
  else if (d > range) moveEnt(e, t.x, t.z, spd, dt);
  else { e.walk = lerp(e.walk, 0, dt * 6); e.rot += angDiff(e.rot, Math.atan2(t.x - e.x, t.z - e.z)) * Math.min(1, dt * 10); }
  if (e.atkCd <= 0 && d <= range + 0.2) {
    e.atkCd = M.cd * (e.cdMul || 1); e.attackT = 1;
    if (M.ranged) { const a = Math.atan2(t.x - e.x, t.z - e.z); if (NET.isHost()) NET.queueMonShot(e, a); fireProj(e, e.x, e.y + 1.4, e.z, a, M.arrow ? { speed: 24, dmg: e.atk, size: 0.3, arrow: true, range: 16 } : { speed: 12, dmg: e.atk, element: e.element, size: 0.35, range: 14 }); }
    else G.pending.push({ t: 0.15, fn: () => { if (!e.dead && !(e.status.stun > 0) && Math.sqrt(dist2(t.x, t.z, e.x, e.z)) <= range + 0.6) applyHit(e, t, e.atk, { element: 'none' }); } });
  }
}
function wander(e, dt, spd) {
  e.wanderT -= dt;
  if (e.wanderT <= 0) { e.wanderT = 2 + Math.random() * 4; const a = Math.random() * 6.28, r = Math.random() * 8; e.wx = e.homeX + Math.cos(a) * r; e.wz = e.homeZ + Math.sin(a) * r; if (Math.random() < 0.4) { e.wx = e.x; e.wz = e.z; } }
  moveEnt(e, e.wx, e.wz, spd, dt);
}
function updatePet(e, dt, idx) {
  if (e.faint > 0) { e.faint -= dt; e.pet.faint = e.faint; if (e.faint <= 0) { e.faint = 0; e.pet.faint = 0; e.hp = e.maxHp * 0.3; e.x = P.x - 1; e.z = P.z - 1; UI.msg(`${e.name} recovered.`, '#8fe38f'); } return; }
  tickStatus(e, dt);
  e.atkCd -= dt; e.attackT = Math.max(0, e.attackT - dt * 3); e.flash = Math.max(0, e.flash - dt);
  if (e.kx) { e.x += e.kx * dt * 4; e.z += e.kz * dt * 4; e.kx *= 0.8; e.kz *= 0.8; if (Math.abs(e.kx) < 0.05) e.kx = e.kz = 0; }
  if (e.dash) { e.dash.t -= dt; e.x += e.dash.vx * dt; e.z += e.dash.vz * dt; if (e.dash.t <= 0) e.dash = null; }
  const M = MONSTERS[e.type], spd = e.spd * (1 + buffSum(e, 'spd')) * (e.status.slow > 0 ? 0.5 : 1);
  const pd2 = dist2(e.x, e.z, P.x, P.z);
  if (pd2 > 35 * 35) { e.x = P.x - 1.5; e.z = P.z - 1.5; e.target = null; }
  if (e.status.stun > 0) return;
  // pick target
  if (G.scene === 'world') {
    if (e.target && (e.target.dead || dist2(e.target.x, e.target.z, P.x, P.z) > 22 * 22)) e.target = null;
    const lt = G.lastTarget && !G.lastTarget.dead && dist2(G.lastTarget.x, G.lastTarget.z, P.x, P.z) < 20 * 20 ? G.lastTarget : null;
    if (lt && (!e.target || e.target.team === 'neutral')) e.target = lt;
    if (!e.target) e.target = nearestHostile(e, 11, t => t.team === 'enemy' && (t.target === P || t.target?.team === 'ally' || dist2(t.x, t.z, P.x, P.z) < 64));
  } else e.target = null;
  const fast = buffSum(e, 'skillcd');
  // skills
  for (const sid of e.pet.skills) {
    e.skillCds[sid] = (e.skillCds[sid] || 0) - dt * (1 + fast);
    if (e.skillCds[sid] > 0) continue;
    const sk = SKILLS[sid];
    if (sk.kind === 'heal') { const hurt = P.hp / pStats().maxHp < 0.6 || G.ents.some(x => x.pet && !x.faint && x.hp / x.maxHp < 0.6); if (!hurt || G.scene !== 'world') continue; }
    else if (sk.kind === 'buff') { if (!e.target) continue; }
    else { if (!e.target) continue; const d = Math.sqrt(dist2(e.target.x, e.target.z, e.x, e.z)); if ((sk.kind === 'melee' && d > sk.r + 0.5) || (sk.kind === 'nova' && d > sk.r) || (sk.kind === 'proj' && d > 14)) continue; }
    e.skillCds[sid] = sk.cd;
    const a = e.target ? Math.atan2(e.target.x - e.x, e.target.z - e.z) : e.rot;
    castSkill(e, sid, 1 + Math.floor(e.lv / 5), { ang: a, x: e.target?.x ?? e.x, z: e.target?.z ?? e.z });
    UI.float(e.x, e.y + 2.2, e.z, sk.name, '#9fe0ff');
    break;
  }
  petUltTick(e, dt);
  if (e.target) {
    const t = e.target, d = Math.sqrt(dist2(t.x, t.z, e.x, e.z)), range = (M.ranged ? M.petRange || 9 : (M.range || 1.6)) + t.r;
    if (d > range) moveEnt(e, t.x, t.z, spd, dt); else { e.walk = lerp(e.walk, 0, dt * 6); e.rot += angDiff(e.rot, Math.atan2(t.x - e.x, t.z - e.z)) * Math.min(1, dt * 10); }
    if (e.atkCd <= 0 && d <= range + 0.3) {
      e.atkCd = (M.cd || 1.2) * (1 - Math.min(0.5, buffSum(e, 'aspd'))); e.attackT = 1;
      const atk = e.atk * (1 + buffSum(e, 'str'));
      if (M.ranged) fireProj(e, e.x, e.y + 1.4, e.z, Math.atan2(t.x - e.x, t.z - e.z), { speed: 16, dmg: atk, element: e.element, size: 0.35, range: 14 });
      else applyHit(e, t, atk, { element: e.element });
    }
  } else {
    // follow formation behind player
    const a = P.rot + Math.PI + (idx - 1) * 0.8, fx = P.x + Math.sin(a) * 2.5, fz = P.z + Math.cos(a) * 2.5;
    const d = Math.sqrt(dist2(fx, fz, e.x, e.z));
    if (d > 0.8) moveEnt(e, fx, fz, spd * (d > 6 ? 1.6 : 1), dt); else { e.walk = lerp(e.walk, 0, dt * 6); e.rot += angDiff(e.rot, P.rot) * dt * 3; }
    if (G.scene === 'world' && P.combatT <= 0) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.02 * dt);
  }
}

// ---------------- spawning ----------------
const SPAWN_TABLE = {
  forest: [['slime', 4], ['wolf', 3], ['boar', 2], ['bear', 1], ['deer', 1.5], ['rabbit', 2]],
  plains: [['slime', 3], ['boar', 3], ['wolf', 2], ['rabbit', 2.5], ['deer', 1.5]],
  desert: [['slime', 3], ['golem', 2], ['boar', 1], ['wisp', 1]],
  snow: [['wolf', 4], ['bear', 2], ['slime', 2], ['wisp', 1], ['rabbit', 1]],
  mountain: [['golem', 3], ['bear', 2], ['wolf', 2], ['slime', 1]],
  swamp: [['slime', 4], ['wisp', 2], ['boar', 2], ['bear', 1]],
};
const ELEM_TABLE = { forest: ['earth', 'wind', 'earth', 'light', 'water'], plains: ['wind', 'earth', 'light', 'fire'], desert: ['fire', 'fire', 'earth', 'light'], snow: ['water', 'water', 'wind', 'light'], mountain: ['earth', 'earth', 'fire', 'wind'], swamp: ['water', 'dark', 'dark', 'earth'] };
function pickWeighted(t) { let s = 0; for (const [, w] of t) s += w; let r = Math.random() * s; for (const [k, w] of t) { r -= w; if (r <= 0) return k; } return t[0][0]; }
function playersInWorld() { const ps = G.scene === 'world' ? [P] : []; if (NET.isHost()) for (const a of NET.agents()) ps.push(a); return ps; }
function updateSpawns(dt) {
  if (NET.isGuest()) return;
  G.spawnTimer -= dt; if (G.spawnTimer > 0) return;
  const players = playersInWorld(); if (!players.length) return;
  G.spawnTimer = 1.2 / players.length;
  const live = G.ents.filter(e => !e.pet && !e.dead && !e.dun && !inDun(e.x));
  for (const e of live) if (!e.camp && !e.boss && players.every(p => dist2(e.x, e.z, p.x, p.z) > 95 * 95)) e.dead = e.silent = true;
  const hostile = live.filter(e => e.team === 'enemy').length, passive = live.filter(e => e.team === 'neutral').length;
  const night = isNight(G.time), wantH = (night ? 18 : 13) * Math.min(2.2, 1 + (players.length - 1) * 0.6);
  if (hostile >= wantH && passive >= 5 * players.length) return;
  const C0 = players[(Math.random() * players.length) | 0];
  const a = Math.random() * 6.28, r = 38 + Math.random() * 30;
  const x = C0.x + Math.cos(a) * r, z = C0.z + Math.sin(a) * r;
  if (players.some(p => dist2(p.x, p.z, x, z) < 34 * 34)) return;
  if (Math.abs(x) > WORLD_HALF - 20 || Math.abs(z) > WORLD_HALF - 20 || nearCity(x, z, CITY_R + 14) || x * x + z * z < 400) return;
  const gy = terrainHeight(x, z); if (gy < 0.3) return;
  const b = biomeAt(x, z);
  let type = pickWeighted((typeof envSpawnTable === 'function' && envSpawnTable(x, z, b)) || SPAWN_TABLE[b]);
  if (night && Math.random() < 0.3) type = 'wisp';
  const passiveT = MONSTERS[type].passive;
  if (passiveT && passive >= 5 * players.length) return; if (!passiveT && hostile >= wantH) return;
  const distO = Math.sqrt(x * x + z * z);
  const baseLv = Math.max(1, Math.round(1 + distO / (14 * WORLD_K) + (night ? 1 : 0) + (distO > 85 ? DIFF().lvl : 0)));
  let el = ELEM_TABLE[b][(Math.random() * ELEM_TABLE[b].length) | 0];
  if (night && Math.random() < 0.4) el = 'dark';
  if (type === 'wisp' && !night && el === 'dark') el = 'light';
  const M = MONSTERS[type], n = M.pack[0] + Math.floor(Math.random() * (M.pack[1] - M.pack[0] + 1));
  for (let i = 0; i < n; i++) {
    const lv = clamp(Math.max(baseLv + Math.floor(Math.random() * 3) - 1, scaledLevel(x, z)), 1, 99);
    const sx = x + (Math.random() - 0.5) * 5, sz = z + (Math.random() - 0.5) * 5;
    const stage = EVOLUTIONS[type] && lv >= 25 && Math.random() < 0.1 ? Math.min(evoMax(type), lv >= 50 && Math.random() < 0.4 ? 3 : lv >= 38 ? 2 : 1) : 0;
    spawnMonster(type, sx, sz, distO < 60 && P.lv < 5 && type !== 'slime' && type !== 'rabbit' ? Math.min(lv, 2) : lv, el, 'enemy', { stage });
  }
}

// ---------------- quests ----------------
function genQuests(city) {
  const rnd = mulberry(G.day * 1000 + city.x * 7 + city.z), tier = CITIES.indexOf(city) + 1;
  const b = city.biome, out = [];
  const monTypes = SPAWN_TABLE[b].filter(([k]) => !MONSTERS[k].passive).map(([k]) => k);
  const gather = { forest: ['healing_herb', 'mushroom', 'berries', 'wolf_pelt', 'slime_gel'], desert: ['cactus_fruit', 'iron_ore', 'golem_core', 'slime_gel'], snow: ['frost_lily', 'wolf_fang', 'bear_hide', 'iron_ore'], mountain: ['iron_ore', 'silver_ore', 'bear_claw', 'golem_core'] }[b];
  for (let i = 0; i < 4; i++) {
    if (rnd() < 0.6) {
      const t = monTypes[(rnd() * monTypes.length) | 0], n = 3 + ((rnd() * 6) | 0);
      out.push({ qid: `${G.day}-${city.id}-${i}`, type: 'hunt', target: t, n, prog: 0, title: `Cull the ${MONSTERS[t].name}s`, desc: `Defeat ${n} ${MONSTERS[t].name}s of any element.`, gold: Math.round(n * (12 + MONSTERS[t].xp) * tier * 0.8), xp: Math.round(n * MONSTERS[t].xp * tier * 0.6), pts: 6 + n * 2 });
    } else {
      const it = gather[(rnd() * gather.length) | 0], n = 2 + ((rnd() * 5) | 0);
      out.push({ qid: `${G.day}-${city.id}-${i}`, type: 'gather', target: it, n, prog: 0, title: `Gather ${ITEMS[it].name}`, desc: `Bring ${n}× ${ITEMS[it].name} to the guild.`, gold: Math.round(n * ITEMS[it].value * 3 * tier + 30), xp: Math.round(n * 10 * tier), pts: 5 + n * 2 });
    }
  }
  return out;
}
function guildRank(pts = P.guild.pts) { let r = GUILD_RANKS[0]; for (const g of GUILD_RANKS) if (pts >= g.pts) r = g; return r.r; }
function rankIndex(r) { return GUILD_RANKS.findIndex(g => g.r === r); }

// ---------------- death / rest ----------------
function playerDie() {
  P.hp = 0; achEvent("death");
  const lost = Math.floor(P.gold * 0.1); P.gold -= lost;
  UI.deathScreen(lost);
}
function respawn() {
  const c = CITIES.find(c => c.id === (P.homeCity || P.lastInn)) || CITIES[0];
  P.x = c.x + 4; P.z = c.z + 12; P.y = groundY(P.x, P.z);
  const st = pStats(); P.hp = st.maxHp; P.mp = st.maxMp; P.status = {};
  G.ents = G.ents.filter(e => e.pet); G.projs = []; G.pending = [];
  for (const e of G.ents) { e.x = P.x - 1; e.z = P.z - 1; }
  G.scene = 'world';
}
function restAtInn(free) {
  const st = pStats(); P.hp = st.maxHp; P.mp = st.maxMp; P.status = {};
  for (const pd of P.pets) { pd.faint = 0; }
  refreshPets(); for (const e of G.ents) if (e.pet) e.hp = e.maxHp;
  const wasNight = G.time > 12; G.time = 7; G.day += wasNight ? 1 : 0; if (!wasNight) G.day++;
  saveGame(); UI.toast('You feel rested. Game saved.', '#8fe38f');
}

// ---------------- save / load (named slots) ----------------
const SAVE_KEY = 'isekai_rpg_save_v1', SAVE_INDEX = 'isekai_saves_v2', SAVE_PREFIX = 'isekai_save2_';
function saveIndex() { try { return JSON.parse(localStorage.getItem(SAVE_INDEX)) || []; } catch (e) { return []; } }
function writeIndex(ix) { try { localStorage.setItem(SAVE_INDEX, JSON.stringify(ix)); return true; } catch (e) { return false; } }
function locationName() {
  if (!P) return '';
  if (G.scene === 'house' && G.sceneCity === '__guild') return 'Guild Hall';
  if (G.scene === 'house' && G.sceneCity === '__shop' && SHOPIN) return `${SHOP_TYPES[SHOPIN.type].name}, ${SHOPIN.city.name}`;
  if (G.scene === 'house') return 'Home in ' + (CITIES.find(c => c.id === G.sceneCity)?.name || '');
  if (G.scene === 'realm') return 'Pocket Realm';
  const c = insideCity(P.x, P.z, 2); return c ? c.name : BIOMES[biomeAt(P.x, P.z)].name;
}
function snapshot() {
  const data = { v: 2, P: Object.assign({}, P, { model: null, dash: null, status: {}, worldV: WORLD_V }), time: G.time, day: G.day, forage: forageState, uid: _equipUid, scene: 'world' };
  if (G.scene !== 'world' && G.returnPos) { data.P.x = G.returnPos[0]; data.P.z = G.returnPos[1]; }
  if (G.dun) { data.P.x = G.dun.ret[0]; data.P.z = G.dun.ret[1]; } // saved inside a dungeon: resume at its entrance
  return data;
}
// slot: 'auto' (per-character autosave) or an id; name shown in the load list
function saveGame(slot = 'auto', name) {
  if (!P || G.dead) return false;
  if (!P.charId) P.charId = Math.random().toString(36).slice(2, 9);
  const id = slot === 'auto' ? 'auto-' + P.charId : slot;
  const ix = saveIndex(); const old = ix.find(s => s.id === id);
  const meta = { id, name: name || old?.name || (slot === 'auto' ? `Autosave — ${P.name}` : `${P.name} — ${locationName()}`), auto: slot === 'auto', date: Date.now(), playtime: Math.round(P.playtime || 0), char: P.name, lv: P.lv, cls: P.cls, diff: P.difficulty || 'normal', loc: locationName(), day: G.day };
  try { localStorage.setItem(SAVE_PREFIX + id, JSON.stringify(snapshot())); }
  catch (e) { UI.msg && UI.msg('Could not save — browser storage is full or blocked.', '#ff7a7a'); return false; }
  writeIndex([meta, ...ix.filter(s => s.id !== id)]);
  if (slot !== 'auto') P.lastSlot = id;
  return true;
}
function newSlotId() { return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
function loadSlot(id) { try { const s = localStorage.getItem(SAVE_PREFIX + id); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function deleteSlot(id) { try { localStorage.removeItem(SAVE_PREFIX + id); } catch (e) { } writeIndex(saveIndex().filter(s => s.id !== id)); }
function latestSave() { const ix = saveIndex().sort((a, b) => b.date - a.date); return ix[0] || null; }
function fmtDate(ts) { try { return new Date(ts).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return new Date(ts).toString(); } }
function fmtTime(s) { s = s | 0; const h = (s / 3600) | 0, m = ((s % 3600) / 60) | 0; return h ? `${h}h ${m}m` : `${m}m`; }
// migrate the single save from version 1
(() => { try { const old = localStorage.getItem(SAVE_KEY); if (old && !saveIndex().length) { const d = JSON.parse(old); const id = 'imported'; localStorage.setItem(SAVE_PREFIX + id, old); writeIndex([{ id, name: `${d.P.name} (earlier save)`, date: Date.now(), playtime: 0, char: d.P.name, lv: d.P.lv, cls: d.P.cls, diff: 'normal', loc: '', day: d.day }]); } } catch (e) { } })();
