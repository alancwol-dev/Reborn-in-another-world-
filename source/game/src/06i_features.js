// ============================================================================
//  FEATURES I — cooking quality, mounts, fishing, weather, weekly events,
//  treasure maps, waystones, gems & enchanting, talents and prestige.
// ============================================================================
ACTIONS.push(['mount', 'Mount / dismount'], ['talents', 'Talents'], ['codex', 'Bestiary codex'], ['photo', 'Photo mode']);
Object.assign(DEFAULT_KB, { mount: 'u', talents: 'o', codex: 'l', photo: 'f2' });
Object.assign(DEFAULT_PAD, { mount: -1, talents: -1, codex: -1, photo: -1 });
const rnd1 = a => a[(Math.random() * a.length) | 0];
const pickW = list => { let s = 0; for (const x of list) s += x[1]; let r = Math.random() * s; for (const x of list) { r -= x[1]; if (r <= 0) return x[0]; } return list[0][0]; };
const weekEvent = () => WEEK_EVENTS[((G.day || 1) - 1) % 7];
function evNow(id) { return G.started && weekEvent().id === id; }

// ---------------- player modifiers: talents + prestige ----------------
function playerMods() {
  const m = {}; if (!P) return m;
  const add = e => { for (const k in e) m[k] = (m[k] || 0) + e[k]; };
  for (const [, list] of TALENTS[P.cls] || []) for (const t of list) { const r = (P.talents || {})[t.id] || 0; if (r) { const e = {}; for (const k in t.eff) e[k] = t.eff[k] * r; add(e); } }
  if (P.prestige != null && PRESTIGE[P.cls]) add(PRESTIGE[P.cls][P.prestige][3]);
  return m;
}
const gemStats = it => { const s = {}; for (const g of it.gems || []) { if (!g) continue; const I = ITEMS[g]; if (!I) continue; const st = GEM_KINDS[I.gem][2], G0 = GEM_GRADES[I.grade]; if (st === 'crit') s.crit = (s.crit || 0) + G0[2]; else if (st === 'all') for (const k of ['vit', 'str', 'agi', 'int']) s[k] = (s[k] || 0) + G0[3]; else s[st] = (s[st] || 0) + G0[1]; } return s; };
{
  const _ps = pStats;
  pStats = function (p = P) {
    if (p !== P) return _ps(p);
    // gems feed into base stats (so they raise attack and HP properly)
    const gs = {}; for (const k in p.eq) { const it = p.eq[k]; if (it && it.gems) { const s = gemStats(it); for (const j in s) gs[j] = (gs[j] || 0) + s[j]; } }
    for (const k of ['vit', 'str', 'agi', 'int']) if (gs[k]) p.stats[k] += gs[k];
    let st; try { st = _ps(p); } finally { for (const k of ['vit', 'str', 'agi', 'int']) if (gs[k]) p.stats[k] -= gs[k]; }
    const m = playerMods();
    if (m.atk) st.atk *= 1 + m.atk; if (m.def) st.def *= 1 + m.def; if (m.hp) st.maxHp = Math.round(st.maxHp * (1 + m.hp)); if (m.mp) st.maxMp = Math.round(st.maxMp * (1 + m.mp));
    st.crit = Math.min(0.75, st.crit + (m.crit || 0) + (gs.crit || 0)); st.aspd = Math.min(0.7, st.aspd + (m.aspd || 0));
    let spd = 1 + (m.spd || 0); if (G.mounted && P.mountSel && MOUNTS[P.mountSel]) spd *= MOUNTS[P.mountSel].speed;
    const W = G.weather && WEATHER[G.weather.type]; if (W && W.slow && G.scene === 'world' && !G.dun) spd *= 1 - W.slow;
    st.spd *= spd; if (m.drain) st.drain = (st.drain || 0) + m.drain;
    return st;
  };
  const _us = useSlot;
  useSlot = function (i) {
    const id = P.slots[i], cd0 = id ? (P.cds[id] || 0) : 0, mp0 = P.mp; if (G.mounted) dismount();
    const r = _us(i);
    if (id && (P.cds[id] || 0) > cd0) { const m = playerMods(); if (m.cdr) P.cds[id] *= Math.max(0.4, 1 - m.cdr); if (m.mpcost && P.mp < mp0) P.mp += (mp0 - P.mp) * Math.min(0.5, m.mpcost); }
    return r;
  };
  const _pa = playerAttack; playerAttack = function () { if (G.mounted && G.scene === 'world') dismount(); return _pa(); };
  const _ah = applyHit;
  applyHit = function (src, tgt, base, opt) {
    if (tgt === P && G.mounted && base > 0) dismount(true);
    const W = G.weather && WEATHER[G.weather.type], el = opt && opt.element;
    if (W && W.boost && el && W.boost[el] && G.scene === 'world' && !G.dun) base *= 1 + W.boost[el];
    if (src && src.pet && src.team === 'ally') { const m = playerMods(); if (m.petAtk) base *= 1 + m.petAtk; }
    return _ah.call(this, src, tgt, base, opt);
  };
  const _gx = gainXP; gainXP = function (a) { const m = playerMods(); let k = 1 + (m.xp || 0) + (evNow('xpfest') ? 0.25 : 0); return _gx(Math.round(a * k)); };
  const _pl = pickupLoot; pickupLoot = function (l) { if (l.gold && !l._goldMod) { l._goldMod = 1; const m = playerMods(); l.gold = Math.round(l.gold * (1 + (m.gold || 0))); } return _pl(l); };
  const _sp = spawnPet; spawnPet = function (pd) { const e = _sp(pd); const m = playerMods(); if (m.petHp) { e.maxHp = Math.round(e.maxHp * (1 + m.petHp)); e.hp = Math.min(e.maxHp, e.hp * (1 + m.petHp)); } return e; };
  const _ss = spawnSummon; spawnSummon = function () { const e = _ss.apply(this, arguments); const m = playerMods(); if (m.sumDur) { e.life *= 1 + m.sumDur; e.maxLife = e.life; } if (m.petHp) { e.maxHp = Math.round(e.maxHp * (1 + m.petHp)); e.hp = e.maxHp; } return e; };
}

// ---------------- cooking quality ----------------
function foodQualityItem(id, q) {
  if (q <= 1) return id;
  const key = `${id}_q${q}`;
  if (!ITEMS[key]) { const B = ITEMS[id], Q = FOOD_QUALITY[q]; ITEMS[key] = Object.assign({}, B, { name: Q.tag + B.name, value: Math.round(B.value * (1 + q * 0.6)), heal: B.heal ? Math.round(B.heal * Q.heal) : B.heal, mana: B.mana ? Math.round(B.mana * Q.heal) : B.mana, fq: q, baseFood: id, desc: `${Q.name} quality. ${B.heal ? `Restores ${Math.round(B.heal * Q.heal)} HP` : ''}${B.mana ? `${B.heal ? ' and' : 'Restores'} ${Math.round(B.mana * Q.heal)} MP` : ''}. ${buffText(Q)}` }); }
  return key;
}
const buffText = Q => `Well Fed for ${Q.t / 60} min: ${Object.entries(Q.buff).map(([k, v]) => `+${Math.round(v * 100)}% ${{ str: 'attack', def: 'defence', spd: 'speed', crit: 'crit' }[k]}`).join(', ')}.`;
// quality variants survive saves: rebuild any that are in the bag or chests
function ensureFoodItems() { const scan = l => { for (const it of l || []) if (typeof it.id === 'string' && /_q[2-4]$/.test(it.id) && !ITEMS[it.id]) { const [, base, q] = it.id.match(/^(.*)_q(\d)$/); if (ITEMS[base]) foodQualityItem(base, +q); } }; scan(P.inv); scan(P.storage); for (const h of Object.values(P.houses || {})) scan(h.storage); if (P.realm) scan(P.realm.storage); if (P.stall) scan(P.stall.items.map(x => x.it)); }
const isFood = id => { const I = ITEMS[id]; return I && I.cat === 'consumable' && (I.heal || I.mana) && !/potion|elixir|tonic|draught|antidote/.test(id); };
for (const r of RECIPES) if (isFood(r.out)) ITEMS[r.out].fq = ITEMS[r.out].fq || 1;
function rollFoodQuality() {
  const lv = craftSkill('cook').lv, r = Math.random();
  const p4 = clamp((lv - 15) * 0.015, 0, 0.2), p3 = clamp((lv - 5) * 0.025, 0, 0.35), p2 = clamp(0.2 + lv * 0.025, 0, 0.55);
  return r < p4 ? 4 : r < p4 + p3 ? 3 : r < p4 + p3 + p2 ? 2 : 1;
}
{
  const _ui = useItem;
  useItem = function (i) {
    const it = P.inv[i], I = it && ITEMS[it.id];
    if (I && I.fq) { const Q = FOOD_QUALITY[I.fq]; addBuff(P.buffs, 'well_fed', Q.buff, Q.t); UI.float(P.x, P.y + 2.6, P.z, `😋 Well Fed (${Q.name})`, Q.col); }
    return _ui(i);
  };
}
UI.cookingPanel = function () {
  ensureFoodItems();
  const d = h('div', 'list craft'), lv = craftSkill('cook').lv;
  d.appendChild(h('div', '', skillBar('cook')));
  d.appendChild(h('p', 'dim', `Cook anywhere. Higher Cooking makes better dishes: <b style="color:${FOOD_QUALITY[2].col}">Tasty</b>, <b style="color:${FOOD_QUALITY[3].col}">Gourmet</b> and <b style="color:${FOOD_QUALITY[4].col}">Masterwork</b> food heals more and gives a stronger <b>Well Fed</b> buff (only one at a time). Current odds: ${[4, 3, 2].map(q => { const p4 = clamp((lv - 15) * 0.015, 0, 0.2), p3 = clamp((lv - 5) * 0.025, 0, 0.35), p2 = clamp(0.2 + lv * 0.025, 0, 0.55); return `${FOOD_QUALITY[q].name} ${Math.round([0, 0, p2, p3, p4][q] * 100)}%`; }).join(' · ')}.`));
  for (const r of RECIPES) {
    const ok = hasMats(r.need), O = ITEMS[r.out], food = isFood(r.out);
    const row = h('div', 'row' + (ok ? '' : ' off'), `<span class="big">${O.icon}</span><div><b>${O.name}${r.n > 1 ? ' ×' + r.n : ''}</b><small>${O.desc}${food ? ' · ' + buffText(FOOD_QUALITY[1]) : ''}</small><small>${needHTML(r.need)}</small></div>`);
    row.appendChild(this.qty(maxCraft(r.need), n => {
      const made = [0, 0, 0, 0, 0];
      quietRepeat(n, () => hasMats(r.need) && bagRoomFor(r.out) >= r.n, () => { const q = food ? rollFoodQuality() : 1; addItem(P, food ? foodQualityItem(r.out, q) : r.out, r.n); made[q] += r.n; takeMats(r.need); craftXp('cook', food ? 4 + Object.keys(r.need).length * 2 : 2); gainXP(2); }, () => `🍳 Cooked ${made.map((c, q) => c ? `${c}× ${FOOD_QUALITY[q].name}` : '').filter(Boolean).join(', ')} ${O.name}!`);
      if (made[4]) UI.toast(`🌟 Masterwork ${O.name}!`, FOOD_QUALITY[4].col);
      this.cookingPanel();
    }, { label: 'Cook', key: 'ck:' + r.out }));
    d.appendChild(row);
  }
  this.open('🍳 Cooking', d, { pause: true, id: 'cook', wide: true });
  this._reopen = () => this.cookingPanel();
};

// ---------------- mounts ----------------
G.mounted = false; let MOUNT_ENT = null;
function mountUp() {
  if (!P.mountSel || !(P.mounts || []).includes(P.mountSel)) { UI.msg((P.mounts || []).length ? 'Choose a mount at any Stable.' : 'You have no mount. Buy one at a city Stable 🐴.', '#ff9a9a'); return; }
  if (G.scene !== 'world' || G.dun) { UI.msg('You can\'t ride here.', '#ff9a9a'); return; }
  if (G.fishing) return;
  const Mt = MOUNTS[P.mountSel]; G.mounted = true;
  MOUNT_ENT = { type: 'mount_' + P.mountSel, model: buildMonster('mount_' + P.mountSel, null, false), phase: 0 };
  emit(P.x, P.y + 0.5, P.z, 20, [0.9, 0.85, 0.7], { speed: 2, up: 2, life: 0.6 }); AUDIO.sfx('equip', 0.7);
  UI.toast(`${Mt.icon} Riding your ${Mt.name}`, '#ffd34a');
}
function dismount(hit) { if (!G.mounted) return; G.mounted = false; MOUNT_ENT = null; emit(P.x, P.y + 0.5, P.z, 12, [0.9, 0.85, 0.7], { speed: 2, up: 2, life: 0.5 }); if (hit) UI.msg('Knocked off your mount!', '#ff9a9a'); }
const mountSaddle = id => { const Mt = MOUNTS[id], B = MONSTERS[Mt.base], k = Mt.size / (B.size || 1); if (Mt.saddle != null) return Mt.saddle * k; return (AURA_H[Mt.base] || 1.6) * k * (Mt.base === 'deer' ? 0.37 : Mt.base === 'hawk' ? 0.5 : Mt.base === 'wolf' ? 0.44 : 0.5); };

// ---------------- fishing ----------------
G.fishing = null;
const hasRod = () => countItem(P, 'fishing_rod') > 0 || countItem(P, 'master_rod') > 0;
function waterAhead() {
  for (const d of [2.2, 3.2, 4.2]) { const x = P.x + Math.sin(P.rot) * d, z = P.z + Math.cos(P.rot) * d; if (terrainHeight(x, z) < WATER_Y - 0.25) return [x, z]; }
  return null;
}
function startFishing() {
  const w = waterAhead(); if (!w) return;
  const master = countItem(P, 'master_rod') > 0;
  G.fishing = { x: w[0], z: w[1], px: P.x, pz: P.z, t: (2 + Math.random() * 5) * (master ? 0.7 : 1) * (evNow('derby') ? 0.7 : 1), bite: 0, bait: countItem(P, 'bait') > 0 };
  if (G.fishing.bait) removeItem(P, 'bait', 1);
  AUDIO.sfx('splash', 0.5, { x: w[0], y: WATER_Y, z: w[1] }); emit(w[0], WATER_Y + 0.1, w[1], 10, [0.7, 0.85, 1], { speed: 1.5, up: 2, life: 0.5, size: 0.12 });
  UI.msg('🎣 You cast your line… wait for a bite, then press Interact!', '#7fd4ff');
}
function reelIn() {
  const f = G.fishing; G.fishing = null; if (!f) return;
  if (!f.bite) { UI.msg('You reel in too early — nothing on the hook.', '#aaaaaa'); return; }
  const depth = terrainHeight(f.x, f.z), b = G.biome;
  let table = depth < -3 ? FISH_TABLE.ocean : b === 'swamp' ? FISH_TABLE.swamp : b === 'snow' ? FISH_TABLE.snow : b === 'desert' ? FISH_TABLE.desert : FISH_TABLE.fresh;
  const lv = craftSkill('fish').lv, rare = (countItem(P, 'master_rod') ? 2 : 1) * (evNow('derby') ? 2 : 1) * (f.bait ? 1.5 : 1) * (1 + lv * 0.05);
  table = table.filter(([, , ml]) => lv >= ml).map(([id, w]) => [id, (ITEMS[id].value >= 60 ? w * rare : w) * (id === 'old_boot' ? Math.max(0.2, 1 - lv * 0.05) : 1)]);
  if (isNight(G.time)) table.push(['moonfish', 4 * rare]);
  if (Math.random() < 0.025 * (f.bait ? 1.5 : 1)) { const m = makeTreasureMap(); addItem(P, m); UI.toast('🗺️ You fished up a soggy Treasure Map!', '#ffd34a'); return; }
  const id = pickW(table), left = addItem(P, id, 1);
  if (left) { UI.msg('Your bag is full!', '#ff9a9a'); return; }
  craftXp('fish', ITEMS[id].value >= 60 ? 20 : 6); gainXP(4); achEvent('fish');
  P.fishLog = P.fishLog || {}; P.fishLog[id] = (P.fishLog[id] || 0) + 1;
  emit(f.x, WATER_Y + 0.2, f.z, 16, [0.7, 0.85, 1], { speed: 2.5, up: 3, life: 0.6, size: 0.14 }); AUDIO.sfx('splash', 0.7);
  UI.float(P.x, P.y + 2.4, P.z, `${ITEMS[id].icon} ${ITEMS[id].name}!`, ITEMS[id].value >= 60 ? '#ffd34a' : '#7fd4ff');
  if (id === 'golden_koi') UI.toast('✨ A legendary Golden Koi!', '#ffd34a');
}
function fishingTick(dt) {
  const f = G.fishing; if (!f) return;
  if (Math.hypot(P.x - f.px, P.z - f.pz) > 0.6 || (G.scene !== 'world' && !f.realm)) { G.fishing = null; UI.msg('You stop fishing.', '#aaaaaa'); return; }
  P.rot = Math.atan2(f.x - P.x, f.z - P.z);
  const y = WATER_Y + 0.05 + Math.sin(R.time * 3) * 0.04 - (f.bite ? 0.12 : 0);
  rings.flat(f.x, y, f.z, f.bite ? 0.35 : 0.18, f.bite ? [1, 0.4, 0.3, 0.95] : [1, 1, 1, 0.9]);
  if (!f.bite) { f.t -= dt; if (f.t <= 0) { f.bite = f.bait ? 1.5 : 1.0; AUDIO.sfx('splash', 0.8); emit(f.x, WATER_Y + 0.2, f.z, 12, [0.8, 0.9, 1], { speed: 2, up: 2.5, life: 0.4, size: 0.12 }); UI.float(P.x, P.y + 2.6, P.z, '❗ BITE! Press Interact', '#ffd34a'); } }
  else { f.bite -= dt; if (f.bite <= 0) { f.bite = 0; f.t = 2 + Math.random() * 4; UI.msg('It got away…', '#aaaaaa'); } }
}

// ---------------- weather ----------------
G.weather = { type: 'clear', t: 120, biome: null };
function weatherTick(dt) {
  if (!G.started || G.scene !== 'world' || G.dun) return;
  const W = G.weather, b = G.biome;
  W.t -= dt;
  if (W.t <= 0 || W.biome !== b) {
    const nt = pickW(BIOME_WEATHER[b] || BIOME_WEATHER.plains);
    if (nt !== W.type && W.biome === b) UI.msg(`${WEATHER[nt].icon} ${WEATHER[nt].name}${WEATHER[nt].boost ? ' — ' + Object.entries(WEATHER[nt].boost).map(([k, v]) => `${EL[k].name} ${v > 0 ? '+' : ''}${Math.round(v * 100)}%`).join(', ') : ''}`, '#9fc8ff');
    W.type = nt; W.biome = b; W.t = 150 + Math.random() * 240;
  }
  const tx = P.x, tz = P.z, ty = P.y, rr = r => (Math.random() - 0.5) * r;
  if (W.type === 'rain' || W.type === 'storm') for (let i = 0; i < (W.type === 'storm' ? 30 : 16); i++) emit(tx + rr(40), ty + 9 + Math.random() * 4, tz + rr(34), 1, [0.75, 0.82, 0.95], { speed: 0, up: 0, vy: -18, vx: W.type === 'storm' ? 4 : 1, grav: 0, drag: 0, life: 0.7, size: 0.09, alpha: 0.6 });
  if (W.type === 'snow' || W.type === 'blizzard') for (let i = 0; i < (W.type === 'blizzard' ? 26 : 10); i++) emit(tx + rr(40), ty + 8 + Math.random() * 5, tz + rr(34), 1, [0.95, 0.97, 1], { soft: true, speed: 0.2, up: 0, vy: -2, vx: W.type === 'blizzard' ? 7 : 1, grav: 0, drag: 0, life: 4, size: 0.08, alpha: 0.9 });
  if (W.type === 'sandstorm') for (let i = 0; i < 6; i++) emit(tx + rr(40) - 12, ty + 0.5 + Math.random() * 3, tz + rr(34), 1, [0.85, 0.72, 0.5], { soft: true, speed: 0.3, up: 0.1, vx: 12, grav: 0, drag: 0, life: 3, size: 1.4, grow: 1.5, alpha: 0.22 });
  if (W.type === 'storm' && Math.random() < dt / 9) { G.flash = { x: tx + rr(60), y: ty + 30, z: tz + rr(60), r: 120, c: [0.8, 0.85, 1], t: 0.25 }; setTimeout(() => AUDIO.sfx('boom', 0.6), 300 + Math.random() * 900); }
}
{
  const _as = applySky;
  applySky = function (t, biome) {
    _as(t, biome);
    if (!G.started || G.dun || G.scene !== 'world') return;
    const e = R.env, w = G.weather.type;
    const dim = (k, fogC) => { e.sunCol = e.sunCol.map(v => v * k); e.exposure *= 0.8 + k * 0.2; e.clouds = Math.min(1, (e.clouds || 0.4) + (1 - k) * 1.5); if (e.shadowStr != null) e.shadowStr *= k; const grey = fogC || [0.5, 0.52, 0.56]; if (e.sky) e.sky = mixRGB(e.sky, grey.map(v => v * (0.6 + k * 0.4)), 0.6); if (e.zenith) e.zenith = mixRGB(e.zenith, grey.map(v => v * (0.5 + k * 0.4)), 0.6); if (fogC) e.fog = mixRGB(e.fog, fogC.map(v => v * (0.6 + k * 0.4)), 0.6); };
    if (w === 'rain') { dim(0.6, [0.5, 0.55, 0.6]); e.fogFar *= 0.7; }
    if (w === 'storm') { dim(0.4, [0.35, 0.38, 0.45]); e.fogFar *= 0.6; e.wind = 1.4; }
    if (w === 'fog') { e.fogNear = 4; e.fogFar = Math.min(e.fogFar, 55); e.mist = (e.mist || 0) + 0.5; }
    if (w === 'snow') { dim(0.75, [0.85, 0.88, 0.95]); e.fogFar *= 0.75; }
    if (w === 'blizzard') { dim(0.55, [0.88, 0.9, 0.95]); e.fogNear = 6; e.fogFar = 45; e.wind = 1.6; }
    if (w === 'sandstorm') { dim(0.7, [0.85, 0.7, 0.45]); e.fogNear = 6; e.fogFar = 50; e.wind = 1.5; }
    if (evNow('bloodmoon') && isNight(t)) { e.fog = mixRGB(e.fog, [0.35, 0.05, 0.05], 0.5); e.sunCol = mixRGB(e.sunCol, [1, 0.2, 0.15], 0.6); e.grade = [1.15, 0.9, 0.9]; }
  };
}

// ---------------- weekly events ----------------
let _lastEvDay = 0, _meteorT = 30;
function eventsTick(dt) {
  if (!G.started) return;
  if (G.day !== _lastEvDay) { _lastEvDay = G.day; const E = weekEvent(); UI.toast(`${E.icon} Today: ${E.name}`, '#ffd34a'); UI.msg(`${E.icon} ${E.name} — ${E.desc}`, '#ffd34a'); merchantSetup(); }
  if (evNow('meteor') && isNight(G.time) && G.scene === 'world' && !G.dun && (_meteorT -= dt) <= 0) {
    _meteorT = 35 + Math.random() * 30;
    const a = Math.random() * 6.28, r = 12 + Math.random() * 18, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
    if (terrainHeight(x, z) < 0.5 || insideCity(x, z, 4)) return;
    for (let k = 0; k < 14; k++) G.pending.push({ t: k * 0.05, fn: () => emit(x + (14 - k) * 1.2, groundY(x, z) + (14 - k) * 2.2, z, 3, [1, 0.6, 0.25], { speed: 0.5, up: 0, life: 0.6, size: 0.5, boost: 3 }) });
    G.pending.push({ t: 0.75, fn: () => {
      const y = groundY(x, z); emit(x, y + 0.4, z, 60, [1, 0.55, 0.2], { speed: 7, up: 6, life: 1, size: 0.3 }); G.flash = { x, y: y + 2, z, r: 30, c: [1, 0.6, 0.3], t: 0.5 }; UI.shakeT = 0.3; AUDIO.sfx('boom', 0.9, { x, y, z });
      const items = [['star_metal', 1 + ((Math.random() * 2) | 0)]]; if (Math.random() < 0.4) items.push([`gem_${rnd1(Object.keys(GEM_KINDS))}_${Math.random() < 0.2 ? 2 : 1}`, 1]);
      G.loots.push({ x, z, y, items, gold: 0, t: 0, life: 600 }); UI.msg('☄️ A meteor crashed nearby!', '#ffb070');
    } });
  }
}
{
  const _sm = spawnMonster;
  spawnMonster = function (type, x, z, lv, el, team, opts) {
    const e = _sm.apply(this, arguments);
    if (team === 'enemy' && evNow('bloodmoon') && isNight(G.time) && !inDun(x) && !MONSTERS[type].passive) { e.maxHp = Math.round(e.maxHp * 1.3); e.hp = e.maxHp; e.atk *= 1.25; e.xp = Math.round(e.xp * 1.5); e.blood = true; }
    return e;
  };
  const _dl = dropLoot;
  dropLoot = function (e) {
    const n = G.loots.length; const r = _dl(e); const bag = G.loots[n];
    if (bag) {
      if (e.blood) bag.gold = Math.round((bag.gold || 0) * 1.5);
      if (e.elite && Math.random() < 0.1) bag.items.push([makeTreasureMap()]);
      if ((e.elite || e.boss || e.dun) && Math.random() < (e.boss ? 0.8 : e.elite ? 0.25 : 0.04)) bag.items.push([`gem_${rnd1(Object.keys(GEM_KINDS))}_${e.boss || e.lv > 45 ? (Math.random() < 0.3 ? 3 : 2) : e.lv > 20 ? (Math.random() < 0.4 ? 2 : 1) : 1}`, 1]);
    }
    return r;
  };
  const _gq = genQuests; genQuests = function (city) { const q = _gq(city); if (evNow('bounty')) for (const x of q) x.gold *= 2; return q; };
  const _ss = UI.shopStock;
  UI.shopStock = function (type, city) {
    const out = _ss.call(this, type, city), npc = G.npcs.find(n => n.role === type && n.city === city);
    const mult = (evNow('market') ? 0.8 : 1) * (1 - Math.min(0.15, friendHearts(npc) * 0.015));
    if (mult !== 1) for (const s of out) { if (s.price != null) s.price = Math.max(1, Math.round(s.price * mult)); else if (s.preview && !s.ring) s.price = Math.max(1, Math.round(s.preview.value * 2.5 * mult)); }
    return out;
  };
}
// travelling merchant: appears in the plaza of a different city each week
function merchantSetup() {
  G.npcs = G.npcs.filter(n => n.role !== 'merchant');
  if (!evNow('merchant')) return;
  const c = CITIES[Math.floor(((G.day || 1) - 1) / 7) % CITIES.length], a = 0.4;
  const x = c.x + Math.cos(a) * (c.plaza - 4), z = c.z + Math.sin(a) * (c.plaza - 4);
  G.npcs.push({ kind: 'npc', role: 'merchant', city: c, name: 'Zahir', race: 'fox', x, z, rot: Math.PI, homeX: x, homeZ: z, wx: x, wz: z, wanderT: 99, phase: 0, walk: 0, model: null, r: 0.4,
    look: { skin: 0xd8a878, hair: 0xe08a3a, hairStyle: 0, fem: false, race: 'fox', outfit: 0x6a3aa0, accent: 0xd8b04a, hat: 'hood', role: 'merchant', eye: 0xd0a030 } });
  UI.msg(`🐪 A Travelling Merchant has set up shop in ${c.name} today!`, '#c8a0ff');
}
const MERCHANT_STOCK = () => { const r = mulberry(G.day * 7919); const pick = () => r(); const st = [['treasure', 2500], ['master_rod', 3500], ['gem_diamond_1', 400], [`gem_${Object.keys(GEM_KINDS)[(pick() * 6) | 0]}_2`, 650], ['delver_elixir', 400], ['star_metal', 500], ['golden_koi', 900], ['bait', 25], ['arcane_dust', 60], ['soul_gem', 700], ['heartwood', 600]]; return st.filter(() => pick() < 0.75); };

// ---------------- treasure maps ----------------
function makeTreasureMap() {
  let x = 0, z = 0;
  for (let k = 0; k < 200; k++) { x = (Math.random() * 2 - 1) * (WORLD_HALF - 70); z = (Math.random() * 2 - 1) * (WORLD_HALF - 70); if (terrainHeight(x, z) > 1.5 && !nearCity(x, z, CITY_R + 12) && !structAt(x, z, 4)) break; }
  const tier = 1 + Math.min(3, Math.floor(Math.hypot(x, z) / 170));
  return { uid: _equipUid++, cat: 'tmap', icon: '🗺️', name: `Treasure Map (${['', 'Faded', 'Weathered', 'Ancient', 'Legendary'][tier]})`, x, z, tier, value: 80 * tier,
    desc: `An ✕ marks a spot ${Math.round(Math.hypot(x, z))}m from the forest where you awoke. It's shown on your map and minimap — go there and dig!` };
}
const myMaps = () => P && G.started ? P.inv.filter(it => it.cat === 'tmap') : [];
function digTreasure(m) {
  P.inv.splice(P.inv.indexOf(m), 1);
  const t = m.tier, items = [['arcane_dust', 2 + t * 2], ['ancient_coin', 2 + t * 3], [`gem_${rnd1(Object.keys(GEM_KINDS))}_${Math.min(3, Math.ceil(t / 1.5))}`, 1]];
  if (Math.random() < 0.3 * t) items.push([`gem_${rnd1(Object.keys(GEM_KINDS))}_${Math.min(3, t)}`, 1]);
  if (Math.random() < 0.15 * t) items.push(['golden_idol', 1]); if (t >= 4 && Math.random() < 0.3) items.push(['lost_crown', 1]);
  if (Math.random() < 0.25) items.push([makeTreasureMap()]);
  G.loots.push({ x: P.x, z: P.z + 1, y: groundY(P.x, P.z + 1), items, gold: Math.round(200 * t * (1 + Math.random())), t: 0, life: 600 });
  emit(P.x, P.y + 0.3, P.z + 1, 40, [0.6, 0.45, 0.3], { speed: 3, up: 4, life: 0.8 }); emit(P.x, P.y + 0.6, P.z + 1, 30, [1, 0.85, 0.3], { speed: 2, up: 5, life: 1.2 });
  AUDIO.sfx('chest', 1); UI.toast('💰 Buried treasure!', '#ffd34a'); achEvent('treasure');
}

// ---------------- waystones (fast travel) ----------------
let _wsMesh = null, _wsList = null;
function waystones() {
  if (!_wsList) { _wsList = CITIES.map(c => ({ id: 'w_' + c.id, name: c.name, icon: '🏰', x: c.x, z: c.z + c.plaza + 3 })); for (const w of _wsList) addStatic({ x: w.x, z: w.z, r: 0.8 }); }
  const out = _wsList.slice();
  for (const s of STRUCTS) if (s.type === 'dungeon' && s.door) { if (!s._ws) { s._ws = { id: 'w_' + s.id, name: dunInfo(s).name, icon: '🕳️', x: s.door.ox + 3, z: s.door.oz }; addStatic({ x: s._ws.x, z: s._ws.z, r: 0.8 }); } out.push(s._ws); }
  return out;
}
function waystoneMesh() {
  if (_wsMesh) return _wsMesh; const mb = new MB();
  mb.mat(9).bbox(0, 0, 0, 1.4, 0.3, 1.4, [0.55, 0.53, 0.5], 0.05); mb.cyl(0, 0.3, 0, 0.42, 0.3, 2.4, 6, [0.62, 0.6, 0.66]);
  mb.mat(0).glow(1.5); for (let k = 0; k < 4; k++) mb.box(0, 0.8 + k * 0.42, 0.37 - k * 0.02, 0.2, 0.22, 0.02, [0.5, 0.8, 1]); mb.sphere(0, 2.95, 0, 0.22, 0.3, 0.22, 8, [0.6, 0.9, 1]); mb.glow(0);
  return (_wsMesh = mb.build());
}
function waystoneTick() {
  if (G.scene !== 'world' || G.dun) return;
  P.waystones = P.waystones || {};
  for (const w of waystones()) if (!P.waystones[w.id] && dist2(w.x, w.z, P.x, P.z) < 64) { P.waystones[w.id] = 1; UI.toast(`✨ Waystone attuned: ${w.name}`, '#7fd4ff'); AUDIO.sfx('ach', 0.5); }
}
{
  const _ds = drawStatics;
  drawStatics = function (target, night) {
    const r = _ds.apply(this, arguments);
    if (G.scene === 'world' && !G.dun) {
      const m = waystoneMesh();
      for (const w of waystones()) if (dist2(w.x, w.z, target[0], target[2]) < 120 * 120) { R.drawMesh(m, M4.trs(w.x, groundY(w.x, w.z), w.z, 0, R.time * 0.2, 0, 1, 1, 1)); if (R.pass !== 'shadow' && Math.random() < 0.05) emit(w.x, groundY(w.x, w.z) + 2.9, w.z, 1, [0.6, 0.9, 1], { speed: 0.3, up: 0.8, grav: -0.3, life: 1.2, size: 0.1 }); }
      for (const m2 of myMaps()) if (dist2(m2.x, m2.z, target[0], target[2]) < 60 * 60) { const y = groundY(m2.x, m2.z); rings.flat(m2.x, y + 0.08, m2.z, 0.9 + Math.sin(R.time * 3) * 0.1, [1, 0.85, 0.3, 0.8]); if (R.pass !== 'shadow' && Math.random() < 0.06) emit(m2.x, y + 0.2, m2.z, 1, [1, 0.85, 0.3], { speed: 0.4, up: 1.2, life: 1, size: 0.1 }); }
    }
    return r;
  };
}
UI.travelPanel = function (from) {
  const d = h('div', 'list'); P.waystones = P.waystones || {};
  d.appendChild(h('p', 'dim', 'Waystones you have touched are linked. Travel instantly to any of them for a small fee.'));
  for (const w of waystones()) {
    if (w.id === from.id) continue;
    const known = P.waystones[w.id], cost = Math.round(15 + Math.hypot(w.x - from.x, w.z - from.z) / 8);
    const row = h('div', 'row' + (known ? '' : ' off'), `<span class="big">${w.icon}</span><div><b>${esc(w.name)}</b><small>${known ? `${Math.round(Math.hypot(w.x - from.x, w.z - from.z))}m away` : 'Not attuned yet — visit it first'}</small></div>`);
    if (known) row.appendChild(this.btn(`Travel · ${cost}g`, () => {
      if (P.gold < cost) { UI.msg('Not enough gold.', '#ff9a9a'); return; }
      P.gold -= cost; this.closeAll(); dismount();
      emit(P.x, P.y + 1, P.z, 40, [0.6, 0.9, 1], { speed: 3, up: 4, life: 0.8 });
      P.x = w.x + 1.8; P.z = w.z + 1.8; P.y = groundY(P.x, P.z); ensureStructsNear(P.x, P.z); placePetsNearPlayer();
      emit(P.x, P.y + 1, P.z, 40, [0.6, 0.9, 1], { speed: 3, up: 4, life: 0.8 }); AUDIO.sfx('ult', 0.5); UI.toast(`✨ ${w.name}`, '#7fd4ff');
    }, 'small' + (P.gold >= cost ? ' gold' : '')));
    d.appendChild(row);
  }
  this.open(`✨ Waystone — ${esc(from.name)}`, d, { pause: true, id: 'travel' });
};

// ---------------- gems, sockets & enchanting ----------------
{
  const roll = (it, tier) => { const r = Math.random(); it.sockets = tier >= 6 ? 1 + (r < 0.5 ? 1 : 0) + (r < 0.15 ? 1 : 0) : tier >= 3 ? (r < 0.6 ? 1 : 0) + (r < 0.15 ? 1 : 0) : r < 0.2 ? 1 : 0; it.gems = []; return it; };
  const _mw = makeWeapon; makeWeapon = function (type, tier, rnd) { return roll(_mw(type, tier, rnd), tier); };
  const _ma = makeArmor; makeArmor = function (slot, tier, rnd) { const it = _ma(slot, tier, rnd); return roll(it, tier); };
  const _ed = equipDesc;
  equipDesc = function (it) {
    let s = _ed(it); if (!it || it.cat !== 'equip') return s;
    if (it.sockets) { const g = it.gems || []; s += ` · Sockets: ${[...Array(it.sockets)].map((_, i) => g[i] ? ITEMS[g[i]].icon : '◇').join('')}`; const gs = gemStats(it); if (Object.keys(gs).length) s += ` (${Object.entries(gs).map(([k, v]) => k === 'crit' ? `+${Math.round(v * 100)}% crit` : `${k.toUpperCase()} +${v}`).join(', ')})`; }
    if (it.ench) s += ` · ✨ Enchanted ×${it.ench}`;
    return s;
  };
}
const allGear = () => { const out = []; for (const k in P.eq) if (P.eq[k] && P.eq[k].cat === 'equip') out.push([P.eq[k], `Equipped · ${k}`]); for (const it of P.inv) if (it.cat === 'equip') out.push([it, 'In bag']); return out; };
UI.jewelPanel = function (tab = this._jewTab || 'gems') {
  this._jewTab = tab; const d = h('div', 'list craft');
  const tabs = h('div', 'subtabs'); for (const [k, l] of [['gems', '💎 Socket gems'], ['combine', '🔀 Combine gems'], ['enchant', '✨ Enchant'], ['salvage', '♻️ Salvage']]) tabs.appendChild(this.btn(l, () => this.jewelPanel(k), tab === k ? 'on' : ''));
  d.appendChild(tabs); d.appendChild(h('div', 'baginfo', `✨ Arcane Dust ${countItem(P, 'arcane_dust')} · 💰 ${fmtNum(P.gold)}g`));
  const gems = Object.keys(ITEMS).filter(k => ITEMS[k].gem && countItem(P, k) > 0);
  if (tab === 'gems') {
    d.appendChild(h('p', 'dim', 'Gear can drop with up to 3 sockets (◇). Socket gems for permanent stats; removing a gem costs gold but returns it.'));
    for (const [it, where] of allGear()) {
      if (!it.sockets) continue; it.gems = it.gems || [];
      const row = h('div', 'row', `<span class="big">${it.icon}</span><div><b>${esc(it.name)}</b><small>${where} · ${[...Array(it.sockets)].map((_, i) => it.gems[i] ? ITEMS[it.gems[i]].name : '◇ empty').join(' · ')}</small></div>`);
      const acts = h('div', 'acts');
      for (let i = 0; i < it.sockets; i++) {
        if (it.gems[i]) { const cost = 50 * ITEMS[it.gems[i]].grade; acts.appendChild(this.btn(`Remove ${ITEMS[it.gems[i]].icon} · ${cost}g`, () => { if (P.gold < cost) return UI.msg('Not enough gold.', '#ff9a9a'); if (addItem(P, it.gems[i], 1)) return UI.msg('Bag full.', '#ff9a9a'); P.gold -= cost; it.gems[i] = null; this.jewelPanel('gems'); }, 'small')); }
        else for (const g of gems) acts.appendChild(this.btn(`${ITEMS[g].icon} ${ITEMS[g].name}`, () => { removeItem(P, g, 1); it.gems[i] = g; AUDIO.sfx('craft', 0.7); UI.msg(`Socketed ${ITEMS[g].name} into ${it.name}.`, '#8fe38f'); this.jewelPanel('gems'); }, 'small'));
        if (!it.gems[i]) break;
      }
      row.appendChild(acts); d.appendChild(row);
    }
    if (!allGear().some(([it]) => it.sockets)) d.appendChild(h('p', 'dim', 'None of your gear has sockets yet. Find socketed gear, or add a socket in the Enchant tab.'));
  } else if (tab === 'combine') {
    d.appendChild(h('p', 'dim', 'Combine three gems of the same kind into one of the next grade (Chipped → Flawless → Radiant).'));
    for (const k in GEM_KINDS) for (let g = 1; g <= 2; g++) { const id = `gem_${k}_${g}`, n = countItem(P, id); if (n < 1) continue; const row = h('div', 'row' + (n >= 3 ? '' : ' off'), `<span class="big">${ITEMS[id].icon}</span><div><b>3× ${ITEMS[id].name} → ${ITEMS[`gem_${k}_${g + 1}`].name}</b><small>You have ${n}</small></div>`); row.appendChild(this.btn('Combine · 100g', () => { if (n < 3 || P.gold < 100) return UI.msg('Need 3 gems and 100g.', '#ff9a9a'); removeItem(P, id, 3); P.gold -= 100; addItem(P, `gem_${k}_${g + 1}`, 1); AUDIO.sfx('craft'); this.jewelPanel('combine'); }, 'small')); d.appendChild(row); }
    if (!gems.length) d.appendChild(h('p', 'dim', 'You have no gems. They drop from elites, bosses, dungeons, meteors and buried treasure.'));
  } else if (tab === 'enchant') {
    d.appendChild(h('p', 'dim', 'Spend Arcane Dust (from salvaging) and gold to improve gear. Each item can be enchanted up to 3 times.'));
    for (const [it, where] of allGear()) {
      const t = it.tier || 1, eC = (it.ench || 0), dust = 4 + t * 2 + eC * 4, gold = 150 * t * (1 + eC), sDust = 10 + t * 4, sGold = 400 * t * (1 + (it.sockets || 0));
      const row = h('div', 'row', `<span class="big">${it.icon}</span><div><b>${esc(it.name)}</b><small>${where} · ${equipDesc(it)}</small></div>`), acts = h('div', 'acts');
      if (eC < 3) acts.appendChild(this.btn(`✨ Enchant · ${dust}✨ ${fmtNum(gold)}g`, () => { if (countItem(P, 'arcane_dust') < dust || P.gold < gold) return UI.msg('Not enough Arcane Dust or gold.', '#ff9a9a'); removeItem(P, 'arcane_dust', dust); P.gold -= gold; const k = rnd1(BONUS_STATS), v = Math.round(1 + t * 1.5 + Math.random() * t); it.bonus = it.bonus || {}; it.bonus[k] = (it.bonus[k] || 0) + v; it.ench = eC + 1; it.value = Math.round((it.value || 10) * 1.2); AUDIO.sfx('ult', 0.5); UI.msg(`✨ ${it.name}: ${k.toUpperCase()} +${v}`, '#c8b8ff'); achEvent('enchant'); this.jewelPanel('enchant'); }, 'small'));
      acts.appendChild(this.btn(`🔄 Reroll bonuses · ${4 + t}✨`, () => { if (countItem(P, 'arcane_dust') < 4 + t) return UI.msg('Not enough Arcane Dust.', '#ff9a9a'); removeItem(P, 'arcane_dust', 4 + t); const tot = Object.values(it.bonus || {}).reduce((a, b) => a + b, 0) || Math.round(t * 1.5); it.bonus = {}; let left = Math.max(1, Math.round(tot * (0.85 + Math.random() * 0.35))); while (left > 0) { const k = rnd1(BONUS_STATS), v = Math.min(left, 1 + ((Math.random() * Math.max(1, tot / 2)) | 0)); it.bonus[k] = (it.bonus[k] || 0) + v; left -= v; } AUDIO.sfx('craft'); this.jewelPanel('enchant'); }, 'small'));
      if ((it.sockets || 0) < 3) acts.appendChild(this.btn(`◇ Add socket · ${sDust}✨ ${fmtNum(sGold)}g`, () => { if (countItem(P, 'arcane_dust') < sDust || P.gold < sGold) return UI.msg('Not enough Arcane Dust or gold.', '#ff9a9a'); removeItem(P, 'arcane_dust', sDust); P.gold -= sGold; it.sockets = (it.sockets || 0) + 1; it.gems = it.gems || []; AUDIO.sfx('craft'); UI.msg(`${it.name} now has ${it.sockets} socket${it.sockets > 1 ? 's' : ''}.`, '#8fe38f'); this.jewelPanel('enchant'); }, 'small'));
      row.appendChild(acts); d.appendChild(row);
    }
  } else {
    d.appendChild(h('p', 'dim', 'Break down unwanted gear from your bag into Arcane Dust. Gems inside are returned.'));
    for (const it of P.inv.filter(x => x.cat === 'equip')) {
      const n = 1 + (it.tier || 0) * 2 + (it.ench || 0) * 2, row = h('div', 'row', `<span class="big">${it.icon}</span><div><b>${esc(it.name)}</b><small>${equipDesc(it)}</small></div>`);
      row.appendChild(this.btn(`♻️ Salvage → ${n}✨`, () => { for (const g of it.gems || []) if (g) addItem(P, g, 1); P.inv.splice(P.inv.indexOf(it), 1); addItem(P, 'arcane_dust', n); AUDIO.sfx('craft', 0.6); this.jewelPanel('salvage'); }, 'small'));
      d.appendChild(row);
    }
    if (!P.inv.some(x => x.cat === 'equip')) d.appendChild(h('p', 'dim', 'No gear in your bag to salvage.'));
  }
  this.open('💎 Jewelcrafting & Enchanting', d, { pause: true, id: 'jewel', wide: true });
  this._reopen = () => this.jewelPanel();
};

// ---------------- talents & prestige ----------------
const talentPtsTotal = () => Math.floor((P.lv || 1) / 2) + (P.prestige != null ? 3 : 0);
const talentSpent = () => Object.values(P.talents || {}).reduce((a, b) => a + b, 0);
const branchSpent = i => (TALENTS[P.cls][i][1]).reduce((a, t) => a + ((P.talents || {})[t.id] || 0), 0);
UI.talentsTab = function () {
  P.talents = P.talents || {};
  const d = h('div', 'list'), free = talentPtsTotal() - talentSpent();
  d.appendChild(h('p', '', `<b>${free}</b> talent point${free === 1 ? '' : 's'} to spend <small class="dim">(1 point every 2 levels). Each talent row unlocks after 3 points in the branch above it.</small>`));
  if (P.lv >= 70 && PRESTIGE[P.cls]) {
    if (P.prestige == null) {
      d.appendChild(h('h3', '', `🌟 Prestige — choose your path as a ${CLASSES[P.cls].name}`)); d.appendChild(h('p', 'dim', 'At level 70 you can specialise into an advanced class. This choice is permanent and also grants 3 bonus talent points.'));
      PRESTIGE[P.cls].forEach(([nm, ic, desc], i) => { const r = h('div', 'row', `<span class="big">${ic}</span><div><b>${nm}</b><small>${desc}</small></div>`); r.appendChild(this.btn('Become ' + nm, () => { P.prestige = i; ultBanner('PRESTIGE', nm); UI.toast(`${ic} You are now a ${nm}!`, '#ffd34a'); achEvent('prestige'); this.openMenu('talents'); }, 'gold small')); d.appendChild(r); });
    } else { const [nm, ic, desc] = PRESTIGE[P.cls][P.prestige]; d.appendChild(h('p', '', `${ic} <b>${nm}</b> — ${desc}`)); }
  } else d.appendChild(h('p', 'dim', `🌟 At level 70 you can specialise into one of two advanced classes: ${(PRESTIGE[P.cls] || []).map(p => p[1] + ' ' + p[0]).join(' or ')}.`));
  const cols = h('div', 'talentcols'); cols.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px';
  TALENTS[P.cls].forEach(([bn, list], bi) => {
    const col = h('div', 'list'); col.appendChild(h('h4', '', `${bn} <small class="dim">(${branchSpent(bi)})</small>`));
    list.forEach((t, ti) => {
      const r = P.talents[t.id] || 0, unlocked = branchSpent(bi) >= ti * 3, can = unlocked && free > 0 && r < t.max;
      const eff = Object.entries(t.eff).map(([k, v]) => `${v > 0 ? '+' : ''}${['crit', 'drain'].includes(k) ? (v * 100).toFixed(1) : Math.round(v * 100)}% ${{ atk: 'attack', def: 'defence', hp: 'max HP', mp: 'max MP', crit: 'crit', aspd: 'attack speed', spd: 'move speed', cdr: 'cooldowns', mpcost: 'MP refund', petAtk: 'beast/summon dmg', petHp: 'beast/summon HP', sumDur: 'summon duration', drain: 'lifesteal', gold: 'gold', xp: 'XP' }[k] || k}`).join(', ');
      const b = this.btn(`${t.icon} <b>${t.name}</b> ${r}/${t.max}<small>${eff} per rank${unlocked ? '' : ' · 🔒 needs ' + ti * 3 + ' points here'}</small>`, () => { if (!can) return; P.talents[t.id] = r + 1; AUDIO.sfx('levelup', 0.4); this.openMenu('talents'); }, can ? 'gold' : r ? 'on' : 'off');
      col.appendChild(b);
    });
    cols.appendChild(col);
  });
  d.appendChild(cols);
  const cost = 200 * P.lv;
  d.appendChild(this.btn(`↺ Reset talents · ${fmtNum(cost)}g`, () => { if (!talentSpent()) return; if (P.gold < cost) return UI.msg('Not enough gold.', '#ff9a9a'); P.gold -= cost; P.talents = {}; UI.msg('Talents reset.', '#8fe38f'); this.openMenu('talents'); }, 'small'));
  return d;
};
{
  const _hud = UI.updateHUD;
  UI.updateHUD = function () {
    const r = _hud.apply(this, arguments); if (!P) return r;
    if (P.prestige != null) { const el = $('#pname small'); if (el) el.textContent = `Lv ${P.lv} ${PRESTIGE[P.cls][P.prestige][0]}`; }
    const ck = $('#clock'); if (ck && G.started) { const E = weekEvent(), W = G.scene === 'world' && !G.dun ? WEATHER[G.weather.type] : null; ck.innerHTML += ` <span title="${E.name}: ${E.desc}">${E.icon}</span>${W && G.weather.type !== 'clear' ? ` <span title="${W.name}">${W.icon}</span>` : ''}${G.mounted ? ' 🐴' : ''}`; }
    return r;
  };
}

// ---------------- per-frame tick & interactions ----------------
{
  const _up = updateProjs;
  updateProjs = function (dt) {
    const r = _up.apply(this, arguments);
    try { if (G.started && P) { fishingTick(dt); weatherTick(dt); eventsTick(dt); waystoneTick(); if (G.mounted && (G.scene !== 'world' || G.dun)) dismount(); } } catch (e) { console.error(e); }
    return r;
  };
  const _da = drawActors;
  drawActors = function (list) {
    if (G.mounted && MOUNT_ENT && G.started && P.model) {
      const Mt = MOUNTS[P.mountSel], fly = Mt.fly ? 0.9 + Math.sin(R.time * 2.5) * 0.15 : 0;
      MOUNT_ENT.phase += (R.pass === 'shadow' ? 0 : 0.016) * 9 * P.walk;
      animMonster(MOUNT_ENT.model, MOUNT_ENT.type, P.walk, MOUNT_ENT.phase, 0);
      MOUNT_ENT.model.pos = [P.x, P.y + fly, P.z]; MOUNT_ENT.model.rot[1] = P.rot;
      animHumanoid(P.model, 0, 0, P.attackT); P.model.pos = [P.x, P.y + fly + mountSaddle(P.mountSel), P.z];
      const p = P.model.parts; if (p && p.legL) { p.legL.rot[0] = -1.1; p.legR.rot[0] = -1.1; p.legL.rot[2] = -0.35; p.legR.rot[2] = 0.35; }
      list = list.concat([{ node: MOUNT_ENT.model, emis: MONSTERS[MOUNT_ENT.type].emis }]);
    }
    return _da(list);
  };
  const _fi = findInteract;
  findInteract = function () {
    if (G.fishing) return { type: 'fishing', label: G.fishing.bite ? '❗ Reel in NOW!' : 'Reel in' };
    if (G.scene === 'house' || G.scene === 'realm') { const hd = homeData(); if (hd) for (const it of hd.items) if (it.k === 'f' && it.id === 'enchant_table') { const fp = itemFootprint(it); if (dist2(fp.cx, fp.cz, P.x, P.z) < 2.4 * 2.4) return { type: 'jewel', label: 'Use the Enchanting Table' }; } }
    if (G.scene === 'world' && !G.dun) {
      for (const w of waystones()) if (dist2(w.x, w.z, P.x, P.z) < 3.2 * 3.2) return { type: 'waystone', w, label: `✨ Waystone — fast travel` };
      for (const m of myMaps()) if (dist2(m.x, m.z, P.x, P.z) < 2.5 * 2.5) return { type: 'dig', m, label: '⛏️ Dig for treasure!' };
    }
    const r = _fi(); if (r && r.type !== 'companion') return r;
    if (G.scene === 'world' && !G.dun && !G.mounted && hasRod() && waterAhead()) return { type: 'fish', label: '🎣 Cast your line' };
    return r;
  };
  const _di = doInteract;
  doInteract = function () {
    const it = G.interact;
    if (it && it.type === 'fishing') return reelIn();
    if (it && it.type === 'fish') return startFishing();
    if (it && it.type === 'waystone') return UI.travelPanel(it.w);
    if (it && it.type === 'dig') return digTreasure(it.m);
    if (it && it.type === 'jewel') return UI.jewelPanel();
    return _di();
  };
  const _hgi = handleGameInput;
  handleGameInput = function (dt) {
    const r = _hgi(dt);
    if (UI.chatOpen || UI.isOpen()) return r;
    if (aHit('mount')) { if (G.mounted) dismount(); else mountUp(); }
    if (aHit('talents')) UI.openMenu('talents');
    if (aHit('codex')) UI.openMenu('codex');
    if (aHit('photo')) togglePhoto();
    return r;
  };
  const _mt = UI.menuTabs; UI.menuTabs = function () { const t = _mt.call(this); t.splice(3, 0, ['talents', '🌟 Talents']); t.push(['codex', '📖 Codex']); return t; };
  const _om = UI.openMenu;
  UI.openMenu = function (tab) {
    if (tab === 'talents' || tab === 'codex') { const body = tab === 'talents' ? this.talentsTab() : this.codexTab(); this.open(`${esc(P.name)}`, body, { tabs: this.menuTabs(), tab, wide: true, pause: true, id: 'menu' }); this.curTab = tab; return; }
    return _om.call(this, tab);
  };
  // minimap & world map markers: waystones and treasure
  const _mm = UI.drawMinimap;
  UI.drawMinimap = function () {
    const r = _mm.apply(this, arguments);
    if (SETTINGS.miniSize === 'off' || G.scene !== 'world' || G.dun || !P) return r;
    const ctx = this.miniCtx, W = 200, zoom = 4, S = this.biomeMap.width, [mx, mz] = this.w2m(P.x, P.z, S);
    const toM = (x, z) => { const [a, b] = this.w2m(x, z, S); return [(a - mx) * zoom + W / 2, (b - mz) * zoom + W / 2]; };
    ctx.save(); ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2 - 2, 0, 7); ctx.clip(); ctx.font = '12px sans-serif';
    for (const w of waystones()) { const [a, b] = toM(w.x, w.z); if (a > -8 && a < W + 8 && b > -8 && b < W + 8) ctx.fillText((P.waystones || {})[w.id] ? '✨' : '▫️', a - 6, b + 4); }
    for (const m of myMaps()) { let [a, b] = toM(m.x, m.z); const dx = a - W / 2, dy = b - W / 2, dd = Math.hypot(dx, dy); if (dd > W / 2 - 12) { a = W / 2 + dx / dd * (W / 2 - 12); b = W / 2 + dy / dd * (W / 2 - 12); } ctx.fillStyle = '#ff4a3a'; ctx.font = 'bold 15px sans-serif'; ctx.fillText('✕', a - 5, b + 5); }
    ctx.restore(); return r;
  };
  const _map = UI.mapTab;
  UI.mapTab = function () {
    const d = _map.call(this), c = d.querySelector('canvas'), ctx = c.getContext('2d'); ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
    for (const w of waystones()) if ((P.waystones || {})[w.id]) { const [x, y] = this.w2m(w.x, w.z, 520); ctx.fillText('✨', x, y + 5); }
    for (const m of myMaps()) { const [x, y] = this.w2m(m.x, m.z, 520); ctx.fillStyle = '#ff3a2a'; ctx.fillText('✕', x, y + 6); }
    const E = weekEvent(); d.appendChild(h('p', '', `${E.icon} <b>Today: ${E.name}</b> — ${E.desc} <small class="dim">(Day ${G.day}; events follow a 7-day cycle)</small>`));
    if (myMaps().length) d.appendChild(h('p', 'dim', `🗺️ ${myMaps().length} treasure map${myMaps().length > 1 ? 's' : ''} marked with ✕.`));
    return d;
  };
}
// quality dishes are registered on demand: rebuild them when a save is loaded
{ const _sfs = startFromSave; startFromSave = function () { const r = _sfs.apply(this, arguments); try { ensureFoodItems(); } catch (e) { console.error(e); } return r; }; }
