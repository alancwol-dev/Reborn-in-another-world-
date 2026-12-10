// ============================================================================
//  ENEMY STATUS ATTACKS — monsters can now poison, make you bleed, set you on
//  fire, chill you (three chills freeze you solid) and curse you. Which ones a
//  monster uses comes from what it is: spiders and serpents poison, wolves and
//  bandits cut, frost creatures chill and freeze, fire creatures burn, dark
//  ones curse. Elites and bosses inflict them more often.
//  Settings → "Enemy status attacks" (On / Mild / Off).
// ============================================================================
const AFFLICT_RX = {
  poison: /spider|scorp|serpent|snake|viper|cobra|toad|frog|wasp|hornet|bee\b|slime|ooze|fung|shroom|plague|rot|venom|bog|swamp|basilisk|hydra|centipede|poison|leech|mire|blight|spore|naga|lurker|crawler/i,
  bleed: /wolf|bear|hound|bandit|raider|blade|claw|tiger|lion|panther|lynx|raptor|boar|shark|croc|gator|reaper|assassin|outlaw|pirate|mantis|warg|jackal|hyena|ripper|stalker|fang|butcher|thief|rogue|cutthroat|scythe|bat\b|vampire|ghoul/i,
  freeze: /frost|ice|yeti|glacier|snow|rime|blizzard|wendigo|polar|frozen|cryo|winter|tundra|aurora|frost giant|mammoth|penguin|seal/i,
  burn: /fire|flame|ember|lava|magma|salamander|imp\b|infern|ash|cinder|blaze|phoenix|drake|dragon|scorch|molten|pyro|sun/i,
  curse: /wraith|ghost|lich|banshee|shade|spectre|specter|phantom|skeleton|zombie|necro|cultist|witch|hex|curse|shadow|void|abyss|harlequin/i,
};
const _afflictCache = {}; let AFFLICT_TICK = false;
function monAfflictions(e) {
  const key = e.type + '|' + (e.element || ''); if (_afflictCache[key]) return _afflictCache[key];
  const M = MONSTERS[e.type] || {}, txt = `${e.type} ${M.name || ''} ${M.base || ''}`, out = [];
  for (const k in AFFLICT_RX) if (AFFLICT_RX[k].test(txt)) out.push(k);
  if (!out.length) { const el = e.element || M.el; if (el === 'fire') out.push('burn'); else if (el === 'water') out.push('freeze'); else if (el === 'dark') out.push('curse'); else if (el === 'earth' && /golem|troll|ogre|giant/i.test(txt)) out.push('bleed'); }
  return (_afflictCache[key] = out);
}
const afflictMode = () => (typeof SETTINGS !== 'undefined' && SETTINGS.afflict) || 'on';
function rollAffliction(e) {
  const list = monAfflictions(e); if (!list.length) return null;
  const mode = afflictMode(); if (mode === 'off') return null;
  const ch = (e.boss ? 0.22 : e.elite ? 0.16 + 0.04 * e.elite : 0.13) * (mode === 'mild' ? 0.5 : 1);
  if (Math.random() > ch) return null;
  const k = list[(Math.random() * list.length) | 0], m = mode === 'mild' ? 0.6 : 1;
  if (k === 'poison') return { poison: 5 * m };
  if (k === 'bleed') return { bleed: 6 * m };
  if (k === 'burn') return { burn: 3.5 * m };
  if (k === 'curse') return { weaken: 5 * m };
  if (k === 'freeze') return Math.random() < 0.12 ? { freeze: 1.4 * m } : { chill: 4 * m };
  return null;
}
const AFFLICT_NAMES = { poison: ['☠️ Poisoned', '#8fe36a'], bleed: ['🩸 Bleeding', '#ff6a6a'], burn: ['🔥 Burning', '#ff9a3a'], chill: ['❄️ Chilled', '#9fdcff'], freeze: ['🧊 FROZEN', '#bfeaff'], weaken: ['💀 Cursed', '#c8a0ff'] };
const wardOn = (s, k) => s.ward && (s.ward.all > 0 || s.ward[k] > 0);
{
  // monsters attach an affliction to their hits on you, your beasts, summons and party
  const _ah = applyHit;
  applyHit = function (src, tgt, base, opt = {}) {
    if (!AFFLICT_TICK && src && src.team === 'enemy' && src.type && !src.visual && MONSTERS[src.type] && tgt && !opt.eff && base > 0 && (tgt === P || tgt.kind === 'remote' || isAlly(tgt))) {
      const eff = rollAffliction(src); if (eff) opt = Object.assign({}, opt, { eff });
    }
    return _ah.call(this, src, tgt, base, opt);
  };
  const _as = applyStatus;
  applyStatus = function (t, eff, base, src) {
    const isP = t === P, s = isP ? (P.status || (P.status = {})) : t.status;
    if (!s) return _as.apply(this, arguments);
    const mode = isP ? afflictMode() : 'on';
    let e2 = eff;
    if (isP && (eff.bleed || eff.chill || eff.freeze || eff.poison || eff.burn || eff.weaken) && src && src.team === 'enemy') {
      e2 = Object.assign({}, eff);
      if (mode === 'off') { delete e2.poison; delete e2.burn; delete e2.bleed; delete e2.chill; delete e2.freeze; delete e2.weaken; }
      for (const k of ['poison', 'burn', 'bleed', 'chill', 'freeze', 'weaken', 'slow']) if (e2[k] && wardOn(s, k)) delete e2[k];
      for (const k in AFFLICT_NAMES) if (e2[k] && !(s[k] > 0)) { UI.float(P.x, P.y + 3, P.z, AFFLICT_NAMES[k][0], AFFLICT_NAMES[k][1]); if (k === 'freeze' || k === 'bleed') AUDIO.sfx(k === 'freeze' ? 'craft' : 'hit', 0.5); }
    }
    _as.call(this, t, e2, base, src);
    // bleeding: stacks up to 5, each stack ticking separately
    if (e2.bleed) { s.bleedN = Math.min(5, (s.bleed > 0 ? s.bleedN || 1 : 0) + 1); s.bleed = e2.bleed; s.bleedDps = Math.max(s.bleedDps || 0, base * 0.07); s.bleedSrc = src; }
    // chill: slows; three stacks freeze solid
    if (e2.chill) {
      s.chillN = Math.min(3, (s.chillT > 0 ? s.chillN || 0 : 0) + 1); s.chillT = e2.chill; s.slow = Math.max(s.slow || 0, e2.chill);
      if (s.chillN >= 3) { s.chillN = 0; s.chillT = 0; e2 = Object.assign({}, e2, { freeze: 1.6 }); }
    }
    if (e2.freeze) {
      if (isP) { if (!(s.freezeImm > 0)) { s.freeze = e2.freeze; s.freezeImm = e2.freeze + 4; UI.float(P.x, P.y + 3, P.z, '🧊 FROZEN — mash attack!', '#bfeaff'); emit(P.x, P.y + 1, P.z, 30, [0.7, 0.9, 1], { speed: 2, up: 2, life: 0.8, size: 0.25 }); } }
      else s.stun = Math.max(s.stun || 0, e2.freeze * (t.boss ? 0.3 : 1));
    }
  };
  const _ts = tickStatus;
  tickStatus = function (e, dt) {
    AFFLICT_TICK = true; try { tickAfflict(e, dt); } finally { AFFLICT_TICK = false; }
  };
  const tickAfflict = (e, dt) => {
    _ts(e, dt);
    const s = e.status; if (!s) return;
    if (s.bleed > 0) {
      s.bleed -= dt; s.bleedTick = (s.bleedTick || 0) - dt;
      if (s.bleedTick <= 0) { s.bleedTick = 0.5; applyHit(s.bleedSrc, e, s.bleedDps * 0.5 * (s.bleedN || 1), {}); emit(e.x, (e.y || 0) + 0.9, e.z, 2 + (s.bleedN || 1), [0.75, 0.05, 0.05], { up: 0.3, speed: 0.6, life: 0.6, size: 0.12 }); }
      if (s.bleed <= 0) { s.bleedN = 0; s.bleedDps = 0; }
    }
    if (s.chillT > 0) { s.chillT -= dt; if (s.chillT <= 0) s.chillN = 0; if (Math.random() < dt * 6) emit(e.x, (e.y || 0) + 1, e.z, 1, [0.75, 0.9, 1], { spread: 0.8, up: 0.5, life: 0.8, size: 0.1, grav: 0.3 }); }
    if (s.freeze > 0) { s.freeze -= dt; if (Math.random() < dt * 14) emit(e.x, (e.y || 0) + 0.3 + Math.random() * 1.6, e.z, 1, [0.8, 0.95, 1], { spread: 0.9, up: 0.2, life: 0.6, size: 0.18, grav: 0 }); if (s.freeze <= 0 && e === P) { emit(P.x, P.y + 1, P.z, 24, [0.8, 0.95, 1], { speed: 4, up: 3, life: 0.6, size: 0.2 }); AUDIO.sfx('craft', 0.4); } }
    if (s.freezeImm > 0) s.freezeImm -= dt;
    if (s.ward) for (const k in s.ward) { s.ward[k] -= dt; if (s.ward[k] <= 0) delete s.ward[k]; }
  };
  // frozen: no attacking or skills; pressing attack chips the ice away
  const frozen = () => P.status && P.status.freeze > 0;
  const _pa = playerAttack;
  playerAttack = function () {
    if (frozen()) { if (!P._iceT || R.time - P._iceT > 0.12) { P._iceT = R.time; P.status.freeze -= 0.22; emit(P.x, P.y + 1, P.z, 5, [0.8, 0.95, 1], { speed: 3, up: 2, life: 0.4, size: 0.15 }); } return; }
    return _pa.apply(this, arguments);
  };
  const _us = useSlot; useSlot = function () { if (frozen()) { UI.msg('You are frozen solid!', '#bfeaff'); return; } return _us.apply(this, arguments); };
  const _uu = useUlt; useUlt = function () { if (frozen()) { UI.msg('You are frozen solid!', '#bfeaff'); return; } return _uu.apply(this, arguments); };
  // targeted cures and wards
  const _ui = useItem;
  useItem = function (i) {
    const it = P.inv[i], I = it && ITEMS[it.id];
    const r = _ui.apply(this, arguments);
    if (I && I.cat === 'consumable' && (I.cures || I.ward)) {
      const s = P.status || (P.status = {});
      for (const k of I.cures || []) { if (k === 'all') { for (const q of ['poison', 'burn', 'bleed', 'chill', 'freeze', 'slow', 'weaken']) s[q] = 0; s.bleedN = 0; s.chillN = 0; } else { s[k] = 0; if (k === 'bleed') s.bleedN = 0; if (k === 'chill') { s.chillN = 0; s.chillT = 0; } } }
      if (I.ward) { s.ward = s.ward || {}; for (const k of I.ward) s.ward[k] = I.wardT || 30; }
      UI.float(P.x, P.y + 2.4, P.z, I.ward ? '✨ Protected' : 'Cured', '#9fe39f');
    }
    return r;
  };
  // potion sellers stock the new cures
  const _ss = UI.shopStock;
  UI.shopStock = function (type, city) { const out = _ss.apply(this, arguments); if (type === 'potion') for (const id of ['bandage', 'warming_tonic', 'purifying_salts', 'panacea']) out.push({ id, price: ITEMS[id].buy }); return out; };
}
