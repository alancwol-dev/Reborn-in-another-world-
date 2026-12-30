// ============================================================================
//  ENEMY MOVESETS — every monster now has two to four special attacks picked
//  from what it is: pack hunters pounce and howl, brutes slam and send
//  shockwaves, bugs spit venom, web you and call their brood, casters rain
//  spells and blink behind you, drakes breathe fire, raiders flurry, cleave
//  and raise their guard, bats and vampires drain life… Area attacks are
//  telegraphed with a red circle on the ground — step out before it fills.
//  Any monster below 35% health becomes enraged and attacks faster.
// ============================================================================
const ETG = []; let _etgId = 1, ETG_HOST = null; const _etgSeen = new Set();
const etgY = (x, z) => inDun(x) ? DUN_Y : groundY(x, z);
const MV_RX = {
  dragon: /drake|dragon|wyvern|salamander|wyrm/i,
  pack: /wolf|hound|fox|hyena|jackal|warg|coyote|\bdog|cat\b|lynx|panther|tiger|lion|raptor|leopard|jaguar/i,
  brute: /bear|troll|ogre|yeti|giant|gorilla|\bape|minotaur|titan|golem|colossus|treant|behemoth|cyclops|gargoyle/i,
  charger: /boar|rhino|bull|mammoth|\bram\b|elk|moose|deer|horse|bison|tortoise|turtle|stag|ox\b/i,
  bug: /spider|scorp|centipede|mantis|\bant\b|wasp|hornet|\bbee\b|tick\b|crawler|beetle|locust|scarab/i,
  slime: /slime|ooze|jelly|blob|\bgel\b|mimic/i,
  flyer: /hawk|bat\b|harpy|bird|crow|raven|owl|eagle|moth|griffin|griffon|vulture|roc\b/i,
  serpent: /serpent|snake|naga|eel|worm|basilisk|lizard|croc|gator|cobra|viper|hydra/i,
  caster: /wisp|mage|shaman|cultist|witch|lich|imp\b|spirit|ghost|wraith|banshee|shade|spectre|specter|necro|sorc|priest|druid|elemental|fae|pixie|sprite|wizard|seer|oracle|harlequin/i,
  fighter: /bandit|raider|knight|soldier|pirate|orc|goblin|skeleton|zombie|outlaw|cutthroat|guard|warrior|brigand|thug|gladiator|samurai|ninja|assassin|mercenary|deserter|poacher|smuggler|nomad|corsair/i,
  drain: /bat\b|vampire|ghoul|leech|lamprey|mosquito/i,
};
const MOVESETS = {
  dragon: ['breath', 'slam', 'barrage'], pack: ['pounce', 'flurry', 'howl'], brute: ['slam', 'cleave', 'shockwave'], charger: ['charge', 'slam', 'guard'],
  bug: ['spit', 'web', 'pounce', 'brood'], slime: ['spit', 'slam', 'brood'], flyer: ['dive', 'volley'], serpent: ['spit', 'pounce', 'flurry'],
  caster: ['barrage', 'blink', 'volley', 'mend'], fighter: ['flurry', 'cleave', 'guard', 'howl'], archer: ['volley', 'barrage', 'blink'],
  ranged: ['volley', 'barrage'], melee: ['flurry', 'cleave', 'pounce'],
};
const _mvCache = {};
function monMoves(e) {
  if (_mvCache[e.type]) return _mvCache[e.type];
  const M = MONSTERS[e.type] || {}, txt = `${e.type} ${M.name || ''} ${M.base || ''}`;
  let arch = null; for (const k of ['dragon', 'pack', 'brute', 'charger', 'bug', 'slime', 'flyer', 'serpent', 'caster', 'fighter']) if (MV_RX[k].test(txt)) { arch = k; break; }
  if (arch === 'fighter' && M.ranged) arch = 'archer';
  if (!arch) arch = M.ranged ? (M.arrow ? 'archer' : 'ranged') : 'melee';
  let mv = MOVESETS[arch].slice();
  if (MV_RX.drain.test(txt)) mv.unshift('leech');
  if (M.ranged && !mv.includes('volley')) mv.push('volley');
  if (M.charge && !mv.includes('charge')) mv.push('charge');
  return (_mvCache[e.type] = { arch, moves: mv });
}
const EL_RAIN = { fire: 'Meteor Shower', water: 'Hailstorm', earth: 'Rockfall', wind: 'Lightning Storm', light: 'Holy Rain', dark: 'Shadow Rain', none: 'Arcane Rain' };
function moveName(k, arch, el) {
  if (k === 'spit') return arch === 'slime' ? 'Acid Spit' : 'Venom Spit';
  if (k === 'volley') return arch === 'flyer' ? 'Feather Storm' : arch === 'archer' ? 'Volley' : arch === 'caster' ? 'Spell Volley' : 'Volley';
  if (k === 'barrage') return arch === 'archer' ? 'Arrow Rain' : EL_RAIN[el || 'none'];
  if (k === 'pounce') return arch === 'bug' ? 'Leap' : arch === 'serpent' ? 'Strike' : 'Pounce';
  if (k === 'howl') return arch === 'fighter' ? 'Rally Cry' : 'Howl';
  if (k === 'breath') return `${{ fire: 'Fire', water: 'Frost', earth: 'Sand', wind: 'Storm', light: 'Radiant', dark: 'Shadow' }[el] || 'Fire'} Breath`;
  return { flurry: 'Flurry', slam: 'Ground Slam', cleave: 'Cleave', shockwave: 'Shockwave', charge: 'Charge', web: 'Web Shot', brood: 'Call the Brood', dive: 'Dive', blink: 'Blink Strike', mend: 'Dark Mending', guard: 'Guard', leech: 'Life Drain' }[k] || k;
}
// a telegraphed circle that hurts whoever is inside when it fills
function etgAdd(e, x, z, r, t, mult, o = {}) {
  const el = o.el || e.element || 'none'; if (e.lv < 10 && !e.boss) t *= 1.45 - e.lv * 0.045;   // slower wind-ups for beginners
  ETG.push({ kind: o.kind || 0, r0: o.r0 || 0, frac: o.frac || 0, pool: o.pool || 0, id: _etgId++, x, z, r, t, max: t, dmg: Math.round(e.atk * mult), el, eff: o.eff || null, nid: e.nid == null ? -1 : e.nid, src: e, type: e.type });
}
function etgResolve(tg) {
  const col = tg.el !== 'none' && EL[tg.el] ? EL[tg.el].col : [1, 0.55, 0.3];
  emit(tg.x, etgY(tg.x, tg.z) + 0.3, tg.z, Math.round(10 + tg.r * 6), col, { speed: tg.r * 1.1, up: 3, life: 0.6, size: 0.28 });
  const src = tg.src && !tg.src.dead && !tg.src.visual ? tg.src : { team: 'enemy', status: {}, type: tg.type, element: tg.el };
  if (tg.pool && typeof HAZ !== 'undefined') HAZ.push({ x: tg.x, z: tg.z, r: tg.r * 0.9, t: tg.pool, el: tg.el, cd: 0.5 });
  const caught = (x, z, pad) => { const d = Math.sqrt(dist2(tg.x, tg.z, x, z)); return tg.kind === 2 ? d > tg.r && d < 32 : d < tg.r + pad && (tg.kind !== 1 || d > tg.r0); };
  if (P && !G.dead && P.hp > 0 && G.scene === 'world' && caught(P.x, P.z, tg.kind ? 0 : 0.35)) if (tg.frac) { mechHurt(tg.frac * (DIFF().dmg > 1 ? 1 + (DIFF().dmg - 1) * 0.4 : DIFF().dmg), tg.el, tg.dmg * 0.6); if (tg.eff) applyStatus(P, tg.eff, tg.dmg, src); } else applyHit(src, P, tg.dmg, { element: tg.el, eff: tg.eff, noCrit: true });
  if (!NET.isGuest()) for (const a of G.ents) if (a.team === 'ally' && !a.faint && !a.dead && caught(a.x, a.z, a.r || 0.5)) applyHit(src, a, tg.dmg * (tg.frac ? 0.3 : 1), { element: tg.el, eff: tg.eff, noCrit: true });
}
const mvShout = (e, k) => UI.float(e.x, e.y + 2.2 + (e.r || 0.5), e.z, `${moveName(k, monMoves(e).arch, e.element)}!`, '#ffb37a');
const MOVE_FN = {
  pounce: { min: 1.5, max: 9, run(e, t) { const a = Math.atan2(t.x - e.x, t.z - e.z); e.rot = a; G.pending.push({ t: 0.35, fn: () => { if (e.dead) return; const f = Math.min(22, 8 + Math.sqrt(dist2(t.x, t.z, e.x, e.z)) * 1.6); e.kx = Math.sin(a) * f; e.kz = Math.cos(a) * f; emit(e.x, e.y + 0.4, e.z, 10, [0.9, 0.85, 0.7], { speed: 2, up: 1, life: 0.4 }); G.pending.push({ t: 0.3, fn: () => { if (!e.dead && dist2(t.x, t.z, e.x, e.z) < (2.2 + (e.r || 0.5)) ** 2) applyHit(e, t, e.atk * 1.5, { knock: 3, dir: a }); } }); } }); } },
  dive: { min: 1.5, max: 11, run(e, t) { MOVE_FN.pounce.run(e, t); } },
  flurry: { min: 0, max: 3.6, run(e, t) { for (let k = 0; k < 3; k++) G.pending.push({ t: 0.25 + k * 0.2, fn: () => { if (e.dead || e.status.stun > 0) return; e.attackT = 1; if (dist2(t.x, t.z, e.x, e.z) < (2.4 + (e.r || 0.5)) ** 2) applyHit(e, t, e.atk * 0.6, { element: 'none' }); } }); } },
  slam: { min: 0, max: 5, run(e, t) { etgAdd(e, e.x, e.z, 2.6 + (e.r || 0.5) * 1.6, 0.95, 1.7, { eff: { slow: 1.5 } }); G.pending.push({ t: 0.95, fn: () => { if (!e.dead) { e.attackT = 1; UI.shakeT = Math.max(UI.shakeT || 0, dist2(P.x, P.z, e.x, e.z) < 100 ? 0.25 : 0); } } }); } },
  cleave: { min: 0, max: 4.2, run(e, t) { const a = Math.atan2(t.x - e.x, t.z - e.z), d = 1.4 + (e.r || 0.5); e.rot = a; etgAdd(e, e.x + Math.sin(a) * d, e.z + Math.cos(a) * d, 2.3 + (e.r || 0.5) * 0.6, 0.6, 1.35); } },
  shockwave: { min: 1.5, max: 12, run(e, t) { const a = Math.atan2(t.x - e.x, t.z - e.z); e.rot = a; for (let k = 1; k <= 6; k++) etgAdd(e, e.x + Math.sin(a) * k * 2, e.z + Math.cos(a) * k * 2, 1.5, 0.55 + k * 0.14, 1.1, { el: e.element || 'earth' }); } },
  breath: { min: 0, max: 7.5, run(e, t) { const a = Math.atan2(t.x - e.x, t.z - e.z), el = e.element && e.element !== 'none' ? e.element : 'fire'; e.rot = a; for (let k = 0; k < 4; k++) { const d = 2 + k * 1.6 + (e.r || 0.5); etgAdd(e, e.x + Math.sin(a) * d, e.z + Math.cos(a) * d, 1.3 + k * 0.4, 0.75, 1.0, { el, eff: el === 'fire' ? { burn: 3 } : el === 'water' ? { chill: 3 } : el === 'dark' ? { weaken: 3 } : null }); } } },
  barrage: { min: 2, max: 15, run(e, t) { const n = 3 + (e.elite ? 1 : 0); for (let k = 0; k < n; k++) { const j = k === 0 ? 0 : 2.6; etgAdd(e, t.x + (Math.random() - 0.5) * j * 2, t.z + (Math.random() - 0.5) * j * 2, 2.1, 1.1 + k * 0.25, 1.15, { el: e.element || 'none' }); } } },
  spit: { min: 0, max: 13, run(e, t) { const a0 = Math.atan2(t.x - e.x, t.z - e.z); for (let k = -1; k <= 1; k++) { const a = a0 + k * 0.22; if (NET.isHost()) NET.queueMonShot(e, a); fireProj(e, e.x, e.y + 0.8, e.z, a, { speed: 15, dmg: e.atk * 0.7, element: e.element || 'none', size: 0.35, range: 14, col: monMoves(e).arch === 'slime' ? [0.6, 1, 0.3] : [0.5, 0.9, 0.2], eff: { poison: 4 } }); } } },
  volley: { min: 1.5, max: 14, run(e, t) { const a0 = Math.atan2(t.x - e.x, t.z - e.z), n = 5; for (let k = 0; k < n; k++) { const a = a0 - 0.45 + 0.9 * k / (n - 1); if (NET.isHost()) NET.queueMonShot(e, a); fireProj(e, e.x, e.y + 1.2, e.z, a, MONSTERS[e.type].arrow ? { speed: 24, dmg: e.atk * 0.6, size: 0.3, arrow: true, range: 16 } : { speed: 16, dmg: e.atk * 0.6, element: e.element || 'none', size: 0.35, range: 15 }); } } },
  web: { min: 0, max: 12, run(e, t) { const a = Math.atan2(t.x - e.x, t.z - e.z); if (NET.isHost()) NET.queueMonShot(e, a); fireProj(e, e.x, e.y + 0.8, e.z, a, { speed: 13, dmg: e.atk * 0.4, size: 0.6, range: 14, col: [0.95, 0.95, 0.9], eff: { slow: 4 } }); } },
  charge: { min: 4, max: 11, run(e, t) { e.charge = 0.9; e.atkCd = 2.5; } },
  blink: { min: 3.5, max: 14, run(e, t) { emit(e.x, e.y + 1, e.z, 20, [0.6, 0.4, 1], { speed: 3, up: 2, life: 0.5 }); const a = (t.rot || 0) + Math.PI + (Math.random() - 0.5); const nx = t.x + Math.sin(a) * 2.2, nz = t.z + Math.cos(a) * 2.2; if (inDun(nx) || groundY(nx, nz) > -0.5) { e.x = nx; e.z = nz; } emit(e.x, e.y + 1, e.z, 20, [0.6, 0.4, 1], { speed: 3, up: 2, life: 0.5 }); AUDIO.sfx('poof', 0.4); G.pending.push({ t: 0.3, fn: () => { if (!e.dead && dist2(t.x, t.z, e.x, e.z) < 16) { e.attackT = 1; applyHit(e, t, e.atk * 1.4, { element: e.element || 'none' }); } } }); } },
  mend: { min: 0, max: 30, ok(e) { return G.ents.some(o => o.team === 'enemy' && !o.dead && o.hp < o.maxHp * 0.7 && dist2(o.x, o.z, e.x, e.z) < 100); }, run(e) { for (const o of G.ents) if (o.team === 'enemy' && !o.dead && !o.mirror && dist2(o.x, o.z, e.x, e.z) < 100) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.15); emit(o.x, o.y + 0.8, o.z, 10, [0.6, 0.3, 0.9], { speed: 1, up: 2.5, life: 0.8 }); } } },
  howl: { min: 0, max: 30, ok(e) { return !(e._howlT > 0); }, run(e) { for (const o of G.ents) if (o.team === 'enemy' && !o.dead && !o.mirror && !(o._howlT > 0) && dist2(o.x, o.z, e.x, e.z) < 144) { o._atk0 = o.atk; o.atk *= 1.3; o._spd0 = o.spd; o.spd *= 1.2; o._howlT = 8; emit(o.x, o.y + 1.5, o.z, 12, [1, 0.4, 0.2], { speed: 1.5, up: 2, life: 0.6 }); } AUDIO.sfx('roar', 0.5); } },
  guard: { min: 0, max: 8, ok(e) { return !(e._guard > 0) && e.hp < e.maxHp * 0.85; }, run(e) { e._guard = 4; emit(e.x, e.y + 1, e.z, 16, [0.7, 0.8, 1], { speed: 1.5, up: 1.5, life: 0.6 }); } },
  leech: { min: 0, max: 3.4, run(e, t) { G.pending.push({ t: 0.3, fn: () => { if (e.dead || dist2(t.x, t.z, e.x, e.z) > (2.6 + (e.r || 0.5)) ** 2) return; e.attackT = 1; const d = applyHit(e, t, e.atk * 1.25, { element: 'dark' }); if (d > 0) { e.hp = Math.min(e.maxHp, e.hp + d * 0.8 + e.maxHp * 0.05); emit(t.x, (t.y || 0) + 1, t.z, 10, [0.8, 0.1, 0.2], { speed: 2, up: 1, life: 0.5 }); } } }); } },
  brood: { min: 0, max: 14, ok(e) { return (e._brood || 0) < 2 && !e.boss && !e.minion && G.ents.filter(o => o.minion && !o.dead).length < 12; }, run(e) {
    e._brood = (e._brood || 0) + 1;
    for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28, x = e.x + Math.sin(a) * 1.6, z = e.z + Math.cos(a) * 1.6; const m = spawnMonster(e.type, x, z, Math.max(1, e.lv - 3), e.element, 'enemy'); if (!m) continue; m.minion = true; m.xp = Math.max(1, Math.round(m.xp * 0.1)); m.maxHp = Math.round(m.maxHp * 0.4); m.hp = m.maxHp; m.atk *= 0.6; m.target = e.target; m.mvCd = 6; if (e.dun) { m.dun = true; m.homeX = e.homeX; m.homeZ = e.homeZ; } emit(x, m.y + 0.5, z, 12, [0.7, 0.9, 0.5], { speed: 1.5, up: 2, life: 0.5 }); }
  } },
};
function moveTick(e, dt) {
  if (e.dead || e.mirror || e.team !== 'enemy' || e.duel || e.raid || e.summon) return;
  const M = MONSTERS[e.type]; if (!M || M.passive || M.companion) return;
  if (e._howlT > 0) { e._howlT -= dt; if (e._howlT <= 0) { if (e._atk0) e.atk = e._atk0; if (e._spd0) e.spd = e._spd0; } }
  if (e._guard > 0) { e._guard -= dt; if (Math.random() < dt * 8) emit(e.x, e.y + 1, e.z, 1, [0.7, 0.8, 1], { spread: e.r || 0.6, up: 0.4, life: 0.5, size: 0.15, grav: 0 }); }
  if (!e._enraged && e.hp < e.maxHp * 0.35 && e.hp > 0 && e.target) { e._enraged = true; e.cdMul = (e.cdMul || 1) * 0.65; e.spd *= 1.15; UI.float(e.x, e.y + 2.4 + (e.r || 0.5), e.z, '😡 Enraged!', '#ff6a4a'); }
  if (e.status.stun > 0 || e.status.freeze > 0 || !e.target || e.charge > 0) return;
  if (e.mvCd == null) e.mvCd = 2 + Math.random() * 3;
  e.mvCd -= dt; if (e.mvCd > 0) return;
  const t = e.target, d = Math.sqrt(dist2(t.x, t.z, e.x, e.z)), mm = monMoves(e);
  const list = (e.lv < 4 ? mm.moves.slice(0, 1) : e.lv < 9 && !e.boss ? mm.moves.slice(0, 2) : mm.moves).filter(k => { const F = MOVE_FN[k]; return F && d >= F.min && d <= F.max + (e.r || 0.5) && (!F.ok || F.ok(e)); });
  if (!list.length) { e.mvCd = 0.6; return; }
  const k = list[(Math.random() * list.length) | 0];
  e.mvCd = (4 + Math.random() * 3) * (e.elite ? 0.8 : 1) * (e.boss ? 1.5 : 1) * (e.lv < 4 ? 2 : e.lv < 10 ? 1.5 : 1) * (e._enraged ? 0.75 : 1);
  e.attackT = 1; mvShout(e, k);
  MOVE_FN[k].run(e, t);
}
{
  const _um = updateMonster;
  updateMonster = function (e, dt) { const r = _um.apply(this, arguments); try { moveTick(e, dt); } catch (err) { console.error(err); } return r; };
  // guard halves incoming damage
  const _ah = applyHit;
  applyHit = function (src, tgt, base, opt) { if (tgt && tgt._guard > 0 && tgt.team === 'enemy') { base *= 0.45; if (Math.random() < 0.3) UI.float(tgt.x, (tgt.y || 0) + 2.4, tgt.z, '🛡️', '#bcd'); } return _ah.call(this, src, tgt, base, opt); };
  // brood minions give no loot
  const _dl = dropLoot; dropLoot = function (e) { if (e && e.minion) return; return _dl.apply(this, arguments); };
  // telegraph countdown (every client resolves its own player)
  const _up = updateProjs;
  updateProjs = function (dt) {
    const r = _up.apply(this, arguments);
    try {
      if (NET.isGuest() && ETG_HOST) for (const d of ETG_HOST) { const id = num(d[0]); if (_etgSeen.has(id)) continue; _etgSeen.add(id); if (_etgSeen.size > 3000) _etgSeen.clear(); const tt = clamp(num(d[4]), 0, 4); ETG.push({ id, x: num(d[1]), z: num(d[2]), r: clamp(num(d[3]), 0.3, 27), kind: clamp(num(d[10]) | 0, 0, 2), r0: clamp(num(d[11]), 0, 20), frac: clamp(num(d[12]), 0, 0.7), pool: clamp(num(d[13]), 0, 12), t: tt, max: Math.max(0.1, clamp(num(d[8]), 0.1, 4)), dmg: clamp(num(d[5]), 0, 1e7), el: ELEMENTS[num(d[6])] || 'none', eff: decodeEff(d[7]), type: MON_TYPES[num(d[9])] || null, src: null }); }
      for (let i = ETG.length - 1; i >= 0; i--) { const tg = ETG[i]; tg.t -= dt; if (tg.t <= 0) { ETG.splice(i, 1); etgResolve(tg); } }
      if (G.scene !== 'world' && ETG.length) ETG.length = 0;
    } catch (err) { console.error(err); }
    return r;
  };
  const _da = drawActors;
  drawActors = function (list) {
    const r = _da(list);
    if (R.pass !== 'shadow' && ETG.length) for (const tg of ETG) {
      if (dist2(tg.x, tg.z, P.x, P.z) > 70 * 70) continue;
      const k = clamp(1 - tg.t / tg.max, 0, 1), y = etgY(tg.x, tg.z) + 0.12, c = tg.el !== 'none' && EL[tg.el] ? EL[tg.el].col : [1, 0.5, 0.2];
      if (tg.kind === 2) { rings.flat(tg.x, y + 0.02, tg.z, tg.r, [0.3, 1, 0.4, 0.95]); rings.flat(tg.x, y + 0.02, tg.z, tg.r * 0.8, [0.3, 1, 0.4, 0.5]); decals.flat(tg.x, y, tg.z, tg.r, [0.2, 0.9, 0.3, 0.25]); rings.flat(tg.x, y, tg.z, tg.r + (1 - k) * 14, [1, 0.25, 0.15, 0.4 + k * 0.5]); continue; }
      if (tg.kind === 1) { rings.flat(tg.x, y, tg.z, tg.r, [1, 0.22, 0.12, 0.8]); for (let q = 0; q < 4; q++) rings.flat(tg.x, y, tg.z, tg.r0 + (tg.r - tg.r0) * ((q + k) / 4), [1, 0.3, 0.15, 0.25 + k * 0.45]); rings.flat(tg.x, y + 0.02, tg.z, tg.r0 - 0.15, [0.3, 1, 0.4, 0.9]); continue; }
      rings.flat(tg.x, y, tg.z, tg.r, [1, 0.22, 0.12, 0.35 + k * 0.5]);
      rings.flat(tg.x, y + 0.01, tg.z, tg.r * k, [c[0], c[1], c[2], 0.35 + k * 0.4]);
    }
    return r;
  };
  const _pl = NET.payload;
  NET.payload = function () { const g = _pl.call(this); if (this.isHost()) g.etg = ETG.slice(-44).map(t => [t.id, r1(t.x), r1(t.z), r1(t.r), r2(t.t), t.dmg, ELEMENTS.indexOf(t.el), effCode(t.eff), r2(t.max), MON_TYPES.indexOf(t.type), t.kind, r1(t.r0), r2(t.frac), t.pool]); return g; };
  const _nu = NET.update;
  NET.update = function (dt) { _nu.call(this, dt); ETG_HOST = null; if (this.isGuest()) for (const k in this.remote) { const p = this.remote[k].p; if (p.role === 'host' && Array.isArray(p.etg)) ETG_HOST = p.etg; } };
}
