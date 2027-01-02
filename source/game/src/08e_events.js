// ============================================================================
//  PUBLIC WORLD EVENTS — every 30 minutes (on the real clock, UTC) a public
//  event starts for everyone playing at the same moment, with no server:
//  every game works out the same schedule from the time. Events last 12
//  minutes and are announced 5 minutes ahead.
//    🐉 Dragon Assault · ⚔️ Monster Invasion · ☄️ Meteor Shower ·
//    🐇 Golden Hare Hunt — near a city, with contribution scores, a live
//    leaderboard of everyone taking part (class and level only) and
//    Bronze / Silver / Gold rewards.
//    🌟 Hour of Heroes (+50% XP) · 🎣 Fishing Frenzy · 🌕 Harvest Moon —
//    world-wide bonuses.
//  In a party the host's game runs the monsters; everyone scores.
// ============================================================================
const EVT_SLOT = 30 * 60e3, EVT_LEN = 12 * 60e3, EVT_WARN = 5 * 60e3;
const EVT_TYPES = [
  { id: 'dragon', w: 2, loc: true, name: 'Dragon Assault', icon: '🐉', desc: 'A colossal dragon descends on the land outside a city. Everyone who fights it is rewarded by how much damage they deal.' },
  { id: 'invasion', w: 2, loc: true, name: 'Monster Invasion', icon: '⚔️', desc: 'Three waves of monsters, led by a warlord, march on a city. Hold them off!' },
  { id: 'meteor', w: 1.5, loc: true, name: 'Meteor Shower', icon: '☄️', desc: 'Meteors rain down near a city. Grab the glowing star fragments before they fade, and beware what crawls out of the craters.' },
  { id: 'hares', w: 1.5, loc: true, name: 'Golden Hare Hunt', icon: '🐇', desc: 'Golden hares stuffed with treasure race across the fields near a city. Catch them if you can!' },
  { id: 'heroes', w: 1, loc: false, name: 'Hour of Heroes', icon: '🌟', desc: '+50% XP from everything, everywhere, for everyone.' },
  { id: 'frenzy', w: 1, loc: false, name: 'Fishing Frenzy', icon: '🎣', desc: 'Fish bite twice as fast and rare fish are far more common, everywhere.' },
  { id: 'harvest', w: 1, loc: false, name: 'Harvest Moon', icon: '🌕', desc: 'Crops grow twice as fast, everywhere.' },
];
const evtHash = n => { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return x >>> 0; };
// the event of a given slot: same answer on every computer
function evtOfSlot(slot) {
  const h = evtHash(slot), tot = EVT_TYPES.reduce((a, t) => a + t.w, 0); let r = (h % 10000) / 10000 * tot, T = EVT_TYPES[0];
  for (const t of EVT_TYPES) { if (r < t.w) { T = t; break; } r -= t.w; }
  // no repeats back to back
  if (slot > 0 && T.id === evtOfSlotRaw(slot - 1)) T = EVT_TYPES[(EVT_TYPES.indexOf(T) + 1 + (h >>> 8) % (EVT_TYPES.length - 1)) % EVT_TYPES.length];
  const city = CITIES[(h >>> 12) % CITIES.length], ang = ((h >>> 4) % 360) / 180 * Math.PI;
  return { slot, T, city, ang, start: slot * EVT_SLOT, end: slot * EVT_SLOT + EVT_LEN };
}
function evtOfSlotRaw(slot) { const h = evtHash(slot), tot = EVT_TYPES.reduce((a, t) => a + t.w, 0); let r = (h % 10000) / 10000 * tot; for (const t of EVT_TYPES) { if (r < t.w) return t.id; r -= t.w; } return EVT_TYPES[0].id; }
const evtSlotNow = () => Math.floor(Date.now() / EVT_SLOT);
function evtCurrent() { const s = evtSlotNow(), E = evtOfSlot(s); return Date.now() < E.end ? E : null; }
function evtNext() { return evtOfSlot(evtSlotNow() + 1); }
const evtActive = id => { const E = evtCurrent(); return !!(E && E.T.id === id); };
const fmtMS = ms => { ms = Math.max(0, ms); const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60; return `${m}:${String(s).padStart(2, '0')}`; };
// where a located event happens: a dry spot 60m outside the city
function evtSpot(E) {
  if (E._spot) return E._spot;
  for (let k = 0; k < 16; k++) { const a = E.ang + k * 0.4, r = E.city.R + 46, x = E.city.x + Math.cos(a) * r, z = E.city.z + Math.sin(a) * r; if (terrainHeight(x, z) > WATER_Y + 0.6) return (E._spot = [x, z]); }
  return (E._spot = [E.city.x + E.city.R + 46, E.city.z]);
}
// the event boss: a world boss record so it gets the boss bar, rewards and achievements
const EVT_DRAGON = { id: 'evt_dragon', biome: 'event', type: 'drake', element: 'fire', name: 'Ashwing, Terror of the Skies', scale: 2.9, x: 0, z: 0, evt: true };
BOSSES.push(EVT_DRAGON);

// ---------------- runtime state ----------------
const EVT = { slot: -1, score: 0, kills: 0, spawned: false, waves: 0, waveT: 0, meteors: [], picks: [], warned: {}, rewarded: {}, lastTick: 0, near: false };
const evtTier = s => s >= 120 ? 3 : s >= 45 ? 2 : s > 0 ? 1 : 0;
const EVT_TIERS = [null, { name: 'Bronze', col: '#d8935a', icon: '🥉' }, { name: 'Silver', col: '#cfd8e0', icon: '🥈' }, { name: 'Gold', col: '#ffd34a', icon: '🥇' }];
function evtAddScore(n, why) {
  const E = evtCurrent(); if (!E || !E.T.loc || n <= 0) return;
  if (EVT.slot !== E.slot) evtReset(E);
  const t0 = evtTier(EVT.score); EVT.score += n; const t1 = evtTier(EVT.score);
  if (t1 > t0) UI.toast(`${EVT_TIERS[t1].icon} ${E.T.name}: ${EVT_TIERS[t1].name} contribution reached!`, EVT_TIERS[t1].col);
}
function evtReset(E) { Object.assign(EVT, { slot: E.slot, score: 0, kills: 0, spawned: false, waves: 0, waveT: 0, meteors: [], picks: [] }); }
function evtMonLv() { return Math.max(1, (P.lv || 1) + 2); }
function evtSpawn(type, x, z, opts = {}) {
  if (!MONSTERS[type]) type = 'wolf';
  const M = MONSTERS[type];
  const e = spawnMonster(type, x, z, opts.lv || evtMonLv(), opts.element || null, M.passive ? 'neutral' : 'enemy', opts);
  e.evt = EVT.slot; e.aggroR = 60; e.target = M.passive ? null : P; return e;
}
const biomeFoes = b => ({ forest: ['wolf', 'boar', 'bear', 'spider'], plains: ['wolf', 'boar', 'bandit', 'hawk'], desert: ['scorpion', 'bandit', 'golem'], snow: ['yeti', 'wolf', 'wisp'], swamp: ['serpent', 'spider', 'slime'], mountain: ['golem', 'hawk', 'bear'] }[b] || ['wolf', 'boar', 'bandit']).filter(t => MONSTERS[t]);
function evtTick(dt) {
  const E = evtCurrent(), now = Date.now();
  // announcements
  const N = evtNext(), toN = N.start - now;
  if (toN < EVT_WARN && toN > 0 && !EVT.warned[N.slot]) { EVT.warned[N.slot] = 1; if (SETTINGS.eventAlerts !== false) { UI.toast(`${N.T.icon} ${N.T.name} in 5 minutes${N.T.loc ? ` near ${N.city.name}` : ''}!`, '#ffd34a'); UI.msg(`${N.T.icon} Public event soon: ${N.T.name}${N.T.loc ? ` outside ${N.city.name}` : ''}. ${N.T.desc}`, '#ffd34a'); } }
  if (!E) { evtFinish(); return; }
  if (EVT.slot !== E.slot) { evtFinish(); evtReset(E); if (SETTINGS.eventAlerts !== false) { UI.toast(`${E.T.icon} ${E.T.name} has begun${E.T.loc ? ` near ${E.city.name}` : ''}!`, '#ffd34a'); AUDIO.sfx('ach', 0.6); } }
  // world-wide bonuses
  // Harvest Moon: one extra game-hour of growth per game-hour (twice as fast)
  if (E.T.id === 'harvest') { const add = dt * 24 / (12 * 60); for (const k in farmState()) { const f = farmState()[k]; if (f && f.t0 != null) f.t0 -= add; } }
  if (!E.T.loc || G.scene !== 'world' || G.dun || !P) return;
  const [ex, ez] = evtSpot(E), d = Math.hypot(P.x - ex, P.z - ez);
  EVT.near = d < 150;
  if (!EVT.near || NET.isGuest()) return;   // a party's host runs the monsters
  const lv = evtMonLv(), foes = biomeFoes(E.city.biome);
  if (E.T.id === 'dragon' && !EVT.spawned) {
    EVT.spawned = true;
    const e = spawnMonster('drake', ex, ez, lv + 3, 'fire', 'enemy', { stage: 2 });
    const bs = bossStats(EVT_DRAGON, lv + 3), party = 1 + Object.keys(NET.remote).length * 0.6;
    Object.assign(e, { boss: EVT_DRAGON, name: EVT_DRAGON.name, maxHp: Math.round(bs.maxHp * 1.2 * party), hp: Math.round(bs.maxHp * 1.2 * party), def: bs.def, atk: bs.atk * 1.1, r: e.r * EVT_DRAGON.scale * 0.85, evt: E.slot, aggroR: 70 });
    e.model.scl = [EVT_DRAGON.scale, EVT_DRAGON.scale, EVT_DRAGON.scale];
    emit(ex, groundY(ex, ez) + 4, ez, 90, [1, 0.5, 0.15], { speed: 8, up: 6, life: 1.4, size: 0.5 }); AUDIO.sfx('roar', 1);
    UI.msg(`🐉 ${EVT_DRAGON.name} lands outside ${E.city.name}!`, '#ff8a5a');
  }
  if (E.T.id === 'invasion') {
    EVT.waveT -= dt;
    const alive = G.ents.filter(e => e.evt === E.slot && !e.dead).length;
    if (EVT.waves < 3 && (EVT.waveT <= 0 || (alive === 0 && EVT.waves > 0))) {
      EVT.waves++; EVT.waveT = 75;
      const n = 6 + EVT.waves * 2;
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 8 + Math.random() * 14; evtSpawn(rnd1(foes), ex + Math.cos(a) * r, ez + Math.sin(a) * r, { elite: i === 0 && EVT.waves === 3 ? 3 : i < EVT.waves - 1 ? 1 : 0 }); }
      UI.toast(`⚔️ Invasion wave ${EVT.waves}/3${EVT.waves === 3 ? ' — the warlord leads it!' : ''}`, '#ff8a5a');
    }
  }
  if (E.T.id === 'meteor') {
    EVT.waveT -= dt;
    if (EVT.waveT <= 0) {
      EVT.waveT = 6 + Math.random() * 5;
      const a = Math.random() * 6.28, r = Math.random() * 40, x = ex + Math.cos(a) * r, z = ez + Math.sin(a) * r, y = groundY(x, z);
      if (typeof fallingStar === 'function') fallingStar(x, y, z, [1, 0.55, 0.2], 1.4, 1.6);
      G.pending.push({ t: 1.4, fn: () => {
        if (typeof elementBurst === 'function') elementBurst('fire', x, y, z, 3, true); if (typeof flash === 'function') flash(x, y + 2, z, [1, 0.6, 0.3], 18, 3, 0.4);
        UI.shakeT = Math.max(UI.shakeT || 0, 0.3); AUDIO.sfx('boom', 0.8, { x, y, z });
        for (const e of G.ents) if (!e.dead && dist2(e.x, e.z, x, z) < 9 && e.team === 'enemy') { e.hp -= e.maxHp * 0.2; }
        if (dist2(P.x, P.z, x, z) < 9) applyHit({ team: 'enemy', name: 'Meteor', x, z }, P, pStats().maxHp * 0.12, { noCrit: true });
        EVT.picks.push({ x, z, t: 50, kind: Math.random() < 0.15 ? 'core' : 'frag' });
        if (Math.random() < 0.3) evtSpawn(MONSTERS.golem ? 'golem' : rnd1(foes), x, z, { element: 'fire' });
      } });
    }
  }
  if (E.T.id === 'hares' && EVT.waveT <= 0) {
    EVT.waveT = 40;
    const live = G.ents.filter(e => e.evt === E.slot && e.goldHare && !e.dead).length;
    for (let i = live; i < 6; i++) { const a = Math.random() * 6.28, r = 10 + Math.random() * 35, e = evtSpawn(MONSTERS.rabbit ? 'rabbit' : 'deer', ex + Math.cos(a) * r, ez + Math.sin(a) * r); e.goldHare = true; e.name = 'Golden Hare'; e.spd *= 1.5; e.maxHp = e.hp = Math.round(e.maxHp * 3); e.model.scl = [1.4, 1.4, 1.4]; }
  } else if (E.T.id === 'hares') EVT.waveT -= dt;
  // shiny trails on hares, fading pickups
  for (const e of G.ents) if (e.goldHare && !e.dead && Math.random() < dt * 20) emit(e.x, e.y + 0.4, e.z, 1, [1, 0.85, 0.3], { speed: 0.3, up: 1, life: 0.6, size: 0.12, boost: 2 });
  for (const p of EVT.picks) p.t -= dt; EVT.picks = EVT.picks.filter(p => p.t > 0);
}
function evtFinish() {
  // pay out once per event, by contribution
  if (EVT.slot < 0 || EVT.rewarded[EVT.slot] || !EVT.score) return;
  const E = evtOfSlot(EVT.slot); if (Date.now() < E.end && evtCurrent()) return;
  EVT.rewarded[EVT.slot] = 1; P.evtLog = P.evtLog || {}; P.evtLog[E.T.id] = (P.evtLog[E.T.id] || 0) + 1;
  const tier = evtTier(EVT.score), T = EVT_TIERS[tier], lv = P.lv || 1, gold = Math.round(lv * 35 * tier + 200), xp = Math.round(xpNeed(lv) * 0.08 * tier);
  P.gold += gold; gainXP(xp);
  const gk = Object.keys(GEM_KINDS); addItem(P, `gem_${rnd1(gk)}_${Math.min(3, tier)}`, tier);
  if (tier >= 2) addItem(P, 'star_metal', tier);
  let extra = '';
  if (tier === 3) { const ws = CLASS_WEAPONS[P.cls], w = makeWeapon(rnd1(ws), clamp(Math.floor(lv / 12) + 2, 1, MAX_TIER)); if (!addItem(P, w)) extra = ` and ${w.name || 'a weapon'}`; }
  UI.toast(`${T.icon} ${E.T.name} over — ${T.name} reward!`, T.col);
  UI.msg(`${E.T.icon} ${E.T.name} complete. Your contribution: ${EVT.score} (${T.name}). Rewards: ${fmtNum(gold)}g, ${fmtNum(xp)} XP, gems${tier >= 2 ? ', star metal' : ''}${extra}.`, T.col);
}
{
  // scoring: damage and kills on event monsters
  const _ah = applyHit;
  applyHit = function (src, tgt, base, opt) {
    const hp0 = tgt && tgt.hp, r = _ah.apply(this, arguments);
    try {
      if (tgt && tgt !== P && (src === P || (src && src.pet) || (src && src.summon)) && hp0 > 0) {
        const E = evtCurrent();
        if (E && E.T.loc && (tgt.evt === E.slot || (tgt.mirror && EVT.near)) && tgt.maxHp) {
          const dealt = Math.max(0, hp0 - Math.max(0, tgt.hp)) || (tgt.mirror ? base * 0.5 : 0);
          evtAddScore(tgt.boss ? dealt / tgt.maxHp * 150 : dealt / tgt.maxHp * 4, 'dmg');
        }
      }
    } catch (e) { }
    return r;
  };
  const _ke = killEnt;
  killEnt = function (e, src) {
    const r = _ke.apply(this, arguments);
    try {
      const E = evtCurrent();
      if (E && e && e.evt === E.slot) {
        evtAddScore(e.boss ? 30 : e.goldHare ? 15 : e.elite ? 10 : 3, 'kill');
        if (e.goldHare) { const g = Math.round((P.lv || 1) * 25 + 100); P.gold += g; UI.float(e.x, e.y + 1.5, e.z, `+${fmtNum(g)}g 🐇`, '#ffd34a'); AUDIO.sfx('coin', 0.8); if (Math.random() < 0.4) addItem(P, `gem_${rnd1(Object.keys(GEM_KINDS))}_2`, 1); }
        if (e.boss === EVT_DRAGON) { UI.toast(`🐉 ${EVT_DRAGON.name} has fallen!`, '#ffd34a'); addItem(P, 'drake_scale', 6); }
      }
    } catch (err) { }
    return r;
  };
  // Hour of Heroes
  const _gx = gainXP;
  gainXP = function (n) { if (evtActive('heroes') && n > 0) arguments[0] = Math.round(n * 1.5); return _gx.apply(this, arguments); };
  // Fishing Frenzy counts as a derby
  const _ev = evNow;
  evNow = function (id) { if (id === 'derby' && evtActive('frenzy')) return true; return _ev.apply(this, arguments); };
  // meteor fragments: walk up and interact
  const _fi = findInteract;
  findInteract = function () {
    if (G.scene === 'world') for (const p of EVT.picks) if (dist2(p.x, p.z, P.x, P.z) < 2.6 * 2.6) return { type: 'evtpick', p, label: p.kind === 'core' ? '☄️ Take the meteor core' : '✨ Pick up the star fragment' };
    return _fi();
  };
  const _di = doInteract;
  doInteract = function () {
    const it = G.interact;
    if (it && it.type === 'evtpick') {
      const p = it.p; EVT.picks = EVT.picks.filter(q => q !== p);
      if (p.kind === 'core') { addItem(P, 'star_metal', 2); addItem(P, `gem_${rnd1(Object.keys(GEM_KINDS))}_2`, 1); evtAddScore(20); UI.float(P.x, P.y + 2.4, P.z, '☄️ Meteor core!', '#ffd34a'); }
      else { addItem(P, Math.random() < 0.5 ? 'star_metal' : 'crystal', 1); P.gold += 40 + (P.lv || 1) * 4; evtAddScore(8); UI.float(P.x, P.y + 2.4, P.z, '✨ Star fragment', '#ffe080'); }
      AUDIO.sfx('pickup', 0.8); return;
    }
    return _di();
  };
  // draw glowing fragments
  const _da = drawActors;
  drawActors = function (list) {
    if (G.scene === 'world' && R.pass !== 'shadow') for (const p of EVT.picks) {
      const y = groundY(p.x, p.z) + 0.5 + Math.sin(R.time * 3 + p.x) * 0.15, c = p.kind === 'core' ? [1, 0.55, 0.2] : [1, 0.9, 0.5];
      sprites.sprite(p.x, y, p.z, p.kind === 'core' ? 0.9 : 0.55, [...c, 0.95]); sprites.sprite(p.x, y, p.z, p.kind === 'core' ? 2.4 : 1.4, [...c, 0.25]);
      if (Math.random() < 0.15) emit(p.x, y, p.z, 1, c, { speed: 0.4, up: 1.2, life: 0.8, size: 0.1, boost: 2 });
    }
    return _da(list);
  };
  // our score rides on the online-count presence, which makes the live leaderboard
  const _me = ONLINE.me;
  ONLINE.me = function () { const o = JSON.parse(_me.call(this)); const E = evtCurrent(); if (E && E.T.loc && EVT.slot === E.slot && EVT.score > 0) { o.e = E.slot; o.s = Math.round(EVT.score); } return JSON.stringify(o); };
}
setInterval(() => { try { if (G.started && P) { const E = evtCurrent(); if (E && E.T.loc && EVT.score > 0 && performance.now() - (EVT._pub || 0) > 20000) { EVT._pub = performance.now(); ONLINE.beat(); } } } catch (e) { } }, 5000);
// keep the online list's scores (the parser drops unknown fields)
{
  const _st = ONLINE.start;
  ONLINE.start = function () {
    const r = _st.apply(this, arguments); const ws = this.ws; if (!ws || ws._evtHook) return r; ws._evtHook = true;
    ws.addEventListener('message', ev => { try {
      const { out } = MQTT.parse(new Uint8Array(ev.data));
      for (const p of out) { if (p.type !== 3) continue; const tl = (p.body[0] << 8) | p.body[1], topic = MQTT.td.decode(p.body.subarray(2, 2 + tl)); let pos = 2 + tl; if ((p.flags >> 1) & 3) pos += 2; const id = topic.slice(ONLINE.TOPIC.length).slice(0, 24), b = p.body.subarray(pos); if (!b.length) continue; const o = JSON.parse(MQTT.td.decode(b)); setTimeout(() => { if (ONLINE.list[id] && o) { ONLINE.list[id].e = num(o.e) | 0; ONLINE.list[id].s = clamp(num(o.s) | 0, 0, 99999); } }, 0); }
    } catch (e) { } });
    return r;
  };
}
// ---------------- the banner and the panel ----------------
function evtBanner() {
  let el = document.getElementById('evtbar');
  const E = evtCurrent(), on = G.started && P && E && G.scene === 'world' && !G.dun && SETTINGS.eventBanner !== false;
  if (!on) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'evtbar'; el.onclick = () => UI.eventPanel(); document.body.appendChild(el); }
  el.style.display = 'block';
  let where = '';
  if (E.T.loc) { const [ex, ez] = evtSpot(E), dx = ex - P.x, dz = ez - P.z, d = Math.hypot(dx, dz), yaw = G.camYaw || 0, a = Math.atan2(dx, dz) - yaw; where = d < 30 ? ' · 📍 here!' : ` · <span class="evtarrow" style="transform:rotate(${(-a + Math.PI) * 180 / Math.PI}deg)">⬆</span> ${Math.round(d)}m to ${esc(E.city.name)}`; }
  const tier = evtTier(EVT.slot === E.slot ? EVT.score : 0);
  el.innerHTML = `<b>${E.T.icon} ${E.T.name}</b> <small>${fmtMS(E.end - Date.now())} left${where}${E.T.loc ? ` · score ${Math.round(EVT.slot === E.slot ? EVT.score : 0)}${tier ? ' ' + EVT_TIERS[tier].icon : ''}` : ''}</small>`;
}
setInterval(() => { try { evtBanner(); } catch (e) { } }, 500);
UI.eventPanel = function () {
  const d = h('div', 'list'), E = evtCurrent(), N = evtNext();
  if (E) {
    d.appendChild(h('h3', '', `${E.T.icon} ${E.T.name} — now${E.T.loc ? ` near ${esc(E.city.name)}` : ''}`));
    d.appendChild(h('p', '', `${E.T.desc} <b>${fmtMS(E.end - Date.now())}</b> left.`));
    if (E.T.loc) {
      const sc = EVT.slot === E.slot ? Math.round(EVT.score) : 0, t = evtTier(sc);
      d.appendChild(h('p', '', `Your contribution: <b>${sc}</b> ${t ? `<span style="color:${EVT_TIERS[t].col}">${EVT_TIERS[t].icon} ${EVT_TIERS[t].name}</span>` : '(none yet)'} · Silver at 45, Gold at 120. Rewards are paid when the event ends: gold, XP and gems; Silver adds star metal; Gold adds a weapon.`));
      const board = Object.values(ONLINE.list).filter(x => x.e === E.slot && x.s > 0).sort((a, b) => b.s - a.s).slice(0, 10);
      d.appendChild(h('h4', '', `🏆 Live leaderboard (${board.length} taking part)`));
      if (!board.length) d.appendChild(h('p', 'dim', ONLINE.state === 'on' ? 'Nobody has scored yet — be the first!' : 'The leaderboard needs the online connection.'));
      board.forEach((x, i) => d.appendChild(h('div', 'row', `<span class="big">${['🥇', '🥈', '🥉'][i] || '#' + (i + 1)}</span><div><b>${x.n ? esc(x.n) : 'Anonymous'}</b><small>${CLASSES[x.c] ? CLASSES[x.c].icon + ' ' + CLASSES[x.c].name : '?'} · Lv ${x.l}</small></div><span class="price">${x.s}</span>`)));
    }
  } else d.appendChild(h('p', 'dim', 'No public event right now.'));
  d.appendChild(h('h4', '', '⏭️ Coming up'));
  for (let k = 0; k < 4; k++) { const X = evtOfSlot(evtSlotNow() + 1 + k); d.appendChild(h('div', 'row', `<span class="big">${X.T.icon}</span><div><b>${X.T.name}</b><small>${X.T.loc ? `Near ${esc(X.city.name)} · ` : 'Everywhere · '}in ${fmtMS(X.start - Date.now())}</small></div>`)); }
  d.appendChild(h('p', 'dim', 'A public event starts every 30 minutes on the real clock, for everyone playing at that moment. Each lasts 12 minutes.'));
  d.appendChild(this.btn(SETTINGS.eventAlerts === false ? '🔔 Turn event alerts on' : '🔕 Turn event alerts off', () => { SETTINGS.eventAlerts = SETTINGS.eventAlerts === false; saveSettings(); this.eventPanel(); }, 'small'));
  this.open('🎪 Public events', d, { pause: false, id: 'events' });
};
{
  // tick from the game loop; Online tab shows the schedule too
  const _up = updateProjs;
  updateProjs = function (dt) { const r = _up.apply(this, arguments); try { if (G.started && P) evtTick(dt); } catch (e) { console.error(e); } return r; };
  const _ot = UI.onlineTab;
  UI.onlineTab = function () {
    const d = _ot.apply(this, arguments), E = evtCurrent(), N = evtNext();
    const box = h('div', 'row', `<span class="big">${E ? E.T.icon : N.T.icon}</span><div><b>${E ? `${E.T.name} — happening now${E.T.loc ? ` near ${esc(E.city.name)}` : ''}` : `Next public event: ${N.T.name}`}</b><small>${E ? `${fmtMS(E.end - Date.now())} left` : `in ${fmtMS(N.start - Date.now())}${N.T.loc ? ` near ${esc(N.city.name)}` : ''}`}</small></div>`);
    box.appendChild(this.btn('Details', () => this.eventPanel(), 'small')); d.insertBefore(box, d.children[1] || null);
    return d;
  };
  const _pm = UI.pauseMenu;
  UI.pauseMenu = function () {
    const _open = this.open;
    this.open = function (title, d, opts) { this.open = _open; const E = evtCurrent(), N = evtNext(), set = [...d.querySelectorAll('button')].find(b => /Achievements/.test(b.textContent)); d.insertBefore(UI.btn(`🎪 Public events<small>${E ? `${E.T.icon} ${E.T.name} now · ${fmtMS(E.end - Date.now())} left` : `Next: ${N.T.icon} ${N.T.name} in ${fmtMS(N.start - Date.now())}`}</small>`, () => UI.eventPanel(), 'menuitem'), set || null); return _open.call(this, title, d, opts); };
    try { return _pm.apply(this, arguments); } finally { this.open = _open; }
  };
}
