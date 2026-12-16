// ============================================================================
//  IGNIS THE NIGHT JESTER — a hidden dungeon merchant. Beat a dungeon's
//  floor-100 guardian, turn over the jester's card and survive the Final Act
//  (The Grinning Abyss); when it falls Ignis takes the stage. He sells Eclipse-grade gear and
//  beasts — the tier above Mythic. Leave his floor and he is gone.
// ============================================================================
let JESTER_NODE = null;
function jesterModel() {
  if (JESTER_NODE) return JESTER_NODE;
  const C = hexRGB, pur = C(0x5a2a8a), pur2 = C(0x7a3ab0), blk = C(0x16121c), blk2 = C(0x2a2230), iron = C(0x3a363e), brass = C(0xa8884a), mask = C(0xf2eee6), bone = C(0xd8d0c0);
  // harlequin block: splits a box into a 2×2 checker of purple and black diamonds
  const harle = (mb, x, y, z, sx, sy, sz, flip = 0) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) mb.box(x + (a - 0.5) * sx / 2, y + b * sy / 2, z, sx / 2, sy / 2, sz, ((a + b + flip) % 2) ? pur : blk); };
  const limb = (mb, x0, y0, z0, x1, y1, z1, r, cols) => { const n = 6; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; mb.sphere(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, r, r, r, 8, cols[i % 2]); } };
  const body = new MB();
  // ---- the throne ----
  body.mat(9).bbox(0, 0, -0.1, 1.5, 0.95, 1.2, iron, 0.05); body.mat(0).box(0, 0.95, -0.1, 1.55, 0.08, 1.25, blk2);
  body.mat(9).bbox(0, 0.95, -0.66, 1.5, 2.3, 0.16, iron, 0.04);
  for (const s of [-1, 1]) { body.mat(9).bbox(s * 0.82, 0, -0.66, 0.22, 3.4, 0.22, iron, 0.03); body.mat(0); for (let k = 0; k < 4; k++) body.box(s * 0.82, 0.5 + k * 0.75, -0.54, 0.26, 0.08, 0.06, brass); body.sphere(s * 0.82, 3.52, -0.66, 0.16, 0.15, 0.17, 8, bone); body.box(s * 0.82 - 0.05, 3.5, -0.5, 0.05, 0.04, 0.02, blk); body.box(s * 0.82 + 0.05, 3.5, -0.5, 0.05, 0.04, 0.02, blk); body.mat(9).bbox(s * 0.82, 0, 0.42, 0.2, 1.25, 0.2, iron, 0.03); body.mat(0).sphere(s * 0.82, 1.32, 0.42, 0.11, 0.1, 0.12, 7, bone); }
  body.mat(0); for (let k = 0; k < 5; k++) body.box(-0.48 + k * 0.24, 0.3, 0.5, 0.22, 0.62 - (k % 2) * 0.16, 0.03, k % 2 ? blk : pur); body.box(0, 0.88, 0.51, 1.25, 0.06, 0.04, brass);
  // gothic spires on the throne back
  for (const x of [-0.45, 0, 0.45]) body.mat(9).cyl(x, 3.25, -0.66, 0.1, 0, 0.5 + (x === 0 ? 0.3 : 0), 6, iron);
  body.mat(0);
  // ---- the jester, seated, knees wide ----
  harle(body, 0, 1.0, -0.15, 0.62, 0.3, 0.5);                                // hips
  for (const s of [-1, 1]) {
    limb(body, s * 0.2, 1.12, -0.05, s * 0.62, 1.18, 0.45, 0.17, [pur, blk]);   // thighs out to the knees
    limb(body, s * 0.62, 1.12, 0.45, s * 0.58, 0.25, 0.62, 0.14, [blk, pur]);   // shins down
    body.box(s * 0.62, 0.95, 0.42, 0.3, 0.05, 0.05, brass);                     // knee strap
    // boots with long curled toes
    body.bbox(s * 0.58, 0, 0.62, 0.3, 0.36, 0.42, blk2, 0.06);
    for (let k = 0; k < 6; k++) { const t = k / 5; body.sphere(s * 0.58, 0.1 + t * t * 0.42, 0.85 + t * 0.4 - t * t * 0.18, 0.11 - k * 0.015, 0.1 - k * 0.013, 0.12 - k * 0.012, 6, blk); }
    body.sphere(s * 0.58, 0.55, 1.09, 0.04, 0.04, 0.04, 6, brass);
    // dangling bells on the tattered hem
    for (let k = 0; k < 3; k++) body.sphere(s * (0.25 + k * 0.12), 0.88, 0.25 + k * 0.05, 0.035, 0.035, 0.035, 6, brass);
  }
  // torso: harlequin doublet with a skull-studded belt
  harle(body, 0, 1.25, -0.12, 0.56, 0.42, 0.36, 1); harle(body, 0, 1.67, -0.1, 0.62, 0.36, 0.38);
  body.box(0, 1.27, 0.07, 0.6, 0.08, 0.04, C(0x4a3a2a)); for (let k = -2; k <= 2; k++) body.sphere(k * 0.12, 1.31, 0.1, 0.035, 0.035, 0.03, 6, bone);
  for (let k = 0; k < 4; k++) body.box(0, 1.4 + k * 0.1, 0.1, 0.04, 0.05, 0.02, brass);
  // spiked ruff collar
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; body.setM(M4.trs(Math.sin(a) * 0.3, 2.02, -0.08 + Math.cos(a) * 0.24, -0.9 * Math.cos(a), 0, 0.9 * Math.sin(a), 1, 1, 1)); body.cyl(0, 0, 0, 0.09, 0, 0.5, 4, i % 2 ? blk : pur2); body.setM(null); }
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * 6.28; body.sphere(Math.sin(a) * 0.56, 1.92, -0.08 + Math.cos(a) * 0.44, 0.04, 0.04, 0.04, 6, brass); }
  // arms raised, hands clasping the head
  for (const s of [-1, 1]) {
    limb(body, s * 0.32, 1.95, -0.1, s * 0.62, 2.18, 0.05, 0.13, [pur, blk]);   // upper arm out
    limb(body, s * 0.62, 2.18, 0.05, s * 0.24, 2.38, 0.08, 0.11, [blk, pur]);   // forearm in to the head
    body.box(s * 0.62, 2.05, 0.05, 0.3, 0.06, 0.06, blk2);                     // jagged cuff
    body.bbox(s * 0.2, 2.28, 0.1, 0.12, 0.28, 0.16, blk, 0.04);                 // gloved hand on the temple
    for (let f = 0; f < 3; f++) body.box(s * 0.16, 2.42 + f * 0.06, 0.14, 0.04, 0.05, 0.04, blk);
  }
  JESTER_NODE = new Node(body.build());
  // ---- head: white mask and three-horned belled hat (separate node so it can tilt) ----
  const hd = new MB();
  hd.sphere(0, 0, 0, 0.21, 0.24, 0.21, 10, blk);
  hd.setM(M4.trs(0, -0.02, 0.15, 0, 0, 0, 1, 1, 1)); hd.sphere(0, 0, 0, 0.15, 0.2, 0.08, 10, mask); hd.setM(null);
  hd.box(0, -0.2, 0.2, 0.06, 0.12, 0.03, mask);                                  // pointed chin
  for (const s of [-1, 1]) { hd.setM(M4.trs(s * 0.065, 0.04, 0.22, 0, 0, s * 0.45, 1, 1, 1)); hd.box(0, 0, 0, 0.08, 0.035, 0.02, blk); hd.glow(1.4).box(0, 0.005, 0.005, 0.03, 0.015, 0.02, C(0xd8c8ff)).glow(0); hd.setM(null); }
  hd.setM(M4.trs(0, 0.08, 0.225, 0, 0, 0.785, 1, 1, 1)); hd.box(0, 0, 0, 0.06, 0.06, 0.015, blk); hd.setM(null);
  hd.box(0, -0.1, 0.22, 0.03, 0.12, 0.015, blk);
  // hat band and three drooping horns ending in brass bells
  hd.cyl(0, 0.12, 0, 0.23, 0.24, 0.08, 12, brass);
  const horns = [[-1, 0.15, 0], [1, 0.15, 0], [0, 0.25, -1]];
  for (const [sx, up, sz] of horns) {
    let x = 0, y = 0.18, z = 0, r = 0.14;
    for (let k = 0; k < 9; k++) {
      const t = k / 8; x += sx * 0.11; z += sz * 0.09 - 0.01; y += (0.2 + up) * (1 - t * 2.1) * 0.55;
      hd.sphere(x, y, z, r, r * 0.9, r, 8, k % 2 ? blk : pur); r *= 0.86;
    }
    hd.glow(0.3).sphere(x + sx * 0.03, y - 0.1, z, 0.07, 0.07, 0.07, 8, brass).glow(0);
  }
  const head = new Node(hd.build()); head.pos = [0, 2.4, 0.06]; JESTER_NODE.add(head); JESTER_NODE.parts = { head };
  return JESTER_NODE;
}

// (legacy helpers — Ignis now appears only after the Final Act)
function curJester() { return (G.dun && G.dun.jester) || G.xj || null; }
function jesterRoll() {
  P.jesterBag = Array.isArray(P.jesterBag) && P.jesterBag.length ? P.jesterBag : (() => { const b = [1, 1, 0, 0, 0, 0, 0, 0, 0, 0]; for (let i = b.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; } return b; })();
  return !!P.jesterBag.pop();
}
function placeJester() {
  const D = G.dun.D, F = DUNM.F;
  const rooms = F.rooms.filter(r => r !== F.start && !r.arena).sort((a, b) => Math.hypot(a.cx - F.start.cx, a.cz - F.start.cz) - Math.hypot(b.cx - F.start.cx, b.cz - F.start.cz));
  const r = rooms[Math.min(rooms.length - 1, 1 + ((Math.random() * 2) | 0))] || F.start;
  const x = dwx(D, r.cx), z = dwz(D, r.cz);
  G.dun.jester = { floor: G.dun.floor, x, z, rot: Math.atan2(P.x - x, P.z - z), met: false, stock: jesterStock() };
  for (const e of G.ents) if (!e.pet && e.team === 'enemy' && !e.boss && dist2(e.x, e.z, x, z) < 10 * 10) { e.dead = true; e.silent = true; }
  emit(x, DUN_Y + 1.5, z, 60, [0.6, 0.25, 0.9], { speed: 4, up: 4, life: 1.2, size: 0.3 });
  UI.toast('🃏 Distant laughter and the jingle of bells…', ECLIPSE_COL); AUDIO.sfx('poof', 0.8);
  UI.msg('🃏 Ignis the Night Jester is somewhere on this floor (🃏 on your minimap). He vanishes when you leave the floor!', ECLIPSE_COL);
}
{
  const _ef = enterFloor;
  enterFloor = function (f) {
    const J = G.dun && G.dun.jester, gone = J && J.floor !== f;
    const r = _ef.apply(this, arguments);
    if (gone && G.dun) { G.dun.jester = null; UI.msg('🃏 You hear one last giggle fade away behind you. The Night Jester is gone.', ECLIPSE_COL); }
    return r;
  };
}

// ---------------- Eclipse-grade goods ----------------
const eclipseLv = () => Math.max(1, P.lv);
const jesterPrice = base => Math.round(base * (1 + eclipseLv() / 25));
function makeEclipseWeapon(type) {
  const w = makeWeapon(type, MAX_TIER), nm = (WEAPON_DEFS[w.wtype] && WEAPON_DEFS[w.wtype].label) || 'Blade';
  w.name = `🌑 ${rnd1(ECLIPSE_PREFIX)} ${nm}`; w.atk = Math.round((w.atk || 10) * 1.6 * (1 + eclipseLv() / 150)); w.sockets = 3; w.gems = []; w.eclipse = true; w.grade = 'eclipse'; w.drain = 0.04;
  w.bonus = {}; for (const k of BONUS_STATS) w.bonus[k] = 6 + Math.round(eclipseLv() / 8); w.value = Math.round((w.value || 200) * 5);
  return w;
}
function makeEclipseArmor(slot) {
  const a = makeArmor(slot, MAX_TIER);
  a.name = `🌑 ${rnd1(ECLIPSE_PREFIX)} ${{ head: 'Masque', body: 'Motley', feet: 'Curled Boots', acc: 'Bell Collar', shield: 'Throne-Shield' }[slot]}`;
  if (a.def) a.def = Math.round(a.def * 1.6 * (1 + eclipseLv() / 150)); a.sockets = 3; a.gems = []; a.eclipse = true; a.grade = 'eclipse';
  a.bonus = {}; for (const k of BONUS_STATS) a.bonus[k] = 4 + Math.round(eclipseLv() / 10); a.value = Math.round((a.value || 200) * 5);
  return a;
}
function jesterStock() {
  const ws = CLASS_WEAPONS[P.cls].slice().sort(() => Math.random() - 0.5).slice(0, 4);
  const slots = ['head', 'body', 'feet', 'acc'].concat(CLASS_SHIELD[P.cls] ? ['shield'] : []);
  return { weapons: ws.map(t => ({ it: makeEclipseWeapon(t), price: jesterPrice(30000), sold: false })), armor: slots.map(s => ({ it: makeEclipseArmor(s), price: jesterPrice(20000), sold: false })), beast: Object.keys(MYTHIC)[(Math.random() * Object.keys(MYTHIC).length) | 0] };
}
// item drain and the eclipse beast/pact boosts
{
  const _ps = pStats;
  pStats = function (p = P) { const st = _ps(p); if (p === P) { let d = 0; for (const k in P.eq) if (P.eq[k] && P.eq[k].drain) d += P.eq[k].drain; if (d) st.drain = (st.drain || 0) + d; } return st; };
  const _ss = spawnSummon;
  spawnSummon = function () { const e = _ss.apply(this, arguments); if (P.eclipsePact && e) { e.maxHp = Math.round(e.maxHp * 1.35); e.hp = e.maxHp; e.atk *= 1.35; if (e.life) { e.life *= 1.25; e.maxLife = e.life; } e.eclipse = true; } return e; };
}
function eclipseAura(e) {
  if (!e.model || e.model._ecl) return; e.model._ecl = true;
  const H = AURA_H[e.type] || AURA_H[MONSTERS[e.type] && MONSTERS[e.type].base] || 1.6, mb = new MB(); mb.glow(1.3);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; mb.setM(M4.trs(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55, 0, -a, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.06, 0, 0.35 + (i % 3) * 0.15, 4, i % 2 ? [0.55, 0.2, 0.9] : [0.15, 0.05, 0.25]); }
  mb.setM(null); mb.sphere(0, 0.12, 0, 0.16, 0.16, 0.16, 8, [0.05, 0.02, 0.08]); mb.glow(0);
  const n = e.model.add(new Node(mb.build())); n.pos = [0, H + 0.6, 0]; e.model.parts = e.model.parts || {}; e.model.parts.ecrown = n;
}
function eclipseTick() {
  for (const e of G.ents) {
    if (!e.pet || e.dead || !e.pet.eclipse || e.pet.kind) continue;
    const pd = e.pet, st = monStats(pd.type, pd.lv, pd.evolved), want = Math.round(st.maxHp * 1.4);
    if (e.maxHp !== want) { const f = e.hp / Math.max(1, e.maxHp); e.maxHp = want; e.hp = Math.max(1, Math.round(want * f)); e.atk = st.atk * 1.5; e.def = st.def * 1.3; }
    e.name = `🌑 Eclipse ${pd.name.replace(/^🌑 Eclipse /, '')}`; eclipseAura(e);
    if (e.model.parts && e.model.parts.ecrown) e.model.parts.ecrown.rot[1] = -R.time * 1.2;
    if (Math.random() < 0.04) emit(e.x, e.y + 1, e.z, 1, [0.5, 0.2, 0.85], { speed: 0.5, up: 1.2, grav: -0.4, life: 1, size: 0.12, boost: 1.5 });
  }
}
{
  const _ui = useItem;
  useItem = function (i) {
    const it = P.inv[i];
    if (it && it.id === 'eclipse_sigil') { UI.eclipsePick(); return; }
    if (it && it.id === 'eclipse_pact') {
      if (P.cls !== 'summoner') { UI.msg('Only a Summoner can sign this pact. Collectors would pay well for it.', '#ff9a9a'); return; }
      if (P.eclipsePact) { UI.msg('You have already signed the Eclipse Pact.', ECLIPSE_COL); return; }
      removeItem(P, 'eclipse_pact', 1); P.eclipsePact = true; ultBanner('ECLIPSE', 'Pact of the Night Jester'); UI.toast('🃏 Your summons are now Eclipse-touched!', ECLIPSE_COL); return;
    }
    return _ui(i);
  };
}
UI.eclipsePick = function () {
  const d = h('div', 'list');
  if (P.cls !== 'beastmaster') { UI.msg('Only a Beastmaster can bind a beast with an Eclipse Sigil.', '#ff9a9a'); return; }
  const list = P.pets.filter(pd => isMythic(pd.type, pd.evolved) && !pd.eclipse);
  d.appendChild(h('p', 'dim', 'Choose a MYTHIC beast to ascend to ECLIPSE: +40% health, +50% attack, +30% defence and a crown of black flame. This cannot be undone.'));
  for (const pd of list) { const row = h('div', 'row', `<span class="big">🐾</span><div><b>${esc(pd.name)}</b><small>Lv ${pd.lv} · ${evoName(pd.type, pd.element, evoStage(pd.evolved))}</small></div>`); row.appendChild(this.btn('🌑 Ascend', () => { removeItem(P, 'eclipse_sigil', 1); pd.eclipse = true; ultBanner('ECLIPSE', pd.name); achEvent('eclipse'); UI.toast(`🌑 ${pd.name} has ascended beyond Mythic!`, ECLIPSE_COL); this.closeAll(); }, 'gold small')); d.appendChild(row); }
  if (!list.length) d.appendChild(h('p', '', 'None of your beasts is Mythic yet. Evolve one to its Mythic form first — or buy a beast that is already Eclipse from Ignis.'));
  this.open('🌑 Eclipse Sigil', d, { pause: true, id: 'eclipse' });
};

// ---------------- Ignis's shop ----------------
UI.jesterShop = function (tab = this._jTab || 'weapons') {
  const J = G.dun && G.dun.jester; if (!J) return; this._jTab = tab;
  const S = J.stock, d = h('div', 'list');
  d.appendChild(h('p', '', `<i>"${rnd1(JESTER_LINES)}"</i>`));
  d.appendChild(h('div', 'baginfo', `💰 ${fmtNum(P.gold)}g · Everything here is <b style="color:${ECLIPSE_COL}">Eclipse grade</b> — above Mythic. Stock is rolled for you and he vanishes when you leave this floor.`));
  const tabs = h('div', 'subtabs'); for (const [k, l] of [['weapons', '⚔️ Weapons'], ['armor', '🛡️ Armour'], ['beasts', '🐾 Beasts']]) tabs.appendChild(this.btn(l, () => this.jesterShop(k), tab === k ? 'on' : '')); d.appendChild(tabs);
  const buy = (price, fn) => { if (P.gold < price) { UI.msg('"Ha! Your purse is lighter than my bells!" — not enough gold.', '#ff9a9a'); return; } if (fn() === false) return; P.gold -= price; AUDIO.sfx('buy'); achEvent('jesterBuy'); this.jesterShop(tab); };
  if (tab === 'weapons' || tab === 'armor') {
    for (const L of S[tab]) {
      const it = L.it, row = h('div', 'row' + (L.sold ? ' off' : ''), `<span class="big">${it.icon}</span><div><b style="color:${ECLIPSE_COL}">${esc(it.name)}</b><small>${equipDesc(it)}${it.drain ? ' · 🩸 4% lifesteal' : ''}</small></div><span class="price">${L.sold ? 'Sold' : fmtNum(L.price) + 'g'}</span>`);
      if (!L.sold) row.appendChild(this.btn('Buy', () => buy(L.price, () => { if (addItem(P, JSON.parse(JSON.stringify(Object.assign({}, it, { uid: _equipUid++ }))))) { UI.msg('Bag full.', '#ff9a9a'); return false; } L.sold = true; UI.toast(`🌑 ${it.name} is yours!`, ECLIPSE_COL); }), P.gold >= L.price ? 'gold small' : 'small'));
      d.appendChild(row);
    }
  } else {
    const t = S.beast, M = MONSTERS[t], bp = jesterPrice(60000), el = rnd1(['fire', 'water', 'earth', 'wind', 'light', 'dark']);
    const rows = [];
    rows.push([`🐾`, `Caged Eclipse ${M.name}`, `Beastmaster only. A ${MYTHIC[t][0].split(' — ')[0]} already ascended to ECLIPSE, bound to you at your level. Needs a free beast slot (max 3).`, bp, () => {
      if (P.cls !== 'beastmaster') { UI.msg('"Only a Beastmaster can hold its leash, dearie."', '#ff9a9a'); return false; }
      if (P.pets.length >= 3) { UI.msg('You already have 3 beasts. Release one first.', '#ff9a9a'); return false; }
      const C = EVO_CHAIN[t], pd = { uid: P.petUid++, type: t, element: el, name: `${MYTHIC[t][0].split(' — ')[0]}`, lv: Math.max(1, P.lv), xp: 0, evolved: C.length, skills: [], eclipse: true };
      const innate = Object.keys(SKILLS).filter(k => SKILLS[k].cls === 'beast' && !SKILLS[k].dungeon && SKILLS[k].element === el); pd.skills.push(rnd1(innate));
      P.evoKnown[t] = Math.max(evoStage(P.evoKnown[t]), C.length); P.pets.push(pd); spawnPet(pd); ultBanner('ECLIPSE', pd.name); UI.toast(`🌑 An Eclipse ${M.name} joins you!`, ECLIPSE_COL);
    }]);
    rows.push(['🌑', 'Eclipse Sigil', ITEMS.eclipse_sigil.desc, jesterPrice(25000), () => { if (addItem(P, 'eclipse_sigil', 1)) { UI.msg('Bag full.', '#ff9a9a'); return false; } }]);
    rows.push(['🃏', 'Eclipse Pact', ITEMS.eclipse_pact.desc, jesterPrice(25000), () => { if (addItem(P, 'eclipse_pact', 1)) { UI.msg('Bag full.', '#ff9a9a'); return false; } }]);
    for (const k of ['umbral_pup', 'moonmoth']) { const Cp = COMPANIONS[k]; rows.push([Cp.icon, `${Cp.name} (companion)`, `Any class. ${Cp.desc}`, jesterPrice(15000), () => { if (compData().some(p => p.kind === k)) { UI.msg('You already have one.', '#ff9a9a'); return false; } if (compData().length >= 12) { UI.msg('You already have 12 companions.', '#ff9a9a'); return false; } compData().push({ id: Date.now().toString(36) + ((Math.random() * 1e4) | 0), kind: k, name: Cp.name, love: 30, out: !compActive() }); _homeKey = ''; PETC = null; UI.toast(`${Cp.icon} ${Cp.name} joined you!`, ECLIPSE_COL); }]); }
    for (const [ic, nm, desc, price, fn] of rows) { const row = h('div', 'row', `<span class="big">${ic}</span><div><b style="color:${ECLIPSE_COL}">${nm}</b><small>${desc}</small></div><span class="price">${fmtNum(price)}g</span>`); row.appendChild(this.btn('Buy', () => buy(price, fn), P.gold >= price ? 'gold small' : 'small')); d.appendChild(row); }
  }
  this.open('🃏 Ignis the Night Jester', d, { pause: true, id: 'shop', wide: true });
  this._reopen = () => this.jesterShop();
};

// ---------------- drawing, interaction, minimap, co-op ----------------
{
  const _da = drawActors;
  drawActors = function (list) {
    const J = G.dun && G.dun.jester;
    if (J && DUNM && G.dun.floor === J.floor) {
      const n = jesterModel(), t = R.time;
      n.pos = [J.x, DUN_Y, J.z]; n.rot = [0, J.rot, 0]; n.scl = [1.25, 1.25, 1.25];
      const hd = n.parts.head; hd.rot = [0.18 + Math.sin(t * 0.7) * 0.06, Math.sin(t * 0.45) * 0.12, Math.sin(t * 1.1) * 0.1 + (J.laughT > 0 ? Math.sin(t * 22) * 0.12 : 0)];
      list = list.concat([{ node: n, emis: null }]);
      if (R.pass !== 'shadow' && Math.random() < 0.08) emit(J.x + (Math.random() - 0.5) * 2, DUN_Y + 0.2, J.z + (Math.random() - 0.5) * 2, 1, [0.55, 0.2, 0.9], { speed: 0.3, up: 1.4, grav: -0.3, life: 1.6, size: 0.14, boost: 1.4 });
    }
    return _da(list);
  };
  const _fi = findInteract;
  findInteract = function () {
    const J = G.dun && G.dun.jester;
    if (J && G.dun.floor === J.floor && dist2(J.x, J.z, P.x, P.z) < 3.6 * 3.6) return { type: 'jester', label: '🃏 Speak with Ignis the Night Jester' };
    return _fi();
  };
  const _di = doInteract;
  doInteract = function () { const it = G.interact; if (it && it.type === 'jester') { const J = curJester(); J.laughT = 1.2; AUDIO.sfx('poof', 0.6); return UI.jesterShop('weapons'); } return _di(); };
  const _up = updateProjs;
  updateProjs = function (dt) {
    const r = _up.apply(this, arguments);
    try {
      if (G.started && P) {
        eclipseTick();
        const J = G.dun && G.dun.jester;
        if (J) { if (J.laughT > 0) J.laughT -= dt; if (!J.met && dist2(J.x, J.z, P.x, P.z) < 9 * 9) { J.met = true; J.laughT = 1.5; UI.msg(`🃏 Ignis: "${rnd1(JESTER_LINES)}"`, ECLIPSE_COL); } J.rot += angDiff(J.rot, Math.atan2(P.x - J.x, P.z - J.z)) * Math.min(1, dt * 0.8); }
      }
    } catch (e) { console.error(e); }
    return r;
  };
  const _mm = UI.drawMinimap;
  UI.drawMinimap = function () {
    const r = _mm.apply(this, arguments);
    const J = G.dun && G.dun.jester;
    if (J && DUNM && SETTINGS.miniSize !== 'off' && G.dun.floor === J.floor) {
      const ctx = this.miniCtx, W = 200, D = G.dun.D, sc = 2.2, cx = (P.x - D.ox) * sc, cz = (P.z - D.oz) * sc;
      let a = (J.x - D.ox) * sc - cx + W / 2, b = (J.z - D.oz) * sc - cz + W / 2; const dx = a - W / 2, dy = b - W / 2, dd = Math.hypot(dx, dy); if (dd > W / 2 - 12) { a = W / 2 + dx / dd * (W / 2 - 12); b = W / 2 + dy / dd * (W / 2 - 12); }
      ctx.save(); ctx.font = '15px sans-serif'; ctx.fillText('🃏', a - 8, b + 6); ctx.restore();
    }
    return r;
  };
}

// grade labels: raid gear is the Mythic ceiling for everything you can find or craft;
// only Ignis the Night Jester sells anything above it (Eclipse grade).
{
  const _ed = equipDesc;
  equipDesc = function (it) { const s = _ed(it); if (!it) return s; if (it.grade === 'eclipse' || it.eclipse) return `<b style="color:${ECLIPSE_COL}">🌑 Eclipse grade — above Mythic</b> · ${s}`; if (it.grade === 'mythic') return `<b style="color:#ff8af0">✦ Mythic grade</b> · ${s}`; return s; };
}

// ---------------- the Final Act: beyond floor 100 ----------------
RAIDS.push({ id: 'final_act', name: 'The Grinning Abyss', type: 'abyss_harlequin', el: 'dark', scale: 3.4, lv: 95, theme: 'crypt', icon: '🃏', season: -1, hidden: true, hard: true,
  mech: ['mark', 'nova', 'rain', 'pull', 'mark', 'rain', 'nova'], adds: 'wisp', weapon: 'Abyssal', armor: 'Abyssal', desc: 'The curtain call beneath the deepest floor.' });
const FINAL_K = RAIDS.length - 1;
const finalCardAt = () => { const D = G.dun.D, ar = DUNM.F.arena || DUNM.F.rooms[DUNM.F.rooms.length - 1]; return [dwx(D, ar.cx), dwz(D, ar.cz)]; };
const finalCardHere = () => G.dun && !G.dun.raid && !G.dun.D.arena && DUNM && G.dun.floor >= DUN_MAX && G.dun.bossDead;
function startFinalAct() {
  if (NET.isGuest()) return UI.msg('The host must accept the jester\'s challenge — you will be pulled in with them.', '#c8b8ff');
  const ret = G.dun.ret; UI.closeAll();
  ultBanner('FINAL ACT', 'The Grinning Abyss');
  startRaid(FINAL_K, ret);
  UI.msg('🃏 A voice giggles in the dark: "One more act, delver. Survive it, and I shall open my shop for you."', ECLIPSE_COL);
}
UI.finalActPanel = function () {
  const d = h('div', 'list');
  d.appendChild(h('p', '', `<i>"Bravo! Bravo! A hundred floors… but the show isn't over."</i>`));
  d.appendChild(h('p', '', `A black-and-violet playing card lies where the guardian fell. Turn it over to challenge <b style="color:${ECLIPSE_COL}">The Grinning Abyss</b> — the Final Act, far stronger than any guardian or raid boss. It hits hard, calls the whole raid's tricks faster, shields itself, and enrages.`));
  d.appendChild(h('p', 'dim', 'Defeat it and Ignis the Night Jester appears on the stage, selling Eclipse-grade gear and beasts — the only things in the world above Mythic. Fall, and you\'re revived at the stage entrance to try again. In co-op, everyone in the dungeon is pulled in with the host.'));
  d.appendChild(this.btn('🃏 Turn the card — begin the Final Act', () => startFinalAct(), 'gold'));
  d.appendChild(this.btn('Not yet', () => this.closeAll(), 'small'));
  this.open('🃏 The Final Act', d, { pause: true, id: 'finalact' });
};
{
  const _rw = raidWin;
  raidWin = function (A) {
    const R = RAIDS[A.k]; if (!R.hidden) return _rw.apply(this, arguments);
    if (A.looted) return; A.looted = true; A.state = 1;
    const lv = A.lv || raidLevel(R), gold = Math.round(lv * 160);
    P.gold += gold; const gk = Object.keys(GEM_KINDS); addItem(P, `gem_${rnd1(gk)}_3`, 3); addItem(P, 'arcane_dust', 25); addItem(P, 'star_metal', 3);
    P.finalActs = (P.finalActs || 0) + 1; achEvent('finalAct'); AUDIO.sfx('ach', 1);
    ultBanner('ENCORE!', 'Ignis the Night Jester');
    const [x, z] = finalCardAt();
    G.dun.jester = { floor: G.dun.floor, x, z: z - 2, rot: Math.atan2(P.x - x, P.z - (z - 2)), met: false, stock: jesterStock() };
    emit(x, DUN_Y + 2, z - 2, 90, [0.6, 0.25, 0.9], { speed: 6, up: 5, life: 1.4, size: 0.35 }); AUDIO.sfx('poof', 1);
    UI.msg(`🏆 The Grinning Abyss falls! +${fmtNum(gold)}g, 3 radiant gems, arcane dust and star metal. Ignis the Night Jester takes his throne on the stage — he leaves when you do.`, ECLIPSE_COL);
    UI.toast('🃏 Ignis the Night Jester has appeared!', ECLIPSE_COL);
  };
  const _fi = findInteract;
  findInteract = function () {
    if (finalCardHere()) { const [x, z] = finalCardAt(); if (dist2(x, z, P.x, P.z) < 3 * 3) return { type: 'finalcard', label: '🃏 Turn over the jester\'s card (Final Act)' }; }
    return _fi();
  };
  const _di = doInteract;
  doInteract = function () { const it = G.interact; if (it && it.type === 'finalcard') return UI.finalActPanel(); return _di(); };
  const _da = drawActors;
  drawActors = function (list) {
    if (finalCardHere() && R.pass !== 'shadow') {
      const [x, z] = finalCardAt(), t = R.time;
      rings.flat(x, DUN_Y + 0.1, z, 1.2 + Math.sin(t * 2) * 0.15, [0.6, 0.25, 0.95, 0.8]);
      if (Math.random() < 0.3) emit(x + (Math.random() - 0.5) * 0.8, DUN_Y + 0.3, z + (Math.random() - 0.5) * 0.8, 1, [0.6, 0.25, 0.95], { speed: 0.3, up: 2, grav: -0.5, life: 1.4, size: 0.12, boost: 2 });
    }
    return _da(list);
  };
  // when the boss dies on floor 100, point the way to the card
  const _dt = dungeonTick;
  dungeonTick = function (dt) { const was = G.dun && G.dun.bossDead; const r = _dt.apply(this, arguments); if (G.dun && !was && G.dun.bossDead && G.dun.floor >= DUN_MAX && !G.dun.raid) setTimeout(() => UI.msg('🃏 A strange playing card flutters down where the guardian fell…', ECLIPSE_COL), 1500); return r; };
  // co-op: guests who were in the dungeon follow the host into the Final Act
  let inHostDunT = -1e9;
  const _up = updateProjs;
  updateProjs = function (dt) {
    const r = _up.apply(this, arguments);
    try {
      if (NET.isGuest() && NET.hostDun) {
        if (G.dun && !G.dun.raid && NET.hostDun[0] === G.dun.D.idx) inHostDunT = performance.now();
        if (NET.hostDun[0] === RAID_IDX0 + FINAL_K && !(G.dun && G.dun.raid) && performance.now() - inHostDunT < 20000) { inHostDunT = -1e9; startRaid(FINAL_K); UI.toast('🃏 You are pulled onto the Jester\'s stage!', ECLIPSE_COL); }
      }
    } catch (e) { console.error(e); }
    return r;
  };
}
