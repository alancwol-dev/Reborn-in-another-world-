// ============================================================================
//  RAIDS — four huge multi-phase bosses fought through the Raid Gate at any
//  waystone. Built for 2–4 players (the host leads; guests follow), but
//  soloable. Mechanics are telegraphed circles that every client resolves for
//  its own character, so dodging works the same for everyone.
// ============================================================================
const RAID_TG = [];               // live telegraphs: { id, kind, x, z, r, t, max, frac }
const RAID_KINDS = ['mark', 'rain', 'nova', 'pull'];
const RAID_BOSS_NIDS = new Set();
let RAID_HOST = null, _raidSeen = new Set(), _raidNotice = -1;
const raidWeek = () => Math.floor(((G.day || 1) - 1) / 7);
const raidParty = () => 1 + (NET.online() ? Object.keys(NET.remote).length : 0);
function raidLevel(R) { const lvs = [P.lv, ...Object.values(NET.remote || {}).map(r => r.p.lv | 0)].filter(Boolean); return Math.max(R.lv, Math.round(lvs.reduce((a, b) => a + b, 0) / lvs.length)); }
const raidOf = () => G.dun && G.dun.raid ? RAIDS[G.dun.raid.k] : null;

function startRaid(k, retPos) {
  const R = RAIDS[k];
  if (NET.isGuest() && !(NET.hostDun && NET.hostDun[0] === RAID_IDX0 + k)) { UI.msg('The host leads raids — once they enter, you can join them here.', '#ff9a9a'); return; }
  dismount(); UI.closeAll(); RAID_TG.length = 0; _raidSeen = new Set();
  const D = { idx: RAID_IDX0 + k, id: 'raid_' + R.id, theme: R.theme, name: R.name, baseLv: R.lv, ox: DUN_X0 + (RAID_IDX0 + k) * 300, oz: DUN_Z0, arena: true, raid: k };
  G.dun = { D, s: null, ret: retPos || [P.x, P.z], raid: { k, state: 0, started: false, cd: 6, mi: 0, fightT: 0, id: 1, p1: 0, p2: 0, p3: 0, enr: 0, deaths: 0, boss: null, looted: false } };
  enterFloor(1);
  UI.toast(`${R.icon} ${R.name}`, '#ff8a5a');
  UI.msg(`${R.icon} Raid: ${R.name}. Step into the arena to begin. Watch the ground — red circles hurt, and when a green ring appears, get INSIDE it!`, '#ffb070');
}
{
  const _gf = genFloor;
  genFloor = function (D, f) { const F = _gf(D, f); if (D.raid != null) { const R = RAIDS[D.raid]; F.bossDef = [R.type, R.el, R.name]; } return F; };
  const _ld = leaveDungeon;
  leaveDungeon = function () {
    if (G.dun && G.dun.raid) { for (const e of G.ents) if (e.raidAdd || e.raid) { e.dead = true; e.silent = true; } RAID_TG.length = 0; if (G.dun.raid.state === 0 && G.dun.raid.started) UI.msg('You left the raid.', '#aaaaaa'); }
    return _ld.apply(this, arguments);
  };
  // in a raid you are knocked out and revived at the entrance instead of dying
  const _pd = playerDie;
  playerDie = function () {
    const A = G.dun && G.dun.raid;
    if (A && A.state === 0 && DUNM) {
      A.deaths++; const st = pStats();
      P.hp = Math.round(st.maxHp * 0.4); P.mp = Math.round(st.maxMp * 0.4); P.status = {}; P.invuln = 3;
      P.x = DUNM.up.x; P.z = DUNM.up.z - 1.8; P.y = DUN_Y; placePetsNearPlayer();
      UI.toast('💫 You were knocked out — revived at the raid entrance', '#ff9a9a'); AUDIO.sfx('death', 0.6);
      return;
    }
    return _pd.apply(this, arguments);
  };
  const _ah = applyHit;
  applyHit = function (src, tgt, base, opt) {
    if (tgt && tgt.raidShield) { if (src === P || (src && src.pet)) UI.float(tgt.x, tgt.y + 3 + tgt.r, tgt.z, '🛡️ Shielded — break the Ward Crystals!', '#9fd8ff'); return 0; }
    if (tgt && tgt.raidVuln > 0) base *= 1.5;
    return _ah.call(this, src, tgt, base, opt);
  };
}
function raidSpawnBoss(A, R) {
  const D = G.dun.D, ar = DUNM.F.arena, bx = dwx(D, ar.cx), bz = dwz(D, ar.cz) - 3, lv = raidLevel(R), n = raidParty();
  const B = { id: 'raid_' + R.id, biome: 'dungeon', type: R.type, element: R.el, name: R.name, scale: R.scale, x: bx, z: bz, dungeon: true };
  const e = makeBoss(B, lv + 2); e.dun = true; e.raid = true; e.homeX = bx; e.homeZ = bz;
  e.maxHp = Math.round(e.maxHp * 1.7 * (1 + 0.75 * (n - 1)) * (R.hard ? 2.6 : 1)); e.hp = e.maxHp; e.atk *= 1.1 * (R.hard ? 1.6 : 1); e.xp *= R.hard ? 8 : 3;
  A.boss = e; A.lv = lv; A.started = true;
  emit(bx, DUN_Y + 1, bz, 80, EL[R.el].col, { speed: 8, up: 6, life: 1.2, size: 0.4 }); UI.shakeT = 0.6; AUDIO.sfx('roar', 1);
  ultBanner('RAID', R.name);
}
function raidAdds(A, R, n, elite) {
  const e0 = A.boss;
  for (let k = 0; k < n; k++) { const a = k / n * 6.28, x = e0.x + Math.cos(a) * 8, z = e0.z + Math.sin(a) * 6; const m = spawnMonster(R.adds, x, z, Math.max(1, A.lv - 3), MONSTERS[R.adds].noElement ? null : R.el, 'enemy', { elite }); m.dun = true; m.raidAdd = true; m.homeX = P.x; m.homeZ = P.z; m.target = P; emit(x, DUN_Y + 0.5, z, 20, EL[R.el].col, { speed: 2, up: 3, life: 0.6 }); }
}
function raidMech(A, R, kind) {
  const b = A.boss, ar = DUNM.F.arena, D = G.dun.D, ppl = [P, ...NET.agents()].filter(p => !p.dead);
  const add = (x, z, r, t, frac) => RAID_TG.push({ id: A.id++, kind, x, z, r, t, max: t, frac: frac * (A.enr ? 1.4 : 1) * (R.hard ? 1.25 : 1) });
  if (kind === 'mark') for (const p of ppl) add(p.x, p.z, 3.3, 2.2, 0.3);
  if (kind === 'rain') for (let k = 0; k < 6 + ppl.length * 2; k++) add(dwx(D, ar.x + 1 + Math.random() * (ar.w - 2)), dwz(D, ar.z + 1 + Math.random() * (ar.h - 2)), 2.8, 1.5 + Math.random() * 1.4, 0.25);
  if (kind === 'nova') add(b.x, b.z, 10, 2.8, 0.45);
  if (kind === 'pull') add(b.x, b.z, 7, 3.2, 0.4);
  UI.msg({ mark: `${R.name} marks you — move out of the red circle!`, rain: `${R.name} calls down a barrage!`, nova: `${R.name} gathers power — get AWAY!`, pull: `${R.name} summons a storm — get INSIDE the green ring!` }[kind], kind === 'pull' ? '#8fe38f' : '#ff9a6a');
}
function raidResolve(tg) {
  const R = raidOf(); if (!R || G.dead || !P || P.hp <= 0) return;
  const inside = dist2(tg.x, tg.z, P.x, P.z) < tg.r * tg.r, hit = tg.kind === 'pull' ? !inside : inside;
  emit(tg.x, DUN_Y + 0.3, tg.z, tg.kind === 'rain' || tg.kind === 'mark' ? 26 : 60, EL[R.el].col, { speed: tg.r * 0.9, up: 4, life: 0.7, size: 0.3 });
  if (tg.kind !== 'rain') UI.shakeT = Math.max(UI.shakeT || 0, 0.3);
  if (hit) { const st = pStats(); applyHit({ team: 'enemy', status: {}, element: R.el }, P, st.maxHp * tg.frac * (60 + st.def) / 60, { element: R.el, noCrit: true }); }
}
function raidWin(A) {
  if (A.looted) return; A.looted = true; A.state = 1;
  const R = RAIDS[A.k], wk = raidWeek(); P.raidLock = P.raidLock || {}; P.raidClears = P.raidClears || {};
  const first = P.raidLock[R.id] !== wk, featured = R.season === seasonIdx(); P.raidLock[R.id] = wk; P.raidClears[R.id] = (P.raidClears[R.id] || 0) + 1;
  const lv = A.lv || raidLevel(R), gold = Math.round(lv * 60 * (first ? 2 : 0.6) * (featured ? 1.5 : 1)), got = [];
  const give = (x, n = 1) => { const left = addItem(P, x, n); if (left) G.loots.push({ x: P.x, z: P.z + 1, y: P.y, items: [[x, left === true ? 1 : left]], gold: 0, t: 0, life: 900 }); got.push(typeof x === 'string' ? `${n}× ${ITEMS[x].icon} ${ITEMS[x].name}` : `${x.icon} <b>${esc(x.name)}</b>`); };
  P.gold += gold;
  const gk = Object.keys(GEM_KINDS);
  give(`gem_${rnd1(gk)}_3`, first ? 2 : 1); give('arcane_dust', first ? 14 : 5); if (first) give('star_metal', 2);
  if (Math.random() < (first ? 0.45 : 0.08) + (featured ? 0.25 : 0)) give(raidWeapon(R));
  if (Math.random() < (first ? 0.65 : 0.15) + (featured ? 0.2 : 0)) give(raidArmor(R));
  if (first && typeof makeMythicCodex === 'function' && Math.random() < 0.08 + (featured ? 0.05 : 0)) { const evo = Object.keys(EVOLUTIONS); give(makeMythicCodex(evo[(Math.random() * evo.length) | 0])); }
  achEvent('raidWin'); AUDIO.sfx('ach', 1);
  ultBanner('VICTORY', R.name);
  UI.msg(`🏆 ${R.name} defeated!${first ? ' First clear this week!' : ' (Already cleared this week — reduced rewards.)'}${featured ? ` ${SEASONS[R.season].icon} Featured raid bonus!` : ''} +${fmtNum(gold)}g, ${got.join(', ')}`, '#ffd34a');
  UI.toast(`🏆 Raid cleared! Leave by the entrance stairs.`, '#ffd34a');
}
function raidWeapon(R) {
  const ws = CLASS_WEAPONS[P.cls], w = makeWeapon(ws[(Math.random() * ws.length) | 0], MAX_TIER);
  const nm = (WEAPON_DEFS[w.wtype] && WEAPON_DEFS[w.wtype].label) || 'Blade';
  w.name = `${R.weapon} ${nm}`; w.atk = Math.round((w.atk || 10) * 1.3); w.sockets = 3; w.gems = []; w.raid = R.id; w.grade = 'mythic'; w.value = Math.round((w.value || 100) * 3);
  w.bonus = w.bonus || {}; for (const k of [rnd1(BONUS_STATS), rnd1(BONUS_STATS)]) w.bonus[k] = (w.bonus[k] || 0) + 8;
  return w;
}
function raidArmor(R) {
  const slots = ['head', 'body', 'feet', 'acc'].concat(CLASS_SHIELD[P.cls] ? ['shield'] : []), sl = rnd1(slots), a = makeArmor(sl, MAX_TIER);
  a.name = `${R.armor} ${{ head: 'Helm', body: 'Mail', feet: 'Greaves', acc: 'Amulet', shield: 'Aegis' }[sl]}`; if (a.def) a.def = Math.round(a.def * 1.3); a.sockets = 2; a.gems = []; a.raid = R.id; a.grade = 'mythic'; a.value = Math.round((a.value || 100) * 3);
  a.bonus = a.bonus || {}; const k = rnd1(BONUS_STATS); a.bonus[k] = (a.bonus[k] || 0) + 6;
  return a;
}
function raidTick(dt) {
  // notice for guests when the host opens a raid
  if (NET.isGuest() && NET.hostDun && NET.hostDun[0] >= RAID_IDX0 && !G.dun && _raidNotice !== NET.hostDun[0]) { _raidNotice = NET.hostDun[0]; const R = RAIDS[NET.hostDun[0] - RAID_IDX0]; if (R && !R.hidden) UI.toast(`${R.icon} The host started a raid on ${R.name}! Join from any waystone.`, '#ff8a5a'); }
  if (!NET.hostDun) _raidNotice = -1;
  const A = G.dun && G.dun.raid, R = raidOf();
  // telegraph countdown (everyone)
  for (let i = RAID_TG.length - 1; i >= 0; i--) { const tg = RAID_TG[i]; tg.t -= dt; if (tg.t <= 0) { RAID_TG.splice(i, 1); if (A) raidResolve(tg); } }
  if (!A || !DUNM) return;
  if (NET.isGuest()) {
    const H = RAID_HOST;
    if (H && H[0] === A.k) {
      for (const d of H[4] || []) { const id = num(d[0]); if (_raidSeen.has(id)) continue; _raidSeen.add(id); RAID_TG.push({ id, kind: RAID_KINDS[num(d[1])] || 'mark', x: num(d[2]), z: num(d[3]), r: clamp(num(d[4]), 0.5, 20), t: clamp(num(d[5]), 0, 5), max: clamp(num(d[5]), 0.1, 5), frac: clamp(num(d[6]), 0, 80) / 100 }); }
      if (H[1] === 1 && !A.looted) raidWin(A);
      for (const e of G.ents) if (e.mirror && !e._rf && (e.boss || RAID_BOSS_NIDS.has(e.nid))) { e._rf = 1; const sc = R.scale, DB = { id: 'raid_' + R.id, name: R.name, scale: sc, type: e.type, element: R.el }, bs = bossStats(DB, e.lv); Object.assign(e, { boss: DB, name: R.name, maxHp: bs.maxHp, hp: bs.maxHp, def: bs.def }); e.model.scl = [sc, sc, sc]; e.r = MONSTERS[e.type].size * 0.55 * sc * 0.85; }
      for (const e of G.ents) if (e.mirror && e.boss) e.raidShield = !!H[2];
    }
    return;
  }
  const ar = DUNM.F.arena, D = G.dun.D;
  if (!A.started) { if (P.z < D.oz + (ar.z + ar.h) * DCS - 2 || NET.agents().some(a => a.z < D.oz + (ar.z + ar.h) * DCS - 2 && a.x > 5500)) raidSpawnBoss(A, R); return; }
  const b = A.boss; if (A.state !== 0) return;
  if (!b || b.dead) { raidWin(A); return; }
  A.fightT += dt;
  if (!A.enr && A.fightT > 330) { A.enr = 1; b.atk *= 1.8; UI.toast(`😡 ${R.name} is ENRAGED!`, '#ff3a2a'); AUDIO.sfx('roar', 1); }
  const f = b.hp / b.maxHp, n = raidParty();
  if (!A.p1 && f < 0.7) { A.p1 = 1; raidAdds(A, R, 2 + n, 1); UI.msg(`${R.name} calls its brood!`, '#ff9a6a'); }
  if (!A.p2 && f < 0.5) {
    A.p2 = 1; b.raidShield = true; A.crystals = [];
    for (let k = 0; k < 3; k++) { const a = k / 3 * 6.28 + 0.5, x = dwx(D, ar.cx) + Math.cos(a) * 10, z = dwz(D, ar.cz) + Math.sin(a) * 8; const c = spawnMonster('wisp', x, z, A.lv, R.el, 'enemy', {}); Object.assign(c, { dun: true, raidAdd: true, ward: true, spd: 0, atk: 0, name: '💎 Ward Crystal', maxHp: Math.round(b.maxHp * 0.035), xp: 0 }); c.hp = c.maxHp; c.homeX = x; c.homeZ = z; A.crystals.push(c); }
    UI.toast(`🛡️ ${R.name} is shielded — destroy the 3 Ward Crystals!`, '#9fd8ff');
  }
  if (b.raidShield && A.crystals && A.crystals.every(c => c.dead)) { b.raidShield = false; b.raidVuln = 9; b.status.stun = 5; UI.toast(`💥 The shield shatters! ${R.name} is stunned and vulnerable!`, '#ffd34a'); emit(b.x, DUN_Y + 2, b.z, 80, [0.7, 0.9, 1], { speed: 8, up: 5, life: 1 }); }
  if (b.raidVuln > 0) b.raidVuln -= dt;
  if (!A.p3 && f < 0.3) { A.p3 = 1; raidAdds(A, R, 3 + n, 2); UI.msg(`${R.name} unleashes its champions!`, '#ff6a4a'); }
  if (b.status.stun > 0) return;
  A.cd -= dt;
  if (A.cd <= 0) { raidMech(A, R, R.mech[A.mi++ % R.mech.length]); A.cd = (A.enr ? 4.5 : 8 - (1 - f) * 2.5) * (R.hard ? 0.7 : 1); }
}
{
  const _up = updateProjs;
  updateProjs = function (dt) { const r = _up.apply(this, arguments); try { if (G.started && P) raidTick(dt); } catch (e) { console.error(e); } return r; };
  const _da = drawActors;
  drawActors = function (list) {
    const r = _da(list);
    if (R.pass !== 'shadow' && RAID_TG.length && G.dun) for (const tg of RAID_TG) {
      const k = clamp(1 - tg.t / tg.max, 0, 1), y = DUN_Y + 0.12;
      if (tg.kind === 'pull') { rings.flat(tg.x, y, tg.z, tg.r, [0.3, 1, 0.4, 0.55 + k * 0.4]); rings.flat(tg.x, y + 0.01, tg.z, tg.r * (1.6 - k * 0.6), [1, 0.3, 0.2, 0.25 + k * 0.4]); }
      else { rings.flat(tg.x, y, tg.z, tg.r, [1, 0.25, 0.12, 0.4 + k * 0.5]); rings.flat(tg.x, y + 0.01, tg.z, tg.r * k, [1, 0.5, 0.2, 0.35 + k * 0.35]); }
    }
    return r;
  };
  const _pl = NET.payload;
  NET.payload = function () {
    const g = _pl.call(this);
    if (this.isHost()) { const A = G.dun && G.dun.raid; g.raid = A ? [A.k, A.state, A.boss && A.boss.raidShield ? 1 : 0, A.enr, RAID_TG.slice(-16).map(t => [t.id, RAID_KINDS.indexOf(t.kind), r1(t.x), r1(t.z), r1(t.r), r2(t.t), Math.round(t.frac * 100)])] : 0; }
    return g;
  };
  const _nu = NET.update;
  NET.update = function (dt) { _nu.call(this, dt); RAID_HOST = null; RAID_BOSS_NIDS.clear(); if (this.isGuest()) for (const k in this.remote) { const p = this.remote[k].p; if (p.role === 'host') { RAID_HOST = Array.isArray(p.raid) ? p.raid : null; if (Array.isArray(p.mons)) for (const d of p.mons) if (Array.isArray(d) && (num(d[8]) & 64)) RAID_BOSS_NIDS.add(num(d[0])); } } };
  // Raid Gate at every waystone
  const _tp = UI.travelPanel;
  UI.travelPanel = function (from) {
    _tp.call(this, from);
    const d = this.modal.querySelector('.list'); if (!d) return;
    d.appendChild(h('h4', '', '⚔️ Raid Gate'));
    d.appendChild(h('p', 'dim', `Huge bosses for 2–4 players (soloable for the brave). The boss scales to your party. Full rewards once per boss per week; the ${SEASONS[seasonIdx()].icon} featured raid of the season gives bonus loot. ${NET.isGuest() ? 'The host leads raids: once they enter, join them here.' : ''}`));
    const wk = raidWeek();
    RAIDS.forEach((Rd, k) => {
      if (Rd.hidden) return;
      const done = (P.raidLock || {})[Rd.id] === wk, feat = Rd.season === seasonIdx(), hostIn = NET.isGuest() && NET.hostDun && NET.hostDun[0] === RAID_IDX0 + k;
      const row = h('div', 'row' + (NET.isGuest() && !hostIn ? ' off' : ''), `<span class="big">${Rd.icon}</span><div><b>${Rd.name}${feat ? ` <span style="color:#ffd34a">${SEASONS[Rd.season].icon} featured</span>` : ''}</b><small>${Rd.desc}</small><small>Recommended level ${Rd.lv}+ · ${EL[Rd.el].icon} ${EL[Rd.el].name} · ${done ? '✅ cleared this week (reduced loot)' : '🎁 weekly reward available'} · cleared ${(P.raidClears || {})[Rd.id] || 0}× · drops Mythic-grade ${Rd.weapon} weapons & ${Rd.armor} armour</small></div>`);
      row.appendChild(this.btn(hostIn ? '⚔️ Join the host' : NET.isGuest() ? 'Host leads' : '⚔️ Enter', () => startRaid(k), hostIn || !NET.isGuest() ? (P.lv >= Rd.lv - 5 ? 'gold small' : 'small') : 'small off'));
      d.appendChild(row);
    });
  };
}
