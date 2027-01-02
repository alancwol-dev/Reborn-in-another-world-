// ============================================================================
//  CLASSES II, MECHANICS — lingering fields and gas that fire sets off, blinks,
//  stealth, backstabs, combo points and finishers, marks, shadow clones that
//  copy you, rewinding, repeated spells and each class's own passive.
// ============================================================================
Object.assign(DUN_CLASS_BOOKS, Object.fromEntries(NEW_CLASSES.map(c => [c, Object.keys(NEW_DUNGEON[c])])));
const ZONES = [];
const COMBO_MAX = 5, KEEP_STEALTH = new Set(['buff', 'heal', 'dash', 'rewind', 'refresh', 'sumbuff', 'summon', 'petbuff']);
let castMul = 1, repeating = false, lastSpell = null, hist = [], histT = 0, comboT = 0, ambushT = 0;
const hasStealth = () => buffSum(P, 'stealth') > 0;
function breakStealth() {
  if (!hasStealth()) return;
  for (let i = P.buffs.length - 1; i >= 0; i--) if (P.buffs[i].v.stealth) P.buffs.splice(i, 1);
  ambushT = 0.9; emit(P.x, P.y + 1, P.z, 18, [0.35, 0.4, 0.5], { speed: 2, up: 1.5, life: 0.5, size: 0.3, soft: true, alpha: 0.5 });
}
function addCombo(n) { const c0 = P.combo || 0; P.combo = Math.min(COMBO_MAX, c0 + n); P.comboAt = R.time; if (P.combo === COMBO_MAX && c0 < COMBO_MAX) { UI.float(P.x, P.y + 2.7, P.z, '🗡️ Finisher ready', '#8ff0c0'); AUDIO.sfx('ach', 0.25); } }
// ---------------- hits: backstab, ambush, venom, combo, marks ----------------
{
  const _ah = applyHit;
  applyHit = function (src, tgt, base, opt = {}) {
    const direct = src === P && tgt && tgt !== P && tgt.kind === 'mon' && tgt.team !== 'ally' && !opt.mark && Object.keys(opt).length > 0;
    if (!direct) return _ah.call(this, src, tgt, base, opt);
    if (!opt.zone) {
      const W = P.eq.weapon && WEAPON_DEFS[P.eq.weapon.wtype], rogue = P.cls === 'assassin' || (W && W.backstab);
      if (rogue && tgt.rot !== undefined) { const a = Math.atan2(tgt.x - P.x, tgt.z - P.z); if (Math.abs(angDiff(a, tgt.rot)) < 1.15 || tgt.status && tgt.status.stun > 0) { base *= 1 + (P.cls === 'assassin' ? 0.3 : 0) + (W && W.backstab || 0); if (Math.random() < 0.25) UI.float(tgt.x, tgt.y + 2.4, tgt.z, 'Backstab', '#8ff0c0'); } }
      if (ambushT > 0 || buffSum(P, 'stealthful') > 0) base *= P.cls === 'assassin' ? 2 : 1.6;
      const v = buffSum(P, 'venom'); if (v) opt = Object.assign({}, opt, { eff: Object.assign({}, opt.eff, { poison: Math.max(v, opt.eff && opt.eff.poison || 0) }) });
    }
    if (P.cls === 'alchemist' && tgt.status && (tgt.status.poison > 0 || tgt.status.burn > 0)) base *= 1.12;
    const d = _ah.call(this, src, tgt, base, opt);
    if (d > 0) {
      if (tgt._mark && !tgt.dead) tgt._mark.acc += d;
      if (P.cls === 'assassin' && !opt.zone && comboT <= 0) { comboT = 0.28; addCombo(1); }
    }
    return d;
  };
}
// ---------------- fields ----------------
function addZone(caster, sk, atk, x, z) { ZONES.push({ owner: caster, vis: !!caster.visual, x, z, r: sk.r, t: sk.dur, max: sk.dur, cd: 0.1, sk, atk, el: sk.element || 'none', gas: !!sk.gas, n: 0 }); if (ZONES.length > 24) ZONES.shift(); }
const zoneCol = z => z.sk.hide ? [0.5, 0.52, 0.56] : z.sk.haste ? [1, 0.85, 0.45] : z.sk.gas && z.el === 'none' ? [0.14, 0.11, 0.1] : z.gas && z.el === 'earth' ? [0.5, 0.85, 0.25] : z.el !== 'none' ? EL[z.el].col : z.sk.eff && z.sk.eff.poison ? [0.6, 0.35, 0.8] : [0.7, 0.72, 0.78];
function igniteGas(x, z, r) {
  for (let i = ZONES.length - 1; i >= 0; i--) {
    const q = ZONES[i]; if (!q.gas || q.lit || dist2(q.x, q.z, x, z) > (q.r + r) ** 2) continue;
    q.lit = true; q.t = Math.min(q.t, 0.15);
    G.pending.push({ t: 0.12, fn: () => {
      const y = groundY(q.x, q.z), R1 = q.r * 1.25;
      elementBurst('fire', q.x, y, q.z, R1, true); flash(q.x, y + 2, q.z, [1, 0.6, 0.2], R1 * 3, 4, 0.35); G.fx.push({ x: q.x, z: q.z, r: R1, t: 0.5, max: 0.5, col: [1, 0.55, 0.15], ring: true }); UI.shakeT = Math.max(UI.shakeT || 0, 0.4); AUDIO.sfx('boom', 0.8, q);
      if (!q.vis) { if (q.owner === P) UI.float(q.x, y + 3, q.z, '🔥 Ignition!', '#ffb347'); for (const t of targetsNear(q.x, q.z, R1, 'ally')) applyHit(q.owner, t, q.atk * (1.5 + q.sk.pow * 6), { element: 'fire', eff: { burn: 4 }, knock: 5, dir: Math.atan2(t.x - q.x, t.z - q.z), zone: 1 }); }
      igniteGas(q.x, q.z, R1);
    } });
  }
}
function zoneTick(dt) {
  let hid = false;
  for (let i = ZONES.length - 1; i >= 0; i--) {
    const z = ZONES[i], c = zoneCol(z), y = groundY(z.x, z.z); z.t -= dt; if (z.t <= 0) { ZONES.splice(i, 1); continue; }
    if (Math.random() < dt * z.r * 7) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * z.r, px = z.x + Math.cos(a) * d, pz = z.z + Math.sin(a) * d;
      if (z.gas || z.sk.hide) emit(px, y + 0.3, pz, 1, c, { up: 0.5, speed: 0.4, life: 1.8, size: 1.5, grav: -0.05, soft: true, alpha: z.sk.hide ? 0.5 : 0.3, grow: 0.8 });
      else if (z.el === 'fire') emit(px, y + 0.1, pz, 2, [1, 0.55, 0.15], { up: 2.6, speed: 0.4, life: 0.6, size: 0.4, grav: -1, boost: 1.6 });
      else if (z.sk.haste) emit(px, y + 0.2, pz, 1, c, { vx: -Math.sin(a) * 2, vz: Math.cos(a) * 2, up: 0.7, speed: 0, life: 1.1, size: 0.12, grav: 0, boost: 2 });
      else emit(px, y + 0.15, pz, 1, c, { up: 1.5, speed: 0.3, life: 0.9, size: 0.2, grav: -0.4, boost: 1.5 }); }
    if (z.gas && !z.lit) { if (G.projs.some(p => p.element === 'fire' && p.team === 'ally' && dist2(p.x, p.z, z.x, z.z) < z.r * z.r) || ZONES.some(q => q.el === 'fire' && dist2(q.x, q.z, z.x, z.z) < (q.r + z.r) ** 2)) igniteGas(z.x, z.z, 0.1); }
    if (z.vis) continue;
    const inside = z.owner === P && dist2(P.x, P.z, z.x, z.z) < z.r * z.r;
    if (inside && z.sk.hide) hid = true;
    if (inside && z.sk.haste) addBuff(P.buffs, z.sk.id, z.sk.haste, 0.8);
    if ((z.cd -= dt) > 0) continue; z.cd = 0.5; z.n++;
    if (z.sk.heal && inside) healEnt(P, pStats().maxHp * z.sk.heal);
    if (!(z.sk.pow > 0)) continue;
    let eff = z.sk.eff; if (eff && eff.stun && z.n % 3) { eff = Object.assign({}, eff); delete eff.stun; }
    let n = 0; for (const t of targetsNear(z.x, z.z, z.r, 'ally')) { applyHit(z.owner, t, z.atk * z.sk.pow, { element: z.el, eff, zone: 1 }); n++; }
    if (n) skillHit(z.sk.id);
  }
  return hid;
}
// ---------------- blinking ----------------
function blinkPath(x, z, tx, tz) { // furthest clear point on the way, so you can't blink through walls or into the sea
  const d = Math.hypot(tx - x, tz - z), n = Math.ceil(d / 0.35); let ok = [x, z];
  for (let i = 1; i <= n; i++) { const px = x + (tx - x) * i / n, pz = z + (tz - z) * i / n, q = resolveCollision(px, pz, 0.35); if (Math.hypot(q[0] - px, q[1] - pz) > 0.12 || groundY(px, pz) < -0.5) break; ok = [px, pz]; }
  return ok;
}
function shadePuff(x, y, z, col) { emit(x, y + 1, z, 26, col, { speed: 2.5, up: 1.2, life: 0.6, size: 0.4, grav: 0, soft: true, alpha: 0.7 }); emit(x, y + 1, z, 12, [0.9, 0.85, 1], { speed: 4, up: 1, life: 0.3, size: 0.1, grav: 0, boost: 2 }); }
function doBlink(sk, atk, aim, used) {
  const col = sk.element === 'light' ? [1, 0.88, 0.5] : [0.2, 0.08, 0.32], el = sk.element || 'none'; let t = null;
  if (sk.behind) {
    let bd = 1e9; for (const e of targetsNear(P.x, P.z, sk.dist, 'ally')) { if (e.team !== 'enemy' || used.has(e)) continue; const a = Math.abs(angDiff(aim.ang, Math.atan2(e.x - P.x, e.z - P.z))), s = dist2(e.x, e.z, aim.x, aim.z) + (used.size ? 0 : a > 1.7 ? 400 : 0); if (s < bd) { bd = s; t = e; } }
    if (!t && used.size) { used.clear(); for (const e of targetsNear(P.x, P.z, sk.dist, 'ally')) if (e.team === 'enemy') t = e; }
  }
  if (!t && used.size) return;
  const a = t ? Math.atan2(t.x - P.x, t.z - P.z) : aim.ang, d = t ? Math.hypot(t.x - P.x, t.z - P.z) + t.r + 0.9 : Math.min(sk.dist, Math.max(3, Math.hypot(aim.x - P.x, aim.z - P.z)));
  shadePuff(P.x, P.y, P.z, col); const to = blinkPath(P.x, P.z, P.x + Math.sin(a) * d, P.z + Math.cos(a) * d);
  for (let k = 1; k < 6; k++) emit(P.x + (to[0] - P.x) * k / 6, P.y + 1, P.z + (to[1] - P.z) * k / 6, 3, col, { speed: 0.4, up: 0.2, life: 0.35, size: 0.5, grav: 0, soft: true, alpha: 0.6 });
  P.x = to[0]; P.z = to[1]; P.y = groundY(P.x, P.z); P.dash = null; shadePuff(P.x, P.y, P.z, col);
  if (t) { P.rot = Math.atan2(t.x - P.x, t.z - P.z); used.add(t); }
  P.attackT = 1; slashFx(P.x, P.y, P.z, P.rot, sk.r, el !== 'none' ? EL[el].col : [1, 1, 1]);
  let n = 0; for (const e of targetsNear(P.x, P.z, sk.r, 'ally')) { applyHit(P, e, atk * sk.pow, { element: el, eff: sk.eff, knock: sk.eff && sk.eff.knock, dir: P.rot, execute: sk.execute }); n++; }
  if (n) skillHit(sk.id);
}
// ---------------- marks ----------------
function markTarget(sk, atk, aim) {
  let t = null, bd = 1e9; for (const e of targetsNear(P.x, P.z, sk.range || 16, 'ally')) { if (e.team !== 'enemy') continue; const s = dist2(e.x, e.z, aim.x, aim.z); if (s < bd) { bd = s; t = e; } }
  if (!t) { UI.msg('No enemy close enough to mark.', '#aaaaaa'); return false; }
  t._mark = { t: sk.dur, max: sk.dur, acc: 0, sk, atk }; UI.float(t.x, t.y + 2.6 + t.r, t.z, `${sk.icon} Marked`, '#ff9ab0'); return true;
}
function markTick(dt) {
  for (const e of G.ents) {
    const m = e._mark; if (!m) continue; m.t -= dt; if (m.t > 0 && !e.dead) continue; e._mark = null;
    const el = m.sk.element || 'none', col = el !== 'none' ? EL[el].col : [1, 0.2, 0.3], y = groundY(e.x, e.z);
    emit(e.x, y + 1, e.z, 50, col, { speed: m.sk.r * 2, up: 3, life: 0.7, size: 0.3, boost: 1.5 }); G.fx.push({ x: e.x, z: e.z, r: m.sk.r, t: 0.45, max: 0.45, col, ring: true }); flash(e.x, y + 1.5, e.z, col, m.sk.r * 3, 2.5, 0.25); UI.shakeT = Math.max(UI.shakeT || 0, 0.2);
    for (const t of targetsNear(e.x, e.z, m.sk.r, 'ally')) { const k = t === e ? 1 : 0.5; applyHit(P, t, (m.acc * m.sk.frac * (60 + (t.def || 0)) / 60 + m.atk * (m.sk.pow || 0)) * k, { element: el, mark: 1, noCrit: true }); }
  }
}
// ---------------- casting ----------------
function doRewind(sk) {
  const st = pStats(), best = hist.filter(q => q.t > R.time - sk.back).reduce((a, q) => [Math.max(a[0], q.hp), Math.max(a[1], q.mp)], [P.hp, P.mp]);
  const hp = sk.full ? st.maxHp : best[0]; const gain = Math.round(hp - P.hp); P.hp = Math.min(st.maxHp, hp); P.mp = Math.min(st.maxMp, sk.full ? st.maxMp : Math.max(P.mp, best[1] - sk.mp)); P.status = {};
  if (sk.refresh) for (const k in P.cds) if (!(SKILLS[k] && SKILLS[k].ult)) P.cds[k] = 0;
  UI.float(P.x, P.y + 2.6, P.z, `⏪ +${Math.max(0, gain)}`, '#ffe08a'); rewindFx(P);
}
function rewindFx(e) { for (let k = 0; k < 40; k++) { const a = k * 0.5, r = 2.2 - k * 0.04; G.pending.push({ t: k * 0.012, fn: () => emit(e.x + Math.cos(-a) * r, (e.y || 0) + 0.2 + k * 0.05, e.z + Math.sin(-a) * r, 1, [1, 0.86, 0.45], { speed: 0, up: 0, grav: 0, life: 0.5, size: 0.16, boost: 2.2 }) }); } G.fx.push({ x: e.x, z: e.z, r: 2.4, t: 0.7, max: 0.7, col: [1, 0.85, 0.45], ring: true }); }
{
  const OWN = new Set(['zone', 'blink', 'rewind', 'repeat', 'mark', 'refresh']), ATTACK = new Set(['melee', 'proj', 'nova', 'ground', 'zone']);
  const _sm = spellMult;
  spellMult = function (id) { const k = { chronomancer: 1.3, alchemist: 1.15, assassin: 1.2, shadowblade: 1.1 }[P.cls] || 1; return _sm.apply(this, arguments) * k * castMul; };
  const _cs = castSkill;
  castSkill = function (caster, id, lv, aim) {
    const S = SKILLS[id]; if (!S) return;
    // a remote player's cast: show it, change nothing
    if (caster !== P) {
      if (!OWN.has(S.kind)) return _cs.apply(this, arguments);
      if (!caster.visual) return; const sk = skillAt(id, lv), y = caster.y || 0; caster.attackT = 1;
      if (S.kind === 'zone') { const q = zonePoint(caster, sk, aim); addZone(caster, sk, 0, q[0], q[1]); }
      else if (S.kind === 'blink') shadePuff(caster.x, y, caster.z, [0.2, 0.08, 0.32]);
      else if (S.kind === 'rewind' || S.kind === 'refresh') rewindFx(caster);
      if (sk.ult) ultFx(caster, sk, aim); return;
    }
    if (G.scene !== 'world') return;
    if (!KEEP_STEALTH.has(S.kind)) breakStealth();
    const own0 = castMul;
    if (S.finisher) { const c = P.combo || 0; if (c) { castMul *= 1 + 0.35 * c; UI.float(P.x, P.y + 2.9, P.z, `🗡️ Finisher ×${c}`, '#8ff0c0'); P.combo = 0; } comboT = 0.5; }
    try {
      if (S.hpCost) P.hp = Math.max(1, P.hp - pStats().maxHp * S.hpCost);
      if (!OWN.has(S.kind)) {
        const r = _cs.apply(this, arguments);
        if (S.element === 'fire' && (S.kind === 'nova' || S.kind === 'melee')) igniteGas(P.x, P.z, skillAt(id, lv).r * 0.8);
        if (!repeating && S.kind !== 'summon') mimic(id, lv, aim);
        after(S, id, lv); return r;
      }
      const sk = skillAt(id, lv), atk = pStats().atk * spellMult(id); P.attackT = 1;
      if (P.skills[id]) { P.skills[id].hitXp = 0; addSkillXp(id, 6); }
      if (sk.ult) ultFx(P, sk, aim);
      if (S.kind === 'zone') { const q = zonePoint(P, sk, aim), el = sk.element; addZone(P, sk, atk, q[0], q[1]); G.fx.push({ x: q[0], z: q[1], r: sk.r, t: 0.5, max: 0.5, col: zoneCol(ZONES[ZONES.length - 1]), ring: true }); if (el === 'fire') igniteGas(q[0], q[1], sk.r); }
      else if (S.kind === 'blink') { const used = new Set(), n = Math.round(sk.blinks || 1); P.invuln = Math.max(P.invuln, sk.invuln || 0.3); doBlink(sk, atk, aim, used); for (let k = 1; k < n; k++) G.pending.push({ t: k * 0.17, fn: () => { if (!G.dead && G.scene === 'world') doBlink(sk, atk, { ang: P.rot, x: P.x, z: P.z }, used); } }); }
      else if (S.kind === 'mark') { if (!markTarget(sk, atk, aim)) { P.cds[id] = 0; P.mp = Math.min(pStats().maxMp, P.mp + sk.mp); } }
      else if (S.kind === 'rewind') doRewind(sk);
      else if (S.kind === 'refresh') { for (const k in P.cds) if (k !== id && !(SKILLS[k] && SKILLS[k].ult)) P.cds[k] = Math.max(0, P.cds[k] - sk.cut); UI.float(P.x, P.y + 2.6, P.z, `⌛ −${sk.cut}s`, '#ffe08a'); rewindFx(P); }
      else if (S.kind === 'repeat') {
        const L = lastSpell; if (!L || !P.skills[L.base]) { UI.msg('Cast an attack spell first — then it can be repeated.', '#aaaaaa'); P.cds[id] = 0; P.mp = Math.min(pStats().maxMp, P.mp + sk.mp); }
        else for (let k = 0; k < (sk.times || 1); k++) G.pending.push({ t: k * 0.35, fn: () => { if (G.dead || G.scene !== 'world') return; const m0 = castMul; castMul = sk.mul; repeating = true; try { UI.float(P.x, P.y + 2.7, P.z, `🔁 ${SKILLS[L.id].name}`, '#ffe08a'); NET.reportFx('sk', L.id, P.rot, G.aim[0], G.aim[2], L.lv); castSkill(P, L.id, L.lv, { ang: P.rot, x: G.aim[0], z: G.aim[2] }); } finally { castMul = m0; repeating = false; } } });
      }
      after(S, id, lv);
    } finally { castMul = own0; }
  };
  function zonePoint(c, sk, aim) { if (sk.range === 0) return [c.x, c.z]; const d = Math.hypot(aim.x - c.x, aim.z - c.z), m = sk.range || 14; return d > m ? [c.x + (aim.x - c.x) / d * m, c.z + (aim.z - c.z) / d * m] : [aim.x, aim.z]; }
  function after(S, id, lv) {
    if (repeating) return;
    if (ATTACK.has(S.kind) && !S.ult) lastSpell = { id, lv, base: S.chainOf || id };
    if (P.cls === 'chronomancer') for (const k in P.cds) if (k !== id && P.cds[k] > 0) P.cds[k] = Math.max(0, P.cds[k] - 0.4);
  }
  // shadow clones copy your attack skills a moment later
  function mimic(id, lv, aim) {
    const S = SKILLS[id]; if (!ATTACK.has(S.kind) || S.kind === 'zone' || S.ult) return;
    for (const e of summons()) if (e.summon.mimic) G.pending.push({ t: 0.22 + Math.random() * 0.12, fn: () => {
      if (e.dead) return; const t = e.target && !e.target.dead ? e.target : null, a = t ? Math.atan2(t.x - e.x, t.z - e.z) : aim.ang, a0 = e.atk; e.atk = pStats().atk * e.summon.mimic; e.rot = a;
      try { _cs(e, id, lv, { ang: a, x: t ? t.x : aim.x, z: t ? t.z : aim.z }); } finally { e.atk = a0; }
    } });
  }
  const _pa = playerAttack;
  playerAttack = function () {
    const ready = P.atkCd <= 0 && G.scene === 'world'; if (ready) breakStealth();
    const r = _pa.apply(this, arguments);
    if (ready && P.eq.weapon && P.eq.weapon.wtype === 'wrench') for (const e of summons()) if (/^clock_/.test(e.type) && e.hp < e.maxHp && dist2(e.x, e.z, P.x, P.z) < 20) { healEnt(e, e.maxHp * 0.07); emit(e.x, e.y + 1, e.z, 8, [1, 0.8, 0.4], { speed: 3, up: 2, life: 0.3, size: 0.1, boost: 2 }); }
    return r;
  };
  const _ga = groundAoE;
  groundAoE = function (owner, x, z, sk, atk, element) { if (element === 'fire') G.pending.push({ t: sk.delay || 0.15, fn: () => igniteGas(x, z, sk.r) }); return _ga.apply(this, arguments); };
  const _ex = explodeAt;
  explodeAt = function (p, direct) { const r = _ex.apply(this, arguments); if (p.element === 'fire' && p.team === 'ally') igniteGas(p.x, p.z, p.explode); return r; };
  // each class's own passive
  const _ps = pStats;
  pStats = function (p = P) {
    const st = _ps.apply(this, arguments);
    if (p === P && P && P.cls === 'shadowblade') { st.atk *= 1 + 0.3 * clamp(1 - P.hp / st.maxHp, 0, 1); st.drain = (st.drain || 0) + 0.02; }
    return st;
  };
  const _ui = useItem;
  useItem = function () {
    if (!P || P.cls !== 'alchemist') return _ui.apply(this, arguments);
    const h0 = P.hp, m0 = P.mp, r = _ui.apply(this, arguments), st = pStats();
    if (P.hp > h0) P.hp = Math.min(st.maxHp, P.hp + (P.hp - h0) * 0.5); if (P.mp > m0) P.mp = Math.min(st.maxMp, P.mp + (P.mp - m0) * 0.5); return r;
  };
  // ---------------- every frame ----------------
  const _up = updateProjs; let pips = null, shown = '';
  updateProjs = function (dt) {
    const r = _up.apply(this, arguments);
    if (!P || !G.started) return r;
    try {
      if (G.scene !== 'world') { ZONES.length = 0; P.hid = false; }
      else {
        const smoke = zoneTick(dt); P.hid = smoke || hasStealth(); markTick(dt);
        if (P.hid && Math.random() < dt * 8) emit(P.x, P.y + 0.6, P.z, 1, [0.3, 0.32, 0.4], { spread: 0.5, up: 0.5, speed: 0.2, life: 0.9, size: 0.5, soft: true, alpha: 0.35, grav: 0 });
      }
      if (comboT > 0) comboT -= dt; if (ambushT > 0) ambushT -= dt;
      if (P.combo && R.time - (P.comboAt || 0) > 9) P.combo = 0;
      if ((histT -= dt) <= 0) { histT = 0.25; hist.push({ t: R.time, hp: P.hp, mp: P.mp }); if (hist.length > 60) hist.shift(); }
      const s = P.cls === 'assassin' && G.scene === 'world' ? '●'.repeat(P.combo || 0) + '○'.repeat(COMBO_MAX - (P.combo || 0)) : '';
      if (s !== shown) { shown = s; if (!pips) { pips = document.createElement('div'); pips.id = 'combopips'; document.body.appendChild(pips); } pips.style.display = s ? 'block' : 'none'; pips.textContent = s; pips.className = P.combo >= COMBO_MAX ? 'full' : ''; }
    } catch (e) { console.error(e); }
    return r;
  };
  const _da = drawActors;
  drawActors = function (list) {
    const r = _da.apply(this, arguments);
    if (R.pass !== 'shadow') {
      for (const z of ZONES) { const y = groundY(z.x, z.z), c = zoneCol(z), a = Math.min(1, z.t, (z.max - z.t) * 4) * 0.45; decals.flat(z.x, y + 0.08, z.z, z.r, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8, a * (z.gas ? 0.8 : 0.6)]); rings.flat(z.x, y + 0.11, z.z, z.r, [c[0], c[1], c[2], a + 0.15]);
        if (z.sk.haste) { const b = R.time * 1.5; for (let k = 0; k < 12; k++) { const q = k / 12 * 6.283; sprites.sprite(z.x + Math.cos(q) * z.r * 0.9, y + 0.15, z.z + Math.sin(q) * z.r * 0.9, k % 3 ? 0.1 : 0.2, [...c, a + 0.3]); } for (let k = 1; k < 9; k++) { sprites.sprite(z.x + Math.cos(b) * z.r * k / 11, y + 0.15, z.z + Math.sin(b) * z.r * k / 11, 0.12, [...c, a + 0.4]); if (k < 6) sprites.sprite(z.x + Math.cos(b / 12) * z.r * k / 11, y + 0.15, z.z + Math.sin(b / 12) * z.r * k / 11, 0.15, [...c, a + 0.4]); } } }
      for (const e of G.ents) if (e._mark && !e.dead) { const k = 1 - e._mark.t / e._mark.max; rings.flat(e.x, e.y + 0.1, e.z, e.r * 2 * (1.3 - k * 0.6), [1, 0.2, 0.3, 0.8]); sprites.sprite(e.x, e.y + 2.2 + e.r, e.z, 0.22 + Math.sin(R.time * (4 + k * 16)) * 0.06, [1, 0.25, 0.35, 0.95]); }
    }
    return r;
  };
  // online: others learn when you are hidden, so their monsters lose you too
  const _pl = NET.payload; NET.payload = function () { const g = _pl.call(this); if (P && P.hid) g.hd = 1; return g; };
  const _sp = NET.syncProxy; NET.syncProxy = function (r, p, dt) { const q = _sp.apply(this, arguments); if (r.agent) r.agent.hid = !!p.hd; if (r.proxy) r.proxy.hid = !!p.hd; return q; };
}
for (const a of [
  { id: 'cls_ignite', icon: '🔥', name: 'Do Not Inhale', desc: 'Learn 10 skills as an Alchemist.', goal: 10, prog: () => P.cls === 'alchemist' ? Object.keys(P.skills).length : 0, gold: 1000, cat: 'Growth' },
  { id: 'cls_shade', icon: '🌒', name: 'Edge of Night', desc: 'Learn 10 skills as a Shadowblade.', goal: 10, prog: () => P.cls === 'shadowblade' ? Object.keys(P.skills).length : 0, gold: 1000, cat: 'Growth' },
  { id: 'cls_knife', icon: '🗡️', name: 'Nobody Saw a Thing', desc: 'Learn 10 skills as an Assassin.', goal: 10, prog: () => P.cls === 'assassin' ? Object.keys(P.skills).length : 0, gold: 1000, cat: 'Growth' },
  { id: 'cls_time', icon: '⏳', name: 'All the Time in the World', desc: 'Learn 10 skills as a Chronomancer.', goal: 10, prog: () => P.cls === 'chronomancer' ? Object.keys(P.skills).length : 0, gold: 1000, cat: 'Growth' },
]) { ACHIEVEMENTS.push(a); ACH[a.id] = a; }
