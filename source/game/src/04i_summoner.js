// ============================================================================
//  Summoner mechanics: summon / soul-link / sacrifice skills, spirit lifetimes,
//  guardians drawing aggro, healing wisps, and weapon perks.
// ============================================================================
const MAX_SUMMONS = 6;
const summons = () => G.ents.filter(e => e.summon && !e.dead);
function spawnSummon(type, sk, lv, i, n) {
  const M = MONSTERS[type], st = monStats(type, P.lv, false), ps = pStats(), k = 1 + (lv - 1) * 0.1;
  const wb = P.eq.weapon && P.eq.weapon.wtype === 'talisman' ? 1.1 : 1;
  const fixed = !M.spd, fa = Math.atan2(G.aim[0] - P.x, G.aim[2] - P.z), fd = clamp(Math.hypot(G.aim[0] - P.x, G.aim[2] - P.z), 2, 8); // turrets go where you point
  const a = P.rot + Math.PI + (i - (n - 1) / 2) * 0.7, off = (i - (n - 1) / 2) * 2, [x, z] = resolveCollision(...(fixed ? [P.x + Math.sin(fa) * fd + Math.cos(fa) * off, P.z + Math.cos(fa) * fd - Math.sin(fa) * off] : [P.x + Math.sin(a) * 2.2, P.z + Math.cos(a) * 2.2]), 0.4);
  const hp = Math.round(st.maxHp * (sk.hpMul || 1) * (1 + ps.int * 0.015) * k);
  const e = {
    kind: 'mon', type, element: null, lv: P.lv, name: M.name, team: 'ally', summon: sk, pet: { skills: [], faint: 0, summon: true, name: M.name, lv: P.lv, type },
    hp, maxHp: hp, atk: st.atk * sk.pow * (1 + ps.int * 0.02) * k, def: st.def * (1 + (sk.hpMul || 1) * 0.2), xp: 0, spd: M.spd * 1.15, r: M.size * 0.55,
    x, z, y: groundY(x, z), rot: P.rot, target: null, atkCd: 0.6, skillCds: {}, status: {}, phase: Math.random() * 6, walk: 0, attackT: 0, flash: 0,
    model: buildEnemyModel(type, null, 0, { seed: type === 'shadow_clone' ? 1 : (Math.random() * 1e6) | 0 }), buffs: [], faint: 0, life: (sk.dur + lv) * wb, maxLife: (sk.dur + lv) * wb, healT: 1, tauntT: 0,
  };
  G.ents.push(e);
  emit(x, e.y + 0.8, z, 36, M.emis ? M.emis.map(v => Math.min(1, v * 2 + 0.3)) : [0.7, 0.6, 1], { speed: 3, up: 4, life: 1, size: 0.25 });
  G.fx.push({ x, z, r: 1.6, t: 0.6, max: 0.6, col: [0.6, 0.5, 1], ring: true });
  return e;
}
{
  const _cs = castSkill;
  castSkill = function (caster, id, lv, aim) {
    const sk = SKILLS[id];
    if (!sk || caster !== P || !['summon', 'sumbuff', 'sacrifice'].includes(sk.kind)) return _cs.apply(this, arguments);
    if (G.scene !== 'world') return;
    if (P.skills[id]) { P.attackT = 1; addSkillXp(id, sk.kind === 'summon' ? 8 : 5); }
    if (sk.kind === 'summon') {
      const cap = MAX_SUMMONS + (sk.ult ? 8 : 0);
      for (let i = 0; i < sk.n; i++) { const cur = summons(); if (cur.length >= cap) { const old = cur.sort((a, b) => a.life - b.life)[0]; old.dead = true; emit(old.x, old.y + 0.6, old.z, 12, [0.7, 0.7, 1]); } spawnSummon(sk.sum, sk, lv, i, sk.n); }
      UI.float(P.x, P.y + 2.6, P.z, `${sk.icon} ${sk.name}!`, '#c8b8ff'); if (sk.ult) { ultBanner('SUMMON', sk.name); UI.shakeT = 0.4; }
      achEvent('summon'); return;
    }
    if (sk.kind === 'sumbuff') {
      const list = summons(); if (!list.length) { UI.msg('You have no summons to empower.', '#aaaaaa'); return; }
      for (const e of list) { addBuff(e.buffs, id, sk.buff, sk.dur); emit(e.x, e.y + 1, e.z, 20, [0.7, 0.5, 1], { speed: 2, up: 3 }); }
      UI.msg(`${sk.name}! ${list.length} summon${list.length > 1 ? 's' : ''} empowered.`, '#c8b8ff'); return;
    }
    if (sk.kind === 'sacrifice') {
      const list = summons(); if (!list.length) { UI.msg('You have no summons to sacrifice.', '#aaaaaa'); return; }
      const dmg = pStats().atk * sk.pow * (1 + (lv - 1) * 0.12);
      for (const e of list) {
        emit(e.x, e.y + 1, e.z, 40, [0.6, 0.3, 1], { speed: 6, up: 4, life: 0.8, size: 0.3 }); G.fx.push({ x: e.x, z: e.z, r: sk.r, t: 0.45, max: 0.45, col: [0.7, 0.3, 1] });
        for (const t of targetsNear(e.x, e.z, sk.r, 'ally')) applyHit(P, t, dmg, { element: 'dark', knock: 4, dir: Math.atan2(t.x - e.x, t.z - e.z) });
        e.dead = true;
      }
      UI.shakeT = 0.35; UI.msg(`💥 ${list.length} spirit${list.length > 1 ? 's' : ''} sacrificed!`, '#c8b8ff');
    }
  };
}
// per-frame: lifetimes, healing wisps, guardians taunting, slowing treants
function summonTick(dt) {
  for (const e of G.ents) {
    if (!e.summon || e.dead) continue;
    if (G.scene !== 'world') { e.dead = true; continue; }
    e.life -= dt;
    if (e.life <= 0) { e.dead = true; emit(e.x, e.y + 0.6, e.z, 18, [0.75, 0.7, 1], { speed: 2, up: 2.5, life: 0.8, size: 0.18 }); continue; }
    if (e.life < 3 && Math.random() < 0.3) emit(e.x, e.y + 0.8, e.z, 1, [0.7, 0.6, 1], { speed: 0.5, up: 1, life: 0.6, size: 0.12 });
    const sk = e.summon;
    if (sk.healer && (e.healT -= dt) <= 0) {
      e.healT = 3; const amt = 8 + pStats().int * 2.5;
      healEnt(P, amt); emit(P.x, P.y + 1, P.z, 10, [0.4, 1, 0.6], { speed: 1, up: 2, life: 0.7, size: 0.14 });
      for (const o of G.ents) if (o.pet && !o.faint && !o.dead && o !== e && dist2(o.x, o.z, e.x, e.z) < 144) healEnt(o, amt);
    }
    if (sk.taunt && (e.tauntT -= dt) <= 0) {
      e.tauntT = 2;
      for (const m of G.ents) if (!m.dead && m.team === 'enemy' && !m.boss && dist2(m.x, m.z, e.x, e.z) < 64) m.target = e;
    }
    if (sk.slows && e.attackT > 0.9 && e.target) e.target.status.slow = Math.max(e.target.status.slow || 0, 1.5);
    // the summoning bell empowers spirits near you
    e.bellBuff = P.eq.weapon && P.eq.weapon.wtype === 'bell' && dist2(e.x, e.z, P.x, P.z) < 144;
  }
}
{
  const _up = updateProjs; updateProjs = function (dt) { const r = _up.apply(this, arguments); try { summonTick(dt); } catch (err) { console.error(err); } return r; };
  const _ah = applyHit;
  applyHit = function (src, tgt, base, opt) { if (src && src.summon && src.bellBuff) base *= 1.1; return _ah.call(this, src, tgt, base, opt); };
}
// summoner tomes from dungeons and a summoner achievement set
DUN_CLASS_BOOKS.summoner = ['dun_soulharvest', 'dun_spectralhost', 'dun_bindsoul'];
for (const a of [
  { id: 'summon1', icon: '🌀', name: 'Beyond the Veil', desc: 'Call your first summon.', goal: 1, prog: A => A.s.summon || 0, gold: 100, cat: 'Growth' },
  { id: 'summon100', icon: '👥', name: 'Spirit Caller', desc: 'Call 100 summons.', goal: 100, prog: A => A.s.summon || 0, gold: 2000, cat: 'Growth' },
]) { ACHIEVEMENTS.push(a); ACH[a.id] = a; }
