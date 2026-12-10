// ============================================================================
//  SEASONS & FARMING — a 28-day year (7 days per season) that recolours the
//  world, changes weather, fish and crop growth; plus fertiliser, growth tonic,
//  sprinklers, scarecrows and farm animals at home.
// ============================================================================
const seasonIdx = () => Math.floor(((G.day || 1) - 1) / SEASON_DAYS) % 4;
const seasonNow = () => SEASONS[seasonIdx()];
const seasonDay = () => ((G.day || 1) - 1) % SEASON_DAYS + 1;
const inSeason = crop => (CROP_SEASONS[crop] || [0, 1, 2, 3]).includes(seasonIdx());
const isHomePlot = id => typeof id === 'string' && id.startsWith('h-');
const seasonTag = crop => (CROP_SEASONS[crop] || [0, 1, 2, 3]).map(i => SEASONS[i].icon).join('');

// ---------------- world look ----------------
{
  const _as = applySky;
  applySky = function (t, biome) {
    _as.apply(this, arguments);
    if (!G.started || G.dun || G.scene !== 'world') return;
    const S = seasonNow(), e = R.env; e.grade = e.grade.map((v, i) => v * S.grade[i]);
    if (S.id === 'winter' && biome !== 'desert') { e.fog = mixRGB(e.fog, [0.82, 0.86, 0.92], 0.25); e.sky = e.sky && mixRGB(e.sky, [0.7, 0.76, 0.86], 0.2); }
    if (S.id === 'autumn') e.mist = Math.max(e.mist || 0, t < 9 && t > 5 ? 0.35 : 0.1);
  };
  const _r = render;
  render = function (dt) {
    const e = R.env;
    if (G.started && G.scene === 'world' && !G.dun) {
      const S = seasonNow(), desert = G.biome === 'desert';
      // blend into a new season over its first game day
      const k = (G.day || 1) <= 1 ? 1 : clamp((seasonDay() - 1) + G.time / 24, 0, 1), Sp = SEASONS[(seasonIdx() + 3) % 4];
      const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
      const amt = desert ? 0 : Sp.amt + (S.amt - Sp.amt) * k, snow = desert ? 0 : Sp.snow + (S.snow - Sp.snow) * k;
      e.season = [...mix(Sp.tint, S.tint), amt]; e.season2 = [...mix(Sp.tint2, S.tint2), snow]; e.iceR = snow > 0.5 ? WORLD_HALF - 45 : 0;
    } else { e.season = null; e.season2 = null; e.iceR = 0; }
    return _r.apply(this, arguments);
  };
}
// seasonal particles near the player
function seasonFX(dt) {
  if (G.scene !== 'world' || G.dun || G.biome === 'desert' || SETTINGS.particles === 'low') return;
  const S = seasonNow().id, rr = r => (Math.random() - 0.5) * r, x = P.x, z = P.z, y = P.y, night = isNight(G.time);
  if (S === 'spring' && Math.random() < dt * 6) emit(x + rr(36), y + 4 + Math.random() * 5, z + rr(30), 1, Math.random() < 0.5 ? [1, 0.75, 0.85] : [1, 0.9, 0.95], { soft: true, speed: 0.3, up: 0, vy: -0.8, vx: 0.9, grav: 0, drag: 0, life: 6, size: 0.07, alpha: 0.9 });
  if (S === 'autumn' && Math.random() < dt * 8) emit(x + rr(36), y + 4 + Math.random() * 5, z + rr(30), 1, [[0.95, 0.5, 0.12], [0.85, 0.25, 0.1], [0.95, 0.75, 0.2]][(Math.random() * 3) | 0], { soft: true, speed: 0.4, up: 0, vy: -1.1, vx: 1.2, grav: 0, drag: 0, life: 5, size: 0.1, alpha: 0.95 });
  if (S === 'summer' && night && Math.random() < dt * 5) emit(x + rr(30), y + 0.5 + Math.random() * 2, z + rr(26), 1, [0.8, 1, 0.4], { speed: 0.3, up: 0.1, grav: -0.05, life: 3, size: 0.06, boost: 2.5, alpha: 1 });
  if (S === 'winter' && G.weather.type === 'clear' && Math.random() < dt * 5) emit(x + rr(36), y + 6 + Math.random() * 4, z + rr(30), 1, [0.95, 0.97, 1], { soft: true, speed: 0.2, up: 0, vy: -1.2, vx: 0.4, grav: 0, drag: 0, life: 6, size: 0.06, alpha: 0.85 });
}

// ---------------- weather & fish by season ----------------
const _BASE_WEATHER = JSON.parse(JSON.stringify(BIOME_WEATHER));
const _BASE_FISH = JSON.parse(JSON.stringify(FISH_TABLE));
let _seasonApplied = -1;
function applySeasonTables() {
  const si = seasonIdx(); if (si === _seasonApplied) return; _seasonApplied = si;
  const M = SEASON_WEATHER[si];
  for (const b in _BASE_WEATHER) {
    let L = _BASE_WEATHER[b].map(([t, w]) => [t, w * (b === 'snow' || b === 'desert' ? 1 : (M[t] ?? 1))]).filter(x => x[1] > 0);
    if (si === 3 && b !== 'desert' && b !== 'snow') { if (!L.some(x => x[0] === 'snow')) L.push(['snow', 6]); if (!L.some(x => x[0] === 'blizzard')) L.push(['blizzard', 1]); }
    if (!L.length) L = [['clear', 1]];
    BIOME_WEATHER[b] = L;
  }
  const fish = SEASON_FISH[si];
  for (const k in _BASE_FISH) { FISH_TABLE[k] = _BASE_FISH[k].slice(); if (k !== 'desert') FISH_TABLE[k].push([fish, k === 'ocean' ? 6 : 9, 2]); }
  if (G.weather) G.weather.t = Math.min(G.weather.t, 20);
}
let _lastSeasonSeen = null;
function seasonTick(dt) {
  if (!G.started || !P) return;
  applySeasonTables();
  const S = seasonNow();
  if (_lastSeasonSeen !== null && _lastSeasonSeen !== S.id) { UI.toast(`${S.icon} ${S.name} has arrived!`, '#ffd34a'); UI.msg(`${S.icon} ${S.name}: ${S.desc} In-season crops: ${Object.keys(CROPS).filter(inSeason).map(k => CROPS[k].name).join(', ')}.`, '#ffd34a'); achEvent('season'); }
  _lastSeasonSeen = S.id;
  seasonFX(dt);
}

// ---------------- farming: growth, sprinklers, fertiliser, harvest ----------------
function homePlotXZ(id) { const m = /^h-[a-z]+-[\w]*-(-?\d+)-(-?\d+)$/.exec(id); return m ? [+m[1] / 10, +m[2] / 10] : null; }
function homeFurnNear(id, furn, r) {
  if (!isHomePlot(id) || (G.scene !== 'house' && G.scene !== 'realm')) return 0;
  const xz = homePlotXZ(id), hd = homeData(); if (!xz || !hd) return 0;
  let n = 0; for (const it of hd.items) if (it.k === 'f' && it.id === furn) { const fp = itemFootprint(it); if (dist2(fp.cx, fp.cz, xz[0], xz[1]) < r * r) n++; }
  return n;
}
function cropSeasonMult(crop, id) {
  if (isHomePlot(id)) return 1;                  // indoors / Pocket Realm acts as a greenhouse
  if (inSeason(crop)) return 0.8;
  return seasonIdx() === 3 ? 3 : 1.6;
}
plotInfo = function (id) {
  const f = farmState()[id]; if (!f) return { empty: true };
  const C = CROPS[f.crop]; if (!C) return { empty: true };
  if (!f.watered && homeFurnNear(id, 'sprinkler', 5)) f.watered = true;
  const sm = cropSeasonMult(f.crop, id);
  const need = C.hours * (f.watered ? 0.7 : 1) * (f.tonic ? 0.6 : 1) * sm * (1 - Math.min(0.3, (craftSkill('farm').lv - 1) * 0.015));
  const p = clamp((nowH() - f.t0) / need, 0, 1);
  return { f, C, p, sm, ripe: p >= 1, stage: p >= 1 ? 3 : p > 0.6 ? 2 : p > 0.25 ? 1 : 0, left: Math.max(0, need - (nowH() - f.t0)) };
};
{
  const _hp = harvestPlot;
  harvestPlot = function (id, x, z) {
    const i = plotInfo(id); if (!i.ripe) return _hp.apply(this, arguments);
    const C = i.C, fert = i.f.fert, crow = homeFurnNear(id, 'scarecrow', 6), seasonal = !isHomePlot(id) && inSeason(i.f.crop);
    _hp.apply(this, arguments);
    let bonus = (fert ? Math.ceil((C.n[0] + C.n[1]) / 4) : 0) + (crow ? 1 : 0) + (seasonal ? 1 : 0);
    if (bonus) { const left = addItem(P, C.item, bonus); if (left) dropAtFeet(C.item, left); UI.msg(`🧺 Bonus harvest +${bonus} ${ITEMS[C.item].name}${fert ? ' (fertilised)' : ''}${crow ? ' (scarecrow)' : ''}${seasonal ? ' (in season)' : ''}`, '#9fe39f'); }
  };
  const _pp = UI.plotPanel;
  UI.plotPanel = function (id, x, z) {
    _pp.call(this, id, x, z);
    const d = this.modal.querySelector('.list'); if (!d) return;
    const i = plotInfo(id), S = seasonNow(), home = isHomePlot(id);
    d.insertBefore(h('p', 'dim', `${S.icon} ${S.name}, day ${seasonDay()}/${SEASON_DAYS}. ${home ? '🏠 Indoor plot — seasons don\'t matter here.' : 'Outdoor plot: in-season crops grow 25% faster and give +1 crop; out-of-season crops grow slowly (very slowly in winter).'}${homeFurnNear(id, 'sprinkler', 5) ? ' 💦 Sprinkler keeps this plot watered.' : ''}${homeFurnNear(id, 'scarecrow', 6) ? ' 🎃 Scarecrow: +1 crop.' : ''}`), d.children[1] || null);
    if (!i.empty && !i.ripe) {
      if (!i.f.fert) d.appendChild(this.btn(`💩 Fertilise (+50% harvest) — you have ${countItem(P, 'fertilizer')}`, () => { if (!countItem(P, 'fertilizer')) return UI.msg('You have no Fertiliser. Buy it at a General Store or brew it.', '#ff9a9a'); removeItem(P, 'fertilizer', 1); i.f.fert = 1; craftXp('farm', 1); this.plotPanel(id, x, z); }, countItem(P, 'fertilizer') ? '' : 'off'));
      if (!i.f.tonic) d.appendChild(this.btn(`🧪 Growth Tonic (40% faster) — you have ${countItem(P, 'growth_tonic')}`, () => { if (!countItem(P, 'growth_tonic')) return UI.msg('You have no Growth Tonic. Brew it at an alchemy table or buy it at a General Store.', '#ff9a9a'); removeItem(P, 'growth_tonic', 1); i.f.tonic = 1; craftXp('farm', 1); this.plotPanel(id, x, z); }, countItem(P, 'growth_tonic') ? '' : 'off'));
    }
    if (i.empty) {
      // tag seed rows with their seasons
      for (const row of d.querySelectorAll('.row')) { const b = row.querySelector('b'); if (!b) continue; const k = Object.keys(CROPS).find(c => b.textContent.startsWith(ITEMS[CROPS[c].seed].name)); if (k) row.querySelector('small').insertAdjacentHTML('beforeend', ` · ${seasonTag(k)}${!home && inSeason(k) ? ' <b style="color:#9fe39f">in season</b>' : ''}`); }
    }
  };
  // seasonal seeds, fertiliser and tonic at the General Store
  const _ss = UI.shopStock;
  UI.shopStock = function (type, city) {
    const out = _ss.apply(this, arguments);
    if (type === 'general') {
      const si = seasonIdx(), have = new Set(out.map(s => s.id));
      for (const k of ['strawberry', 'melon', 'corn', 'grape', 'yam', 'turnip', 'star']) { const sd = CROPS[k].seed; if ((CROP_SEASONS[k] || []).includes(si) && !have.has(sd)) out.push({ id: sd, price: ITEMS[sd].buy }); }
      for (const id of ['fertilizer', 'growth_tonic']) if (!have.has(id)) out.push({ id, price: ITEMS[id].buy });
    }
    return out;
  };
}
// new crops borrow the look of a similar existing crop, recoloured
{
  const ALIAS = { strawberry: 'berry', grape: 'berry', melon: 'pumpkin', corn: 'wheat', star: 'glow', yam: 'herb', turnip: 'herb' }, cache = {};
  const _cm = cropMesh;
  cropMesh = function (crop, stage) {
    const a = ALIAS[crop]; if (!a) return _cm(crop, stage);
    const k = crop + '#' + stage; if (cache[k]) return cache[k];
    const keep = _cropMeshes[a + stage], orig = CROPS[a]; delete _cropMeshes[a + stage];
    CROPS[a] = Object.assign({}, orig, { col: CROPS[crop].col });
    try { cache[k] = _cm(a, stage); } finally { CROPS[a] = orig; if (keep) _cropMeshes[a + stage] = keep; else delete _cropMeshes[a + stage]; }
    return cache[k];
  };
}

// ---------------- farm animals ----------------
function animalKey(it) { const fp = itemFootprint(it); return `${G.scene}-${G.sceneCity || ''}-${it.id}-${Math.round(fp.cx * 10)}-${Math.round(fp.cz * 10)}`; }
function animalReady(it) { P.animals = P.animals || {}; const k = animalKey(it); if (P.animals[k] == null) P.animals[k] = G.day - 1; return Math.min(3, G.day - P.animals[k]); }
function collectAnimal(it) {
  const A = ANIMAL_HOMES[it.id], days = animalReady(it), k = animalKey(it);
  if (days <= 0) { UI.msg(`Nothing to collect yet — come back tomorrow.`, '#aaaaaa'); return; }
  const si = seasonIdx(); let mult = 1;
  if (it.id === 'beehive') mult = si === 3 ? 0.5 : si === 0 || si === 1 ? 1.5 : 1;
  let fed = 0; if (it.id !== 'beehive') { fed = Math.min(days, countItem(P, 'wheat')); if (fed) removeItem(P, 'wheat', fed); }
  const n = Math.max(1, Math.round(A.n * mult * (days + fed)));
  const left = addItem(P, A.item, n); if (left) dropAtFeet(A.item, left);
  P.animals[k] = G.day; craftXp('farm', 3 * days); achEvent('harvest');
  const fp = itemFootprint(it); emit(fp.cx, 0.6, fp.cz, 14, [1, 0.95, 0.8], { speed: 2, up: 2.5, life: 0.6 }); AUDIO.sfx('pickup', 0.8);
  UI.msg(`${ITEMS[A.item].icon} Collected ${n}× ${ITEMS[A.item].name}${fed ? ` — the animals ate ${fed} wheat and gave double` : it.id !== 'beehive' ? ' (carry wheat to feed them for double)' : ''}.`, '#9fe39f');
}
{
  const _fi = findInteract;
  findInteract = function () {
    if ((G.scene === 'house' || G.scene === 'realm') && P) {
      const hd = homeData();
      if (hd) for (const it of hd.items) if (it.k === 'f' && ANIMAL_HOMES[it.id]) { const fp = itemFootprint(it), F = FURNITURE[it.id], r = Math.max(F.w, F.d) * 0.5 + 1.2; if (dist2(fp.cx, fp.cz, P.x, P.z) < r * r) { const d = animalReady(it); return { type: 'animal', it, label: d > 0 ? `${ANIMAL_HOMES[it.id].label} (${d} day${d > 1 ? 's' : ''} ready)` : `${F.name} — nothing ready until tomorrow` }; } }
    }
    return _fi();
  };
  const _di = doInteract;
  doInteract = function () { const it = G.interact; if (it && it.type === 'animal') return collectAnimal(it.it); return _di(); };
  // HUD & map
  const _hud = UI.updateHUD;
  UI.updateHUD = function () { const r = _hud.apply(this, arguments); const ck = $('#clock'); if (ck && G.started) { const S = seasonNow(); ck.insertAdjacentHTML('afterbegin', `<span title="${S.name} — day ${seasonDay()} of ${SEASON_DAYS}">${S.icon}</span> `); } return r; };
  const _map = UI.mapTab;
  UI.mapTab = function () { const d = _map.call(this), S = seasonNow(); d.appendChild(h('p', '', `${S.icon} <b>${S.name}</b>, day ${seasonDay()} of ${SEASON_DAYS} — ${S.desc} <small class="dim">Next: ${SEASONS[(seasonIdx() + 1) % 4].icon} ${SEASONS[(seasonIdx() + 1) % 4].name} in ${SEASON_DAYS - seasonDay() + 1} day(s). In season: ${Object.keys(CROPS).filter(inSeason).map(k => ITEMS[CROPS[k].item].icon).join(' ')} · Seasonal fish: ${ITEMS[SEASON_FISH[seasonIdx()]].icon} ${ITEMS[SEASON_FISH[seasonIdx()]].name}</small>`)); return d; };
  const _up = updateProjs;
  updateProjs = function (dt) { const r = _up.apply(this, arguments); try { seasonTick(dt); } catch (e) { console.error(e); } return r; };
}
