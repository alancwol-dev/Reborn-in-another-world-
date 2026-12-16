// ============================================================================
//  HARVEST II (gameplay) — a reeling minigame, legendary fish, night fish,
//  fish sizes and records, Meal effects from the new dishes, and models for
//  the new crops.
// ============================================================================
// ---------------- the reeling minigame ----------------
// When a fish bites, press Interact to hook it, then HOLD Interact (or the
// mouse button / a finger on the screen) to raise the green zone and keep the
// fish inside it until the bar fills. Let go to sink. Bigger fights = better fish.
const REEL = { on: false, hold: false };
addEventListener('pointerdown', () => { if (REEL.on) REEL.hold = true; });
addEventListener('pointerup', () => { REEL.hold = false; });
addEventListener('touchstart', () => { if (REEL.on) REEL.hold = true; }, { passive: true });
addEventListener('touchend', () => { REEL.hold = false; }, { passive: true });
function waterKind(f) { if (f.realm) return 'fresh'; const depth = terrainHeight(f.x, f.z), b = G.biome; return depth < -3 ? 'ocean' : b === 'swamp' ? 'swamp' : b === 'snow' ? 'snow' : b === 'desert' ? 'desert' : 'fresh'; }
function startReel(f) {
  const lv = craftSkill('fish').lv, kind = waterKind(f);
  // legendary chance: needs Fishing 10, better with level, bait and the master rod
  const legendId = LEGEND_FISH[kind], legendCh = lv >= 10 ? (0.006 + lv * 0.0006) * (f.bait ? 1.5 : 1) * (countItem(P, 'master_rod') ? 1.5 : 1) * (evNow('derby') ? 2 : 1) : 0;
  const legend = Math.random() < legendCh;
  const fight = legend ? 1 : clamp(Math.random() * Math.random() * 1.1 + 0.15, 0.15, 0.95);   // most fish are easy, some fight hard
  Object.assign(f, { mini: true, legend: legend ? legendId : null, fight, kind, fishY: 0.5, fishV: 0, zoneY: 0.3, zoneV: 0, prog: 0.3, zoneH: clamp(0.3 - fight * 0.12 + lv * 0.004 + (countItem(P, 'master_rod') ? 0.05 : 0), 0.14, 0.36), t: 0 });
  REEL.on = true; REEL.hold = true;
  if (legend) { UI.toast(`✨ Something ENORMOUS is on the line!`, '#ffd34a'); AUDIO.sfx('roar', 0.4); UI.shakeT = 0.3; }
  let el = document.getElementById('reel');
  if (!el) { el = document.createElement('div'); el.id = 'reel'; el.innerHTML = '<div class="rtrack"><div class="rzone"></div><div class="rfish">🐟</div></div><div class="rprog"><div></div></div><small>Hold Interact / click / touch to reel</small>'; document.body.appendChild(el); }
  el.style.display = 'flex'; el.querySelector('.rfish').textContent = legend ? ITEMS[legendId].icon : fight > 0.7 ? '🦈' : '🐟';
}
function reelTick(dt) {
  const f = G.fishing; if (!f || !f.mini) return false;
  const el = document.getElementById('reel'); f.t += dt;
  // the fish darts about; harder fights move faster and more often
  if (Math.random() < dt * (1 + f.fight * 4)) f.fishV = (Math.random() - 0.5) * (0.6 + f.fight * 2.2);
  f.fishY = clamp(f.fishY + f.fishV * dt, 0.03, 0.97); if (f.fishY <= 0.03 || f.fishY >= 0.97) f.fishV *= -0.6;
  // the player's zone rises while held, falls when released
  const hold = REEL.hold || aHeld('interact') || (typeof mouse !== 'undefined' && mouse.down);
  f.zoneV = clamp(f.zoneV + (hold ? 2.6 : -2.2) * dt, -1.2, 1.2); f.zoneY += f.zoneV * dt;
  if (f.zoneY < 0) { f.zoneY = 0; f.zoneV = Math.max(0, f.zoneV) * 0.3; } if (f.zoneY > 1 - f.zoneH) { f.zoneY = 1 - f.zoneH; f.zoneV = Math.min(0, f.zoneV) * 0.3; }
  const inside = f.fishY >= f.zoneY && f.fishY <= f.zoneY + f.zoneH;
  f.prog = clamp(f.prog + (inside ? 0.32 - f.fight * 0.08 : -(0.18 + f.fight * 0.12)) * dt, 0, 1);
  if (el) {
    el.querySelector('.rzone').style.bottom = (f.zoneY * 100) + '%'; el.querySelector('.rzone').style.height = (f.zoneH * 100) + '%';
    el.querySelector('.rzone').classList.toggle('in', inside);
    el.querySelector('.rfish').style.bottom = (f.fishY * 100) + '%';
    el.querySelector('.rprog div').style.height = (f.prog * 100) + '%';
  }
  if (Math.random() < dt * 6) emit(f.x + (Math.random() - 0.5), WATER_Y + 0.1, f.z + (Math.random() - 0.5), 2, [0.8, 0.9, 1], { speed: 1.2, up: 1.5, life: 0.4, size: 0.1 });
  if (f.prog >= 1) { reelDone(true); return true; }
  if (f.prog <= 0) { reelDone(false); return true; }
  return true;
}
function reelDone(ok) {
  const f = G.fishing; REEL.on = false; const el = document.getElementById('reel'); if (el) el.style.display = 'none';
  if (!f) return;
  f.mini = false;
  if (!ok) { G.fishing = null; UI.msg(f.legend ? `💔 The ${ITEMS[f.legend].name} snapped your line and vanished into the depths…` : 'The fish wriggled free!', '#aaaaaa'); AUDIO.sfx('splash', 0.6); return; }
  if (f.legend) {
    G.fishing = null; const id = f.legend;
    if (addItem(P, id, 1)) { UI.msg('Your bag is full!', '#ff9a9a'); return; }
    craftXp('fish', 150); gainXP(xpNeed(P.lv) * 0.05); achEvent('fish');
    P.fishLog = P.fishLog || {}; P.fishLog[id] = (P.fishLog[id] || 0) + 1; recordFish(id, f);
    ultBanner('LEGENDARY CATCH', ITEMS[id].name); UI.toast(`🏆 You caught ${ITEMS[id].name}!`, '#ffd34a');
    UI.msg(`🏆 ${ITEMS[id].name}! Mount it as a trophy at home (Build → it needs the fish), cook it into a Legendary Banquet, or sell it for a fortune.`, '#ffd34a');
    emit(f.x, WATER_Y + 0.4, f.z, 60, [1, 0.9, 0.4], { speed: 4, up: 5, life: 1, size: 0.2, boost: 2 });
    return;
  }
  // a normal catch: the original picker, with night fish added and a better table for hard fights
  const before = Object.assign({}, P.fishLog || {});
  if (isNight(G.time) && NIGHT_FISH[f.kind] && Math.random() < 0.25 && craftSkill('fish').lv >= 4) {
    G.fishing = null; const id = NIGHT_FISH[f.kind];
    if (addItem(P, id, 1)) { UI.msg('Your bag is full!', '#ff9a9a'); return; }
    craftXp('fish', 25); gainXP(6); achEvent('fish'); P.fishLog = P.fishLog || {}; P.fishLog[id] = (P.fishLog[id] || 0) + 1; recordFish(id, f);
    UI.float(P.x, P.y + 2.4, P.z, `${ITEMS[id].icon} ${ITEMS[id].name}!`, '#ffd34a'); AUDIO.sfx('splash', 0.7); return;
  }
  REEL.derby = f.fight > 0.55;
  try { _reelOrig(); } finally { REEL.derby = false; }
  for (const id in P.fishLog || {}) if ((P.fishLog[id] || 0) > (before[id] || 0)) recordFish(id, f);
}
// fish sizes: bigger fights land bigger fish
const FISH_BASE_KG = { carp: 2, trout: 1.5, salmon: 4, catfish: 6, ice_fish: 1.2, sand_eel: 1, tuna: 60, swordfish: 90, moonfish: 3, golden_koi: 2.5, pike: 5, perch: 0.8, bog_eel: 2, ghost_pike: 6, crystal_carp: 3, sunscale: 2.5, pufferfish: 1.5, lionfish: 1.2, anglerfish: 12, old_mossjaw: 45, bog_king: 160, frostjaw: 70, mirage_koi: 20, abyssal_leviathan: 900 };
function recordFish(id, f) {
  const base = FISH_BASE_KG[id]; if (!base) return;
  const kg = Math.round(base * (0.6 + Math.random() * 0.6 + (f.fight || 0.3) * 0.6) * 100) / 100;
  P.fishRec = P.fishRec || {};
  if (!P.fishRec[id] || kg > P.fishRec[id]) { const had = !!P.fishRec[id]; P.fishRec[id] = kg; if (had) UI.toast(`📏 New record: ${ITEMS[id].name} ${kg} kg!`, '#7fd4ff'); }
  UI.float(P.x, P.y + 3, P.z, `${kg} kg`, '#bfe8ff');
}
let _reelOrig = null;
{
  _reelOrig = reelIn;
  reelIn = function () {
    const f = G.fishing;
    if (f && f.mini) return;                             // already fighting it
    if (f && f.bite) { startReel(f); return; }           // hooked: start the fight
    return _reelOrig.apply(this, arguments);
  };
  const _ft = fishingTick;
  fishingTick = function (dt) {
    const f = G.fishing;
    if (f && f.mini) { if (Math.hypot(P.x - f.px, P.z - f.pz) > 0.6 || (G.scene !== 'world' && !f.realm)) { reelDone(false); G.fishing = null; return; } P.rot = Math.atan2(f.x - P.x, f.z - P.z); rings.flat(f.x, WATER_Y + 0.02, f.z, 0.4 + Math.sin(R.time * 14) * 0.08, [1, 0.5, 0.3, 0.95]); return reelTick(dt); }
    if (!f && REEL.on) reelDone(false);
    return _ft.apply(this, arguments);
  };
  const _ev = evNow;
  evNow = function (id) { if (id === 'derby' && REEL.derby) return true; return _ev.apply(this, arguments); };
}
// ---------------- meal effects ----------------
{
  const _ui = useItem;
  useItem = function (i) {
    const it = P.inv[i], I = it && ITEMS[it.id];
    if (I && I.meal) {
      const q = FOOD_QUALITY[I.fq || 1] || FOOD_QUALITY[1], k = q.heal || 1, v = {};
      for (const key in I.meal) v[key] = I.meal[key] * k;
      addBuff(P.buffs, 'meal', v, I.mealT || 600); P.mealName = I.name;
      UI.float(P.x, P.y + 3, P.z, `🍽️ ${I.name}`, '#ffd34a');
    }
    return _ui.apply(this, arguments);
  };
  const _gx = gainXP;
  gainXP = function (n) { const b = buffSum(P, 'xp'); if (b && n > 0) arguments[0] = Math.round(n * (1 + b)); return _gx.apply(this, arguments); };
  // regeneration from meals
  setInterval(() => { try { if (!G.started || !P || G.paused || P.hp <= 0) return; const st = pStats(), hr = buffSum(P, 'hpr'), mr = buffSum(P, 'mpr'); if (hr) P.hp = Math.min(st.maxHp, P.hp + st.maxHp * hr * 0.5); if (mr) P.mp = Math.min(st.maxMp, P.mp + st.maxMp * mr * 0.5); } catch (e) { } }, 500);
}
// the new dishes are foods for quality purposes
for (const id in DISHES) ITEMS[id].fq = 1;
// ---------------- crop models ----------------
{
  const _cm = cropMesh;
  const NEW = new Set(['carrot', 'potato', 'tomato', 'corn', 'chili', 'grape', 'star', 'dragon']);
  cropMesh = function (crop, stage) {
    if (!NEW.has(crop)) return _cm.apply(this, arguments);
    const k = crop + stage; if (_cropMeshes[k]) return _cropMeshes[k];
    const C = CROPS[crop], mb = new MB(), green = hexRGB(0x4a9a3a), dark = hexRGB(0x2f6a28), col = hexRGB(C.col), rnd = mulberry(k.length * 131 + stage * 7), s = [0.25, 0.55, 0.85, 1][stage], ripe = stage === 3;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      const x = -1.0 + c * 1.0 + (rnd() - 0.5) * 0.2, z = -1.35 + r * 0.9;
      mb.swayW(0.5);
      if (crop === 'carrot' || crop === 'potato') { for (let q = 0; q < 5; q++) { const a = q / 5 * 6.28; mb.box(x + Math.cos(a) * 0.08, 0.1, z + Math.sin(a) * 0.08, 0.05, 0.4 * s, 0.05, crop === 'carrot' ? hexRGB(0x5ac040) : dark); } if (ripe && crop === 'carrot') mb.cyl(x, 0.04, z, 0.08, 0.1, 0.1, 6, col); if (ripe && crop === 'potato') mb.sphere(x + 0.12, 0.08, z, 0.1, 0.08, 0.1, 6, col); }
      else if (crop === 'tomato' || crop === 'chili') { mb.box(x, 0.1, z, 0.04, 0.8 * s, 0.04, hexRGB(0x8a6a3a)); mb.sphere(x, 0.1 + 0.55 * s, z, 0.26 * s, 0.3 * s, 0.26 * s, 7, green); if (stage >= 2) for (let q = 0; q < 4; q++) { const a = q * 1.7; const fy = 0.25 + 0.4 * s + (rnd() - 0.5) * 0.2; if (crop === 'tomato') mb.sphere(x + Math.cos(a) * 0.2, fy, z + Math.sin(a) * 0.2, 0.08, 0.08, 0.08, 6, ripe ? col : hexRGB(0x8ac040)); else mb.cyl(x + Math.cos(a) * 0.2, fy - 0.12, z + Math.sin(a) * 0.2, 0.025, 0.04, 0.16, 5, ripe ? col : hexRGB(0x6ab030)); } }
      else if (crop === 'corn') { mb.box(x, 0.1, z, 0.06, 1.7 * s, 0.06, hexRGB(0x7ab040)); for (let q = 0; q < 3; q++) { const a = q * 2.1 + rnd(); segm(mb, [x, 0.4 + q * 0.4 * s, z], [x + Math.cos(a) * 0.35, 0.6 + q * 0.4 * s, z + Math.sin(a) * 0.35], 0.03, 0.01, green, 3, false); } if (stage >= 2) mb.cyl(x + 0.06, 0.9 * s, z, 0.06, 0.04, 0.3, 6, ripe ? col : hexRGB(0xa0c060)); }
      else if (crop === 'grape') { if (c === 1) { mb.box(x, 0.1, z, 0.05, 1.3, 0.05, hexRGB(0x7a5a3a)); mb.box(x, 1.3, z, 1.9, 0.04, 0.04, hexRGB(0x7a5a3a)); } mb.sphere(x, 0.9 * s, z, 0.3 * s, 0.2 * s, 0.3 * s, 7, green); if (stage >= 2) for (let q = 0; q < 6; q++) mb.sphere(x + (rnd() - 0.5) * 0.12, 0.75 * s - q * 0.05, z + 0.12 + (rnd() - 0.5) * 0.08, 0.05, 0.05, 0.05, 5, ripe ? col : hexRGB(0x8ac040)); }
      else if (crop === 'star') { mb.cyl(x, 0.1, z, 0.05, 0.04, 0.9 * s, 6, hexRGB(0x8a6a4a)); mb.sphere(x, 0.1 + 0.9 * s, z, 0.32 * s, 0.26 * s, 0.32 * s, 8, green); if (ripe) { mb.mat(0); mb.glow(0.8); for (let q = 0; q < 3; q++) mb.sphere(x + (rnd() - 0.5) * 0.4, 0.8, z + (rnd() - 0.5) * 0.4, 0.07, 0.07, 0.07, 5, col); mb.glow(0); } }
      else if (crop === 'dragon') { mb.cyl(x, 0.1, z, 0.1, 0.08, 0.6 * s, 6, hexRGB(0x4a9a5a)); for (let q = 0; q < 3; q++) { const a = q * 2.1; segm(mb, [x, 0.3 + 0.2 * s, z], [x + Math.cos(a) * 0.3 * s, 0.6 * s + 0.2, z + Math.sin(a) * 0.3 * s], 0.06, 0.04, hexRGB(0x4a9a5a), 5, false); } if (ripe) mb.sphere(x, 0.75, z, 0.14, 0.18, 0.14, 7, col); }
      mb.swayW(0);
    }
    return _cropMeshes[k] = mb.build();
  };
}
// ---------------- fishing journal (in the Codex) ----------------
{
  const _ct = UI.codexTab;
  if (_ct) UI.codexTab = function () {
    const d = _ct.apply(this, arguments);
    const box = h('div', 'list'), log = P.fishLog || {}, rec = P.fishRec || {};
    const all = Object.keys(FISH_BASE_KG).filter(id => ITEMS[id]);
    box.appendChild(h('h3', '', `🎣 Fishing journal — ${all.filter(id => log[id]).length} / ${all.length} species`));
    for (const id of all) { const I = ITEMS[id], n = log[id] || 0; box.appendChild(h('div', 'row' + (n ? '' : ' off'), `<span class="big">${n ? I.icon : '❔'}</span><div><b>${n ? I.name : '???'}${I.legendFish ? ' <small style="display:inline;color:#ffd34a">LEGENDARY</small>' : ''}</b><small>${n ? `Caught ${n} · record ${rec[id] ? rec[id] + ' kg' : '—'}` : I.legendFish ? 'A legend of ' + (Object.keys(LEGEND_FISH).find(k => LEGEND_FISH[k] === id) || '') + ' waters. Needs Fishing 10.' : 'Not caught yet'}</small></div>`)); }
    d.appendChild(box); return d;
  };
}
