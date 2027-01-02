// ============================================================================
//  MAIN — boot, input (keyboard/mouse/gamepad), update loop, rendering
// ============================================================================
const keys = {}, keysHit = {};
const mouse = { x: innerWidth / 2, y: innerHeight / 2, down: false, right: false, mid: false, moved: 0, lastX: 0 };
const pad = { connected: false, btn: [], prev: [], ax: [0, 0, 0, 0], navT: 0, lastUse: -99 };
let lastMouseUse = 0;

addEventListener('keydown', e => {
  if (REBIND.action && REBIND.device === 'kb') { e.preventDefault(); e.stopPropagation(); const k = e.key.toLowerCase(); if (k !== 'escape') finishRebind(k); else { REBIND.action = null; UI.controls(); } return; }
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { const b = e.target.closest('.chatbox') ? null : $('#modal .btn.gold'); if (b) b.click(); } return; }
  const k = e.key.toLowerCase(); if (!keys[k]) keysHit[k] = true; keys[k] = true;
  if (k === 'f5' || k === 'f1') e.preventDefault();
  if (['tab', ' ', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  UI.padMode && (UI.padMode = false, P && UI.buildHUD());
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; lastMouseUse = performance.now(); if (mouse.mid) { G.camYaw -= (e.clientX - mouse.lastX) * 0.01; } mouse.lastX = e.clientX; });
canvas.addEventListener('mousedown', e => {
  if (e.button === 0) mouse.down = true; if (e.button === 2) mouse.right = true; if (e.button === 1) { mouse.mid = true; mouse.lastX = e.clientX; e.preventDefault(); }
  lastMouseUse = performance.now(); if (UI.padMode && P) { UI.padMode = false; UI.buildHUD(); }
  if (G.place && P) { if (e.button === 0) doPlace(); if (e.button === 2) G.place = null; }
});
addEventListener('mouseup', e => { if (e.button === 0) mouse.down = false; if (e.button === 2) mouse.right = false; if (e.button === 1) mouse.mid = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { G.camZoom = clamp(G.camZoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.55, isTPS() ? 1.5 : 1.6); e.preventDefault(); }, { passive: false });
addEventListener('resize', () => R.resize());
const PADDIAG = { ev: 0 }; addEventListener('gamepadconnected', () => PADDIAG.ev++);
addEventListener('gamepadconnected', () => { pad.connected = true; UI.msg && P && UI.msg('Controller connected 🎮', '#8fe38f'); });
addEventListener('beforeunload', () => { if (G.started) saveGame(); });

function pollPad() {
  const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(g => g && g.connected);
  pad.prev = pad.btn.slice();
  if (!gp) { pad.btn = []; pad.connected = false; return; }
  pad.connected = true; if (pad.id !== gp.id) { pad.id = gp.id; if (P && G.started) UI.buildHUD(); }
  pad.btn = gp.buttons.map(b => b.pressed || b.value > 0.5);
  if (REBIND.action && REBIND.device === 'pad') { const i = pad.btn.findIndex((b, j) => b && !pad.prev[j]); if (i >= 0) { pad.prev = pad.btn.slice(); finishRebind(i); } }
  const dz = v => Math.abs(v) < 0.18 ? 0 : v;
  pad.ax = [dz(gp.axes[0] || 0), dz(gp.axes[1] || 0), dz(gp.axes[2] || 0), dz(gp.axes[3] || 0)];
  if (pad.btn.some(b => b) || pad.ax.some(a => a)) { pad.lastUse = performance.now(); if (!UI.padMode) { UI.padMode = true; if (P && G.started) UI.buildHUD(); } }
}
const pHit = i => pad.btn[i] && !pad.prev[i];
const pHeld = i => !!pad.btn[i];

// ---------------- boot ----------------
R.resize();
buildWater(); buildForageMeshes(); buildMiscMeshes();
// cities are laid out now (colliders, shops, NPC spots) but their heavy meshes stream in only when you get close
_cityNoMesh = true; for (const c of CITIES) { const cd = buildCity(c); cd.unloaded = true; G.cityData.push(cd); } _cityNoMesh = false; cityStreamTick(true); // load whatever is near the start (the title-screen view)
UI.init();
if (CRASH_NOTE) setTimeout(() => UI.toast && UI.toast('⚙️ ' + CRASH_NOTE, '#ffd34a'), 2500);
spawnNPCs();
UI.title();
// pre-generate spawn area
for (let i = 0; i < 30; i++) updateChunks(0, 0, 3, 3);

function spawnNPCs() {
  const rnd = mulberry(99);
  const raceRoll = () => { const r = rnd(); return r < 0.4 ? 'human' : r < 0.58 ? 'cat' : r < 0.74 ? 'rabbit' : r < 0.88 ? 'fox' : 'wolf'; };
  const skins = [0xffe0c8, 0xf0c8a0, 0xd8a878, 0xa87850], hairs = [0x1a1a1a, 0x4a2e1a, 0xc08a3a, 0xf0e0a0, 0xe0e0e8, 0xc04030, 0xe08a3a, 0x8a5ad0, 0xf0a0c0];
  const outfits = [0x8a3b2a, 0x3f6b35, 0x3b3f8a, 0x6b4a2a, 0xa07a3a, 0x5a2a5a, 0x2a6a7a, 0xc0a080, 0x7a2a3a];
  for (const cd of G.cityData) {
    const mk = (role, x, z, rot) => {
      const race = role === 'villager' ? raceRoll() : (rnd() < 0.55 ? raceRoll() : 'human'), fem = rnd() < 0.55;
      const look = { skin: skins[(rnd() * 4) | 0], hair: race === 'fox' ? 0xe08a3a : race === 'wolf' ? 0x8a8a92 : hairs[(rnd() * hairs.length) | 0], hairStyle: fem ? (rnd() < 0.6 ? 1 : 2) : (rnd() < 0.7 ? 0 : 3), fem, race, outfit: outfits[(rnd() * outfits.length) | 0], outfit2: 0x3a3028 };
      if (role === 'weapon' || role === 'armor') { look.outfit = 0x4a4a52; look.accent = 0x8a6a4a; }
      if (role === 'magic') look.hat = 'wizard';
      look.role = role; look.eye = [0x3a6ad0, 0x3a8a4a, 0x8a5a2a, 0x9a3ad0, 0xd0a030][(rnd() * 5) | 0];
      if (role === 'guild') { look.outfit = 0x2f5f8a; look.accent = 0xd8b04a; }
      const name = (fem ? NAMES_F : NAMES_M)[(rnd() * (fem ? NAMES_F.length : NAMES_M.length)) | 0];
      let nm = name; { const used = G.npcs.filter(q => q.city === cd.city).map(q => q.name); if (used.includes(nm)) nm = [...(fem ? NAMES_F2 : NAMES_M2), ...(fem ? NAMES_F : NAMES_M)].find(q => !used.includes(q)) || nm; }   // no two neighbours share a name
      const n = { kind: 'npc', role, city: cd.city, name: nm, race, x, z, rot, homeX: x, homeZ: z, wx: x, wz: z, wanderT: rnd() * 3, phase: rnd() * 6, walk: 0, look, model: null, r: 0.4 }; // model is built only when someone is nearby
      if (typeof townLook === 'function') townLook(n);
      G.npcs.push(n);
    };
    for (const b of cd.buildings) if (SHOP_TYPES[b.type] && b.type !== 'house') mk(b.type, b.door[0], b.door[1], Math.atan2(b.door[0] - b.x, b.door[1] - b.z));
    for (let i = 0; i < 22; i++) { const [vx, vz] = cityStreetPoint(cd.city, rnd); mk('villager', vx, vz, rnd() * 6); }
  }
}
function playerLookOpts(look, cls, eq) {
  const C = CLASSES[cls];
  return { ...look, hd: true, rcls: cls, cls: cls === 'summoner' || cls === 'chronomancer' ? 'mage' : cls, outfit: C.outfit, accent: C.accent, outfit2: 0x2a2a35, weapon: (eq && eq.weapon && eq.weapon.wtype) || C.weaponType, weaponTier: eq ? eq.weapon.tier : 1, shield: eq && eq.shield && canShield(cls, eq.weapon && eq.weapon.wtype) ? eq.shield.tier : undefined,
    hat: cls === 'mage' ? 'wizard' : cls === 'archer' || cls === 'summoner' ? 'hood' : cls === 'beastmaster' ? 'bandana' : null,
    cape: cls === 'fighter' ? 0x7a1a1a : cls === 'beastmaster' ? 0x5a3a22 : cls === 'summoner' ? 0x2a1a4a : null,
    armor: eq ? { head: eq.head ? eq.head.tier : null, body: eq.body ? eq.body.tier : null, feet: eq.feet ? eq.feet.tier : null } : { body: cls === 'fighter' ? 1 : null } };
}
function makePlayerModel() {
  const old = P.model;
  P.model = buildHumanoid(playerLookOpts(P.look, P.cls, P.eq));
  if (old) freeNode(old);
}
function startNewGame(name, cls, look, picked, difficulty = 'normal') {
  G.ents = []; G.loots = []; G.projs = []; G.pending = []; G.fx = []; G.lastTarget = null; G.scene = 'world'; G.contract = null; G.place = null;
  for (const k in forageState) delete forageState[k];
  P = newPlayer(name, cls, look, picked); P.difficulty = difficulty; P.playtime = 0; P.charId = Math.random().toString(36).slice(2, 9);
  P.x = 0; P.z = 0; P.y = groundY(0, 0); P.hp = pStats().maxHp; P.mp = pStats().maxMp;
  makePlayerModel(); G.started = true; G.time = 8; G.day = 1;
  UI.buildHUD();
  UI.toast(`${name} awakens in the Whisperwood…`, '#ffd34a');
  setTimeout(() => UI.msg('A gentle voice: "Find the town of Elderwood to the east. Monsters lurk in the forest — grow strong."', '#ffd34a'), 1200);
  setTimeout(() => UI.msg(UI.padMode ? 'R2 to attack, □△○R1 for skills, ✕ to interact.' : 'Left click to attack, 1-4 for skills, E to interact, I for your bag.', '#dddddd'), 3500);
  if (cls === 'beastmaster') setTimeout(() => UI.msg('Beastmaster tip: weaken a monster below 40% HP and press F (L1) to contract it.', '#8fe38f'), 6500);
  if (cls === 'summoner') setTimeout(() => UI.msg('Summoner tip: cast your summon skills (1–4) to call spirits — they fight for a while, then fade. INT makes them stronger; Pacts from monsters and the Arcane Library teach new summons.', '#b48aff'), 6500);
  if (cls === 'mage') setTimeout(() => UI.msg('Mage tip: every spell levels up as you use it. Grimoires from monsters teach new elemental spells.', '#b48aff'), 6500);
  const tip = { alchemist: 'Alchemist tip: gas clouds explode when fire touches them. Potions heal you 50% more, and hitting near your machines with a Great Wrench repairs them.',
    shadowblade: 'Shadowblade tip: blink skills land you behind the enemy you aim at, and shadow clones copy your attack skills. The lower your health, the harder you hit.',
    assassin: 'Assassin tip: hit from behind or from Vanish for bonus damage. Every hit adds a combo point (the dots above your skills); finishers spend them for +35% damage each.',
    chronomancer: 'Chronomancer tip: every spell you cast shortens your other cooldowns. Echo repeats your last attack spell for free, and Rewind gives back the health you just lost.' }[cls];
  if (tip) setTimeout(() => UI.msg(tip, '#ffe08a'), 6500);
  for (let i = 0; i < 3; i++) spawnMonster('slime', 14 + i * 2, -10 + i * 3, 1, ['earth', 'water', 'wind'][i]);
  saveGame();
}
function startFromSave(s) {
  G.ents = []; G.loots = []; G.projs = []; G.pending = []; G.scene = 'world'; G.place = null; G.lastTarget = null;
  P = s.P; _equipUid = Math.max(s.uid || 1, 1000); P.difficulty = P.difficulty || 'normal'; P.playtime = P.playtime || 0; G.time = s.time; G.day = s.day; Object.assign(forageState, s.forage || {});
  P.status = {}; P.buffs = P.buffs || []; P.cds = {}; P.dash = null; P.invuln = 0; P.atkCd = 0; P.attackT = 0; P.phase = 0; P.walk = 0; P.combatT = 0;
  P.storage = P.storage || []; P.furnInv = P.furnInv || {}; P.houses = P.houses || {};
  if (P.worldV !== WORLD_V) migrateWorld(); townUnstick();
  P.y = groundY(P.x, P.z);
  for (let i = 0; i < 12; i++) updateChunks(P.x, P.z, 3, 4);
  makePlayerModel(); G.started = true; UI.buildHUD(); refreshPets();
  UI.toast(`Welcome back, ${P.name}.`, '#ffd34a');
}

// ---------------- input handling in game ----------------
function camBasis() { return { fx: -Math.sin(G.camYaw), fz: -Math.cos(G.camYaw), rx: Math.cos(G.camYaw), rz: -Math.sin(G.camYaw) }; }
function handleMenuInput(dt) {
  // gamepad menu navigation
  pad.navT -= dt;
  const dx = pHeld(15) ? 1 : pHeld(14) ? -1 : Math.abs(pad.ax[0]) > 0.5 ? Math.sign(pad.ax[0]) : 0;
  const dy = pHeld(13) ? 1 : pHeld(12) ? -1 : Math.abs(pad.ax[1]) > 0.5 ? Math.sign(pad.ax[1]) : 0;
  if ((dx || dy) && pad.navT <= 0) { UI.navMove(dx, dy); pad.navT = 0.18; } else if (!dx && !dy) pad.navT = 0;
  if (REBIND.action) { if (keysHit['escape']) { REBIND.action = null; UI.controls(); } return; }
  if (pHit(0)) UI.navClick();
  if (pHit(4)) UI.navTab(-1); if (pHit(5)) UI.navTab(1);
  if ((pHit(1) || pHit(9) || keysHit['escape']) && !['title', 'create', 'death'].includes(UI.panel)) UI.back();
  if (UI.panel === 'menu') { const map = { i: 'bag', c: 'stats', k: 'skills', b: 'beasts', j: 'quests', m: 'map' }; for (const k in map) if (keysHit[k]) { if (UI.curTab === map[k]) UI.closeAll(); else UI.openMenu(map[k]); } }
}
function handleGameInput(dt) {
  if (UI.chatOpen) return;
  if (aHit('pause') || keysHit['escape']) { if (G.place) G.place = null; else UI.pauseMenu(); return; }
  const home = G.scene !== 'world';
  if (aHit('bag')) UI.openMenu('bag');
  if (aHit('stats')) UI.openMenu('stats');
  if (aHit('skills')) UI.openMenu('skills');
  if (aHit('quests')) UI.openMenu('quests');
  if (aHit('achievements')) UI.openMenu('ach');
  if (aHit('map')) UI.openMenu('map');
  if (aHit('miniSize')) { const o = ['small', 'medium', 'large', 'off']; SETTINGS.miniSize = o[(o.indexOf(SETTINGS.miniSize) + 1) % o.length]; saveSettings(); UI.toast(`🗺️ Minimap: ${SETTINGS.miniSize === 'off' ? 'hidden' : SETTINGS.miniSize}`, '#9fd0ff'); }
  if (aHit('beasts')) { if (home) UI.buildPanel(); else UI.openMenu('beasts'); }
  if (aHit('realm')) enterRealm();
  if (aHit('chat') && NET.online()) { UI.openChat(); return; }
  if (aHit('quickSave')) { if (saveGame(P.lastSlot || newSlotId(), undefined)) UI.toast('💾 Quick saved', '#8fe38f'); }
  const cs = 0.4 * (SETTINGS.camSpeed || 1) * (SETTINGS.invertCam ? -1 : 1);
  if (aHit('camMode')) setCamMode(G.camMode === 'tps' ? 'top' : 'tps');
  if (aHit('lockOn')) toggleLock();
  if (!isTPS()) { if (aHit('camLeft')) G.camYaw += cs; if (aHit('camRight')) G.camYaw -= cs; }
  if (aHit('zoomIn')) G.camZoom = clamp(G.camZoom * 0.85, 0.55, 1.6); if (aHit('zoomOut')) G.camZoom = clamp(G.camZoom * 1.15, 0.55, 1.6);
  if (G.place) {
    if (aHit('rotatePiece')) G.place.rot = (G.place.rot + 1) % 4;
    if (pHit(0)) doPlace();
    if (pHit(1)) G.place = null;
    if (pHit(3)) UI.buildPanel();
    return;
  }
  if (home && pHit(3)) { UI.buildPanel(); return; }
  if (aHit('interact')) doInteract();
  if (aHit('potionHP')) quickPotion('hp');
  if (aHit('potionMP')) quickPotion('mp');
  if (home) return;
  if (aHit('skill1')) useSlot(0);
  if (aHit('skill2')) useSlot(1);
  if (aHit('skill3')) useSlot(2);
  if (aHit('skill4')) useSlot(3);
  if (aHit('ult1')) useUlt(0);
  if (aHit('ult2')) useUlt(1);
  if (aHit('contract')) tryContract();
  if (mouse.down || aHeld('attack')) playerAttack();
}

// ---------------- interaction ----------------
function findInteract() {
  if (G.scene === 'world' && G.dun) return dunInteract();
  if (G.scene === 'world') {
    let best = null, bd = 2.8 * 2.8;
    for (const n of G.npcs) { if (n.indoor) continue; const d = dist2(n.x, n.z, P.x, P.z); if (d < bd) { bd = d; best = { type: 'npc', n, label: `Talk to ${n.name}${n.role !== 'villager' ? ' (' + SHOP_TYPES[n.role].name + ')' : ''}` }; } }
    for (const cd of G.cityData) for (const b of cd.buildings) if (b.type === 'house') { const d = dist2(b.door[0], b.door[1], P.x, P.z); if (d < 3.2 * 3.2 && d < bd + 2) { bd = d; best = { type: 'house', city: cd.city, label: P.houses[cd.city.id] ? `Enter your house` : `House for sale (${cd.city.housePrice}g) — visit the Estate Office` }; } }
    for (const s of STRUCTS) {
      if (!s.built || dist2(s.x, s.z, P.x, P.z) > (s.r + 4) ** 2) continue;
      if (s.type === 'dungeon' && s.door) { const d = dist2(s.door.x, s.door.z, P.x, P.z); if (d < 3 * 3 && d < bd + 2) { bd = d; best = { type: 'dungeon', s, label: `Enter ${dunInfo(s).name}` }; } }
      if (s.ladder && !P.climb) { const L = s.ladder, top = P.deck === s, d = top ? dist2(L.tx, L.tz, P.x, P.z) : dist2(L.bx, L.bz, P.x, P.z); if (d < 1.6 * 1.6 && d < bd + 1) { bd = d; best = { type: 'ladder', s, up: !top, label: top ? 'Climb down the ladder' : 'Climb the ladder' }; } }
      if (s.chests) s.chests.forEach((c, ci) => { const d = dist2(c.x, c.z, P.x, P.z); if ((c.y !== undefined) !== (P.deck === s)) return; if (d < 2.4 * 2.4 && d < bd) { bd = d; best = { type: 'lootchest', s, ci, label: c.camp ? 'Open the bandits\' chest' : 'Search the old chest' }; } });
      if (s.plots) for (const p of s.plots) { const d = dist2(p.x, p.z, P.x, P.z); if (d < 2.3 * 2.3 && d < bd) { const i = plotInfo(p.id); bd = d; best = { type: 'plot', id: p.id, x: p.x, z: p.z, label: i.empty ? 'Plant seeds' : i.ripe ? `Harvest ${i.C.name}` : `${i.C.name} — ${Math.round(i.p * 100)}% grown${i.f.watered ? '' : ' (water it)'}` }; } }
    }
    if (best) return best;
    bd = 2.4 * 2.4;
    const cx = Math.floor(P.x / CHUNK), cz = Math.floor(P.z / CHUNK);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const c = chunks.get(chunkKey(cx + dx, cz + dz)); if (!c) continue; for (const f of c.forage) { if (forageState[f.id] > 0) continue; const d = dist2(f.x, f.z, P.x, P.z); if (d < bd) { bd = d; best = { type: 'forage', f, label: `Gather ${FORAGE[f.type].name}` }; } } }
    return best;
  }
  const hd = homeData();
  if (G.scene === 'house' && P.z > ROOM.d / 2 - 1.6 && Math.abs(P.x) < 1.5) return { type: 'leave', label: 'Leave house' };
  if (G.scene === 'realm' && dist2(P.x, P.z, 0, -1) < 2.6 * 2.6) return { type: 'leave', label: 'Return to the world' };
  let best = null, bd = 2.4 * 2.4;
  for (const it of hd.items) {
    if (it.k !== 'f' || !['bed', 'canopy_bed', 'crystal_bed', 'chest', 'anvil', 'alchemy_table', 'farm_plot'].includes(it.id)) continue; const fp = itemFootprint(it); const d = dist2(fp.cx, fp.cz, P.x, P.z);
    if (d < bd) {
      bd = d;
      if (it.id === 'farm_plot') { const pid = `h-${G.scene}-${G.sceneCity || ''}-${Math.round(fp.cx * 10)}-${Math.round(fp.cz * 10)}`, i = plotInfo(pid); best = { type: 'plot', id: pid, x: fp.cx, z: fp.cz, label: i.empty ? 'Plant seeds' : i.ripe ? `Harvest ${i.C.name}` : `${i.C.name} — ${Math.round(i.p * 100)}% grown${i.f.watered ? '' : ' (water it)'}` }; }
      else best = { type: it.id === 'anvil' ? 'smith' : it.id === 'alchemy_table' ? 'alch' : it.id === 'canopy_bed' || it.id === 'crystal_bed' ? 'bed' : it.id, label: { bed: 'Sleep (rest, save & set respawn here)', crystal_bed: 'Sleep (rest, save & set respawn here)', canopy_bed: 'Sleep (rest, save & set respawn here)', chest: 'Open storage chest', anvil: 'Use the anvil & furnace', alchemy_table: 'Use the alchemy table' }[it.id] };
    }
  }
  return best;
}
function doInteract() {
  const it = G.interact; if (!it) return;
  if (it.type === 'npc') { it.n.rot = Math.atan2(P.x - it.n.x, P.z - it.n.z); UI.talk(it.n); }
  else if (it.type === 'house') { if (P.houses[it.city.id]) enterHouse(it.city.id); else UI.msg(`This house is for sale. Visit the Estate Office in ${it.city.name}.`, '#ffd34a'); }
  else if (it.type === 'forage') {
    const f = it.f, F = FORAGE[f.type];
    let n = F.n[0] + Math.floor(Math.random() * (F.n[1] - F.n[0] + 1)); if (F.night && isNight(G.time)) n++;
    const left = addItem(P, F.item, n); if (left === n) { UI.msg('Your bag is full!', '#ff9a9a'); return; }
    UI.float(f.x, f.y + 1.2, f.z, `+${n - left} ${ITEMS[F.item].name}`, '#9fe39f');
    if (F.extra) for (const [id, ch, a, b] of F.extra) if (Math.random() < ch) { const k = a ? a + Math.floor(Math.random() * ((b || a) - a + 1)) : 1; addItem(P, id, k); UI.float(f.x, f.y + 1.8, f.z, `+${k} ${ITEMS[id].name}`, '#9fe39f'); }
    forageState[f.id] = F.respawn; gainXP(2); P.attackT = 0.6; achEvent('gather');
    emit(f.x, f.y + 0.4, f.z, 12, [0.6, 1, 0.5], { speed: 2, up: 3 });
    for (const q of P.quests) if (q.type === 'gather' && q.target === F.item && countItem(P, q.target) >= q.n && !q.told) { q.told = true; UI.msg(`Quest ready: ${q.title} — return to any Guild.`, '#7fd4ff'); }
  }
  else if (it.type === 'leave') leaveScene();
  else if (it.type === 'bed') { if (G.scene === 'house') P.homeCity = G.sceneCity; restAtInn(true); }
  else if (it.type === 'chest') UI.storagePanel();
  else if (it.type === 'lootchest') openChest(it.s, it.ci);
  else if (it.type === 'ladder') startClimb(it.s, it.up);
  else if (it.type === 'dungeon') dungeonMenu(it.s);
  else if (it.type === 'dchest') dunChest(it.c);
  else if (it.type === 'dspring') dunSpring();
  else if (it.type === 'ddown') { if (NET.isGuest()) UI.msg('The host leads the way down — the party descends together when they take the stairs.', '#c8b8ff'); else { AUDIO.sfx('door', 0.8); enterFloor(G.dun.floor + 1); } }
  else if (it.type === 'dleave') leaveDungeon();
  else if (it.type === 'dlocked') UI.msg('A seal of dark runes bars the stairs. Defeat the guardian of this floor.', '#ff8a5a');
  else if (it.type === 'plot') UI.plotPanel(it.id, it.x, it.z);
  else if (it.type === 'smith') UI.smithPanel();
  else if (it.type === 'alch') UI.alchemyPanel();
}

// ---------------- labels (HP bars / names) ----------------
const labelPool = [];
function drawLabels() {
  let n = 0;
  const show = (x, y, z, html, cls) => {
    const s = R.worldToScreen(x, y, z); if (!s || s[0] < -50 || s[0] > innerWidth + 50 || s[1] < -50 || s[1] > innerHeight + 50) return;
    let el = labelPool[n]; if (!el) { el = h('div', 'label'); $('#labels').appendChild(el); labelPool.push(el); }
    if (el._h !== html) { el.innerHTML = html; el._h = html; } el.className = 'label ' + cls; el.style.display = 'block';
    el.style.transform = `translate(${s[0]}px,${s[1]}px) translate(-50%,-100%)`; n++;
  };
  if (G.started) {
    if (G.scene === 'world') {
      for (const e of G.ents) {
        if (e.dead || e.faint) continue; const d = dist2(e.x, e.z, P.x, P.z); if (d > 26 * 26) continue;
        const hurt = e.hp < e.maxHp || e === G.lastTarget || e.team === 'ally';
        if (!hurt && d > 12 * 12) continue;
        const col = e.team === 'ally' ? '#6aff8a' : e.team === 'neutral' ? '#d8c8a8' : e.lv > P.lv + 4 ? '#ff5050' : e.lv > P.lv + 1 ? '#ffb040' : '#ffffff';
        const hpw = Math.round(clamp(e.hp / e.maxHp, 0, 1) * 100);
        show(e.x, e.y + 1.4 + e.r * 1.6 + (MONSTERS[e.type].fly ? 1 : 0), e.z, `<span style="color:${col}">${e.element ? EL[e.element].icon : ''}Lv${e.lv} ${esc(e.name)}</span>${eliteBadge(e)}<div class="lbar ${e.team}${e.elite ? ' el' + e.elite : ''}"><div style="width:${hpw}%"></div></div>`, 'mon');
      }
      for (const k in NET.remote) { const q = NET.remote[k].proxy; if (!q || q.sc !== 'world' || q.dead) continue; const hpw = Math.round(clamp(q.hp / q.mhp, 0, 1) * 100); show(q.x, q.y + 2.6, q.z, `${xbN(q.name) ? xbB : ''}<span style="color:#8fd0ff">${typeof voiceIcon === 'function' ? voiceIcon(k) : ''}🌐 ${esc(q.name)} <small style="display:inline">Lv${q.lv}</small></span><div class="lbar ally"><div style="width:${hpw}%"></div></div>`, 'mon'); }
      for (const nn of G.npcs) { const d = dist2(nn.x, nn.z, P.x, P.z); if (d > 14 * 14) continue; if (nn.indoor) { show(nn.x, 3.2 + (nn.y || groundY(nn.x, nn.z)), nn.z, `${nn.mark || ''}${SHOP_TYPES[nn.role].sign} ${SHOP_TYPES[nn.role].name}`, 'npc'); continue; } show(nn.x, 2.6 + nn.y, nn.z, nn.role === 'villager' ? (nn.mark || '') + esc(nn.name) : `${nn.mark || ''}${SHOP_TYPES[nn.role].sign} ${esc(nn.name)}<small>${SHOP_TYPES[nn.role].name}</small>`, 'npc'); }
      for (const cd of G.cityData) { const d = dist2(cd.city.x, cd.city.z, P.x, P.z); if (d > (cd.city.R + 70) ** 2 || d < (cd.city.R + 4) ** 2) continue; show(cd.city.x, cd.y + 6, cd.city.z, `🏰 ${cd.city.name}`, 'city'); }
    }
    if (typeof inShop === 'function' && inShop()) { const S = SHOPIN; if (S.n && S.px !== undefined) show(S.px, 2.35, S.kz, `${S.n.mark || ''}${esc(S.n.name)}<small>${ROLE_JOB[S.type] ? ROLE_JOB[S.type][0] : SHOP_TYPES[S.type].name}</small>`, 'npc'); for (const f of S.folk) if (f.name && dist2(f.x, f.z, P.x, P.z) < 9) show(f.x, f.sit ? 1.9 : 2.3, f.z, esc(f.name), 'npc'); for (const k in NET.remote) { const q = NET.remote[k].proxy; if (q && q.sc === netScene() && !q.dead) show(q.x, q.y + 2.5, q.z, `<span style="color:#8fd0ff">${esc(q.name)}</span>`, 'npc'); } }
    if (G.interact && !UI.isOpen()) { const p = G.interact.type === 'npc' ? G.interact.n : G.interact.type === 'forage' ? G.interact.f : P; show(p.x, (p.y || 0) + (G.interact.type === 'npc' ? 3.3 : 2.4), p.z, `<b>${UI.padMode ? '✕' : 'E'}</b> ${esc(G.interact.label)}`, 'prompt'); }
  }
  for (let i = n; i < labelPool.length; i++) labelPool[i].style.display = 'none';
}

// ---------------- update ----------------
let autosaveT = 60;
function updateGame(dt) {
  const world = G.scene === 'world';
  if (world) { G.time += dt * 24 / (12 * 60); if (G.time >= 24) { G.time -= 24; G.day++; UI.msg(`Day ${G.day} begins.`, '#ffd34a'); } }
  const st = pStats();
  // ----- movement -----
  let mx = 0, mz = 0;
  if (keys['w'] || keys['arrowup']) mz += 1; if (keys['s'] || keys['arrowdown']) mz -= 1; if (keys['a'] || keys['arrowleft']) mx -= 1; if (keys['d'] || keys['arrowright']) mx += 1;
  if (pad.connected) { mx += pad.ax[0]; mz -= pad.ax[1]; }
  if (TOUCH.on && !UI.isOpen()) { mx += TOUCH.mx; mz += TOUCH.mz; }
  if (pHeld(6) && pad.connected && !isTPS()) { G.camYaw -= pad.ax[2] * dt * 2.5 * (SETTINGS.camSpeed || 1) * (SETTINGS.invertCam ? -1 : 1); }
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const B = camBasis();
  const vx = B.fx * mz + B.rx * mx, vz = B.fz * mz + B.rz * mx;
  if (G.contract) { if (ml > 0.2) { G.contract = null; UI.msg('Contract interrupted.', '#ff9a9a'); } }
  let spd = st.spd * (P.status?.freeze > 0 ? 0 : 1) * (P.status?.slow > 0 ? 0.6 : 1) * (G.place ? 0.8 : 1);
  // sprint: hold Shift (or click L3 to toggle), drains stamina
  if (P.sta === undefined) P.sta = 100;
  if (pad.connected && pHit(padBind('sprint'))) P.sprintToggle = !P.sprintToggle;
  if (ml < 0.2) P.sprintToggle = false;
  const wantSprint = (aHeld('sprint') || P.sprintToggle || TOUCH.sprintAuto) && ml > 0.3 && !P.dash && !G.place && G.scene === 'world';
  if (wantSprint && P.sta > (P.sprinting ? 0 : 12)) { P.sprinting = true; P.sta = Math.max(0, P.sta - dt * 16); P.staT = 1; spd *= 1.55; if (P.sta <= 0) { P.sprintToggle = false; UI.msg('Out of breath!', '#ffd34a'); } }
  else { P.sprinting = false; P.staT = (P.staT || 0) - dt; if (P.staT <= 0) P.sta = Math.min(100, P.sta + dt * 24); }
  P.model.sprint = P.sprinting;
  if (P.sprinting && world && Math.random() < dt * 14) emit(P.x - Math.sin(P.rot) * 0.3, P.y + 0.1, P.z - Math.cos(P.rot) * 0.3, 1, G.biome === 'snow' ? [0.95, 0.96, 1] : G.biome === 'desert' ? [0.85, 0.75, 0.55] : [0.6, 0.55, 0.45], { speed: 0.6, up: 0.6, grav: -0.2, life: 0.6, size: 0.25, soft: true, alpha: 0.4, grow: 1.2 });
  if (P.climb) climbTick(dt);
  else if (P.dash) {
    P.dash.t -= dt; let nx = P.x + P.dash.vx * dt, nz = P.z + P.dash.vz * dt;
    if (P.dash.sk.pow > 0) for (const t of targetsNear(P.x, P.z, 1.6, 'ally')) if (!P.dash.hit.has(t)) { P.dash.hit.add(t); applyHit(P, t, P.dash.atk * P.dash.sk.pow, { eff: P.dash.sk.eff, knock: P.dash.sk.eff?.knock, dir: P.rot }); skillHit(P.dash.sk.id); }
    emit(P.x, P.y + 0.5, P.z, 2, [0.9, 0.9, 1], { speed: 0.5, up: 0.5, life: 0.3 });
    if (P.deck) [P.x, P.z] = deckClamp(nx, nz); else if (world) { if (groundY(nx, nz) > -0.6) [P.x, P.z] = resolveCollision(nx, nz, 0.45); } else[P.x, P.z] = sceneCollide(nx, nz, 0.45);
    if (P.dash.t <= 0) P.dash = null;
  } else if (ml > 0.05) {
    let nx = P.x + vx * spd * dt, nz = P.z + vz * spd * dt;
    if (P.deck) [nx, nz] = deckClamp(nx, nz); else if (world) { if (groundY(nx, nz) < -0.7) { nx = P.x; nz = P.z; } [nx, nz] = resolveCollision(nx, nz, 0.45); } else[nx, nz] = sceneCollide(nx, nz, 0.45);
    P.x = nx; P.z = nz; P.walk = lerp(P.walk, Math.min(1, ml), dt * 10); P.phase += dt * spd * 1.6;
  } else P.walk = lerp(P.walk, 0, dt * 10);
  if (P.deck && (!world || dist2(P.x, P.z, P.deck.x, P.deck.z) > 9)) P.deck = null;
  if (!world) P.climb = null;
  P.y = P.climb ? P.climb.y : P.deck ? P.deck.deck.y : sceneGround(P.x, P.z);
  const inWater = world && P.y < -0.1; if (inWater) P.y = Math.max(P.y, -0.5);
  // ----- aim -----
  if (TOUCH.recent()) { mouse.x = innerWidth / 2; mouse.y = innerHeight * 0.45; }
  const usingMouse = performance.now() - lastMouseUse < 3000 && !UI.padMode && !TOUCH.recent();
  if (isTPS()) tpsAim(dt, ml, vx, vz);
  else if (usingMouse) { G.aim = R.screenToGround(mouse.x, mouse.y, P.y + (world ? 0 : 0)); if (!P.dash && !G.place) P.rot = Math.atan2(G.aim[0] - P.x, G.aim[2] - P.z); if (G.place && world === false) { } }
  else {
    const rs = Math.hypot(pad.ax[2], pad.ax[3]);
    if (rs > 0.3 && !pHeld(6)) { const ax = B.fx * -pad.ax[3] + B.rx * pad.ax[2], az = B.fz * -pad.ax[3] + B.rz * pad.ax[2]; P.rot = Math.atan2(ax, az); }
    else if (ml > 0.2 && !P.dash) P.rot = Math.atan2(vx, vz);
    // auto aim: nearest enemy in front cone
    if (world && rs <= 0.3) { let best = null, bs = 1e9; for (const e of G.ents) { if (e.dead || e.team === 'ally') continue; const d = Math.sqrt(dist2(e.x, e.z, P.x, P.z)); if (d > 14) continue; const a = Math.abs(angDiff(P.rot, Math.atan2(e.x - P.x, e.z - P.z))); if (a > 1.0 && d > 4) continue; const s = d + a * 6 + (e.team === 'neutral' ? 8 : 0); if (s < bs) { bs = s; best = e; } } if (best && (pHeld(7) || pad.btn.slice(0, 6).some(b => b))) P.rot = Math.atan2(best.x - P.x, best.z - P.z); G.aim = best && !G.place ? [best.x, best.y, best.z] : [P.x + Math.sin(P.rot) * 6, P.y, P.z + Math.cos(P.rot) * 6]; }
    else G.aim = [P.x + Math.sin(P.rot) * (G.place ? 3 : 6), P.y, P.z + Math.cos(P.rot) * (G.place ? 3 : 6)];
  }
  // ----- timers -----
  P.atkCd -= dt; P.attackT = Math.max(0, P.attackT - dt * 3.5); P.invuln = Math.max(0, P.invuln - dt); P.combatT -= dt;
  for (const k in P.cds) P.cds[k] -= dt;
  P.status = P.status || {}; tickStatus(P, dt);
  P.mp = Math.min(st.maxMp, P.mp + st.mpRegen * dt * (P.combatT > 0 ? 0.6 : 1.5));
  if (P.combatT <= 0) P.hp = Math.min(st.maxHp, P.hp + st.hpRegen * dt * 3);
  for (const k in forageState) { forageState[k] -= dt; if (forageState[k] <= 0) delete forageState[k]; }
  // ----- contract -----
  if (G.contract) {
    const c = G.contract; c.t -= dt;
    if (c.e.dead || dist2(c.e.x, c.e.z, P.x, P.z) > 10 * 10) { G.contract = null; }
    else { c.e.status.stun = Math.max(c.e.status.stun || 0, 0.2); emit(c.e.x, c.e.y + 0.3, c.e.z, 2, [1, 0.85, 0.4], { spread: 2, speed: 0.5, up: 2, life: 0.6, grav: -1 }); if (c.t <= 0) finishContract(); }
  }
  // ----- world sim -----
  if (world) {
    { // stream chunks within a per-frame time budget (more when lots are missing, e.g. after a teleport)
      const t0 = performance.now(), rad = chunkRadius(); let left = updateChunks(P.x, P.z, rad, 1);
      while (left > 1 && performance.now() - t0 < (left > 6 ? 14 : 7)) left = updateChunks(P.x, P.z, rad, 1);
      // the far landscape builds in the background so it's ready the moment you look up
      const t1 = performance.now(); if (!FAR.done) { updateFar(1); while (!FAR.done && performance.now() - t1 < 3) updateFar(1); }
    }
    achTick(dt);
    G.biome = G.dun ? 'dungeon' : biomeAt(P.x, P.z);
    dungeonTick(dt);
    updateSpawns(dt);
    G._siteT = (G._siteT || 0) - dt; if (G._siteT <= 0) { G._siteT = 0.5; updateWorldSites(0.5); }
    for (let i = G.telegraphs.length - 1; i >= 0; i--) { G.telegraphs[i].t -= dt; if (G.telegraphs[i].t <= 0) G.telegraphs.splice(i, 1); }
    const pls = playersInWorld();
    for (const e of G.ents) if (!e.pet && !e.dead && !e.mirror && pls.some(p => dist2(e.x, e.z, p.x, p.z) < 80 * 80)) { updateMonster(e, dt); e.y = groundY(e.x, e.z); }
    // loot
    for (let i = G.loots.length - 1; i >= 0; i--) { const l = G.loots[i]; l.t += dt; if (l.t > l.life) { G.loots.splice(i, 1); continue; } if (dist2(l.x, l.z, P.x, P.z) < 1.8 * 1.8 && pickupLoot(l)) G.loots.splice(i, 1); }
    // npcs
    for (const n of G.npcs) {
      if (n.indoor || dist2(n.x, n.z, P.x, P.z) > 90 * 90) continue;
      if (n.role === 'villager' && !UI.isOpen()) { n.wanderT -= dt; if (n.wanderT <= 0) { n.wanderT = 3 + Math.random() * 5; const p = cityStreetNear(n.city, n.x, n.z); n.wx = p[0]; n.wz = p[1]; if (Math.random() < 0.35) { n.wx = n.x; n.wz = n.z; } }
        const dx = n.wx - n.x, dz = n.wz - n.z, d = Math.hypot(dx, dz);
        if (d > 0.2 && dist2(n.x, n.z, P.x, P.z) > 2.5) { n.x += dx / d * 1.6 * dt; n.z += dz / d * 1.6 * dt;[n.x, n.z] = resolveCollision(n.x, n.z, 0.4); n.rot += angDiff(n.rot, Math.atan2(dx, dz)) * dt * 6; n.walk = lerp(n.walk, 1, dt * 6); n.phase += dt * 4; } else n.walk = lerp(n.walk, 0, dt * 6);
      }
      n.y = groundY(n.x, n.z);
    }
  }
  // soft separation so packs don't stack inside each other
  const near = G.ents.filter(e => !e.dead && !e.faint && dist2(e.x, e.z, P.x, P.z) < 40 * 40);
  for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
    const a = near[i], b = near[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = (a.r + b.r) * 0.9;
    if (d < m && d > 0.001) { const push = (m - d) * 0.5, ux = dx / d * push, uz = dz / d * push; a.x -= ux; a.z -= uz; b.x += ux; b.z += uz; }
  }
  let pi = 0; for (const e of G.ents) if (e.pet) { updatePet(e, dt, pi++); e.y = sceneGround(e.x, e.z); }
  G.ents = G.ents.filter(e => !e.dead);
  for (let i = G.pending.length - 1; i >= 0; i--) { const p = G.pending[i]; p.t -= dt; if (p.t <= 0) { G.pending.splice(i, 1); p.fn(); } }
  updateProjs(dt);
  if (G.lastTarget && G.lastTarget.dead) G.lastTarget = null;
  G.interact = UI.isOpen() ? null : findInteract();
  P.playtime = (P.playtime || 0) + dt;
  autosaveT -= dt; if (autosaveT <= 0) { autosaveT = 90; saveGame(); }
}

// ---------------- render ----------------
const fxAcc = {};
function rate(key, perSec, dt) { fxAcc[key] = (fxAcc[key] || 0) + perSec * dt; const n = Math.floor(fxAcc[key]); fxAcc[key] -= n; return n; }
// ambient particles: leaves, fireflies, snow, dust, mist, smoke, fountain spray
function ambientFX(dt, target) {
  if (dt <= 0) return;
  const tx = target[0], tz = target[2], ty = target[1];
  const night = G.scene === 'world' ? R.env.night : 0, b = G.biome;
  const rnd = (r) => (Math.random() - 0.5) * r;
  if (G.scene === 'world') {
    // campfires and braziers at camps and lairs
    for (const s of STRUCTS) if (s.built && s.fires.length && dist2(s.x, s.z, tx, tz) < 70 * 70) for (const f of s.fires) {
      if (Math.random() < dt * 14) emit(f[0] + rnd(0.5), f[1] + 0.3, f[2] + rnd(0.5), 1, [1, 0.55 + Math.random() * 0.3, 0.2], { speed: 0.4, up: 2.4, grav: -1.2, life: 0.6, size: 0.22, boost: 3, grow: -0.6 });
      if (Math.random() < dt * 3) emit(f[0], f[1] + 1.2, f[2], 1, [0.35, 0.33, 0.32], { speed: 0.3, up: 1.4, grav: -0.3, life: 3, size: 0.5, soft: true, alpha: 0.35, grow: 1.4 });
    }
    const wind = R.env.wind;
    if (b === 'forest' && night < 0.5) for (let i = rate('leaf', 7, dt); i--;) { const x = tx + rnd(50), z = tz + rnd(40); emit(x, groundY(x, z) + 5 + Math.random() * 4, z, 1, [[0.55, 0.7, 0.2], [0.85, 0.6, 0.15], [0.7, 0.35, 0.12], [0.45, 0.62, 0.2]][(Math.random() * 4) | 0], { soft: true, speed: 0.3, up: 0, vy: -0.6, vx: wind * 1.5, grav: 0.2, drag: 0.6, life: 7, size: 0.14, spin: 6, flutter: 2.5, fadeIn: 0.15 }); }
    if (night > 0.3 && b !== 'snow' && b !== 'desert') for (let i = rate('fly', b === 'swamp' ? 14 : 8, dt); i--;) { const x = tx + rnd(44), z = tz + rnd(36); emit(x, groundY(x, z) + 0.4 + Math.random() * 2.2, z, 1, [0.75, 1, 0.35], { speed: 0.4, up: 0.15, grav: 0, drag: 0.2, life: 5, size: 0.09, flutter: 1.6, boost: 4, fadeIn: 0.3 }); }
    if (b === 'snow' || (b === 'mountain' && P && P.y > 16)) for (let i = rate('snow', 55, dt); i--;) { const x = tx + rnd(60), z = tz + rnd(50); emit(x, ty + 10 + Math.random() * 6, z, 1, [0.95, 0.97, 1], { soft: true, speed: 0.2, up: 0, vy: -1.6, vx: wind * 2.2, grav: 0, drag: 0, life: 7, size: 0.09, flutter: 1.2, alpha: 0.9, fadeIn: 0.1 }); }
    if (b === 'desert') for (let i = rate('dust', 6, dt); i--;) { const x = tx + rnd(50) - 10, z = tz + rnd(40); emit(x, groundY(x, z) + 0.3 + Math.random() * 1.2, z, 1, [0.85, 0.72, 0.5], { soft: true, speed: 0.2, up: 0.1, vx: 3 + Math.random() * 2, grav: 0, drag: 0.1, life: 4, size: 0.9, grow: 1.5, alpha: 0.18, fadeIn: 0.3 }); }
    if (b === 'swamp') for (let i = rate('mist', 5, dt); i--;) { const x = tx + rnd(50), z = tz + rnd(40); emit(x, groundY(x, z) + 0.4, z, 1, [0.6, 0.68, 0.55], { soft: true, speed: 0.15, up: 0.05, grav: 0, drag: 0, life: 6, size: 2.2, grow: 1.2, alpha: 0.16, fadeIn: 0.4 }); }
    if ((b === 'plains' || b === 'forest') && night < 0.3) for (let i = rate('bfly', b === 'plains' ? 1.6 : 0.6, dt); i--;) { const x = tx + rnd(36), z = tz + rnd(30); emit(x, groundY(x, z) + 0.6 + Math.random(), z, 1, [[1, 0.85, 0.3], [0.5, 0.7, 1], [1, 0.55, 0.75], [1, 1, 1]][(Math.random() * 4) | 0], { soft: true, speed: 0.8, up: 0.3, grav: 0, drag: 0, life: 6, size: 0.12, spin: 30, flutter: 4, fadeIn: 0.2 }); }
    if (night < 0.5) for (let i = rate('mote', 4, dt); i--;) { const x = tx + rnd(30), z = tz + rnd(24); emit(x, groundY(x, z) + 1 + Math.random() * 3, z, 1, [1, 0.95, 0.8], { speed: 0.1, up: 0.05, grav: 0, drag: 0, life: 4, size: 0.04, flutter: 0.4, alpha: 0.5, fadeIn: 0.4 }); }
    for (const cd of G.cityData) {
      if (dist2(cd.city.x, cd.city.z, tx, tz) > (cd.city.R + 50) ** 2) continue;
      for (let ci = 0; ci < cd.chimneys.length; ci++) if (dist2(cd.chimneys[ci][0], cd.chimneys[ci][2], tx, tz) < 45 * 45) for (let i = rate('ch' + cd.city.id + ci, 2.2, dt); i--;) { const ch = cd.chimneys[ci]; emit(ch[0], ch[1], ch[2], 1, [0.55, 0.53, 0.52], { soft: true, speed: 0.15, up: 0.9, vx: wind * 0.8, grav: -0.15, drag: 0.1, life: 4.5, size: 0.35, grow: 4, alpha: 0.35 }); }
      const f = cd.fountain; if (f.spray !== false) for (let i = rate('fn' + cd.city.id, 30, dt); i--;) emit(f.x + rnd(0.2), f.y + 2.85, f.z + rnd(0.2), 1, [0.75, 0.88, 1], { soft: true, speed: 1.6, up: 1.4, grav: 6, drag: 0.2, life: 0.9, size: 0.08, alpha: 0.8 });
    }
  }
}
function drawStatics(target, night) {
  const world = G.scene === 'world', shadow = R.pass === 'shadow', tps = isTPS(), rad = shadow ? R._shadowHalf * 1.45 + 20 : tps ? 190 : 130;
  R.detail = 1;
  if (world && G.dun && DUNM) { // inside a dungeon: just the floor, its hoard and any loot
    R.drawMesh(DUNM.mesh, M4.ident()); if (DUNM.mesh2) for (const t of DUNM.mesh2.tiles) if (dist2(t.cx, t.cz, target[0], target[2]) < ((shadow ? 22 : 40) + t.r) ** 2) R.drawMesh(t.mesh, M4.ident()); if (DUNM.hoardMesh) R.drawMesh(DUNM.hoardMesh, M4.ident());
    for (const l of G.loots) R.drawMesh(lootMesh, M4.trs(l.x, l.y + 0.1 + Math.sin(R.time * 3 + l.x) * 0.08, l.z, 0, R.time, 0, 1, 1, 1), null, l.items.some(([it]) => typeof it === 'object') ? [0.4, 0.3, 0.05] : null);
    R.detail = 0.3; return;
  }
  if (world) {
    for (const c of chunks.values()) { const cx = c.ox + CHUNK / 2, cz = c.oz + CHUNK / 2; if (dist2(cx, cz, target[0], target[2]) > rad * rad) continue; R.drawMesh(c.mesh, M4.ident()); }
    R.detail = 0.5;
    for (const cd of G.cityData) {
      if (dist2(cd.city.x, cd.city.z, target[0], target[2]) > ((tps && !shadow ? 330 : rad + 40) + cd.city.R) ** 2) continue;
      const lim = shadow ? rad + 6 : tps ? 300 : rad + 20;
      for (const t of cd.tiles) if (dist2(t.cx, t.cz, target[0], target[2]) < (lim + t.r) ** 2) R.drawMesh(t.mesh, M4.ident());
    }
    drawStructs(target, tps && !shadow ? 260 : rad);
    R.detail = 0.6; for (const s of STRUCTS) if (s.type === 'fields' && s.built && dist2(s.x, s.z, target[0], target[2]) < (rad + 20) ** 2) for (const p of s.plots) drawPlot(p.id, p.x, s.y, p.z);
    if (tps && !shadow) {
      // hide the far layer only where detailed chunks are actually loaded (no holes while streaming)
      const pcx = Math.floor(P.x / CHUNK), pcz = Math.floor(P.z / CHUNK), cc = [(pcx + 0.5) * CHUNK, (pcz + 0.5) * CHUNK];
      let cullR = 4.1 * CHUNK;
      for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) {
        if (chunks.has(chunkKey(pcx + dx, pcz + dz))) continue;
        const nx = Math.max(Math.abs(dx) - 0.5, 0) * CHUNK, nz = Math.max(Math.abs(dz) - 0.5, 0) * CHUNK; // nearest edge of the missing chunk
        cullR = Math.min(cullR, Math.hypot(nx, nz) - 0.5);
      }
      drawFar(target, cc, Math.max(0, cullR));
    }
    if (!shadow && G.started && P) drawChunkHoles(chunkRadius());
    R.detail = 0.3;
    const pcx = Math.floor(target[0] / CHUNK), pcz = Math.floor(target[2] / CHUNK);
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const c = chunks.get(chunkKey(pcx + dx, pcz + dz)); if (!c) continue;
      for (const f of c.forage) { if (forageState[f.id] > 0) continue; const F = FORAGE[f.type]; const glow = F.glow && (night || f.type === 'glowcap') ? F.glow.map(v => v * (0.6 + Math.sin(R.time * 3 + f.x) * 0.25)) : null; R.drawMesh(forageMeshes[f.type], M4.trs(f.x, f.y, f.z, 0, f.x, 0, 1, 1, 1), null, glow);
        if (!shadow && glow && Math.random() < 0.05) emit(f.x, f.y + 0.6, f.z, 1, F.glow, { speed: 0.3, up: 0.8, grav: -0.5, life: 1.2, size: 0.1, boost: 3 }); }
    }
    for (const l of G.loots) R.drawMesh(lootMesh, M4.trs(l.x, l.y + 0.1 + Math.sin(R.time * 3 + l.x) * 0.08, l.z, 0, R.time, 0, 1, 1, 1), null, l.items.some(([it]) => typeof it === 'object') ? [0.4, 0.3, 0.05] : null);
  } else drawScene();
  R.detail = 0.3;
}
function drawActors(list) {
  const shadow = R.pass === 'shadow';
  R.rim = shadow ? 0 : 0.35;
  const near = !shadow && isTPS();
  for (const d of list) {
    if (near && d.node !== P.model) { const p = d.node.pos, dx = p[0] - R.cam[0], dy = p[1] + 1 - R.cam[1], dz = p[2] - R.cam[2]; if (dx * dx + dy * dy + dz * dz < 2.2) continue; } // don't fill the screen with a body the camera is inside
    R.drawNode(d.node, null, d.tint, d.emis);
  }
  for (const p of G.projs) if (p.arrow) R.drawMesh(arrowMesh, M4.trs(p.x, p.y, p.z, 0, p.ang, 0, 1.2, 1.2, 1.2));
  R.rim = 0;
}
function render(dt) {
  const world = G.scene === 'world';
  // camera
  let target, dist, height;
  if (G.started) { target = [P.x, P.y + 1, P.z]; dist = (world ? 15 : 11) * G.camZoom; height = (world ? 16 : 13) * G.camZoom; }
  else { target = [0, groundY(0, 0) + 1, 0]; dist = 9; height = 6; G.camYaw = R.time * 0.05; }
  let eye = [target[0] + Math.sin(G.camYaw) * dist, target[1] + height, target[2] + Math.cos(G.camYaw) * dist];
  if (UI.shakeT > 0) { UI.shakeT -= dt; eye = eye.map(v => v + (Math.random() - 0.5) * UI.shakeT); }
  if (!G.started && UI.panel === 'create') { // frame the character beside (or above) the panel, sharp
    const gy = groundY(0, 0), asp = innerWidth / innerHeight, small = innerWidth <= 700 || innerHeight <= 520;
    if (asp < 0.85) { eye = [1.0, gy + 1.8, 5.6]; target = [0.0, gy + 0.2, 0]; }            // portrait: character in the top half
    else if (small) { eye = [1.25, gy + 1.45, 3.3]; target = [0.78, gy + 0.98, 0]; }         // phone landscape: left 45%
    else { eye = [1.5, gy + 1.6, 3.4]; target = [0.62, gy + 1.0, 0]; }                       // desktop: left of the panel
  }
  const vista = !G.started && UI.panel !== 'create' && typeof titleCamera === 'function' ? titleCamera(dt) : null; if (vista) { eye = vista.eye; target = vista.target; } // title screen: slow flight over the landscape
  const tps = isTPS();
  if (tps) { const c = tpsCamera(dt); eye = c.eye; target = c.target; if (UI.shakeT > 0) eye = eye.map(v => v + (Math.random() - 0.5) * UI.shakeT * 0.5); }
  if (window.DBGCAM) { const d = window.DBGCAM; eye = [P.x + d[0], P.y + d[1], P.z + d[2]]; target = [P.x + (d[4] || 0), P.y + d[3], P.z + (d[5] || 0)]; }
  R.far = (tps && world) || vista ? 1700 : 260; R.tilt = tps || vista ? 0 : 1;
  R.setCamera(eye, target, tps ? 0.95 : 0.75);
  // environment
  if (world) applySky(G.started ? G.time : vista ? vista.time : 9, G.started || !vista ? G.biome : vista.biome);
  else if (G.scene === 'house') Object.assign(R.env, { fog: [0.12, 0.09, 0.07], sunCol: [0.55, 0.48, 0.38], sky: [0.5, 0.44, 0.4], ground: [0.32, 0.26, 0.2], sunDir: [0.3, 0.9, 0.35], fogNear: 60, fogFar: 120, shadowStr: 0.8, clouds: 0, exposure: 0.8, grade: [1.06, 1.0, 0.92], night: 1, wind: 0, sat: 1.05 });
  else Object.assign(R.env, { fog: [0.08, 0.05, 0.16], sunCol: [0.7, 0.62, 0.95], sky: [0.42, 0.38, 0.62], ground: [0.2, 0.15, 0.3], sunDir: [0.4, 0.85, 0.3], fogNear: 60, fogFar: 160, shadowStr: 0.9, clouds: 0, exposure: 0.85, grade: [1.0, 0.95, 1.1], night: 1, wind: 0.3, sat: 1.1 });
  if (world && G.dun) Object.assign(R.env, { fog: [0.025, 0.02, 0.03], sunCol: [0.22, 0.2, 0.26], sky: [0.16, 0.15, 0.2], ground: [0.1, 0.08, 0.07], sunDir: [0.25, 0.9, 0.3], fogNear: 10, fogFar: 62, shadowStr: 0.6, clouds: 0, exposure: 0.95, grade: [1.04, 0.98, 0.94], night: 1, wind: 0, sat: 1.05, mist: 0 });
  if (world && G.dun && DUNM && DUNM.style && DUNM.style.env) Object.assign(R.env, DUNM.style.env);
  if (G.scene === 'house' && typeof houseEnv === 'function') Object.assign(R.env, houseEnv());
  if (G.scene === 'realm' && typeof realmSkyEnv === 'function') { const se = realmSkyEnv(); if (se) Object.assign(R.env, se); }
  if (world && typeof envAirEnv === 'function') { const ea = envAirEnv(); if (ea) { const k = ea.k; for (const key of ['fog', 'grade']) if (R.env[key]) R.env[key] = R.env[key].map((v, i) => v + (ea[key][i] - v) * k); if (R.env.exposure != null) R.env.exposure = lerp(R.env.exposure, ea.exposure, k); for (const key of ['sunCol', 'sky', 'ground']) if (R.env[key]) R.env[key] = R.env[key].map(v => v * (1 - ea.dim * k)); } }
  const night = world && (isNight(G.time) || !!G.dun);
  R.env.mistH = target[1] - 1.3; if (!world) R.env.mist = 0;
  R.focus = Math.hypot(eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]) * 0.98; R.focusR = (G.started ? 4.5 : 1.2) * Math.max(1, G.camZoom);
  R.dofStr = !G.started ? 0.9 : world ? 0.7 : 0.4; R.aoRadius = G.started ? 0.9 : 0.5;
  if (tps) { const ad = G.aim ? Math.hypot(G.aim[0] - eye[0], G.aim[1] - eye[1], G.aim[2] - eye[2]) : 20; R.focus = clamp(ad, TPS.cur + 1, 60); R.focusR = Math.max(90, R.focus * 1.6); R.dofStr = world ? 0.22 : 0.12; /* only the far horizon softens */ R.aoRadius = 0.7; }
  if (!G.started && UI.panel === 'create') { const pd = Math.hypot(eye[0], eye[2]); R.focus = pd; R.focusR = 2.2; R.dofStr = 0.5; R.tilt = 0; } // character pin-sharp, scenery softly behind
  if (vista) { const E = R.env; E.fogNear = 90; E.fogFar = 620; E.sat = 1.28; E.exposure = (E.exposure ?? 1) * 1.06; E.grade = [1.08, 1.0, 0.94]; E.mist = 0; }
  if (vista) { R.focus = 40; R.focusR = 90; R.dofStr = 0.2; }
  R.hurt = Math.max(0, R.hurt - dt * 2.5);
  if (G.started) { const st = pStats(); if (P.hp / st.maxHp < 0.25) R.hurt = Math.max(R.hurt, 0.25 + Math.sin(R.time * 5) * 0.1); }
  // lights
  R.lights = [];
  if (world) for (const cd of G.cityData) if (dist2(cd.city.x, cd.city.z, target[0], target[2]) < (cd.city.R + 60) ** 2) for (const l of cd.lamps) { l.i = R.env.night * (1.25 + Math.sin(R.time * 9 + l.x) * 0.06 + Math.sin(R.time * 23 + l.z) * 0.04); if (l.i > 0.02) R.lights.push(l); }
  if (world) for (const s of STRUCTS) if (s.built && s.lights.length && dist2(s.x, s.z, target[0], target[2]) < 110 * 110) for (const l of s.lights) R.lights.push(Object.assign({}, l, { i: l.i * (0.55 + R.env.night * 0.8) * (1 + Math.sin(R.time * 11 + l.x) * 0.08 + Math.sin(R.time * 17 + l.z) * 0.05) }));
  if (G.flash && G.flash.t > 0) { R.lights.unshift({ x: G.flash.x, y: G.flash.y, z: G.flash.z, r: G.flash.r, c: G.flash.c, i: G.flash.t * 6 }); G.flash.t -= dt; }
  if (world && G.dun && DUNM) for (const l of DUNM.torches) if (dist2(l.x, l.z, target[0], target[2]) < 60 * 60) R.lights.push(Object.assign({}, l, { i: l.i * (1 + Math.sin(R.time * 11 + l.x) * 0.09 + Math.sin(R.time * 17 + l.z) * 0.06) }));
  if (G.started && (night || G.scene !== 'world')) R.lights.push({ x: P.x, y: P.y + 2.5, z: P.z, r: night ? 12 : 7, c: [1, 0.82, 0.55], i: night ? 0.75 : 0.2 });
  if (!world) for (const l of sceneLights) R.lights.push(Object.assign({}, l, { i: (l.i ?? 1) * (1 + Math.sin(R.time * 11 + l.x) * 0.05) }));
  if (typeof FLASHES !== 'undefined') for (let i = FLASHES.length - 1; i >= 0; i--) { const f = FLASHES[i]; f.t -= dt || 0.016; if (f.t <= 0) { FLASHES.splice(i, 1); continue; } R.lights.unshift({ x: f.x, y: f.y, z: f.z, r: f.r, c: f.c, i: f.i * (f.t / f.max) }); }
  for (const p of G.projs) if (p.element !== 'none' && R.lights.length < 16) R.lights.push({ x: p.x, y: p.y, z: p.z, r: 6, c: p.col, i: 1.2 });
  // ---- prepare actors (animate once) ----
  const list = [];
  if (world) { let built = 0; for (const n of G.npcs) { if (n.indoor) continue;
    const d2 = dist2(n.x, n.z, target[0], target[2]);
    if (d2 > 110 * 110) { if (n.model) { freeNode(n.model); n.model = null; } continue; }   // free townsfolk far away (saves lots of memory)
    if (d2 > 70 * 70) continue;
    if (!n.model) { if (built >= 2 && d2 > 30 * 30) continue; n.model = buildHumanoid({ ...n.look, town: null }); built++; }
    if (typeof npcDetail === 'function') npcDetail(n, P ? dist2(n.x, n.z, P.x, P.z) : 900);
    animHumanoid(n.model, n.walk, n.phase, 0); n.model.pos = [n.x, n.y, n.z]; n.model.rot[1] = n.rot; list.push({ node: n.model }); decals.flat(n.x, n.y + 0.05, n.z, 0.45, [0, 0, 0, 0.22]); } }
  for (const e of G.ents) {
    if (e.dead || e.faint) continue;
    if (!world && !e.pet) continue;
    if (dist2(e.x, e.z, target[0], target[2]) > 80 * 80) continue;
    if (!G.paused) e.phase += dt * e.spd * 1.6 * (0.3 + e.walk);
    animEnemy(e);
    const fly = MONSTERS[e.type].fly ? (MONSTERS[e.type].flyH || 0.3) : 0;
    e.model.pos = [e.x, e.y + fly, e.z]; e.model.rot[1] = e.rot;
    if (e.frosty === undefined) e.frosty = !e.pet && e.team === 'enemy' && (G.dun ? !!(DUNM && DUNM.style && DUNM.style.key === 'frost') : biomeAt(e.x, e.z) === 'snow');
    const tint = e.flash > 0 ? [1, 1, 1, 0.7] : e.status.stun > 0 ? [1, 1, 0.4, 0.25] : e.status.slow > 0 ? [0.5, 0.8, 1, 0.3] : e.frosty ? [0.72, 0.88, 1, 0.3] : MONSTERS[e.type].tint || null;
    const emis = MONSTERS[e.type].emis ? MONSTERS[e.type].emis.map(v => v * (0.8 + Math.sin(R.time * 3 + e.x) * 0.2)) : e.element && (e.evolved || e.type === 'wisp') ? EL[e.element].col.map(v => v * (e.type === 'wisp' ? 0.4 : 0.04 + 0.04 * evoStage(e.evolved))) : null;
    list.push({ node: e.model, tint, emis: emis || (e.frosty ? [0.02, 0.05, 0.09] : null) });
    if (e.frosty && !G.paused && R.pass === 'main' && Math.random() < 0.06) emit(e.x + (Math.random() - 0.5) * e.r * 2, e.y + Math.random() * e.r * 2, e.z + (Math.random() - 0.5) * e.r * 2, 1, [0.85, 0.95, 1], { speed: 0.2, up: -0.3, life: 1.2, size: 0.06, boost: 1.5 });
    decals.flat(e.x, e.y + 0.05, e.z, e.r * 1.3, [0, 0, 0, 0.22]);
    if (!G.paused && e.elite && Math.random() < 0.35 * e.elite) { const c = ELITE_RANKS[e.elite].col, a = Math.random() * 6.28; emit(e.x + Math.cos(a) * e.r * 1.2, e.y + 0.1, e.z + Math.sin(a) * e.r * 1.2, 1, e.raged ? [1, 0.15, 0.1] : c, { speed: 0.3, up: 1.6, grav: 0, life: 1.0, size: 0.16 }); }
    if (!G.paused && e.element && Math.random() < (e.evolved ? 0.3 : 0.08)) emit(e.x, e.y + 0.5 + Math.random() * e.r * 2, e.z, 1, EL[e.element].col, { spread: e.r * 2, speed: 0.3, up: 1, grav: -0.5, life: 0.9, size: 0.1, boost: 2.5 });
    if (e.type === 'wisp' && Math.random() < 0.5) emit(e.x, e.y + 1.6, e.z, 1, EL[e.element].col, { spread: 0.3, speed: 0.2, up: -0.6, grav: -0.3, life: 0.8, size: 0.16, boost: 2 });
    if (e.pet) rings.flat(e.x, e.y + 0.06, e.z, e.r * 1.6, [0.4, 1, 0.5, 0.5]);
    if (e.boss) { rings.flat(e.x, e.y + 0.07, e.z, e.r * 1.5 + Math.sin(R.time * 3) * 0.15, [1, 0.25, 0.2, 0.55]); if (!G.paused && Math.random() < 0.5) emit(e.x, e.y + 0.3, e.z, 1, e.element ? EL[e.element].col : [0.9, 0.3, 0.2], { spread: e.r * 2.5, speed: 0.4, up: 1.6, grav: -0.4, life: 1.1, size: 0.16, boost: 2 }); }
    if (e.status.stun > 0) for (let k = 0; k < 3; k++) { const a = R.time * 4 + k * 2.1; sprites.sprite(e.x + Math.cos(a) * 0.5, e.y + 1.4 + e.r * 1.5, e.z + Math.sin(a) * 0.5, 0.12, [1, 1, 0.4, 1]); }
  }
  NET.drawList(list, (x, y, z, s) => decals.flat(x, y + 0.05, z, s, [0, 0, 0, 0.22]));
  if (G.started) {
    animHumanoid(P.model, P.walk, P.phase, P.attackT);
    P.model.pos = [P.x, P.y, P.z]; P.model.rot[1] = P.rot;
    list.push({ node: P.model, tint: P.hid ? [0.1, 0.12, 0.2, 0.6] : P.invuln > 0 && P.dash ? [0.8, 0.9, 1, 0.4] : P.status?.freeze > 0 ? [0.55, 0.85, 1, 0.55] : P.status?.burn > 0 ? [1, 0.4, 0.2, 0.25] : P.status?.poison > 0 ? [0.5, 1, 0.3, 0.2] : null });
    decals.flat(P.x, P.y + 0.05, P.z, 0.55, [0, 0, 0, 0.25]);
    if (world && !tps) { const a = P.rot; rings.flat(P.x + Math.sin(a) * 1.2, P.y + 0.07, P.z + Math.cos(a) * 1.2, 0.25, [1, 1, 1, 0.5]); }
    if (tps && TPS.lock) rings.flat(TPS.lock.x, TPS.lock.y + 0.08, TPS.lock.z, TPS.lock.r * 1.8 + 0.4, [1, 0.35, 0.3, 0.8]);
    if (world && !UI.padMode && !tps) rings.flat(G.aim[0], groundY(G.aim[0], G.aim[2]) + 0.08, G.aim[2], 0.6, [1, 1, 1, 0.35]);
    if (G.contract) { const c = G.contract.e; rings.flat(c.x, c.y + 0.1, c.z, 2 + Math.sin(R.time * 8) * 0.2, [1, 0.85, 0.3, 0.9]); }
  } else if (G.preview) {
    animHumanoid(G.preview, 0, 0, 0); G.preview.pos = [0, groundY(0, 0), 0]; G.preview.rot[1] = 0.35 + (G.previewYaw || 0) + (G.previewDrag ? 0 : Math.sin(R.time * 0.5) * 0.25); list.push({ node: G.preview });
  }
  // ---- shadow pass ----
  if (GFX.shadows) {
    const half = tps ? (world ? 46 : 22) : (world ? 30 : 22) * Math.max(1, G.camZoom); R._shadowHalf = half;
    const sc = tps ? [P.x - Math.sin(G.camYaw) * 26, P.y, P.z - Math.cos(G.camYaw) * 26] : [target[0] - Math.sin(G.camYaw) * 4, target[1], target[2] - Math.cos(G.camYaw) * 4];
    R.beginShadow(sc, half);
    drawStatics(target, night); drawActors(list);
    R.endShadow();
  }
  // ---- main pass ----
  R.begin();
  if (world && !G.dun) drawSky();
  drawStatics(target, night);
  // x-ray silhouette for player & beasts hidden behind trees / buildings
  if (G.started) {
    gl.depthFunc(gl.GREATER); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const xr = (m, c) => { const walk = (n, pm) => { if (!n.visible) return; M4.trs(n.pos[0], n.pos[1], n.pos[2], n.rot[0], n.rot[1], n.rot[2], n.scl[0], n.scl[1], n.scl[2], _tmpM); const mm = pm ? M4.mul(pm, _tmpM) : new Float32Array(_tmpM); if (n.mesh) R.drawMesh(n.mesh, mm, c, c.slice(0, 3).map(v => v * 0.4), 0.4); for (const ch of n.children) walk(ch, mm); }; walk(m, null); };
    xr(P.model, [0.45, 0.8, 1, 1]);
    for (const e of G.ents) if (e.pet && !e.faint) xr(e.model, [0.5, 1, 0.6, 1]);
    gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  drawActors(list);
  if (world) for (const tg of G.telegraphs) { const k = 1 - tg.t / tg.max; rings.flat(tg.x, groundY(tg.x, tg.z) + 0.1, tg.z, tg.r, [1, 0.3, 0.15, 0.35 + k * 0.5]); rings.flat(tg.x, groundY(tg.x, tg.z) + 0.12, tg.z, tg.r * k, [1, 0.55, 0.2, 0.7]); }
  if (G.started && G.lastTarget && !G.lastTarget.dead && world) { const t = G.lastTarget; R.drawMesh(markerMesh, M4.trs(t.x, t.y + t.r * 2 + 2.1 + Math.sin(R.time * 4) * 0.1 + (MONSTERS[t.type].fly ? 1 : 0), t.z, 0, R.time * 2, 0, 1, 1, 1), null, [0.8, 0.6, 0.1]); }
  // grass
  if (world) {
    const gd = (GFX.grassDist || 46) * (isTPS() ? 1.35 : 1) + 18, gl2 = []; for (const c of chunks.values()) if (c.grass && dist2(c.ox + CHUNK / 2, c.oz + CHUNK / 2, target[0], target[2]) < gd * gd) gl2.push(c.grass);
    R.drawGrass(gl2, G.started ? [P.x, P.y, P.z] : [0, -99, 0], target, (GFX.grassDist || 46) * (isTPS() ? 1.6 : 1));
  }
  R.resolveDepth();
  if (G.place) drawGhost();
  // water
  if (world && !G.dun) {
    const wc = G.started ? [P.x, P.z] : [target[0], target[2]], wx = Math.floor(wc[0] / 4) * 4, wz = Math.floor(wc[1] / 4) * 4;
    R.drawWater(waterMesh, M4.trs(wx, WATER_Y - 0.15, wz, 0, 0, 0, 1, 1, 1));
    if (tps && FAR.ocean) R.drawWater(FAR.ocean, M4.trs(wx, WATER_Y - 0.15, wz, 0, 0, 0, 1, 1, 1));
    for (const cd of G.cityData) if (dist2(cd.city.x, cd.city.z, target[0], target[2]) < 90 * 90) R.drawWater(cd.fountain.mesh, M4.trs(cd.fountain.x, cd.fountain.y, cd.fountain.z, 0, 0, 0, 1, 1, 1));
  } else if (G.scene === 'realm') {
    for (const s of realmStars) sprites.sprite(target[0] + s[0], s[1], target[2] + s[2], s[3], [0.9, 0.85, 1, 0.8]);
    if (Math.random() < 0.3) emit((Math.random() - 0.5) * 30, -2, (Math.random() - 0.5) * 30, 1, [0.7, 0.5, 1], { up: 1, grav: -0.3, life: 3, size: 0.15, speed: 0.2, boost: 2 });
  }
  // ground effects
  for (let i = G.fx.length - 1; i >= 0; i--) {
    const f = G.fx[i]; f.t -= dt; if (f.t <= 0) { G.fx.splice(i, 1); continue; }
    const k = f.t / f.max, y = sceneGround(f.x, f.z) + 0.1;
    if (f.ring) { rings.flat(f.x, y, f.z, f.r, [...f.col, 0.9]); decals.flat(f.x, y, f.z, f.r, [...f.col, 0.25]); }
    else rings.flat(f.x, y, f.z, f.r * (1.1 - k * 0.6), [...f.col, k]);
  }
  ambientFX(G.paused ? 0 : dt, target);
  decals.flush(false); rings.flush(true, true, 1.8);
  updateParticles(G.paused ? 0 : dt);
  softs.flush(false, 2, 1, 1);
  sprites.flush(true, 0, 2.2, 1);
  R.finish();
  drawLabels();
  updateCrosshair();
  UI.bossBar();
}

// ---------------- loop ----------------
let last = performance.now(), fpsAcc = 0, fpsN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  pollPad();
  try {
    if (!G.paused) R.time += dt;
    if (UI.isOpen()) handleMenuInput(dt);
    else if (G.started && !G.dead) handleGameInput(dt);
    if (G.started && (!G.paused || NET.online()) && !G.dead) updateGame(dt);
    if (G.started) NET.update(dt);
    else if (!G.started) { const v = UI.panel !== 'create' && typeof TITLE !== 'undefined' ? TITLE : null; const left = updateChunks(v ? v.x : 0, v ? v.z : 0, v ? chunkRadius() : 3, (typeof TITLE !== 'undefined' ? TITLE.left : 0) > 6 ? 4 : 1); if (typeof TITLE !== 'undefined') TITLE.left = left; }
    render(dt);
    UI.updateFloats(dt);
    if (G.started) { if (!(fpsN++ % 6)) UI.updateHUD(); }
    if (typeof TOUCH !== 'undefined' && !(fpsN % 3)) TOUCH.update();
    AUDIO.update(dt);
  } catch (err) { console.error(err); if (!window._errShown) { window._errShown = true; UI.msg('Error: ' + err.message, '#ff5050'); } }
  for (const k in keysHit) delete keysHit[k];
}
requestAnimationFrame(frame);

// ground-coloured stand-ins for chunks that haven't streamed in yet, so the view never shows a hole
let _holeMesh = null;
function drawChunkHoles(rad) {
  if (!_holeMesh) { const mb = new MB(); mb.smooth = false; const N = 4; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) mb.quad([i / N, 0, j / N], [i / N, 0, (j + 1) / N], [(i + 1) / N, 0, (j + 1) / N], [(i + 1) / N, 0, j / N], [1, 1, 1]); _holeMesh = mb.build(); }
  const pcx = Math.floor(P.x / CHUNK), pcz = Math.floor(P.z / CHUNK);
  for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
    if (dx * dx + dz * dz > rad * rad + 2) continue;
    const cx = pcx + dx, cz = pcz + dz; if (chunks.has(chunkKey(cx, cz))) continue;
    const ox = cx * CHUNK, oz = cz * CHUNK, mx = ox + CHUNK / 2, mz = oz + CHUNK / 2;
    if (Math.abs(mx) > WORLD_HALF + CHUNK || Math.abs(mz) > WORLD_HALF + CHUNK) continue;
    const h = Math.min(terrainHeight(ox, oz), terrainHeight(ox + CHUNK, oz), terrainHeight(ox, oz + CHUNK), terrainHeight(ox + CHUNK, oz + CHUNK), terrainHeight(mx, mz)) - 0.3;
    const B = BIOMES[biomeAt(mx, mz)] || BIOMES.plains, c = h < 0.3 ? [0.76, 0.68, 0.5] : B.grass;
    R.drawMesh(_holeMesh, M4.trs(ox, h, oz, 0, 0, 0, CHUNK, 1, CHUNK), [c[0] * 0.85, c[1] * 0.85, c[2] * 0.85, 1]);
  }
}

// drag the preview character around on the creation screens (mouse or touch)
{
  let drag = null;
  const down = e => { if (G.started || UI.panel !== 'create') return; if (e.target.closest && e.target.closest('.panel')) return; const p = e.touches ? e.touches[0] : e; drag = { x: p.clientX, y0: G.previewYaw || 0 }; G.previewDrag = true; };
  const move = e => { if (!drag) return; const p = e.touches ? e.touches[0] : e; G.previewYaw = drag.y0 + (p.clientX - drag.x) * 0.012; if (e.cancelable && e.touches) e.preventDefault(); };
  const up = () => { drag = null; G.previewDrag = false; };
  addEventListener('mousedown', down, true); addEventListener('touchstart', down, { capture: true, passive: true });
  addEventListener('mousemove', move, true); addEventListener('touchmove', move, { capture: true, passive: false });
  addEventListener('mouseup', up, true); addEventListener('touchend', up, true);
}

// phones/tablets keep fewer terrain chunks in memory
function chunkRadius() { const lite = TOUCH.on || GFX.preset === 'low'; return isTPS() ? (lite ? 4 : 5) : (lite ? 3 : 4); }
