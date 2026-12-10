// ============================================================================
//  IGNIS II — a much bigger Eclipse shop: every weapon type for every class,
//  a themed armour line plus the Harlequin line, two relic weapons per class,
//  an Eclipse set bonus, three caged Eclipse beasts, Eclipse mounts, more
//  companions and the Harlequin Marionette summon.
// ============================================================================
function makeEclipseLineArmor(cls, slot) {
  const L = ECLIPSE_LINES[cls], a = makeEclipseArmor(slot), nm = L[slot] || [a.name, a.icon];
  a.name = `🌑 ${nm[0]}`; a.icon = nm[1]; a.line = L.line; a.forCls = cls;
  if (a.def) a.def = Math.round(a.def * 1.08);
  for (const k of L.stat) a.bonus[k] = (a.bonus[k] || 0) + 4 + Math.round(eclipseLv() / 12);
  return a;
}
function makeEclipseRelic(cls, i) {
  const [type, name] = ECLIPSE_LINES[cls].relics[i], w = makeEclipseWeapon(type), L = ECLIPSE_LINES[cls];
  w.name = `🌑 ${name}`; w.relic = true; w.forCls = cls; w.atk = Math.round(w.atk * 1.2); w.sockets = 4; w.drain = 0.06;
  for (const k of L.stat) w.bonus[k] = (w.bonus[k] || 0) + 5 + Math.round(eclipseLv() / 10);
  w.value = Math.round(w.value * 1.6);
  return w;
}
function jesterClassStock(cls) {
  const L = ECLIPSE_LINES[cls] || ECLIPSE_LINES.fighter;
  const slots = ['head', 'body', 'feet', 'acc'].concat(CLASS_SHIELD[cls] ? ['shield'] : []);
  return {
    weapons: L.relics.map((r, i) => ({ it: makeEclipseRelic(cls, i), price: jesterPrice(55000), sold: false }))
      .concat(CLASS_WEAPONS[cls].map(t => ({ it: makeEclipseWeapon(t), price: jesterPrice(30000), sold: false }))),
    armor: slots.map(s => ({ it: makeEclipseLineArmor(cls, s), price: jesterPrice(24000), sold: false }))
      .concat(slots.map(s => ({ it: makeEclipseArmor(s), price: jesterPrice(20000), sold: false }))),
  };
}
{
  const _js = jesterStock;
  jesterStock = function () {
    const S = _js.apply(this, arguments), own = jesterClassStock(P.cls);
    S.weapons = own.weapons; S.armor = own.armor; S.byCls = { [P.cls]: own };
    const types = Object.keys(MYTHIC).sort(() => Math.random() - 0.5).slice(0, 3);
    S.beasts = types.map(t => ({ t, el: rnd1(['fire', 'water', 'earth', 'wind', 'light', 'dark']), sold: false }));
    return S;
  };
  // jester-only skills never drop as ordinary books
  const _rb = randomBook;
  randomBook = function () { let b = _rb.apply(this, arguments); for (let i = 0; i < 6 && b && SKILLS[b.id] && SKILLS[b.id].jester; i++) b = _rb.apply(this, arguments); return b; };
}
// ---------------- Eclipse set bonus ----------------
const eclipseCount = () => Object.values(P.eq || {}).filter(it => it && it.grade === 'eclipse').length;
{
  const _ps = pStats;
  pStats = function (p = P) {
    const st = _ps(p); if (p !== P) return st;
    const n = eclipseCount(); if (n < 2) return st;
    st.atk *= 1.08;
    if (n >= 3) { st.def *= 1.12; st.maxHp = Math.round(st.maxHp * 1.06); }
    if (n >= 4) { st.crit = Math.min(0.7, st.crit + 0.05); st.drain = (st.drain || 0) + 0.03; }
    if (n >= eclipseFull()) { st.atk *= 1.1; st.spd *= 1.1; }
    return st;
  };
}
const eclipseSetText = () => { const n = eclipseCount(); return `🌑 Eclipse set (${n} worn): ` + eclipseSetTiers().map(([k, t]) => `<span style="opacity:${n >= k ? 1 : 0.45}">${n >= k ? '✔' : '○'} ${k}: ${t}</span>`).join(' · '); };
// ---------------- the shop ----------------
UI.jesterShop = function (tab = this._jTab || 'weapons') {
  const J = G.dun && G.dun.jester; if (!J) return; this._jTab = tab;
  const S = J.stock, d = h('div', 'list');
  if (!S.byCls) { S.byCls = { [P.cls]: { weapons: S.weapons, armor: S.armor } }; }
  if (!S.beasts) S.beasts = [{ t: S.beast || 'wolf', el: 'dark', sold: false }];
  const vc = this._jCls && CLASSES[this._jCls] ? this._jCls : P.cls;
  d.appendChild(h('p', '', `<i>"${rnd1(JESTER_LINES)}"</i>`));
  d.appendChild(h('div', 'baginfo', `💰 ${fmtNum(P.gold)}g · Everything here is <b style="color:${ECLIPSE_COL}">Eclipse grade</b> — above Mythic. He vanishes when you leave this floor.`));
  const tabs = h('div', 'subtabs');
  for (const [k, l] of [['weapons', '⚔️ Weapons'], ['armor', '🛡️ Armour'], ['beasts', '🐾 Beasts & mounts']]) tabs.appendChild(this.btn(l, () => this.jesterShop(k), tab === k ? 'on' : ''));
  d.appendChild(tabs);
  const buy = (price, fn) => { if (P.gold < price) { UI.msg('"Ha! Your purse is lighter than my bells!" — not enough gold.', '#ff9a9a'); return; } if (fn() === false) return; P.gold -= price; AUDIO.sfx('buy'); achEvent('jesterBuy'); this.jesterShop(tab); };
  const row = (ic, nm, desc, price, fn, state) => {
    const r = h('div', 'row' + (state ? ' off' : ''), `<span class="big">${ic}</span><div><b style="color:${ECLIPSE_COL}">${nm}</b><small>${desc}</small></div><span class="price">${state || fmtNum(price) + 'g'}</span>`);
    if (!state) r.appendChild(this.btn('Buy', () => buy(price, fn), P.gold >= price ? 'gold small' : 'small'));
    d.appendChild(r);
  };
  if (tab === 'weapons' || tab === 'armor') {
    const ct = h('div', 'subtabs');
    for (const c in ECLIPSE_LINES) if (CLASSES[c]) ct.appendChild(this.btn(`${CLASSES[c].icon} ${CLASSES[c].name}${c === P.cls ? ' (you)' : ''}`, () => { this._jCls = c; this.jesterShop(tab); }, 'small' + (vc === c ? ' on' : '')));
    d.appendChild(ct);
    if (!S.byCls[vc]) S.byCls[vc] = jesterClassStock(vc);
    const L = ECLIPSE_LINES[vc];
    if (vc !== P.cls) d.appendChild(h('p', 'dim', `Gear for the ${CLASSES[vc].name} — handy for another character or to trade to a friend.`));
    if (tab === 'armor') d.appendChild(h('p', 'dim', eclipseSetText()));
    let head = '';
    for (const it0 of S.byCls[vc][tab]) {
      const it = it0.it, grp = tab === 'weapons' ? (it.relic ? `✨ ${CLASSES[vc].name} relics` : '⚔️ Eclipse arsenal') : (it.line ? `🎽 ${L.line} line` : '🃏 Harlequin line');
      if (grp !== head) { head = grp; d.appendChild(h('h4', '', grp)); }
      const extra = (it.drain ? ` · 🩸 ${Math.round(it.drain * 100)}% lifesteal` : '') + (it.sockets ? ` · 💎 ${it.sockets} sockets` : '');
      row(it.icon, esc(it.name), equipDesc(it) + extra, it0.price, () => { if (addItem(P, JSON.parse(JSON.stringify(Object.assign({}, it, { uid: _equipUid++ }))))) { UI.msg('Bag full.', '#ff9a9a'); return false; } it0.sold = true; UI.toast(`🌑 ${it.name} is yours!`, ECLIPSE_COL); }, it0.sold ? 'Sold' : '');
    }
  } else {
    d.appendChild(h('h4', '', '🐾 Caged Eclipse beasts — Beastmaster'));
    for (const B of S.beasts) {
      const t = B.t, M = MONSTERS[t], nm = MYTHIC[t][0].split(' — ')[0];
      row(EL[B.el].icon, `Caged Eclipse ${esc(M.name)} <small>(${EL[B.el].name})</small>`, `A ${esc(nm)} already ascended to ECLIPSE, bound to you at your level. Needs a free beast slot (max 3).`, jesterPrice(60000), () => {
        if (P.cls !== 'beastmaster') { UI.msg('"Only a Beastmaster can hold its leash, dearie."', '#ff9a9a'); return false; }
        if (P.pets.length >= 3) { UI.msg('You already have 3 beasts. Release one first.', '#ff9a9a'); return false; }
        const C = EVO_CHAIN[t], pd = { uid: P.petUid++, type: t, element: B.el, name: nm, lv: Math.max(1, P.lv), xp: 0, evolved: C.length, skills: [], eclipse: true };
        const innate = Object.keys(SKILLS).filter(k => SKILLS[k].cls === 'beast' && !SKILLS[k].dungeon && SKILLS[k].element === B.el); pd.skills.push(rnd1(innate));
        P.evoKnown[t] = Math.max(evoStage(P.evoKnown[t]), C.length); P.pets.push(pd); spawnPet(pd); B.sold = true; ultBanner('ECLIPSE', pd.name); UI.toast(`🌑 An Eclipse ${M.name} joins you!`, ECLIPSE_COL);
      }, B.sold ? 'Sold' : '');
    }
    row('🌑', 'Eclipse Sigil', ITEMS.eclipse_sigil.desc, jesterPrice(25000), () => { if (addItem(P, 'eclipse_sigil', 1)) { UI.msg('Bag full.', '#ff9a9a'); return false; } });
    d.appendChild(h('h4', '', '🃏 Summoner'));
    row('🃏', 'Eclipse Pact', ITEMS.eclipse_pact.desc, jesterPrice(25000), () => { if (addItem(P, 'eclipse_pact', 1)) { UI.msg('Bag full.', '#ff9a9a'); return false; } });
    const hs = SKILLS.summon_harlequin;
    row(hs.icon, `Pact: ${hs.name}`, `Summoner only — a skill only Ignis teaches. ${hs.desc}`, jesterPrice(40000), () => { if (addItem(P, makeBook('skill', 'summon_harlequin'))) { UI.msg('Bag full.', '#ff9a9a'); return false; } });
    d.appendChild(h('h4', '', '🐎 Eclipse mounts — any class'));
    P.mounts = P.mounts || [];
    for (const k of ['nightmare_steed', 'moonfang', 'harlequin_drake']) {
      const Mt = MOUNTS[k], own = P.mounts.includes(k);
      row(Mt.icon, Mt.name, `${Mt.desc} Speed ×${Mt.speed}${Mt.fly ? ' · flies' : ''}.`, jesterPrice(k === 'harlequin_drake' ? 45000 : 30000), () => { P.mounts.push(k); if (!P.mountSel) P.mountSel = k; UI.toast(`${Mt.icon} ${Mt.name} is yours! Choose it at any stable.`, ECLIPSE_COL); }, own ? 'Owned' : '');
    }
    d.appendChild(h('h4', '', '🐾 Companions — any class'));
    for (const k of ['umbral_pup', 'moonmoth', 'bell_imp', 'shadow_fox', 'eclipse_owl']) {
      const Cp = COMPANIONS[k], own = compData().some(p => p.kind === k);
      row(Cp.icon, Cp.name, Cp.desc, jesterPrice(15000), () => { if (compData().length >= 12) { UI.msg('You already have 12 companions.', '#ff9a9a'); return false; } compData().push({ id: Date.now().toString(36) + ((Math.random() * 1e4) | 0), kind: k, name: Cp.name, love: 30, out: !compActive() }); _homeKey = ''; PETC = null; UI.toast(`${Cp.icon} ${Cp.name} joined you!`, ECLIPSE_COL); }, own ? 'Owned' : '');
    }
  }
  this.open('🃏 Ignis the Night Jester', d, { pause: true, id: 'shop', wide: true });
  this._reopen = () => this.jesterShop();
};
