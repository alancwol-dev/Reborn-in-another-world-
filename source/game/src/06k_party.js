// ============================================================================
//  FEATURES III — multiplayer social: trading & gifts, a shared party chest
//  (kept by the host), co-op guild bounties and friendly PvP duels.
//  Everything rides on the presence payload as sequence-numbered "soc" events.
//  Remote data is untrusted: every item is rebuilt and clamped on arrival.
// ============================================================================
NET.out.soc = [];
const SOC_TTL = 60;
const regQ = id => { const m = /^(.*)_q([2-4])$/.exec(id); if (m && ITEMS[m[1]] && !ITEMS[id]) foodQualityItem(m[1], +m[2]); return id; };
const peerName = k => NET.remote[k] ? cleanName(NET.remote[k].p.name) : 'Someone';
function socSend(kind, to, ...data) { if (!NET.out.soc) NET.out.soc = []; NET.push('soc', [kind, to, ...data], 8); NET.sendNow(); }
// rebuild an item from untrusted data
function cleanTradeItem(x) {
  if (Array.isArray(x)) { const id = regQ(String(x[0])), n = clamp(num(x[1]) | 0, 1, 999); return isStack(id) ? { id, n } : null; }
  if (!x || typeof x !== 'object' || x.cat !== 'equip' || !(x.slot in P.eq)) return null;
  const s = v => String(v == null ? '' : v).replace(/[<>&"'`]/g, '').slice(0, 48), n = v => clamp(Number(v) || 0, -1e5, 1e5);
  const it = { uid: _equipUid++, cat: 'equip', slot: s(x.slot), name: s(x.name) || 'Gear', icon: s(x.icon).slice(0, 8) || '⚔️', tier: clamp(num(x.tier) | 0, 0, 12), value: n(x.value) };
  for (const k of ['atk', 'def', 'aspd', 'crit', 'range', 'ench', 'sockets', 'drain', 'mpRegen', 'eclipse']) if (x[k] != null) it[k] = n(x[k]);
  for (const k of ['wtype', 'set', 'elem', 'element', 'rarity', 'desc', 'grade', 'raid']) if (x[k] != null) it[k] = s(x[k]);
  if (x.bonus && typeof x.bonus === 'object') { it.bonus = {}; for (const k of ['vit', 'str', 'agi', 'int']) if (x.bonus[k]) it.bonus[k] = clamp(num(x.bonus[k]) | 0, -50, 200); }
  if (Array.isArray(x.gems)) it.gems = x.gems.slice(0, 3).map(g => (typeof g === 'string' && ITEMS[g] && ITEMS[g].gem) ? g : null);
  if (it.sockets) it.sockets = clamp(it.sockets | 0, 0, 3);
  return it;
}
const packItem = it => isStack(it.id) ? [it.id, it.n] : it;

// ---------------- trading ----------------
const TRADE = { out: null, inbox: [] }; // my open offer (items in escrow) and offers sent to me
function sendOffer(to, picks, gold, price) {
  if (TRADE.out) { UI.msg('You already have an offer waiting for an answer.', '#ff9a9a'); return; }
  if (gold > P.gold) { UI.msg('Not enough gold.', '#ff9a9a'); return; }
  const items = []; for (const [it, n] of picks) { if (it.id && isStack(it.id)) { removeItem(P, it.id, n); items.push({ id: it.id, n }); } else { P.inv.splice(P.inv.indexOf(it), 1); items.push(it); } }
  P.gold -= gold;
  const oid = (Math.random() * 1e9) | 0; TRADE.out = { oid, to, items, gold, price, t: SOC_TTL + 30 };
  socSend('offer', to, oid, items.map(packItem), gold, price);
  UI.msg(`📦 Offer sent to ${peerName(to)}${price ? ` for ${fmtNum(price)}g` : ' as a gift'}. Your items are held until they answer.`, '#7fd4ff');
}
function refundOffer(why) { const o = TRADE.out; if (!o) return; TRADE.out = null; for (const it of o.items) { if (addItem(P, it.id ? it.id : it, it.n || 1)) G.loots.push({ x: P.x, z: P.z, y: P.y, items: [[it.id ? it.id : it, it.n || 1]], gold: 0, t: 0, life: 600 }); } P.gold += o.gold; if (why) UI.msg(why, '#ffb070'); }
function answerOffer(o, yes) {
  TRADE.inbox = TRADE.inbox.filter(x => x !== o);
  if (!yes || o.t <= 0) { socSend('decline', o.from, o.oid); UI.msg('Offer declined.', '#aaaaaa'); return; }
  if (P.gold < o.price) { UI.msg('Not enough gold to accept.', '#ff9a9a'); socSend('decline', o.from, o.oid); return; }
  P.gold -= o.price; P.gold += o.gold;
  for (const it of o.items) { const left = addItem(P, it.id ? it.id : it, it.n || 1); if (left) G.loots.push({ x: P.x, z: P.z, y: P.y, items: [[it.id ? it.id : it, left === true ? 1 : left]], gold: 0, t: 0, life: 600 }); }
  socSend('accept', o.from, o.oid, o.price);
  UI.toast(`🤝 Trade with ${o.name} complete!`, '#8fe38f'); AUDIO.sfx('buy'); achEvent('trade');
}
UI.offerPanel = function (to) {
  const d = h('div', 'list'), picks = new Map();
  d.appendChild(h('p', '', `Choose up to 4 things to offer <b>${peerName(to)}</b>. Ask a price in gold, or leave it at 0 to send a gift.`));
  const bag = h('div', 'list');
  P.inv.forEach(it => {
    if (it.cat === 'tmap' || it.cat === 'quest' || it.cat === 'book' || it.cat === 'ring' || (!isStack(it.id) && it.cat !== 'equip')) return;
    const lb = this.itemLabel(it), row = h('div', 'row', `<span class="big">${lb.icon}</span><div><b>${esc(lb.name)}${it.n ? ' ×' + it.n : ''}</b><small>${lb.cat || ''}</small></div>`);
    const b = this.btn('Add', () => { if (picks.has(it)) { picks.delete(it); b.textContent = 'Add'; b.classList.remove('on'); } else { if (picks.size >= 4) return UI.msg('Up to 4 items per offer.', '#ff9a9a'); picks.set(it, it.n || 1); b.textContent = `✓ ${it.n ? '×' + it.n : 'Added'}`; b.classList.add('on'); } }, 'small');
    row.appendChild(b); bag.appendChild(row);
  });
  const f = h('div', 'row', `<div><b>💰 Gold to include</b><input id="tr_gold" type="number" min="0" max="${P.gold}" value="0" style="width:110px"></div><div><b>🏷️ Price you ask</b><input id="tr_price" type="number" min="0" value="0" style="width:110px"></div>`);
  d.appendChild(f); d.appendChild(bag);
  d.appendChild(this.btn('📦 Send offer', () => {
    const gold = clamp(Math.floor(+$('#tr_gold').value || 0), 0, P.gold), price = clamp(Math.floor(+$('#tr_price').value || 0), 0, 1e7);
    if (!picks.size && !gold) return UI.msg('Add something to the offer.', '#ff9a9a');
    sendOffer(to, [...picks.entries()], gold, price); this.openMenu('party');
  }, 'gold'));
  this.open(`🤝 Trade with ${peerName(to)}`, d, { pause: true, id: 'trade', wide: true });
};

// ---------------- party chest (held by the host) ----------------
const pchest = () => P.partyChest || (P.partyChest = []);
let REMOTE_PCHEST = [];
function pcAdd(id, n) { const L = pchest(); const s = L.find(x => x[0] === id); if (s) s[1] = Math.min(9999, s[1] + n); else if (L.length < 24) L.push([id, n]); else return false; return true; }
function pcTake(id, n) { const L = pchest(), s = L.find(x => x[0] === id); if (!s) return 0; const k = Math.min(n, s[1]); s[1] -= k; if (s[1] <= 0) L.splice(L.indexOf(s), 1); return k; }
UI.partyChestPanel = function () {
  const host = NET.isHost(), L = host ? pchest() : REMOTE_PCHEST, d = h('div', 'list');
  d.appendChild(h('p', 'dim', `A chest everyone in the party can use, kept safe in ${host ? 'your' : "the host's"} world. Materials, potions and other stackable items only.`));
  d.appendChild(h('h4', '', `In the chest (${L.length}/24)`));
  for (const [id, n] of L) { if (!ITEMS[id]) continue; const row = h('div', 'row', `<span class="big">${ITEMS[id].icon}</span><div><b>${ITEMS[id].name}</b><small>×${n}</small></div>`); row.appendChild(this.qty(Math.min(n, bagRoomFor(id)), k => { if (host) { const got = pcTake(id, k); addItem(P, id, got); } else socSend('pcget', NET.hostPeer().peer, id, k); setTimeout(() => this.partyChestPanel(), host ? 0 : 400); }, { label: 'Take', key: 'pcg:' + id })); d.appendChild(row); }
  d.appendChild(h('h4', '', 'From your bag'));
  for (const it of P.inv) { if (!isStack(it.id) || ITEMS[it.id].cat === 'quest') continue; const row = h('div', 'row', `<span class="big">${ITEMS[it.id].icon}</span><div><b>${ITEMS[it.id].name}</b><small>×${it.n}</small></div>`); row.appendChild(this.qty(it.n, k => { if (host) { if (pcAdd(it.id, k)) removeItem(P, it.id, k); else UI.msg('The party chest is full.', '#ff9a9a'); } else { removeItem(P, it.id, k); socSend('pcput', NET.hostPeer().peer, it.id, k); } setTimeout(() => this.partyChestPanel(), host ? 0 : 400); }, { label: 'Put', key: 'pcp:' + it.id })); d.appendChild(row); }
  this.open('🧰 Party Chest', d, { pause: true, id: 'pchest', wide: true });
};

// ---------------- co-op guild bounties ----------------
function partyKill(d) { if (NET.online() && d && d.type) socSend('pk', '*', MON_TYPES.indexOf(d.type), r1(P.x), r1(P.z)); }
{
  const _gp = UI.guildPanel;
  UI.guildPanel = function (city) {
    const r = _gp.apply(this, arguments);
    if (!NET.online() || !P.guild.reg) return r;
    const body = this.modal.querySelector('.list') || this.modal; const day = G.day;
    const has = P.quests.some(q => q.coop);
    const box = h('div', 'row', `<span class="big">🤝</span><div><b>Party Bounty</b><small>A big hunt for the whole party: kills by any party member within 100 m count for everyone who took it. Pays 2.5× gold and guild points.</small></div>`);
    if (!has && P.quests.length < 3) box.appendChild(this.btn('Accept', () => {
      const pool = genQuests(city).filter(q => q.type === 'hunt'); const q = pool[0]; if (!q) return UI.msg('No bounties today.', '#ff9a9a');
      Object.assign(q, { qid: 'coop' + day + q.target, coop: true, n: q.n * 3, gold: Math.round(q.gold * 2.5), pts: Math.round(q.pts * 2.5), xp: Math.round(q.xp * 2), title: '🤝 Party Bounty: ' + q.title }); q.desc += ' (party bounty)';
      P.quests.push(q); UI.msg(`🤝 Party bounty accepted: ${q.title}. Tell your party to take it too!`, '#7fd4ff'); this.guildPanel(city);
    }, 'gold small'));
    else box.appendChild(h('small', 'dim', has ? 'In progress' : 'Quest log full'));
    body.appendChild(box);
    return r;
  };
}

// ---------------- duels ----------------
let DUEL = null; // { peer, ent, t }
function duelStart(peer) {
  const r = NET.remote[peer]; if (!r || !r.proxy) return;
  const e = { kind: 'mon', duel: true, nid: -77, type: 'slime', element: null, lv: r.p.lv | 0, elite: 0, team: 'enemy', name: `⚔️ ${cleanName(r.p.name)}`, hp: 100, maxHp: 100, def: 0, atk: 0, xp: 0, spd: 0, r: 0.5, x: r.proxy.x, z: r.proxy.z, y: r.proxy.y || 0, rot: 0, status: {}, buffs: [], phase: 0, walk: 0, attackT: 0, flash: 0, atkCd: 9, skillCd: 9, model: buildMonster('slime', null, false) };
  e.model._hide = true; G.ents.push(e);
  DUEL = { peer, ent: e, t: 120 };
  UI.toast(`⚔️ Duel with ${cleanName(r.p.name)}! First to drop to 1 HP loses.`, '#ff8a5a'); AUDIO.sfx('ult', 0.6);
}
function duelEnd(msg, col) { if (!DUEL) return; DUEL.ent.dead = true; DUEL.ent.silent = true; DUEL = null; G.ents = G.ents.filter(e => !e.duel); if (msg) UI.toast(msg, col || '#ffd34a'); }
{
  const _ah = applyHit;
  applyHit = function (src, tgt, base, opt) {
    if (tgt && tgt.duel) {
      if (!DUEL || !(src === P || (src && src.pet) || (src && src.summon))) return 0;
      const dmg = Math.round(base * (src === P && Math.random() < pStats().crit ? 1.8 : 1));
      socSend('dhit', DUEL.peer, dmg, ELEMENTS.indexOf((opt && opt.element) || 'none'));
      tgt.flash = 0.15; dmgNumber(tgt.x, tgt.y + 2.2, tgt.z, dmg, '#ffb070'); emit(tgt.x, tgt.y + 1, tgt.z, 6, [1, 0.8, 0.6], { speed: 3, up: 2.5, life: 0.4 });
      if (src === P) { G.lastTarget = tgt; P.combatT = 6; }
      return dmg;
    }
    return _ah.apply(this, arguments);
  };
  const _um = updateMonster; updateMonster = function (e, dt) { if (e.duel) return; return _um.apply(this, arguments); };
  const _da = drawActors; drawActors = function (list) { return _da(list.filter(d => !(d.node && d.node._hide))); };
}
function duelTick(dt) {
  if (!DUEL) return;
  const r = NET.remote[DUEL.peer];
  if (!r || !r.proxy || !NET.online()) return duelEnd('Duel cancelled.', '#aaaaaa');
  const e = DUEL.ent; e.x = r.proxy.x; e.z = r.proxy.z; e.y = r.proxy.y || groundY(e.x, e.z); e.rot = r.proxy.rot || 0;
  e.hp = Math.max(1, num(r.p.hp)); e.maxHp = Math.max(1, num(r.p.mhp)); e.r = 0.5;
  DUEL.t -= dt;
  if (DUEL.t <= 0) { socSend('dend', DUEL.peer, 0); duelEnd('⏱️ The duel ends in a draw.', '#aaaaaa'); }
  else if (dist2(e.x, e.z, P.x, P.z) > 45 * 45 || r.p.sc !== G.scene) { socSend('dend', DUEL.peer, 0); duelEnd('The duel was abandoned — too far apart.', '#aaaaaa'); }
  if (DUEL && Math.random() < dt * 4) rings.flat(e.x, e.y + 0.08, e.z, 1.1, [1, 0.4, 0.2, 0.7]);
}

// ---------------- network glue ----------------
{
  const _pl = NET.payload;
  NET.payload = function () {
    const g = _pl.call(this);
    g.soc = this.out.soc || [];
    if (this.isHost()) { g.pc = pchest().slice(0, 24); if (g.mons) g.mons = g.mons.filter(m => m[0] !== -77); }
    const bytes = o => new TextEncoder().encode(JSON.stringify({ g: o })).length;
    while (bytes(g) > 3800 && g.soc.length > 1) g.soc = g.soc.slice(0, Math.ceil(g.soc.length / 2));
    return g;
  };
  const _pr = NET.prime;
  NET.prime = function (r, p) { _pr.call(this, r, p); const a = Array.isArray(p.soc) ? p.soc : []; r.seen.soc = a.reduce((m, x) => Math.max(m, num(x[0])), 0); };
  const _upd = NET.update;
  NET.update = function (dt) {
    _upd.call(this, dt);
    if (!this.online() || !P) { if (DUEL) duelEnd(); if (TRADE.out) refundOffer(); return; }
    const me = this.myPeer();
    for (const k in this.remote) {
      const r = this.remote[k], p = r.p; if (r.seen.soc == null) r.seen.soc = 0;
      if (this.isGuest() && p.role === 'host' && Array.isArray(p.pc)) REMOTE_PCHEST = p.pc.filter(x => Array.isArray(x) && isStack(regQ(String(x[0])))).map(x => [String(x[0]), clamp(num(x[1]) | 0, 0, 9999)]).slice(0, 24);
      this.each(r, 'soc', p.soc, ev => {
        const [, kind, to] = ev; if (to !== me && to !== '*') return;
        handleSoc(k, r, String(kind), ev.slice(3));
      });
    }
    if (TRADE.out && (TRADE.out.t -= dt) <= 0) refundOffer('Your trade offer expired — items returned.');
    for (const o of TRADE.inbox) o.t -= dt; TRADE.inbox = TRADE.inbox.filter(o => o.t > 0);
    duelTick(dt);
  };
}
function handleSoc(from, r, kind, a) {
  const nm = cleanName(r.p.name);
  if (kind === 'offer') {
    const items = (Array.isArray(a[1]) ? a[1] : []).slice(0, 4).map(cleanTradeItem).filter(Boolean);
    const o = { from, name: nm, oid: num(a[0]), items, gold: clamp(num(a[2]) | 0, 0, 1e7), price: clamp(num(a[3]) | 0, 0, 1e7), t: SOC_TTL };
    if (!o.items.length && !o.gold) return;
    TRADE.inbox.push(o); AUDIO.sfx('ach', 0.5);
    UI.toast(`📦 ${nm} sent you ${o.price ? 'a trade offer' : 'a gift'}! Open the Party tab to answer.`, '#7fd4ff');
    UI.msg(`📦 ${nm} offers: ${o.items.map(it => { const lb = UI.itemLabel(it); return `${lb.icon} ${esc(lb.name)}${it.n > 1 ? ' ×' + it.n : ''}`; }).join(', ')}${o.gold ? ` + ${fmtNum(o.gold)}g` : ''}${o.price ? ` — for ${fmtNum(o.price)}g` : ' (gift)'}`, '#7fd4ff');
  }
  if (kind === 'accept' && TRADE.out && TRADE.out.oid === num(a[0]) && TRADE.out.to === from) { const pr = TRADE.out.price; P.gold += pr; TRADE.out = null; UI.toast(`🤝 ${nm} accepted your offer${pr ? ` — +${fmtNum(pr)}g` : ''}!`, '#8fe38f'); achEvent('trade'); }
  if (kind === 'decline' && TRADE.out && TRADE.out.oid === num(a[0]) && TRADE.out.to === from) refundOffer(`${nm} declined your offer — items returned.`);
  // party chest: host side
  if (NET.isHost() && kind === 'pcput') { const id = regQ(String(a[0])), n = clamp(num(a[1]) | 0, 1, 999); if (isStack(id) && !pcAdd(id, n)) socSend('pcgive', from, id, n); }
  if (NET.isHost() && kind === 'pcget') { const id = regQ(String(a[0])), n = clamp(num(a[1]) | 0, 1, 999), got = isStack(id) ? pcTake(id, n) : 0; if (got) socSend('pcgive', from, id, got); }
  if (kind === 'pcgive' && r.p.role === 'host') { const id = regQ(String(a[0])), n = clamp(num(a[1]) | 0, 1, 999); if (isStack(id)) { const left = addItem(P, id, n); if (left) G.loots.push({ x: P.x, z: P.z, y: P.y, items: [[id, left]], gold: 0, t: 0, life: 600 }); UI.msg(`🧰 ${n}× ${ITEMS[id].name} from the party chest.`, '#8fe38f'); } }
  // co-op bounty progress
  if (kind === 'pk') { const type = MON_TYPES[num(a[0])]; if (type && G.scene === 'world' && dist2(num(a[1]), num(a[2]), P.x, P.z) < 100 * 100) for (const q of P.quests) if (q.coop && q.target === type && q.prog < q.n) { q.prog++; if (q.prog === q.n) UI.msg(`Party bounty ready: ${q.title} — return to any Guild.`, '#7fd4ff'); } }
  // duels
  if (kind === 'duel') { if (DUEL) return socSend('dno', from); DUEL_INVITES[from] = 30; UI.toast(`⚔️ ${nm} challenges you to a duel! Open the Party tab to accept.`, '#ff8a5a'); AUDIO.sfx('ach', 0.5); }
  if (kind === 'dyes' && DUEL_SENT[from] > 0 && !DUEL) { delete DUEL_SENT[from]; duelStart(from); }
  if (kind === 'dno') { delete DUEL_SENT[from]; UI.msg(`${nm} declined the duel.`, '#aaaaaa'); }
  if (kind === 'dhit' && DUEL && DUEL.peer === from) {
    const dmg = clamp(num(a[0]), 0, 99999), el = ELEMENTS[num(a[1])] || 'none';
    const st = pStats(), real = Math.max(1, Math.round(dmg * 60 / (60 + st.def)));
    if (P.hp - real <= 1) { P.hp = 1; socSend('dlost', from); duelEnd(`🏳️ You lost the duel to ${nm}.`, '#ff9a9a'); P.hp = Math.max(P.hp, pStats().maxHp * 0.3); }
    else applyHit({ team: 'enemy', status: {}, duelSrc: true }, P, dmg, { element: el });
  }
  if (kind === 'dlost' && DUEL && DUEL.peer === from) { P.duelWins = (P.duelWins || 0) + 1; achEvent('duelWin'); duelEnd(`🏆 You won the duel against ${nm}! (${P.duelWins} win${P.duelWins > 1 ? 's' : ''})`, '#ffd34a'); AUDIO.victory && AUDIO.victory(); }
  if (kind === 'dend' && DUEL && DUEL.peer === from) duelEnd('The duel has ended.', '#aaaaaa');
}
const DUEL_INVITES = {}, DUEL_SENT = {};
{
  const _up = updateProjs;
  updateProjs = function (dt) { const r = _up.apply(this, arguments); for (const k in DUEL_INVITES) if ((DUEL_INVITES[k] -= dt) <= 0) delete DUEL_INVITES[k]; for (const k in DUEL_SENT) if ((DUEL_SENT[k] -= dt) <= 0) delete DUEL_SENT[k]; return r; };
}

// ---------------- party tab ----------------
UI.partyTab = function () {
  const d = h('div', 'list');
  if (!NET.online()) { d.appendChild(h('p', '', 'Play together online to trade, share a party chest, take party bounties and duel your friends. Start or join a session from the Multiplayer menu.')); return d; }
  for (const o of [...TRADE.inbox]) {
    const row = h('div', 'row', `<span class="big">📦</span><div><b>${o.price ? 'Trade offer' : 'Gift'} from ${o.name}</b><small>${o.items.map(it => { const lb = this.itemLabel(it); return `${lb.icon} ${esc(lb.name)}${it.n > 1 ? ' ×' + it.n : ''}`; }).join(', ')}${o.gold ? ` + ${fmtNum(o.gold)}g` : ''}</small><small>${o.price ? `Asks ${fmtNum(o.price)}g` : 'Free'} · expires in ${Math.ceil(o.t)}s</small></div>`), acts = h('div', 'acts');
    acts.appendChild(this.btn('✅ Accept', () => { answerOffer(o, true); this.openMenu('party'); }, 'gold small')); acts.appendChild(this.btn('✖ Decline', () => { answerOffer(o, false); this.openMenu('party'); }, 'small'));
    row.appendChild(acts); d.appendChild(row);
  }
  if (TRADE.out) d.appendChild(h('p', 'dim', `⏳ Waiting for ${peerName(TRADE.out.to)} to answer your offer (${Math.ceil(TRADE.out.t)}s)…`));
  d.appendChild(h('h4', '', '👥 Party members'));
  for (const k in NET.remote) {
    const r = NET.remote[k], p = r.p, row = h('div', 'row', `<span class="big">${CLASSES[p.cls] ? CLASSES[p.cls].icon : '🧑'}</span><div><b>${xbN(p.name) ? xbB + ' ' : ''}${cleanName(p.name)}</b><small>Lv ${p.lv | 0} ${CLASSES[p.cls] ? CLASSES[p.cls].name : ''}${p.role === 'host' ? ' · host' : ''} · ${p.sc === 'world' && r.proxy ? Math.round(Math.sqrt(dist2(r.proxy.x, r.proxy.z, P.x, P.z))) + 'm away' : 'indoors'}</small></div>`), acts = h('div', 'acts');
    acts.appendChild(this.btn('📦 Trade / gift', () => this.offerPanel(k), 'small'));
    if (DUEL_INVITES[k]) acts.appendChild(this.btn('⚔️ Accept duel', () => { delete DUEL_INVITES[k]; socSend('dyes', k); duelStart(k); this.closeAll(); }, 'gold small'));
    else if (DUEL && DUEL.peer === k) acts.appendChild(this.btn('🏳️ Yield', () => { socSend('dlost', k); duelEnd('You yielded the duel.', '#aaaaaa'); this.openMenu('party'); }, 'small'));
    else acts.appendChild(this.btn('⚔️ Challenge to duel', () => { if (DUEL) return; DUEL_SENT[k] = 30; socSend('duel', k); UI.msg(`Duel challenge sent to ${cleanName(p.name)}.`, '#ff8a5a'); }, 'small'));
    row.appendChild(acts); d.appendChild(row);
  }
  d.appendChild(this.btn('🧰 Open the party chest', () => this.partyChestPanel(), 'gold'));
  const coop = P.quests.filter(q => q.coop);
  d.appendChild(h('p', 'dim', coop.length ? `🤝 Party bounty: ${coop.map(q => `${q.title} ${q.prog}/${q.n}`).join(', ')}` : '🤝 Take a Party Bounty at any Guild — every member\'s kills count toward it.'));
  return d;
};
{
  const _mt = UI.menuTabs; UI.menuTabs = function () { const t = _mt.call(this); if (NET.online()) t.push(['party', '🤝 Party' + (TRADE.inbox.length || Object.keys(DUEL_INVITES).length ? ' ❗' : '')]); return t; };
  const _om = UI.openMenu;
  UI.openMenu = function (tab) { if (tab === 'party') { this.open(`${esc(P.name)}`, this.partyTab(), { tabs: this.menuTabs(), tab, wide: true, pause: true, id: 'menu' }); this.curTab = tab; return; } return _om.call(this, tab); };
}
