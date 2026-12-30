// =====================================================================
//  BALANCE & BOSS MECHANICS
//  Early levels are forgiving; the challenge deeper down comes from what
//  fights ask of you (move, spread, interrupt, break shields, find safety)
//  rather than from bigger health bars.
//    · beginner grace: gentler status effects, a wind on low health
//    · dungeon Omens: one to three floor rules from floor 12 down
//    · boss mechanics: a rotation that grows with depth, phase wards,
//      channelled casts that must be broken, lingering ground hazards
// =====================================================================
const mechLv = () => G.dun && G.dun.floor && !G.dun.raid ? G.dun.floor : 0;
const mechDiff = () => (DIFF().mech || 1);

// ---------------- a gentler beginning ----------------
{
  const _as = applyStatus;
  applyStatus = function (t, eff, base, src) {
    if (t === P && eff && P.lv < 10) { const k = 0.4 + P.lv * 0.05, o = {}; for (const q in eff) if (typeof eff[q] === 'number' && !(q === 'freeze' && P.lv < 8)) o[q] = q === 'burn' || q === 'poison' || q === 'slow' || q === 'chill' || q === 'freeze' || q === 'bleed' ? eff[q] * k : eff[q]; else if (typeof eff[q] !== 'number') o[q] = eff[q]; eff = o; }
    return _as.call(this, t, eff, base, src);
  };
}
// Second wind: once in a while a new adventurer who should have fallen hangs on
{
  const _pd = playerDie;
  playerDie = function () {
    const now = P.playtime || 0;
    if (P.lv < 8 && !(G.dun && G.dun.raid) && !(P._windAt != null && now - P._windAt < 240)) {
      P._windAt = now; const st = pStats(); P.hp = Math.round(st.maxHp * 0.4); P.invuln = Math.max(P.invuln || 0, 2.5); P.status = {};
      emit(P.x, P.y + 1, P.z, 50, [1, 0.9, 0.5], { speed: 5, up: 4, life: 1, size: 0.25 });
      for (const e of G.ents) if (e.team === 'enemy' && !e.boss && !e.dead && !e.mirror && dist2(e.x, e.z, P.x, P.z) < 36) { const a = Math.atan2(e.x - P.x, e.z - P.z); e.kx = Math.sin(a) * 12; e.kz = Math.cos(a) * 12; e.status.stun = Math.max(e.status.stun || 0, 1.5); }
      UI.toast('💛 Second Wind!', '#ffe08a'); UI.msg('You refuse to fall! Second Wind saves new adventurers (below level 8) once every few minutes.', '#ffe08a');
      return;
    }
    return _pd.apply(this, arguments);
  };
}

// ---------------- ground hazards left behind by mechanics (each client keeps its own) ----------------
const HAZ = [];
function hazTick(dt) {
  for (let i = HAZ.length - 1; i >= 0; i--) {
    const z = HAZ[i]; z.t -= dt; if (z.t <= 0) { HAZ.splice(i, 1); continue; }
    z.cd -= dt; const c = z.el !== 'none' && EL[z.el] ? EL[z.el].col : [1, 0.5, 0.2];
    if (Math.random() < dt * z.r * 5) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * z.r; emit(z.x + Math.cos(a) * d, etgY(z.x, z.z) + 0.1, z.z + Math.sin(a) * d, 1, c, { up: 1.4, speed: 0.3, life: 0.7, size: 0.16, grav: -0.5 }); }
    if (z.cd <= 0 && !G.dead && P.hp > 0 && dist2(z.x, z.z, P.x, P.z) < z.r * z.r) { z.cd = 0.6; mechHurt(0.05, z.el, 0); }
  }
}
// damage worth a share of the player's health, so gear softens a mechanic but never erases it
function mechHurt(frac, el, flat) {
  const st = pStats(), soft = clamp(1.15 - st.def / 2600, 0.8, 1.15);
  applyHit({ team: 'enemy', status: {}, element: el }, P, clamp(flat || 0, st.maxHp * frac * soft * (60 + st.def) / 60, st.maxHp * frac * soft * 1.35 * (60 + st.def) / 60), { element: el, noCrit: true });
}

// ---------------- Omens: rules that change how a dungeon floor is fought ----------------
const OMENS = {
  volatile: { name: 'Volatile Dead', icon: '💥', from: 12, desc: 'Slain monsters burst a moment later. Step away from the body.' },
  captain: { name: 'Warded Captains', icon: '🛡️', from: 12, desc: 'Elites cannot be hurt while ordinary monsters stand near them.' },
  kindred: { name: 'Kindred Souls', icon: '🔗', from: 20, desc: 'Monsters huddled together take half damage. Pull them apart.' },
  vengeful: { name: 'Vengeful Kin', icon: '😡', from: 25, desc: 'A death enrages the nearest monster for a few seconds.' },
  restless: { name: 'Restless Ground', icon: '🌋', from: 35, desc: 'In a fight, the ground erupts beneath anyone who stands still.' },
  hunted: { name: 'The Hunt', icon: '🎯', from: 45, desc: 'Something marks you every so often. Keep moving until it gives up.' },
};
function rollOmens(D, f) {
  if (f < 12 || D.arena || f % 10 === 0) return [];
  const rnd = mulberry(D.idx * 613 + f * 97 + 5), pool = Object.keys(OMENS).filter(k => f >= OMENS[k].from), n = f >= 75 ? 3 : f >= 40 ? 2 : rnd() < 0.75 ? 1 : 0, out = [];
  while (out.length < n && pool.length) out.push(pool.splice((rnd() * pool.length) | 0, 1)[0]);
  return out;
}
const omen = k => !!(G.dun && G.dun.omens && G.dun.omens.includes(k));
{
  const _ef = enterFloor;
  enterFloor = function (f) {
    HAZ.length = 0; if (typeof ETG !== 'undefined') ETG.length = 0;
    const r = _ef.apply(this, arguments);
    if (G.dun && DUNM && !G.dun.raid) {
      G.dun.omens = DUNM.F.rest ? [] : rollOmens(G.dun.D, f); G.dun.still = 0; G.dun.huntCd = 14;
      if (G.dun.omens.length) { UI.toast(G.dun.omens.map(k => `${OMENS[k].icon} ${OMENS[k].name}`).join(' · '), '#ffb37a'); for (const k of G.dun.omens) UI.msg(`${OMENS[k].icon} Omen — ${OMENS[k].name}: ${OMENS[k].desc}`, '#ffb37a'); }
    }
    return r;
  };
  const _ah = applyHit;
  applyHit = function (src, tgt, base, opt) {
    if (tgt && tgt.team === 'enemy' && tgt.dun && !tgt.mirror && !tgt.boss) {
      if (omen('captain') && tgt.elite && !tgt.minion && G.ents.some(o => o !== tgt && o.dun && o.team === 'enemy' && !o.elite && !o.boss && !o.dead && dist2(o.x, o.z, tgt.x, tgt.z) < 81)) { if (Math.random() < 0.4) UI.float(tgt.x, tgt.y + 2.4 + tgt.r, tgt.z, '🛡️ Warded: slay its guards', '#9fd8ff'); if (tgt.hp > 0) tgt.target = tgt.target || (isAlly(src) ? src : null); return 0; }
      if (omen('kindred') && G.ents.some(o => o !== tgt && o.dun && o.team === 'enemy' && !o.dead && dist2(o.x, o.z, tgt.x, tgt.z) < 9)) { base *= 0.5; if (Math.random() < 0.2) UI.float(tgt.x, tgt.y + 2.4, tgt.z, '🔗', '#c8b8ff'); }
    }
    if (tgt && tgt.affix && !tgt.mirror && tgt._wardT > 0) { if (Math.random() < 0.4) UI.float(tgt.x, tgt.y + 2.4 + tgt.r, tgt.z, '🔷 Warding…', '#9fd8ff'); base *= 0.1; }
    const d = _ah.call(this, src, tgt, base, opt);
    if (d > 0 && tgt && tgt._mech && tgt._mech.cast && isAlly(src)) tgt._mech.cast.left -= d;
    return d;
  };
  const _ke = killEnt;
  killEnt = function (e, src) {
    const r = _ke.apply(this, arguments);
    if (e && e.dead && e.boss && e._mech && e._mech.wards) for (const w of e._mech.wards) if (!w.dead) w.dead = w.silent = true;
    if (e && e.dead && e.team === 'enemy' && !e.mirror && !e.silent && !e.summon && !e.ward) {
      if (((omen('volatile') && e.dun) || (e.affix && e.affix.includes('volatile'))) && !e.boss) etgAdd(e, e.x, e.z, e.elite ? 3.6 : 2.5, 1.35, 1.2, { frac: e.elite ? 0.2 : 0.13 });
      if (omen('vengeful') && e.dun) { let b = null, bd = 144; for (const o of G.ents) if (o !== e && o.dun && o.team === 'enemy' && !o.dead && !o.boss && !(o._howlT > 0)) { const q = dist2(o.x, o.z, e.x, e.z); if (q < bd) { bd = q; b = o; } } if (b) { b._atk0 = b.atk; b.atk *= 1.4; b._spd0 = b.spd; b.spd *= 1.3; b._howlT = 6; UI.float(b.x, b.y + 2.4 + b.r, b.z, '😡 Vengeance!', '#ff6a4a'); emit(b.x, b.y + 1, b.z, 20, [1, 0.3, 0.2], { speed: 3, up: 3, life: 0.6 }); } }
    }
    return r;
  };
}
const ghostSrc = (lv, el) => ({ atk: 0, element: el || 'none', nid: -1, type: 'wisp', lv, team: 'enemy', status: {}, dead: false, visual: true });
function mechPlayers() { return [P, ...(NET.isHost() ? NET.agents() : [])].filter(p => p && !p.dead && (p === P ? !G.dead && P.hp > 0 : inDun(p.x) === !!G.dun)); }
function omenTick(dt) {
  const D = G.dun; if (!D || !D.omens || !D.omens.length || NET.isGuest() || G.dead) return;
  const fight = G.ents.some(e => e.dun && e.team === 'enemy' && !e.dead && e.target);
  if (omen('restless') && fight) { const mv = D.lx == null ? 9 : dist2(P.x, P.z, D.lx, D.lz); if (mv > 1.4) { D.lx = P.x; D.lz = P.z; D.still = 0; } else D.still += dt; if (D.still > 2.6) { D.still = 0.4; etgAdd(ghostSrc(D.floor, 'fire'), P.x, P.z, 2.4, 1.05, 0, { frac: 0.15, el: 'fire' }); } }
  if (omen('hunted') && fight) { D.huntCd -= dt; if (D.huntCd <= 0) { D.huntCd = 24; UI.toast('🎯 You are marked — keep moving!', '#ff8a5a'); for (let k = 0; k < 5; k++) G.pending.push({ t: 0.3 + k * 0.6, boss: true, fn: () => { if (G.dun === D) for (const p of mechPlayers()) etgAdd(ghostSrc(D.floor, 'dark'), p.x, p.z, 2.1, 0.95, 0, { frac: 0.14, el: 'dark' }); } }); } }
}

// ---------------- elites that ask something of you ----------------
{
  const _et = eliteTick;
  eliteTick = function (e, dt) {
    const r = _et.apply(this, arguments), a = e.affix; if (!a || e.dead || !e.target) return r;
    if (a.includes('warding')) { e._wardCd = (e._wardCd == null ? 5 : e._wardCd) - dt; if (e._wardT > 0) { e._wardT -= dt; if (Math.random() < dt * 20) { const q = Math.random() * 6.28; emit(e.x + Math.cos(q) * e.r * 1.4, e.y + Math.random() * 2, e.z + Math.sin(q) * e.r * 1.4, 1, [0.4, 0.75, 1], { up: 0.6, life: 0.5, size: 0.2, grav: 0 }); } } else if (e._wardCd <= 0) { e._wardCd = 11; e._wardT = 3; UI.float(e.x, e.y + 2.6 + e.r, e.z, '🔷 Ward up: wait it out!', '#9fd8ff'); } }
    if (a.includes('stormcaller')) { e._stCd = (e._stCd == null ? 4 : e._stCd) - dt; if (e._stCd <= 0 && dist2(e.x, e.z, e.target.x, e.target.z) < 256) { e._stCd = 8; const t = e.target; for (let k = 0; k < 3; k++) G.pending.push({ t: k * 0.5, fn: () => { if (!e.dead) etgAdd(e, t.x, t.z, 1.9, 1, 1.2, { el: e.element || 'wind' }); } }); } }
    if (a.includes('mired')) { e._miCd = (e._miCd == null ? 3 : e._miCd) - dt; if (e._miCd <= 0) { e._miCd = 6; etgAdd(e, e.x, e.z, 2.6, 1.2, 0.8, { pool: 6 }); } }
    return r;
  };
}

// ---------------- the boss rotation ----------------
// each entry: from = difficulty score at which bosses learn it. score = dungeon floor, or level for world bosses
const BOSS_MECH = {
  ring: { from: 0, w: 1.6, name: 'Shockring', tip: 'Get close, then step out.', run(b, k) { const el = b.element || 'none', r0 = 4.2 + b.r * 0.6, t = 1.9 * k; etgAdd(b, b.x, b.z, 13, t, 1.5, { kind: 1, r0, frac: 0.2 }); etgAdd(b, b.x, b.z, r0 + 0.4, t + 1.25 * k, 1.5, { frac: 0.2 }); return t + 1.4; } },
  volley: { from: 0, w: 1.2, name: 'Falling Sky', tip: 'Dodge the circles.', run(b, k, sc) { const n = 4 + Math.min(6, Math.floor(sc / 12)); for (const p of mechPlayers()) for (let q = 0; q < n; q++) { const a = Math.random() * 6.28, d = q ? 2 + Math.random() * 6 : 0; etgAdd(b, p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, 2.3, (1.5 + q * 0.16) * k, 1.2, { frac: 0.14 }); } return 2; } },
  chase: { from: 10, name: 'Hunter\'s Mark', tip: 'Keep running. Don\'t double back.', run(b, k, sc) { const n = sc >= 50 ? 7 : 5; for (let q = 0; q < n; q++) G.pending.push({ t: q * 0.55, boss: true, fn: () => { if (!b.dead) for (const p of mechPlayers()) if (dist2(p.x, p.z, b.x, b.z) < 900) etgAdd(b, p.x, p.z, 2.2, 0.95 * k, 1.1, { frac: 0.15, pool: sc >= 40 ? 5 : 0 }); } }); return n * 0.55 + 1; } },
  spokes: { from: 20, name: 'Sundering Lines', tip: 'Stand between the lines. They turn.', run(b, k, sc) { const arms = sc >= 60 ? 5 : 4, a0 = Math.random() * 6.28, waves = sc >= 50 ? 3 : 2; for (let w = 0; w < waves; w++) G.pending.push({ t: w * 1.25 * k, boss: true, fn: () => { if (b.dead) return; for (let a = 0; a < arms; a++) for (let q = 0; q < 5; q++) { const an = a0 + a / arms * 6.2832 + w * 3.1416 / arms, d = b.r + 1.6 + q * 2.6; etgAdd(b, b.x + Math.sin(an) * d, b.z + Math.cos(an) * d, 1.25 + q * 0.12, 1.2 * k, 1.2, { frac: 0.16 }); } } }); return waves * 1.25 * k + 0.8; } },
  haven: { from: 30, name: 'Cataclysm', tip: 'Get INSIDE the green ring!', run(b, k) { const a = Math.random() * 6.28, d = 6 + Math.random() * 2.5, p = mechSpot(b, a, d); etgAdd(b, p[0], p[1], 3.4, 3.3 * k, 2, { kind: 2, frac: 0.5 }); return 3.8 * k; } },
  cast: { from: 25, name: 'Dread Incantation', tip: 'Hit it hard to break the cast!', run(b, k, sc) { const m = b._mech, T = 6.5 * k; m.cast = { t: T, max: T, left: b.maxHp * 0.045 * (1 + 0.6 * (mechPlayers().length - 1)) }; m.cast.need = m.cast.left; UI.float(b.x, b.y + 3 + b.r, b.z, '🔮 Casting…', '#d8b8ff'); return T + 1; } },
  mire: { from: 40, name: 'Blighted Ground', tip: 'Lead it away from the pools.', run(b, k) { for (let q = 0; q < 5; q++) { const a = q / 5 * 6.28 + Math.random(), p = mechSpot(b, a, 4 + Math.random() * 5); etgAdd(b, p[0], p[1], 2.5, 1.5 * k, 1, { frac: 0.12, pool: 11 }); } return 2; } },
};
function mechSpot(b, a, d) { // a reachable point inside the arena
  for (let q = 0; q < 12; q++) { const x = b.x + Math.sin(a + q) * d, z = b.z + Math.cos(a + q) * d; if (!G.dun || !DUNM || !DUNM.F.arena) return [x, z]; const D = G.dun.D, r = DUNM.F.arena; if (x > dwx(D, r.x) + 3.5 && x < dwx(D, r.x + r.w) - 3.5 && z > dwz(D, r.z) + 3.5 && z < dwz(D, r.z + r.h) - 3.5) return [x, z]; }
  return [b.homeX, b.homeZ];
}
let BM_SAY = [0, 0], _bmSeq = 0, _bmSeen = 0;
const bossScore = b => (G.dun && G.dun.floor ? G.dun.floor : Math.max(0, b.lv - 12)) + (mechDiff() - 1) * 15;
function bossWards(b, sc) {
  const n = sc >= 60 ? 4 : 3, m = b._mech; b.raidShield = true; m.wards = []; m.wardT = 0;
  for (let k = 0; k < n; k++) { const p = mechSpot(b, k / n * 6.28 + 0.4, 7.5), c = spawnMonster('wisp', p[0], p[1], Math.max(1, b.lv - 4), b.element, 'enemy', { elite: false }); Object.assign(c, { dun: b.dun, ward: true, minion: true, spd: 0, atk: b.atk * 0.25, xp: 1, name: 'Ward Crystal', homeX: p[0], homeZ: p[1] }); c.maxHp = c.hp = Math.round(b.maxHp * 0.018); m.wards.push(c); }
  UI.toast(`🛡️ ${b.name.replace(/ \(Floor.*/, '')} is shielded — destroy the ${n} Ward Crystals!`, '#9fd8ff'); AUDIO.sfx('roar', 0.8);
}
function bossMechReset(b) { if (b._mech) { for (const w of b._mech.wards || []) if (!w.dead) w.dead = w.silent = true; if (b._mech.frenzy) b.atk /= 1.35; } b._mech = null; b.raidShield = false; b.raidVuln = 0; b.summoned = 0; }
function bossMechTick(b, dt) {
  if (b.dead || b.raid || b.mirror) return;
  if (b.raidVuln > 0) b.raidVuln -= dt;
  const m = b._mech || (b._mech = { cd: 5, i: Math.floor(Math.random() * 3), t: 0, ph: 0, last: '' });
  if (!b.target) { m.idle = (m.idle || 0) + dt; if (m.idle > 12 && b.hp < b.maxHp) { bossMechReset(b); b.hp = b.maxHp; } return; } m.idle = 0;
  const sc = bossScore(b), f = b.hp / b.maxHp, pace = clamp(1.22 - sc * 0.0042, 0.8, 1.25); m.t += dt;
  // phase wards: once from floor 30, twice from floor 70
  if (sc >= 30 && m.ph === 0 && f < 0.6) { m.ph = 1; bossWards(b, sc); }
  if (sc >= 70 && m.ph === 1 && f < 0.28 && !b.raidShield) { m.ph = 2; bossWards(b, sc); }
  if (b.raidShield && m.wards) {
    m.wardT += dt;
    if (m.wards.every(w => w.dead)) { b.raidShield = false; m.wards = null; b.raidVuln = 7; b.status.stun = Math.max(b.status.stun || 0, 3.5); m.cd = Math.max(m.cd, 5); UI.toast('💥 The shield shatters! It is stunned and vulnerable!', '#ffd34a'); emit(b.x, b.y + 2, b.z, 70, [0.7, 0.9, 1], { speed: 8, up: 5, life: 1, size: 0.3 }); }
  }
  // a long fight frays its patience, but only in the deep
  if (sc >= 50 && !m.frenzy && m.t > 300) { m.frenzy = 1; b.atk *= 1.35; UI.toast(`😡 ${b.name.replace(/ \(Floor.*/, '')} grows frenzied!`, '#ff5a3a'); }
  if (m.cast) {
    const c = m.cast; c.t -= dt; if (Math.random() < dt * 40) { const a = Math.random() * 6.28, r = 3 + b.r; emit(b.x + Math.cos(a) * r, b.y + 0.4, b.z + Math.sin(a) * r, 1, [0.75, 0.4, 1], { up: 2.5, speed: 0.4, life: 0.8, size: 0.24, grav: -0.4 }); }
    if (c.left <= 0) { m.cast = null; b.status.stun = Math.max(b.status.stun || 0, 4); b.raidVuln = 5; UI.toast('✨ Cast broken! Strike now!', '#ffd34a'); emit(b.x, b.y + 2, b.z, 50, [1, 0.85, 0.4], { speed: 7, up: 5, life: 0.8, size: 0.3 }); }
    else if (c.t <= 0) { m.cast = null; etgAdd(b, b.x, b.z, 26, 0.35, 2, { frac: 0.55, raw: 1 }); UI.shakeT = 0.6; }
    return;
  }
  if (b.status.stun > 0 || b.status.freeze > 0) return;
  m.cd -= dt; if (m.cd > 0) return;
  const known = Object.keys(BOSS_MECH).filter(k => sc >= BOSS_MECH[k].from && k !== m.last), k = known[m.i++ % known.length], M = BOSS_MECH[k]; m.last = k;
  b.attackT = 1; const busy = M.run(b, pace, sc); BM_SAY = [++_bmSeq, Object.keys(BOSS_MECH).indexOf(k)];
  UI.msg(`⚠️ ${b.name.replace(/ \(Floor.*/, '')}: ${M.name}! ${M.tip}`, '#ffb37a'); if (k === 'haven' || k === 'cast') UI.toast(`⚠️ ${M.tip}`, k === 'haven' ? '#8fe38f' : '#d8b8ff');
  // the ascended (floor 60+) weave two mechanics together in their last third
  if (sc >= 60 && f < 0.34 && k !== 'cast' && k !== 'haven') G.pending.push({ t: 1.3, boss: true, fn: () => { if (!b.dead && !b.raidShield && !(b.status.stun > 0)) BOSS_MECH[k === 'volley' ? 'ring' : 'volley'].run(b, pace * 1.15, sc); } });
  m.cd = busy + clamp(6.2 - sc * 0.028, 3.2, 6.2) / Math.min(1.3, mechDiff()); b.slamCd = Math.max(b.slamCd || 0, busy + 1); b.mvCd = Math.max(b.mvCd || 0, busy);
}
{
  const _um = updateMonster;
  updateMonster = function (e, dt) { const r = _um.apply(this, arguments); if (e.boss && !e.raid) try { bossMechTick(e, dt); } catch (err) { console.error(err); } else if (e.ward && e.minion) { e.kx = e.kz = 0; } return r; };
  const _rb = resetDungeonBosses;
  resetDungeonBosses = function () { if (!NET.isGuest()) for (const e of G.ents) if (e.boss && !e.raid && !e.dead && !e.mirror) bossMechReset(e); HAZ.length = 0; return _rb.apply(this, arguments); };
  const _up = updateProjs;
  updateProjs = function (dt) { const r = _up.apply(this, arguments); try { if (G.started && P && G.scene === 'world') { hazTick(dt); omenTick(dt); } else HAZ.length = 0; } catch (e) { console.error(e); } return r; };
  const _da = drawActors;
  drawActors = function (list) {
    const r = _da(list);
    if (R.pass !== 'shadow') {
      for (const z of HAZ) { const y = etgY(z.x, z.z), c = z.el !== 'none' && EL[z.el] ? EL[z.el].col : [1, 0.5, 0.2], a = Math.min(1, z.t) * 0.5; decals.flat(z.x, y + 0.09, z.z, z.r, [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7, a]); rings.flat(z.x, y + 0.12, z.z, z.r, [1, 0.3, 0.15, a + 0.2]); }
      for (const e of G.ents) if (!e.dead && e.boss && e._mech && e._mech.cast) { const c = e._mech.cast, y = etgY(e.x, e.z) + 0.14; rings.flat(e.x, y, e.z, 3 + e.r, [0.75, 0.4, 1, 0.8]); rings.flat(e.x, y + 0.01, e.z, (3 + e.r) * clamp(c.left / c.need, 0, 1), [1, 0.85, 0.4, 0.8]); }
    }
    return r;
  };
}
// online: guests hear the call-outs and see shields and casts on the host's boss
{
  const _pl = NET.payload;
  NET.payload = function () { const g = _pl.call(this); if (this.isHost()) { const b = G.ents.find(e => e.boss && !e.raid && !e.dead && e._mech); g.bm = b ? [BM_SAY[0], BM_SAY[1], b.nid, b.raidShield ? 1 : 0, b._mech.cast ? r2(clamp(b._mech.cast.left / b._mech.cast.need, 0, 1)) : -1] : 0; } return g; };
  const _nu = NET.update;
  NET.update = function (dt) {
    _nu.call(this, dt); if (!this.isGuest()) return;
    for (const k in this.remote) { const p = this.remote[k].p; if (!p || p.role !== 'host' || !Array.isArray(p.bm)) continue; const q = p.bm.map(num), b = G.ents.find(e => e.mirror && e.nid === q[2]); if (!b || dist2(b.x, b.z, P.x, P.z) > 1600) continue;
      if (q[3] && !b.raidShield) UI.toast('🛡️ Shielded — destroy the Ward Crystals!', '#9fd8ff'); b.raidShield = !!q[3]; b._mech = q[4] >= 0 ? { cast: { left: q[4], need: 1 } } : null;
      if (q[0] !== _bmSeen) { _bmSeen = q[0]; const M = Object.values(BOSS_MECH)[q[1] | 0]; if (M) UI.msg(`⚠️ ${M.name}! ${M.tip}`, '#ffb37a'); } }
  };
}
