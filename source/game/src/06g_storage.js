// ============================================================================
//  HOME STORAGE & RESPAWN POINTS
//  • every home (each city house and the Pocket Realm) has its own chest,
//    placed for free, upgradable at any Carpenter for rising amounts of gold
//  • the chest can be filtered and sorted by category, and items in it can be
//    sold straight from the chest
//  • resting at an inn, or sleeping in a bed at home or in the Pocket Realm,
//    sets where you wake up after being defeated
// ============================================================================
const CHEST_CAPS = [60, 100, 160, 240, 350, 500, 700, 999];
const CHEST_COST = [0, 2000, 6000, 15000, 40000, 100000, 250000, 600000]; // gold to reach each level
const CHEST_CATS = { all: ['All', '📦'], gear: ['Gear', '⚔️'], mats: ['Materials', '🪨'], potions: ['Potions & food', '🧪'], books: ['Books', '📚'], other: ['Other', '✨'] };
function itemCat(it) {
  if (it.cat === 'equip' || it.cat === 'ring') return 'gear';
  if (it.cat === 'book') return 'books';
  const I = ITEMS[it.id]; if (!I) return 'other';
  if (I.cat === 'consumable') return 'potions';
  if (I.cat === 'material') return 'mats';
  return 'other';
}
const homeName = hd => hd === P.realm ? 'Pocket Realm' : (CITIES.find(c => P.houses[c.id] === hd) || {}).name + ' house';
function homeStore(hd = homeData()) {
  if (!hd) return P.storage;
  if (!hd.storage) { hd.storage = []; if (P.storage && P.storage.length) { hd.storage = P.storage; P.storage = []; } } // the old shared chest moves into the first home you open
  if (hd.chestLv == null) hd.chestLv = hd.storage.length > CHEST_CAPS[0] ? CHEST_CAPS.findIndex(c => c >= hd.storage.length) : 0;
  return hd.storage;
}
const chestCap = hd => CHEST_CAPS[Math.max(0, Math.min(CHEST_CAPS.length - 1, hd.chestLv || 0))];
// a free chest in every home
function ensureHomeChest() {
  const hd = homeData(); if (!hd || hd.chestGiven) return;
  hd.chestGiven = true;
  if (!hd.items.some(i => i.k === 'f' && i.id === 'chest')) {
    hd.items.push(G.scene === 'house' ? { k: 'f', id: 'chest', gx: 5.2, gz: -4.8, rot: 0 } : { k: 'f', id: 'chest', gx: 2.5, gz: -1.5, rot: 0 });
    buildSceneMesh(); if (typeof rebuildSceneColliders === 'function') rebuildSceneColliders();
    UI.msg('🧰 A storage chest has been placed in your home. Upgrade it at any Carpenter.', '#ffd34a');
  }
}
{
  const _eh = enterHouse; enterHouse = function () { const r = _eh.apply(this, arguments); ensureHomeChest(); return r; };
  const _er = enterRealm; enterRealm = function () { const r = _er.apply(this, arguments); if (G.scene === 'realm') ensureHomeChest(); return r; };
}
const chestSellValue = it => Math.max(1, Math.round(itemValue(it)));
Object.assign(UI, {
  storagePanel() {
    const hd = homeData(), store = homeStore(hd), cap = hd ? chestCap(hd) : 120;
    const f = this._stFilter || 'all', sort = this._stSort || 'type';
    const d = h('div', 'trade');
    d.appendChild(h('div', 'baginfo', `🧰 ${hd ? homeName(hd) : 'Chest'} · Level ${(hd ? hd.chestLv || 0 : 0) + 1} · <b>${store.length}/${cap}</b> slots · Bag ${P.inv.length}/${bagCap()} · 💰 ${fmtNum(P.gold)}g`));
    // filters & sorting
    const chips = h('div', 'subtabs');
    for (const k in CHEST_CATS) chips.appendChild(this.btn(`${CHEST_CATS[k][1]} ${CHEST_CATS[k][0]}`, () => { this._stFilter = k; this.storagePanel(); }, f === k ? 'on' : ''));
    d.appendChild(chips);
    const tools = h('div', 'subtabs');
    for (const [k, label] of [['type', 'Sort: type'], ['name', 'Sort: A–Z'], ['value', 'Sort: value'], ['count', 'Sort: amount']]) tools.appendChild(this.btn(label, () => { this._stSort = k; this.storagePanel(); }, 'small' + (sort === k ? ' on' : '')));
    tools.appendChild(this.btn('🧹 Tidy chest', () => { tidyStore(store); this.storagePanel(); UI.msg('Chest stacked and sorted.', '#8fe38f'); }, 'small'));
    d.appendChild(tools);
    const order = list => list.map((it, i) => ({ it, i })).filter(o => f === 'all' || itemCat(o.it) === f).sort((a, b) => {
      const A = this.itemLabel(a.it), B = this.itemLabel(b.it);
      if (sort === 'name') return A.name.localeCompare(B.name);
      if (sort === 'value') return chestSellValue(b.it) * (b.it.n || 1) - chestSellValue(a.it) * (a.it.n || 1);
      if (sort === 'count') return (b.it.n || 1) - (a.it.n || 1);
      const ca = Object.keys(CHEST_CATS).indexOf(itemCat(a.it)), cb = Object.keys(CHEST_CATS).indexOf(itemCat(b.it));
      return ca - cb || (b.it.tier || 0) - (a.it.tier || 0) || A.name.localeCompare(B.name);
    });
    const cols = h('div', 'twocol'), a = h('div', 'list'), b = h('div', 'list');
    // bag side
    const bagRows = order(P.inv);
    const ah = h('h4', '', `🎒 Bag <small class="dim">(${bagRows.length})</small>`); a.appendChild(ah);
    if (bagRows.length) a.appendChild(this.btn(`⬇️ Deposit all ${f === 'all' ? '' : CHEST_CATS[f][0].toLowerCase()}`, () => {
      let moved = 0; for (const { it } of bagRows.slice().reverse()) { if (it.cat === 'equip' && Object.values(P.eq).includes(it)) continue; if (deposit(store, cap, it)) { P.inv.splice(P.inv.indexOf(it), 1); moved++; } else break; }
      UI.msg(moved ? `Stored ${moved} item${moved > 1 ? 's' : ''}.` : 'The chest is full — upgrade it at a Carpenter.', moved ? '#8fe38f' : '#ff9a9a'); this.storagePanel();
    }, 'small'));
    for (const { it } of bagRows) {
      const L = this.itemLabel(it), r = h('div', 'row', `<span class="big">${L.icon}</span><div><b>${esc(L.name)}${(it.n || 1) > 1 ? ' ×' + fmtNum(it.n) : ''}</b><small>${CHEST_CATS[itemCat(it)][0]}</small></div>`);
      r.appendChild(this.btn('→', () => { if (!deposit(store, cap, it)) { UI.msg('The chest is full — upgrade it at a Carpenter.', '#ff9a9a'); return; } P.inv.splice(P.inv.indexOf(it), 1); this.storagePanel(); }, 'small'));
      a.appendChild(r);
    }
    // chest side
    const chestRows = order(store), worth = chestRows.reduce((s, o) => s + chestSellValue(o.it) * (o.it.n || 1), 0);
    b.appendChild(h('h4', '', `🧰 Chest <small class="dim">(${chestRows.length} · worth ${fmtNum(worth)}g)</small>`));
    if (chestRows.length) {
      const sellAll = this.btn(`💰 Sell all ${f === 'all' ? 'in chest' : CHEST_CATS[f][0].toLowerCase()}`, () => {
        if (!sellAll._armed) { sellAll._armed = true; sellAll.innerHTML = `⚠️ Tap again to sell ${chestRows.length} item${chestRows.length > 1 ? 's' : ''} for ${fmtNum(worth)}g`; sellAll.classList.add('gold'); return; }
        for (const { it } of chestRows) store.splice(store.indexOf(it), 1);
        P.gold += worth; AUDIO.sfx('coin'); UI.msg(`Sold ${chestRows.length} item${chestRows.length > 1 ? 's' : ''} from your chest for ${fmtNum(worth)}g.`, '#ffd34a'); this.storagePanel();
      }, 'small');
      b.appendChild(sellAll);
    }
    for (const { it } of chestRows) {
      const L = this.itemLabel(it), v = chestSellValue(it), n = it.n || 1;
      const r = h('div', 'row', `<span class="big">${L.icon}</span><div><b>${esc(L.name)}${n > 1 ? ' ×' + fmtNum(n) : ''}</b><small>${CHEST_CATS[itemCat(it)][0]} · ${fmtNum(v)}g each</small></div>`);
      r.appendChild(this.btn('←', () => { const st = !!ITEMS[it.id]; const left = st ? addItem(P, it.id, it.n) : addItem(P, it); if (left === 0) store.splice(store.indexOf(it), 1); else if (st) it.n = left; else UI.msg('Your bag is full.', '#ff9a9a'); this.storagePanel(); }, 'small'));
      if (n > 1) r.appendChild(this.qty(n, k => { k = Math.min(k, it.n); it.n -= k; if (it.n <= 0) store.splice(store.indexOf(it), 1); P.gold += v * k; AUDIO.sfx('coin'); UI.msg(`Sold ${k}× ${L.name} for ${fmtNum(v * k)}g.`, '#ffd34a'); this.storagePanel(); }, { label: 'Sell', each: v, key: 'cs:' + it.id, start: n }));
      else r.appendChild(this.btn(`Sell · ${fmtNum(v)}g`, () => { store.splice(store.indexOf(it), 1); P.gold += v; AUDIO.sfx('coin'); this.storagePanel(); }, 'small'));
      b.appendChild(r);
    }
    if (!chestRows.length) b.appendChild(h('p', 'dim', f === 'all' ? 'Empty.' : 'Nothing of this kind stored.'));
    cols.appendChild(a); cols.appendChild(b); d.appendChild(cols);
    if (hd && (hd.chestLv || 0) < CHEST_CAPS.length - 1) d.appendChild(h('p', 'dim', `Upgrade this chest to ${CHEST_CAPS[(hd.chestLv || 0) + 1]} slots for ${fmtNum(CHEST_COST[(hd.chestLv || 0) + 1])}g at any Carpenter.`));
    this.open('🧰 Storage Chest', d, { pause: true, id: 'storage', wide: true });
    this._reopen = () => this.storagePanel();
  },
});
function deposit(store, cap, it) {
  if (ITEMS[it.id]) { const ex = store.find(s => s.id === it.id); if (ex) { ex.n += it.n; return true; } }
  if (store.length >= cap) return false;
  store.push(it); return true;
}
function tidyStore(store) {
  const merged = []; for (const it of store) { const ex = ITEMS[it.id] && merged.find(s => s.id === it.id); if (ex) ex.n += it.n; else merged.push(it); }
  merged.sort((a, b) => Object.keys(CHEST_CATS).indexOf(itemCat(a)) - Object.keys(CHEST_CATS).indexOf(itemCat(b)) || (b.tier || 0) - (a.tier || 0) || String(UI.itemLabel(a).name).localeCompare(UI.itemLabel(b).name));
  store.length = 0; store.push(...merged);
}
// carpenter: a "Chest upgrades" tab for every home you own
{
  const _os = UI.openShop;
  UI.openShop = function (type, city) {
    const r = _os.apply(this, arguments);
    if (type === 'carpenter') { const tabs = $('#modal .subtabs'); if (tabs) tabs.appendChild(this.btn('🧰 Chest upgrades', () => this.chestUpgrades(type, city))); }
    return r;
  };
  UI.chestUpgrades = function (type, city) {
    const homes = CITIES.filter(c => P.houses[c.id]).map(c => [P.houses[c.id], `🏡 ${c.name} house`]).concat(P.realm ? [[P.realm, '🌌 Pocket Realm']] : []);
    const sec = h('div', 'list');
    sec.appendChild(h('div', 'baginfo', `💰 ${fmtNum(P.gold)}g`));
    sec.appendChild(h('p', 'dim', `Every home has its own storage chest. Each upgrade adds more slots: ${CHEST_CAPS.join(' → ')}.`));
    if (!homes.length) sec.appendChild(h('p', 'dim', 'Buy a house at an Estate Office or open a Pocket Realm to get a storage chest you can upgrade here.'));
    for (const [hd, label] of homes) {
      homeStore(hd); const lv = hd.chestLv || 0, nx = lv + 1;
      const row = h('div', 'row', `<span class="big">🧰</span><div><b>${label}</b><small>Level ${lv + 1}/${CHEST_CAPS.length} · ${hd.storage.length}/${chestCap(hd)} slots${nx < CHEST_CAPS.length ? ` → ${CHEST_CAPS[nx]} slots` : ' · fully upgraded'}</small></div>`);
      if (nx < CHEST_CAPS.length) row.appendChild(this.btn(`Upgrade · ${fmtNum(CHEST_COST[nx])}g`, () => {
        if (P.gold < CHEST_COST[nx]) { UI.msg('Not enough gold.', '#ff9a9a'); return; }
        P.gold -= CHEST_COST[nx]; hd.chestLv = nx; AUDIO.sfx('craft'); UI.toast(`🧰 Chest upgraded to ${CHEST_CAPS[nx]} slots!`, '#ffd34a'); this.chestUpgrades(type, city);
      }, 'small' + (P.gold >= CHEST_COST[nx] ? ' gold' : '')));
      sec.appendChild(row);
    }
    this.sub(`🧰 Chest upgrades — ${city.name}`, sec, { pause: true, id: 'shop' }, () => this.openShop(type, city));
  };
}
// ---------------- respawn points ----------------
function spawnLabel(S) { return S.k === 'house' ? `your house in ${CITIES.find(c => c.id === S.city).name}` : S.k === 'realm' ? 'your Pocket Realm' : `the inn in ${(CITIES.find(c => c.id === S.city) || CITIES[0]).name}`; }
function cityBuildingDoor(cityId, type) {
  const cd = G.cityData.find(c => c.city.id === cityId); if (!cd) return null;
  const b = cd.buildings.find(b => b.type === type); if (!b) return null;
  const dx = b.door[0] - b.x, dz = b.door[1] - b.z, l = Math.hypot(dx, dz) || 1;
  return [b.door[0] + dx / l * 1.8, b.door[1] + dz / l * 1.8];
}
function wakeAtBed() {
  const hd = homeData(); if (!hd) return;
  const bed = hd.items.find(i => i.k === 'f' && (i.id === 'bed' || i.id === 'canopy_bed' || i.id === 'crystal_bed'));
  if (bed) { const fp = itemFootprint(bed); P.x = fp.cx; P.z = fp.cz + fp.d / 2 + 0.9; if (G.scene === 'house') { P.x = clamp(P.x, -ROOM.w / 2 + 1, ROOM.w / 2 - 1); P.z = clamp(P.z, -ROOM.d / 2 + 1, ROOM.d / 2 - 1); } }
  placePetsNearPlayer();
}
{
  const _rest = restAtInn;
  restAtInn = function (free) {
    const S = G.scene === 'house' && G.sceneCity !== '__guild' && G.sceneCity !== '__shop' ? { k: 'house', city: G.sceneCity } : G.scene === 'realm' ? { k: 'realm' } : { k: 'inn', city: P.lastInn };
    const changed = JSON.stringify(S) !== JSON.stringify(P.spawn || {}); P.spawn = S;
    const r = _rest.apply(this, arguments);
    if (changed) UI.msg(`📍 Respawn point set: if you fall, you'll wake up at ${spawnLabel(S)}.`, '#8fe3ff');
    return r;
  };
  const _rs = respawn;
  respawn = function () {
    // where you were: a dungeon run returns you to its entrance
    const back = G.dun ? G.dun.ret.slice() : G.scene === 'world' ? [P.x, P.z] : (G.returnPos || null);
    if (G.dun) leaveDungeon(true);
    _rs();
    const S = P.spawn;
    if (S && S.k === 'house' && P.houses[S.city]) {
      const door = cityBuildingDoor(S.city, 'house'); if (door) { P.x = door[0]; P.z = door[1]; }
      enterHouse(S.city); wakeAtBed();
      UI.msg('You wake up in your own bed.', '#8fe3ff');
    } else if (S && S.k === 'realm' && P.realm) {
      G.returnPos = back || [P.x, P.z];
      G.scene = 'realm'; P.x = 0; P.z = 3; P.y = 0; buildSceneMesh(); wakeAtBed();
      UI.toast('🌌 Pocket Realm', '#b48aff'); UI.msg('You wake up in your Pocket Realm. Step through the portal to return to where you were.', '#8fe3ff');
    } else {
      const city = (S && S.k === 'inn' && S.city) || P.homeCity || P.lastInn, door = cityBuildingDoor(city, 'inn');
      if (door) { P.x = door[0]; P.z = door[1]; P.y = groundY(P.x, P.z); placePetsNearPlayer(); }
      UI.msg(`You wake up at ${spawnLabel({ k: 'inn', city })}.`, '#8fe3ff');
    }
  };
}
