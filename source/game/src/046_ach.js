// ============================================================================
//  ACHIEVEMENTS — 24 goals per character, with progress, pop-ups and rewards
// ============================================================================
// each: id, icon, name, desc, goal, prog(A) → current value, gold reward, cat
const ACHIEVEMENTS = [
  { id: 'first_blood', icon: '🗡️', name: 'First Blood', desc: 'Defeat your first monster.', goal: 1, prog: A => P.kills, gold: 50, cat: 'Combat' },
  { id: 'hunter', icon: '🏹', name: 'Monster Hunter', desc: 'Defeat 100 monsters.', goal: 100, prog: A => P.kills, gold: 500, cat: 'Combat' },
  { id: 'legend', icon: '👑', name: 'Scourge of the Wilds', desc: 'Defeat 1,000 monsters.', goal: 1000, prog: A => P.kills, gold: 5000, cat: 'Combat' },
  { id: 'slimes', icon: '🟢', name: 'Slime Sweeper', desc: 'Defeat 50 slimes.', goal: 50, prog: A => A.s.slime || 0, gold: 300, cat: 'Combat' },
  { id: 'elements', icon: '🌈', name: 'Elemental Conqueror', desc: 'Defeat a light, dark, earth, fire, water and wind monster.', goal: 6, prog: A => Object.keys(A.elems).length, gold: 800, cat: 'Combat' },
  { id: 'elite', icon: '💀', name: 'Elite Slayer', desc: 'Defeat an elite monster.', goal: 1, prog: A => A.s.elite || 0, gold: 600, cat: 'Combat' },
  { id: 'champion', icon: '👑', name: 'Champion Slayer', desc: 'Defeat a Champion — the deadliest kind of elite.', goal: 1, prog: A => A.s.champ || 0, gold: 1500, cat: 'Combat' },
  { id: 'champion10', icon: '👑', name: 'Kingslayer', desc: 'Defeat 10 Champions.', goal: 10, prog: A => A.s.champ || 0, gold: 5000, cat: 'Combat' },
  { id: 'night', icon: '🌙', name: 'Night Stalker', desc: 'Defeat 25 monsters at night.', goal: 25, prog: A => A.s.night || 0, gold: 400, cat: 'Combat' },
  { id: 'lv10', icon: '⭐', name: 'Rising Adventurer', desc: 'Reach level 10.', goal: 10, prog: A => P.lv, gold: 300, cat: 'Growth' },
  { id: 'lv25', icon: '🌟', name: 'Veteran', desc: 'Reach level 25.', goal: 25, prog: A => P.lv, gold: 2000, cat: 'Growth' },
  { id: 'mastery', icon: '📈', name: 'True Mastery', desc: 'Raise any skill or spell to level 10.', goal: 10, prog: A => Math.max(0, ...Object.values(P.skills).map(s => s.lv)), gold: 1500, cat: 'Growth' },
  { id: 'scholar', icon: '📚', name: 'Scholar', desc: 'Read 5 skill books, codices or beast tomes.', goal: 5, prog: A => A.s.book || 0, gold: 500, cat: 'Growth' },
  { id: 'gatherer', icon: '🌿', name: 'Green Thumb', desc: 'Gather from 50 plants, logs or ore veins.', goal: 50, prog: A => A.s.gather || 0, gold: 300, cat: 'World' },
  { id: 'cities', icon: '🏰', name: 'World Traveller', desc: 'Visit all four cities.', goal: CITIES.length, prog: A => Object.keys(A.cities).length, gold: 1000, cat: 'World' },
  { id: 'biomes', icon: '🧭', name: 'Explorer', desc: 'Set foot in every biome: forest, plains, desert, snow, mountains and swamp.', goal: 6, prog: A => Object.keys(A.biomes).length, gold: 800, cat: 'World' },
  { id: 'days', icon: '☀️', name: 'Survivor', desc: 'Live to see day 10.', goal: 10, prog: A => G.day, gold: 400, cat: 'World' },
  { id: 'quests', icon: '📜', name: 'Guild Regular', desc: 'Complete 10 guild quests.', goal: 10, prog: A => A.s.quest || 0, gold: 1000, cat: 'World' },
  { id: 'contract', icon: '🤝', name: 'Bound by Contract', desc: 'Contract a wild beast (Beastmaster).', goal: 1, prog: A => A.s.contract || 0, gold: 300, cat: 'Beasts' },
  { id: 'pack', icon: '🐺', name: 'Leader of the Pack', desc: 'Have three contracted beasts at once.', goal: 3, prog: A => P.pets.length, gold: 800, cat: 'Beasts' },
  { id: 'evolve', icon: '✨', name: 'Evolution', desc: 'Evolve one of your beasts.', goal: 1, prog: A => A.s.evolve || 0, gold: 1500, cat: 'Beasts' },
  { id: 'forge', icon: '⚒️', name: 'Masterwork', desc: 'Forge a piece of late-game gear at a smith.', goal: 1, prog: A => A.s.forge || 0, gold: 1000, cat: 'Wealth & Home' },
  { id: 'rich', icon: '💰', name: 'Fortune Seeker', desc: 'Hold 10,000 gold at once.', goal: 10000, prog: A => P.gold, gold: 0, cat: 'Wealth & Home' },
  { id: 'house', icon: '🏡', name: 'Homeowner', desc: 'Buy a house in a city.', goal: 1, prog: A => Object.keys(P.houses || {}).length, gold: 500, cat: 'Wealth & Home' },
  { id: 'decor', icon: '🛋️', name: 'Interior Designer', desc: 'Place 20 pieces of furniture or building parts.', goal: 20, prog: A => A.s.place || 0, gold: 800, cat: 'Wealth & Home' },
  { id: 'realm', icon: '🌌', name: 'Pocket Dimension', desc: 'Step into your own Pocket Realm.', goal: 1, prog: A => A.s.realm || 0, gold: 1000, cat: 'Wealth & Home' },
];
const ACH = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));
function achData() {
  if (!P.ach) P.ach = { done: {}, s: {}, cities: {}, biomes: {}, elems: {} };
  return P.ach;
}
// record a game event; checks happen right away so the pop-up lands with the moment
function achEvent(kind, d = {}) {
  if (!P || !G.started) return;
  const A = achData();
  A.s[kind] = (A.s[kind] || 0) + 1;
  if (kind === 'kill') {
    if (d.type) A.s[d.type] = (A.s[d.type] || 0) + 1;
    if (d.element) { A.elems[d.element] = 1; A.s['el_' + d.element] = (A.s['el_' + d.element] || 0) + 1; }
    if (d.x != null) { const b = biomeAt(d.x, d.z); A.s['bio_' + b] = (A.s['bio_' + b] || 0) + 1; }
    if (d.boss) { A.s.boss = (A.s.boss || 0) + 1; A.s['boss_' + d.boss] = (A.s['boss_' + d.boss] || 0) + 1; }
    if (d.elite) A.s.elite = (A.s.elite || 0) + 1; if (d.elite === 2) A.s.champ = (A.s.champ || 0) + 1;
    if (isNight(G.time)) A.s.night = (A.s.night || 0) + 1;
    delete A.s.kill;
  }
  achCheck();
}
let _achT = 0;
function achTick(dt) {
  _achT -= dt; if (_achT > 0) return; _achT = 1;
  checkUltUnlock(true); migrateEq();
  if (!P.stk999) { compactStacks(P.inv); P.stk999 = 1; }
  const A = achData();
  if (G.scene === 'world') { const c = insideCity(P.x, P.z); if (c) A.cities[c.id] = 1; if (G.biome && G.biome !== 'dungeon') A.biomes[G.biome] = 1; }
  if (NET.online() && !A.s.coop) A.s.coop = 1;
  if (G.scene === 'world') { if (A._lx != null) { const d = Math.hypot(P.x - A._lx, P.z - A._lz); if (d < 60) A.s.walk = (A.s.walk || 0) + d; } A._lx = P.x; A._lz = P.z; }
  achCheck();
}
function achCheck() {
  const A = achData();
  for (const a of ACHIEVEMENTS) {
    if (A.done[a.id]) continue;
    let v = 0; try { v = a.prog(A); } catch (e) { v = 0; }
    if (v >= a.goal) achUnlock(a);
  }
}
const _achQueue = [];
function achUnlock(a) {
  const A = achData(); if (A.done[a.id]) return;
  A.done[a.id] = Date.now();
  if (a.gold) P.gold += a.gold;
  _achQueue.push(a); if (_achQueue.length === 1) achShowNext();
  if (UI.panel === 'menu' && UI.curTab === 'ach') UI.refresh();
}
function achShowNext() {
  if (_achQueue.length > 3) { const many = _achQueue.splice(0, _achQueue.length), gold = many.reduce((t, a) => t + (a.gold || 0), 0); _achQueue.push({ icon: '🏆', name: `${many.length} achievements unlocked!`, desc: many.slice(0, 4).map(a => a.name).join(', ') + (many.length > 4 ? '…' : ''), gold }); }
  const a = _achQueue[0]; if (!a) return;
  let el = document.getElementById('achpop');
  if (!el) { el = document.createElement('div'); el.id = 'achpop'; document.body.appendChild(el); }
  const n = Object.keys(achData().done).length;
  el.innerHTML = `<div class="ai">${a.icon}</div><div><small>🏆 Achievement unlocked · ${n}/${ACHIEVEMENTS.length}</small><b>${esc(a.name)}</b><span>${esc(a.desc)}${a.gold ? ` <em>+${a.gold}g</em>` : ''}</span></div>`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  if (G.started) emit(P.x, P.y + 2.2, P.z, 40, [1, 0.85, 0.35], { speed: 3, up: 4, life: 1.2, size: 0.18, boost: 2.5 });
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => { _achQueue.shift(); achShowNext(); }, 450); }, 4200);
}
