// ============================================================================
//  COMPANION PETS — behaviour, rendering, home life and the Pet Shop.
// ============================================================================
const compData = () => P.companions || (P.companions = []);
const COMP_MOODS = [[0, 'Shy', '🫣'], [25, 'Friendly', '🙂'], [50, 'Happy', '😊'], [75, 'Devoted', '🥰'], [100, 'Best Friends', '💖']];
const compMood = pd => { let m = COMP_MOODS[0]; for (const x of COMP_MOODS) if (pd.love >= x[0]) m = x; return m; };
// base fetch range depends on your class: ranged fighters stand further from the action, so their pets roam wider
const CLASS_FETCH = { fighter: 9, beastmaster: 11, mage: 13, summoner: 13, archer: 15, alchemist: 13, chronomancer: 13, shadowblade: 10, assassin: 11 };
const compFetchRange = pd => (CLASS_FETCH[P.cls] || 10) + (COMPANIONS[pd.kind].range || 0) * 2 + (pd.love >= 50 ? 2 : 0) + (pd.love >= 100 ? 2 : 0);
const compGoldBonus = pd => (COMPANIONS[pd.kind].gold || 0) + (pd.love >= 75 ? 0.05 : 0);
let PETC = null; const HOME_COMPS = []; let _homeKey = '';
function mkCompEnt(pd, x, z) { return { pd, x, z, y: sceneGround(x, z), rot: 0, walk: 0, phase: Math.random() * 6, model: buildMonster('pet_' + pd.kind, null, false), state: 'follow', t: 0, idle: 0, wx: x, wz: z }; }
function compActive() { return compData().find(c => c.out); }
function compEnsure() {
  const pd = compActive();
  if (!pd) { PETC = null; return; }
  if (!PETC || PETC.pd !== pd) PETC = mkCompEnt(pd, P.x - 1.2, P.z - 1.2);
}
function compMove(c, tx, tz, spd, dt) {
  const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
  if (d < 0.15) { c.walk = lerp(c.walk, 0, dt * 8); return d; }
  const s = Math.min(d, spd * dt); c.x += dx / d * s; c.z += dz / d * s;
  if (G.scene === 'world') [c.x, c.z] = resolveCollision(c.x, c.z, 0.25);
  c.rot += angDiff(c.rot, Math.atan2(dx, dz)) * Math.min(1, dt * 10); c.walk = lerp(c.walk, 1, dt * 8); c.phase += dt * spd * 2.2;
  return d;
}
function compTick(dt) {
  if (!G.started || !P || G.dead) return;
  compEnsure();
  if ((compTick._b = (compTick._b || 0) - dt) <= 0) { compTick._b = 5; if (homeHasBowl()) for (const pd of compData()) if (!pd.out) pd.love = Math.min(100, pd.love + 0.05); }
  const c = PETC;
  if (c) {
    const C = COMPANIONS[c.pd.kind], hungry = false, spd = 6.2 * (C.speed || 1);
    if (Math.hypot(c.x - P.x, c.z - P.z) > 30) { c.x = P.x - 1.2; c.z = P.z - 1.2; c.state = 'follow'; }
    if (c.state === 'follow') {
      const side = Math.sin(R.time * 0.3 + c.phase) * 0.8, fx = P.x - Math.sin(P.rot) * 1.8 + Math.cos(P.rot) * side, fz = P.z - Math.cos(P.rot) * 1.8 - Math.sin(P.rot) * side;
      if (Math.hypot(fx - c.x, fz - c.z) > 1.2) compMove(c, fx, fz, spd * (Math.hypot(fx - c.x, fz - c.z) > 6 ? 1.3 : 0.8), dt); else { c.walk = lerp(c.walk, 0, dt * 6); c.rot += angDiff(c.rot, P.rot) * dt * 2; }
      // spot a loot bag
      if (G.scene === 'world' && !hungry && (c.t -= dt) <= 0) {
        c.t = 0.4; const R2 = compFetchRange(c.pd); let best = null, bd = R2 * R2;
        for (const l of G.loots) { if (l.petSkip) continue; const d = dist2(l.x, l.z, P.x, P.z); if (d < bd) { bd = d; best = l; } }
        if (best) { c.state = 'fetch'; c.target = best; }
      }
    } else if (c.state === 'fetch') {
      const l = c.target;
      if (!l || !G.loots.includes(l)) { c.state = 'follow'; c.target = null; }
      else if (compMove(c, l.x, l.z, spd * 1.25, dt) < 0.9) {
        const gb = compGoldBonus(c.pd); if (gb && l.gold) l.gold = Math.round(l.gold * (1 + gb));
        if (pickupLoot(l)) G.loots.splice(G.loots.indexOf(l), 1); else l.petSkip = true;
        emit(c.x, c.y + 0.6, c.z, 10, [1, 0.9, 0.5], { speed: 1.5, up: 2, life: 0.6, size: 0.12 });
        c.pd.love = Math.min(100, c.pd.love + 0.25); c.pd.fetched = (c.pd.fetched || 0) + 1; achEvent('petFetch');
        c.state = 'follow'; c.target = null;
      }
    }
    c.y = sceneGround(c.x, c.z);
  }
  // companions waiting at home: sleep in pet beds, play, wander
  if ((G.scene === 'house' && G.sceneCity !== '__shop') || G.scene === 'realm') {
    const hd = homeData(), key = G.scene + (G.sceneCity || '') + compData().filter(p => !p.out).map(p => p.id).join(',') + (hd ? hd.items.length : 0);
    if (key !== _homeKey) {
      _homeKey = key; HOME_COMPS.length = 0;
      const beds = hd ? hd.items.filter(i => i.k === 'f' && (i.id === 'pet_bed' || i.id === 'pet_house')).map(i => itemFootprint(i)) : [];
      compData().filter(p => !p.out).forEach((pd, i) => { const b = beds[i]; const e = mkCompEnt(pd, b ? b.cx : (Math.random() - 0.5) * 6, b ? b.cz : (Math.random() - 0.5) * 4); e.bed = b || null; e.wx = e.x; e.wz = e.z; HOME_COMPS.push(e); });
    }
    for (const e of HOME_COMPS) {
      if (e.bed && (Math.sin(R.time * 0.05 + e.phase) > -0.3)) { compMove(e, e.bed.cx, e.bed.cz, 2.5, dt); e.sleep = Math.hypot(e.x - e.bed.cx, e.z - e.bed.cz) < 0.3; }
      else { e.sleep = false; if ((e.idle -= dt) <= 0) { e.idle = 2 + Math.random() * 4; const a = Math.random() * 6.28, r = 1 + Math.random() * 3; e.wx = clamp(P.x + Math.cos(a) * r, -6, 6); e.wz = clamp(P.z + Math.sin(a) * r, -4, 4); if (G.scene === 'realm') { e.wx = P.x + Math.cos(a) * r; e.wz = P.z + Math.sin(a) * r; } } compMove(e, e.wx, e.wz, 2.2, dt); }
      e.y = sceneGround(e.x, e.z);
    }
  } else if (HOME_COMPS.length) { HOME_COMPS.length = 0; _homeKey = ''; }
  if (PETC && G.scene !== 'world' && G.scene !== 'house' && G.scene !== 'realm') PETC = null;
}
function homeHasBowl() { const hd = P.realm && P.realm.items.some(i => i.id === 'pet_bowl') ? true : Object.values(P.houses || {}).some(h => h.items.some(i => i.id === 'pet_bowl')); return hd; }
function compNodes() {
  const out = [];
  const add = e => {
    const type = 'pet_' + e.pd.kind, M = MONSTERS[type];
    animMonster(e.model, type, e.sleep ? 0 : e.walk, e.sleep ? 0 : e.phase, 0);
    const fly = M.fly ? (M.flyH || 1) * 0.6 + Math.sin(R.time * 3 + e.phase) * 0.12 : 0;
    e.model.pos = [e.x, e.y + (e.sleep ? 0.12 : fly), e.z]; e.model.rot[1] = e.rot;
    if (e.sleep) { e.model.rot[2] = Math.PI / 2 * 0.45; if (Math.random() < 0.01) emit(e.x, e.y + 0.8, e.z, 1, [0.8, 0.85, 1], { speed: 0.2, up: 0.6, grav: -0.1, life: 2, size: 0.12 }); } else e.model.rot[2] = 0;
    out.push({ node: e.model, emis: M.emis ? M.emis.map(v => v * (0.7 + Math.sin(R.time * 2 + e.phase) * 0.3)) : null });
  };
  if (PETC && (G.scene === 'world' || G.scene === 'house' || G.scene === 'realm')) add(PETC);
  for (const e of HOME_COMPS) add(e);
  return out;
}
{
  const _da = drawActors; drawActors = function (list) { return _da(G.started ? list.concat(compNodes()) : list); };
  const _up = updateProjs; updateProjs = function (dt) { const r = _up.apply(this, arguments); try { compTick(dt); } catch (e) { console.error(e); } return r; };
  const _fi = findInteract;
  findInteract = function () {
    const r = _fi(); if (r) return r;
    for (const e of [PETC, ...HOME_COMPS]) if (e && dist2(e.x, e.z, P.x, P.z) < 2.2 * 2.2) return { type: 'companion', pd: e.pd, e, label: `🐾 ${e.pd.name} ${compMood(e.pd)[2]}` };
    return null;
  };
  const _di = doInteract; doInteract = function () { const it = G.interact; if (it && it.type === 'companion') { UI.compPanel(it.pd); return; } return _di(); };
  // pet food and toys work from the bag on your companion
  const _ui = useItem;
  useItem = function (i) {
    const it = P.inv[i], I = it && ITEMS[it.id];
    if (I && (I.petFood || I.petLove) && !I.heal) { const pd = compActive() || compData()[0]; if (!pd) { UI.msg('You have no companion. Adopt one at a Pet Shop!', '#ff9a9a'); return; } compFeed(pd, it.id); return; }
    return _ui(i);
  };
  // happy companions give a little XP boost
  const _gx = gainXP; gainXP = function (amount) { const pd = compActive(); const b = pd ? (COMPANIONS[pd.kind].xp || 0) + (pd.love >= 100 ? 0.03 : 0) : 0; return _gx(b ? Math.round(amount * (1 + b)) : amount); };
  // the pet shop
  const _os = UI.openShop; UI.openShop = function (type, city) { if (type === 'petshop') return this.petShop(city); return _os.apply(this, arguments); };
}
function compFeed(pd, id) {
  const I = ITEMS[id], love = I.petLove != null ? I.petLove : PET_FOODS[id] ? PET_FOODS[id][1] + 2 : 0;
  if (!love) return;
  const now = performance.now() / 1000;
  removeItem(P, id, 1); pd.love = Math.min(100, pd.love + love);
  const e = PETC && PETC.pd === pd ? PETC : HOME_COMPS.find(x => x.pd === pd); if (e) emit(e.x, e.y + 0.8, e.z, 14, [1, 0.5, 0.7], { speed: 1.2, up: 2.2, grav: -0.5, life: 1, size: 0.14 });
  UI.float(P.x, P.y + 2.3, P.z, `${I.icon} ${pd.name} ${love >= 8 ? '💖' : '❤️'} +${love}`, '#ff9ad0'); AUDIO.sfx('eat', 0.6);
  if (pd.love >= 100 && !pd._bf) { pd._bf = true; UI.toast(`💖 You and ${pd.name} are Best Friends!`, '#ff9ad0'); achEvent('petBest'); }
}
function compPetting(pd) {
  const now = performance.now() / 1000; if (now - (pd._petT || 0) < 12) { UI.msg(`${pd.name} is still basking in the last cuddle.`, '#ff9ad0'); return; }
  pd._petT = now; pd.love = Math.min(100, pd.love + 3);
  const e = PETC && PETC.pd === pd ? PETC : HOME_COMPS.find(x => x.pd === pd);
  if (e) { for (let k = 0; k < 6; k++) G.pending.push({ t: k * 0.12, fn: () => emit(e.x + (Math.random() - 0.5) * 0.5, e.y + 0.9, e.z + (Math.random() - 0.5) * 0.5, 1, [1, 0.4, 0.6], { speed: 0.3, up: 1.4, grav: -0.4, life: 1.2, size: 0.18 }) }); e.rot = Math.atan2(P.x - e.x, P.z - e.z); }
  if (COMPANIONS[pd.kind].heal) { const st = pStats(); healEnt(P, st.maxHp * 0.1); }
  const lines = ['leans into your hand', 'rolls over for belly rubs', 'makes a happy little noise', 'nuzzles you', 'wiggles with joy'];
  UI.msg(`🤚 ${pd.name} ${lines[(Math.random() * lines.length) | 0]}. ${compMood(pd)[2]}`, '#ff9ad0'); AUDIO.sfx('pickup', 0.5); achEvent('petPet');
  if (pd.love >= 100 && !pd._bf) { pd._bf = true; UI.toast(`💖 You and ${pd.name} are Best Friends!`, '#ff9ad0'); achEvent('petBest'); }
}
Object.assign(UI, {
  compPanel(pd) {
    const C = COMPANIONS[pd.kind], mood = compMood(pd), d = h('div', 'list');
    d.appendChild(h('p', '', `<span class="big">${C.icon}</span> <b>${esc(pd.name)}</b> <small class="dim">${C.name} · ${mood[2]} ${mood[1]}</small><br><small class="dim">${C.desc}</small>`));
    d.appendChild(h('p', 'dim small', `As a ${CLASSES[P.cls].name}, your companion's base fetch range is ${CLASS_FETCH[P.cls] || 10}m.`));
    d.appendChild(h('div', '', `<small>💖 Happiness ${Math.round(pd.love)}/100</small><div class="bar"><div style="width:${pd.love}%;background:#ff7ab0"></div></div>`));
    d.appendChild(h('p', 'dim small', 'Companions never fight and can\'t be hurt or die. They never go hungry either — treats and food simply make them happier.'));
    d.appendChild(h('p', 'dim small', `Fetches loot bags within ${compFetchRange(pd)}m${compGoldBonus(pd) ? ` · +${Math.round(compGoldBonus(pd) * 100)}% gold from bags` : ''}${(C.xp || 0) + (pd.love >= 100 ? 0.03 : 0) ? ` · +${Math.round(((C.xp || 0) + (pd.love >= 100 ? 0.03 : 0)) * 100)}% XP` : ''} · ${pd.fetched || 0} bags fetched. Higher affection widens fetch range and adds bonuses.`));
    const acts = h('div', 'acts');
    acts.appendChild(this.btn('🤚 Pet', () => { compPetting(pd); this.compPanel(pd); }, 'gold'));
    for (const id of Object.keys(ITEMS).filter(k => (ITEMS[k].petFood || ITEMS[k].petLove || PET_FOODS[k]) && countItem(P, k) > 0)) acts.appendChild(this.btn(`${ITEMS[id].icon} ${ITEMS[id].name} ×${countItem(P, id)}`, () => { compFeed(pd, id); this.compPanel(pd); }, 'small'));
    d.appendChild(acts);
    if (!Object.keys(ITEMS).some(k => (ITEMS[k].petLove || PET_FOODS[k]) && countItem(P, k) > 0)) d.appendChild(h('p', 'dim small', 'No treats in your bag — buy some at a Pet Shop, or share meat, fish, berries or bread.'));
    const nm = h('div', 'row'); const inp = h('input', ''); inp.value = pd.name; inp.maxLength = 16; inp.style.flex = '1'; nm.appendChild(inp);
    nm.appendChild(this.btn('Rename', () => { const v = cleanName ? cleanName(inp.value) : inp.value.trim().slice(0, 16); if (v) { pd.name = v; UI.msg(`Renamed to ${v}.`, '#8fe38f'); this.compPanel(pd); } }, 'small')); d.appendChild(nm);
    d.appendChild(this.btn(pd.out ? '🏡 Send home (rest in a pet bed)' : '🐾 Take along on adventures', () => { const was = pd.out; for (const p of compData()) p.out = false; pd.out = !was; _homeKey = ''; PETC = null; this.compPanel(pd); }));
    if (compData().length > 1) d.appendChild(this.btn('📋 All companions', () => this.compList()));
    this.open(`${C.icon} ${esc(pd.name)}`, d, { pause: true, id: 'comp' });
  },
  compList() {
    const d = h('div', 'list');
    if (!compData().length) d.appendChild(h('p', 'dim', 'No companions yet — adopt one at any city\'s Pet Shop 🐾.'));
    for (const pd of compData()) {
      const C = COMPANIONS[pd.kind], mood = compMood(pd);
      const row = h('div', 'row', `<span class="big">${C.icon}</span><div><b>${esc(pd.name)}</b>${pd.out ? ' <small class="up">· with you</small>' : ' <small class="dim">· at home</small>'}<small>${C.name} · ${mood[2]} ${mood[1]} · 💖${Math.round(pd.love)}</small></div>`);
      row.appendChild(this.btn(pd.out ? 'Send home' : 'Take along', () => { const was = pd.out; for (const p of compData()) p.out = false; pd.out = !was; _homeKey = ''; PETC = null; this.compList(); }, 'small'));
      row.appendChild(this.btn('Open', () => this.compPanel(pd), 'small'));
      d.appendChild(row);
    }
    this.open('🐾 Companions', d, { pause: true, id: 'comp' });
  },
  petShop(city) {
    const tab = this._petTab || 'adopt', d = h('div', 'trade');
    const tabs = h('div', 'subtabs');
    for (const [k, l] of [['adopt', '🐾 Adopt'], ['supplies', '🥫 Supplies'], ['mine', '📋 My companions']]) tabs.appendChild(this.btn(l, () => { this._petTab = k; this.petShop(city); }, tab === k ? 'on' : ''));
    d.appendChild(tabs); d.appendChild(h('div', 'baginfo', `💰 ${fmtNum(P.gold)}g · Companions ${compData().length}/12`));
    const list = h('div', 'list');
    if (tab === 'adopt') {
      list.appendChild(h('p', 'dim', 'Companions never fight and can\'t be hurt, but they follow you everywhere, fetch loot bags dropped by enemies, and live in your home and Pocket Realm. Give them treats and pet them to make them happier — happier pets fetch from further away and earn bonuses.'));
      const kinds = Object.keys(COMPANIONS).filter(k => !COMPANIONS[k].jester).sort((a, b) => (COMPANIONS[a].city === city.id ? 0 : 1) - (COMPANIONS[b].city === city.id ? 0 : 1) || COMPANIONS[a].price - COMPANIONS[b].price);
      for (const k of kinds) {
        const C = COMPANIONS[k], here = C.city === city.id, owned = compData().some(p => p.kind === k);
        const row = h('div', 'row' + (here ? '' : ' off'), `<span class="big">${C.icon}</span><div><b>${C.name}</b>${owned ? ' <small class="up">· owned</small>' : ''}<small>${C.desc}${here ? '' : ` <i>Only sold in ${CITIES.find(c => c.id === C.city).name}.</i>`}</small></div>`);
        if (here) row.appendChild(this.btn(`Adopt · ${fmtNum(C.price)}g`, () => {
          if (compData().length >= 12) { UI.msg('You already have 12 companions.', '#ff9a9a'); return; }
          if (P.gold < C.price) { UI.msg('Not enough gold.', '#ff9a9a'); return; }
          P.gold -= C.price; const first = !compData().length;
          compData().push({ id: Date.now().toString(36) + ((Math.random() * 1e4) | 0), kind: k, name: C.name, love: 10, out: first || !compActive() });
          if (first) { P.furnInv.pet_bed = (P.furnInv.pet_bed || 0) + 1; addItem(P, 'pet_food', 5); }
          _homeKey = ''; PETC = null; AUDIO.sfx('ach', 0.7); achEvent('petAdopt');
          UI.toast(`${C.icon} ${C.name} joined you!`, '#ff9ad0'); UI.msg(first ? `Your first companion! It will fetch loot bags for you. A free pet bed and 5 Pet Food were added — place the bed at home with B.` : `${C.name} is ${compActive() && compActive().kind === k ? 'following you' : 'waiting at home'}.`, '#ff9ad0');
          this.petShop(city);
        }, 'small' + (P.gold >= C.price ? ' gold' : '')));
        list.appendChild(row);
      }
    } else if (tab === 'supplies') {
      for (const id of ['pet_food', 'pet_treat', 'pet_toy', 'pet_brush']) {
        const I = ITEMS[id], row = h('div', 'row', `<span class="big">${I.icon}</span><div><b>${I.name}</b><small>${I.desc}</small></div>`);
        row.appendChild(this.qty(Math.min(999, Math.floor(P.gold / I.buy)), n => { n = Math.min(n, Math.floor(P.gold / I.buy)); if (!n) return; const left = addItem(P, id, n); P.gold -= (n - left) * I.buy; AUDIO.sfx('coin'); this.petShop(city); }, { label: 'Buy', each: I.buy, key: 'pb:' + id, start: 1 }));
        list.appendChild(row);
      }
      for (const f of ['pet_bed', 'pet_house', 'pet_bowl', 'cat_tree']) {
        const F = FURNITURE[f], row = h('div', 'row', `<span class="big">${F.icon}</span><div><b>${F.name}</b><small>${F.desc || 'Furniture for your companions.'} (Owned: ${P.furnInv[f] || 0})</small></div>`);
        row.appendChild(this.btn(`Buy · ${F.price}g`, () => { if (P.gold < F.price) { UI.msg('Not enough gold.', '#ff9a9a'); return; } P.gold -= F.price; P.furnInv[f] = (P.furnInv[f] || 0) + 1; AUDIO.sfx('coin'); UI.msg(`Bought a ${F.name}. Place it at home or in your Pocket Realm with B.`, '#8fe38f'); this.petShop(city); }, 'small'));
        list.appendChild(row);
      }
    } else { this.compList(); return; }
    d.appendChild(list);
    this.open(`🐾 Pet Shop — ${city.name}`, d, { pause: true, id: 'shop', wide: true });
  },
});
// furniture models for pet bowls, climbing trees and pet houses
{
  const _fm = furnitureMesh;
  furnitureMesh = function (id) {
    if (furnMeshCache[id] || !['pet_bowl', 'cat_tree', 'pet_house'].includes(id)) return _fm(id);
    const mb = new MB(), wood = hexRGB(0x8a5a33);
    if (id === 'pet_bowl') { mb.mat(10).cyl(0, 0, 0, 0.28, 0.22, 0.14, 12, hexRGB(0xc04848)); mb.mat(0).cyl(0, 0.12, 0, 0.22, 0.22, 0.03, 12, hexRGB(0x8a5a2a)); for (let k = 0; k < 6; k++) mb.sphere(Math.cos(k) * 0.1, 0.15, Math.sin(k) * 0.1, 0.04, 0.03, 0.04, 5, hexRGB(0xa06a3a)); }
    else if (id === 'cat_tree') { mb.mat(0).box(0, 0, 0, 0.8, 0.1, 0.8, hexRGB(0xc8b090)); for (const [x, z, hh] of [[-0.2, -0.2, 1.6], [0.25, 0.15, 1.0]]) { mb.cyl(x, 0.1, z, 0.08, 0.08, hh, 8, hexRGB(0xd8c8a0)); mb.box(x, 0.1 + hh, z, 0.55, 0.08, 0.55, hexRGB(0x8a6aa0)); } mb.sphere(0.25, 1.3, 0.15, 0.08, 0.08, 0.08, 6, hexRGB(0xff6060)); }
    else { mb.mat(8).box(0, 0, 0, 1.6, 0.1, 1.6, wood.map(v => v * 0.8)); mb.box(-0.75, 0.1, 0, 0.1, 1.1, 1.5, wood); mb.box(0.75, 0.1, 0, 0.1, 1.1, 1.5, wood); mb.box(0, 0.1, -0.75, 1.6, 1.1, 0.1, wood); for (const s of [-0.55, 0.55]) mb.box(s, 0.1, 0.75, 0.5, 1.1, 0.1, wood); mb.box(0, 0.85, 0.75, 0.6, 0.35, 0.1, wood); mb.mat(0).roof(0, 1.2, 0, 1.9, 1.9, 0.7, hexRGB(0xa04a3a)); mb.box(0, 0.75, 0.82, 0.5, 0.14, 0.03, hexRGB(0xf0e0b0)); mb.cyl(0, 0.11, 0, 0.55, 0.55, 0.12, 12, hexRGB(0xc0a0d0)); }
    return (furnMeshCache[id] = mb.build());
  };
}
for (const a of [
  { id: 'pet1', icon: '🐾', name: 'A Friend for Life', desc: 'Adopt a companion pet.', goal: 1, prog: A => (P.companions || []).length, gold: 300, cat: 'Beasts' },
  { id: 'pet5', icon: '🏡', name: 'Menagerie', desc: 'Own 5 companion pets.', goal: 5, prog: A => (P.companions || []).length, gold: 3000, cat: 'Beasts' },
  { id: 'petfetch', icon: '👜', name: 'Good Boy!', desc: 'Your companions fetch 100 loot bags.', goal: 100, prog: A => A.s.petFetch || 0, gold: 1500, cat: 'Beasts' },
  { id: 'petbest', icon: '💖', name: 'Best Friends', desc: 'Raise a companion\'s affection to 100.', goal: 1, prog: A => A.s.petBest || 0, gold: 2500, cat: 'Beasts' },
]) { ACHIEVEMENTS.push(a); ACH[a.id] = a; }
