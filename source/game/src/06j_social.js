const keyName = a => keyLabel(kbBind(a));
// ============================================================================
//  FEATURES II — stables, coliseum, travelling merchant, NPC friendship,
//  main story & city quest chains, player market stall, bestiary codex,
//  gear sets and photo mode.
// ============================================================================

// ---------------- shops: stable / coliseum / merchant ----------------
{
  const _os = UI.openShop;
  UI.openShop = function (type, city) {
    if (type === 'stable') { this._reopen = () => this.stablePanel(city); return this.stablePanel(city); }
    if (type === 'arena') { this._reopen = () => this.arenaPanel(city); return this.arenaPanel(city); }
    if (type === 'merchant') { this._reopen = () => this.merchantPanel(city); return this.merchantPanel(city); }
    if (type === 'guild') questEvent('talk', { city: city.id });
    return _os.apply(this, arguments);
  };
}
UI.stablePanel = function (city) {
  P.mounts = P.mounts || [];
  const d = h('div', 'list');
  d.appendChild(h('p', '', `Ride a mount with <b>${keyName('mount')}</b> to travel much faster. Taking damage, attacking or using a skill makes you dismount. Each city's stable breeds different mounts; the Coliseum in Stonepeak rewards champions with rare ones.`));
  const show = Object.keys(MOUNTS).filter(k => MOUNTS[k].city === city.id || P.mounts.includes(k));
  for (const k of show) {
    const Mt = MOUNTS[k], own = P.mounts.includes(k), sel = P.mountSel === k;
    const row = h('div', 'row' + (own || P.gold >= (Mt.price || 0) ? '' : ' off'), `<span class="big">${Mt.icon}</span><div><b>${Mt.name}</b><small>${Mt.desc} · Speed ×${Mt.speed}${Mt.fly ? ' · flying' : ''}</small></div>${own ? '' : Mt.price ? `<span class="price">${fmtNum(Mt.price)}g</span>` : `<span class="price">${Mt.tokens}🎟️</span>`}`);
    if (own) row.appendChild(this.btn(sel ? '✓ Riding this one' : 'Choose', () => { P.mountSel = k; if (G.mounted) { dismount(); mountUp(); } this.stablePanel(city); }, sel ? 'on small' : 'small'));
    else if (Mt.price) row.appendChild(this.btn('Buy', () => { if (P.gold < Mt.price) return UI.msg('Not enough gold.', '#ff9a9a'); P.gold -= Mt.price; P.mounts.push(k); P.mountSel = P.mountSel || k; AUDIO.sfx('buy'); UI.toast(`${Mt.icon} You bought a ${Mt.name}! Press ${keyName('mount')} to ride.`, '#ffd34a'); achEvent('mount'); this.stablePanel(city); }, 'gold small'));
    d.appendChild(row);
  }
  const others = Object.keys(MOUNTS).filter(k => !show.includes(k) && MOUNTS[k].city);
  if (others.length) d.appendChild(h('p', 'dim', 'Sold elsewhere: ' + others.map(k => `${MOUNTS[k].icon} ${MOUNTS[k].name} (${CITIES.find(c => c.id === MOUNTS[k].city).name})`).join(', ')));
  this.open(`🐴 ${city.name} Stable`, d, { pause: true, id: 'shop' });
};
UI.merchantPanel = function () {
  const d = h('div', 'list');
  d.appendChild(h('p', '', '"Greetings, friend! Rare goods from distant lands — today only."'));
  for (const [id, price] of MERCHANT_STOCK()) {
    const I = ITEMS[id], row = h('div', 'row' + (P.gold < price ? ' off' : ''), `<span class="big">${I.icon}</span><div><b>${I.name}</b><small>${I.desc || ''}</small></div><span class="price">${fmtNum(price)}g</span>`);
    row.appendChild(this.btn('Buy', () => { if (P.gold < price) return UI.msg('Not enough gold.', '#ff9a9a'); if (addItem(P, id, 1)) return UI.msg('Bag full.', '#ff9a9a'); P.gold -= price; AUDIO.sfx('buy'); this.merchantPanel(); }, 'small gold'));
    d.appendChild(row);
  }
  const mp = 1800, row = h('div', 'row', `<span class="big">🗺️</span><div><b>Treasure Map</b><small>Leads to buried treasure somewhere in the world.</small></div><span class="price">${fmtNum(mp)}g</span>`);
  row.appendChild(this.btn('Buy', () => { if (P.gold < mp) return UI.msg('Not enough gold.', '#ff9a9a'); if (addItem(P, makeTreasureMap())) return UI.msg('Bag full.', '#ff9a9a'); P.gold -= mp; AUDIO.sfx('buy'); this.merchantPanel(); }, 'small gold'));
  d.appendChild(row);
  this.open('🐪 Travelling Merchant', d, { pause: true, id: 'shop' });
};

// ---------------- coliseum (arena) ----------------
const ARENA_RANKS = [[0, 'Unranked', '▫️', 0], [3, 'Bronze', '🥉', 15], [8, 'Silver', '🥈', 40], [15, 'Gold', '🥇', 90], [25, 'Platinum', '💠', 180], [40, 'Champion', '👑', 350]];
const arenaRank = w => { let r = ARENA_RANKS[0]; for (const x of ARENA_RANKS) if (w >= x[0]) r = x; return r; };
function arenaData() {
  const A = P.arena || (P.arena = { tokens: 0, best: 0, wk: 0, wkBest: 0, lastBest: 0, claimed: true });
  const wk = Math.floor(((G.day || 1) - 1) / 7);
  if (A.wk !== wk) { A.lastBest = A.wkBest; A.claimed = !A.wkBest; A.wk = wk; A.wkBest = 0; }
  return A;
}
const ARENA_POOL = () => MON_TYPES.filter(t => { const M = MONSTERS[t]; return !M.passive && !/^(pet|spirit|mount)_/.test(t) && !M.companion && !M.summon && !M.boss; });
UI.arenaPanel = function (city) {
  const A = arenaData(), d = h('div', 'list'), [, rn, ri] = arenaRank(A.wkBest);
  d.appendChild(h('p', '', `🏟️ Fight endless waves of monsters. Every cleared wave earns 🎟️ Coliseum tokens and gold; every 5th wave brings a champion. Your best wave each week sets your rank, and you can claim a reward for it the following week.`));
  d.appendChild(h('div', 'baginfo', `🎟️ ${A.tokens} tokens · This week: ${ri} ${rn} (best wave ${A.wkBest}) · All-time best ${A.best} · Week ${A.wk + 1}`));
  d.appendChild(h('p', 'dim', ARENA_RANKS.slice(1).map(r => `${r[2]} ${r[1]}: wave ${r[0]}+ → ${r[3]}🎟️ + ${fmtNum(r[3] * 100)}g`).join(' · ')));
  if (!A.claimed && A.lastBest) { const r = arenaRank(A.lastBest); d.appendChild(this.btn(`🏆 Claim last week's reward: ${r[2]} ${r[1]} (${r[3]}🎟️ + ${fmtNum(r[3] * 100)}g)`, () => { A.claimed = true; A.tokens += r[3]; P.gold += r[3] * 100; AUDIO.sfx('chest'); UI.toast(`🏆 ${r[1]} reward claimed!`, '#ffd34a'); this.arenaPanel(city); }, 'gold')); }
  d.appendChild(this.btn(NET.isGuest() ? '⚔️ The Coliseum is a solo challenge (not available while visiting another world)' : '⚔️ Enter the arena', () => { if (NET.isGuest()) return; startArena(city); }, NET.isGuest() ? 'off' : 'gold'));
  d.appendChild(h('h4', '', '🎟️ Token shop'));
  for (const [id, cost] of ARENA_SHOP) { const I = ITEMS[id], row = h('div', 'row' + (A.tokens < cost ? ' off' : ''), `<span class="big">${I.icon}</span><div><b>${I.name}</b><small>${I.desc || ''}</small></div><span class="price">${cost}🎟️</span>`); row.appendChild(this.qty(Math.min(Math.floor(A.tokens / cost), bagRoomFor(id)), n => { A.tokens -= cost * n; addItem(P, id, n); AUDIO.sfx('buy'); this.arenaPanel(city); }, { label: 'Buy', key: 'ar:' + id })); d.appendChild(row); }
  for (const k in MOUNTS) if (MOUNTS[k].tokens) { const Mt = MOUNTS[k], own = (P.mounts || []).includes(k), row = h('div', 'row' + (own || A.tokens < Mt.tokens ? ' off' : ''), `<span class="big">${Mt.icon}</span><div><b>${Mt.name}</b><small>${Mt.desc} · Speed ×${Mt.speed}</small></div><span class="price">${own ? 'Owned' : Mt.tokens + '🎟️'}</span>`); if (!own) row.appendChild(this.btn('Buy', () => { if (A.tokens < Mt.tokens) return UI.msg('Not enough tokens.', '#ff9a9a'); A.tokens -= Mt.tokens; (P.mounts = P.mounts || []).push(k); P.mountSel = k; UI.toast(`${Mt.icon} ${Mt.name} is yours!`, '#ffd34a'); this.arenaPanel(city); }, 'gold small')); d.appendChild(row); }
  const tr = 'arena_trophy', tc = 150, row = h('div', 'row' + (A.tokens < tc ? ' off' : ''), `<span class="big">${FURNITURE[tr].icon}</span><div><b>${FURNITURE[tr].name}</b><small>Furniture for your home.</small></div><span class="price">${tc}🎟️</span>`);
  row.appendChild(this.btn('Buy', () => { if (A.tokens < tc) return; A.tokens -= tc; P.furnInv[tr] = (P.furnInv[tr] || 0) + 1; UI.msg('Trophy added to your furniture.', '#8fe38f'); this.arenaPanel(city); }, 'small')); d.appendChild(row);
  this.open('🏟️ Stonepeak Coliseum', d, { pause: true, id: 'shop', wide: true });
};
function startArena(city) {
  const cd = G.cityData.find(c => c.city.id === 'stonepeak'), b = cd && cd.buildings.find(q => q.type === 'arena');
  const ret = b ? b.out.slice() : [city.x, city.z + 10];
  if (typeof inShop === 'function' && inShop()) leaveScene();
  dismount();
  const D = { idx: 90, id: 'arena', theme: 'tomb', name: 'Stonepeak Coliseum', baseLv: 1, ox: DUN_X0 + 90 * 300, oz: DUN_Z0, arena: true };
  G.dun = { D, s: null, ret, arena: { wave: 0, t: 0, cleared: true, tokens: 0, started: false } };
  UI.closeAll(); enterFloor(1);
  UI.toast('🏟️ The Coliseum — step into the sand to begin', '#ffb070');
  UI.msg('The crowd roars! Walk into the arena to start the first wave. Leave by the stairs you came in through.', '#ffb070');
}
{
  const _gf = genFloor;
  genFloor = function (D, f) {
    if (!D.arena) return _gf(D, f);
    const g = new Uint8Array(DN * DN), carve = (x0, z0, w, h) => { for (let i = x0; i < x0 + w; i++) for (let j = z0; j < z0 + h; j++) g[i + j * DN] = 1; };
    const arena = { x: 6, z: 4, w: 26, h: 23, arena: true }, start = { x: 15, z: 30, w: 8, h: 6 };
    carve(arena.x, arena.z, arena.w, arena.h); carve(start.x, start.z, start.w, start.h); carve(18, 27, 2, 3);
    for (const r of [arena, start]) { r.cx = r.x + (r.w >> 1); r.cz = r.z + (r.h >> 1); }
    return { g, rooms: [start, arena], start, stairs: { i: 19, j: 1 }, up: { i: start.cx, j: start.cz + 0.3 }, spawns: [], chests: [], kinds: [], boss: false, bossDef: null, arena, rest: false, spring: null };
  };
  const _ld = leaveDungeon;
  leaveDungeon = function (silent) { if (G.dun && G.dun.arena) { const A = G.dun.arena; if (A.wave > 1 || A.cleared) UI.msg(`🏟️ Coliseum run over — you reached wave ${A.cleared ? A.wave : A.wave - 1} and earned ${A.tokens}🎟️.`, '#ffb070'); for (const e of G.ents) if (e.arena) { e.dead = true; e.silent = true; } } return _ld.apply(this, arguments); };
}
function arenaTick(dt) {
  if (!G.dun || !G.dun.arena || !DUNM) return;
  const A = G.dun.arena, D = G.dun.D, F = DUNM.F, ar = F.arena;
  if (!A.started) { if (P.z < D.oz + (ar.z + ar.h) * DCS - 2) { A.started = true; A.t = 3; UI.toast('⚔️ Wave 1 incoming!', '#ff8a5a'); } else return; }
  const alive = G.ents.filter(e => e.arena && !e.dead);
  if (!alive.length && !A.cleared && A.wave > 0) {
    A.cleared = true; const tok = A.wave + Math.floor(A.wave / 5) * 3, gold = 25 * A.wave; A.tokens += tok;
    const AD = arenaData(); AD.tokens += tok; P.gold += gold; AD.wkBest = Math.max(AD.wkBest, A.wave); AD.best = Math.max(AD.best, A.wave);
    questEvent('arena', { wave: A.wave }); achEvent('arenaWave');
    UI.toast(`🏆 Wave ${A.wave} cleared! +${tok}🎟️ +${gold}g`, '#ffd34a'); AUDIO.sfx('ach', 0.7); A.t = 6;
    if (A.wave % 5 === 0) { const hp = pStats(); P.hp = Math.min(hp.maxHp, P.hp + hp.maxHp * 0.4); P.mp = Math.min(hp.maxMp, P.mp + hp.maxMp * 0.4); UI.msg('The crowd throws you healing herbs! (+40% HP/MP)', '#8fe38f'); }
  }
  if (A.cleared) {
    A.t -= dt;
    if (A.t <= 0) {
      A.wave++; A.cleared = false;
      const pool = ARENA_POOL(), rnd = Math.random, n = Math.min(3 + Math.floor(A.wave / 2), 10), lv = Math.max(4, Math.round(P.lv * 0.75 + A.wave * 1.1));
      for (let k = 0; k < n; k++) {
        const t = pool[(rnd() * pool.length) | 0], a = k / n * 6.28, x = dwx(D, ar.cx) + Math.cos(a) * 14, z = dwz(D, ar.cz) - 4 + Math.sin(a) * 10;
        const champ = A.wave % 5 === 0 && k === 0, M = MONSTERS[t];
        const e = spawnMonster(t, x, z, lv + (champ ? 3 : 0), M.noElement ? null : (M.el || rnd1(['fire', 'water', 'earth', 'wind', 'light', 'dark'])), 'enemy', { elite: champ ? 2 : rnd() < Math.min(0.4, A.wave * 0.02) ? 1 : 0 });
        e.arena = true; e.homeX = P.x; e.homeZ = P.z; e.target = P; e.xp = Math.round(e.xp * 0.6);
        emit(x, DUN_Y + 0.5, z, 20, [1, 0.6, 0.3], { speed: 2, up: 3, life: 0.6 });
      }
      UI.toast(`⚔️ Wave ${A.wave}${A.wave % 5 === 0 ? ' — CHAMPION!' : ''}`, A.wave % 5 === 0 ? '#ff5a3a' : '#ff8a5a'); AUDIO.sfx('boom', 0.5);
    }
  }
  // arena monsters never leave the sand and always hunt the player
  for (const e of alive) { if (!e.target && !G.dead) e.target = P; e.homeX = P.x; e.homeZ = P.z; }
}

// ---------------- NPC friendship ----------------
const friendKey = npc => npc && npc.city ? `${npc.city.id}:${npc.role === 'villager' ? npc.name : npc.role}` : null;
function friendPts(npc) { const k = friendKey(npc); return k ? ((P.friends || {})[k] || 0) : 0; }
function friendHearts(npc) { return Math.min(10, Math.floor(friendPts(npc) / 100)); }
function addFriend(npc, n) {
  const k = friendKey(npc); if (!k) return; P.friends = P.friends || {}; P.friendRew = P.friendRew || {};
  const before = friendHearts(npc); P.friends[k] = Math.min(1000, (P.friends[k] || 0) + n); const after = friendHearts(npc);
  if (after > before) {
    UI.toast(`💖 ${npc.name} — ${after} heart${after > 1 ? 's' : ''}!`, '#ff8ac8'); achEvent('heart');
    for (let hh = before + 1; hh <= after; hh++) if (hh % 2 === 0 && (P.friendRew[k] || 0) < hh) { P.friendRew[k] = hh; const [id, c] = HEART_GIFTS[(hh / 2 + k.length) % HEART_GIFTS.length]; addItem(P, id, c); UI.msg(`🎁 ${npc.name} gives you ${c}× ${ITEMS[id].icon} ${ITEMS[id].name} as a token of friendship!`, '#ff8ac8'); }
  }
}
const heartsHTML = n => '❤️'.repeat(Math.min(10, n)) + '🤍'.repeat(Math.max(0, 10 - n));
{
  const _talk = UI.talk;
  UI.talk = function (npc) {
    const k = friendKey(npc); P.friendDay = P.friendDay || {};
    if (k && P.friendDay[k] !== G.day) { P.friendDay[k] = G.day; addFriend(npc, 8); }
    if (npc.role === 'guild') questEvent('talk', { city: npc.city.id });
    _talk.call(this, npc);
    const dlg = this.modal.querySelector('.dialog'), acts = dlg && dlg.querySelector('.acts'); if (!acts) return;
    const hh = friendHearts(npc);
    dlg.insertBefore(h('p', 'dim', `<span title="Friendship">${heartsHTML(hh)}</span>${hh && npc.role !== 'villager' ? ` · ${Math.round(Math.min(0.15, hh * 0.015) * 100)}% friend discount` : ''}${hh >= 2 ? '' : ' · Chat daily and bring gifts to become friends.'}`), acts);
    acts.insertBefore(this.btn('🎁 Give a gift', () => this.giftPanel(npc)), acts.lastChild);
    if (npc.role === 'stable' || npc.role === 'arena' || npc.role === 'merchant') { /* trade button already opens the right panel */ }
  };
}
UI.giftPanel = function (npc) {
  const k = friendKey(npc), likes = GIFT_LIKES[npc.role] || GIFT_LIKES.villager, d = h('div', 'list'); P.giftDay = P.giftDay || {};
  if (P.giftDay[k] === G.day) { d.appendChild(h('p', '', `${esc(npc.name)} has already received a gift from you today. Come back tomorrow!`)); }
  else {
    d.appendChild(h('p', 'dim', `One gift per day. ${esc(npc.name)} especially loves: ${likes.filter(id => ITEMS[id]).map(id => ITEMS[id].icon + ' ' + ITEMS[id].name).join(', ')}.`));
    const stacks = P.inv.filter(it => typeof it.id === 'string' && ITEMS[it.id] && ITEMS[it.id].cat !== 'quest').sort((a, b) => likes.includes(b.id) - likes.includes(a.id) || ITEMS[b.id].value - ITEMS[a.id].value);
    for (const it of stacks) {
      const I = ITEMS[it.id], liked = likes.includes(it.id) || likes.includes(I.baseFood), pts = liked ? 60 : Math.round(12 + Math.min(30, I.value / 10));
      const row = h('div', 'row', `<span class="big">${I.icon}</span><div><b>${I.name}${liked ? ' 💖' : ''}</b><small>×${it.n} · +${pts} friendship</small></div>`);
      row.appendChild(this.btn('Give', () => { removeItem(P, it.id, 1); P.giftDay[k] = G.day; addFriend(npc, pts); UI.msg(liked ? `${npc.name}: "Oh, I love this! Thank you!"` : `${npc.name}: "How thoughtful, thank you."`, '#ff8ac8'); AUDIO.sfx('equip', 0.6); this.talk(npc); }, 'small'));
      d.appendChild(row);
    }
    if (!stacks.length) d.appendChild(h('p', 'dim', 'You have nothing to give.'));
  }
  d.appendChild(this.btn('← Back', () => this.talk(npc), 'small'));
  this.open(`🎁 Gift for ${esc(npc.name)}`, d, { pause: true, id: 'talk' });
};

// ---------------- main story & city quest chains ----------------
const objText = o => ({ talk: () => `Talk to the Guild in ${CITIES.find(c => c.id === o[1]).name}`, kill: () => `Defeat ${o[1]} monsters`, visit: () => `Reach ${CITIES.find(c => c.id === o[1]).name}`, floor: () => `Reach dungeon floor ${o[1]}`, guardian: () => `Defeat a floor-${o[1]}+ guardian`, boss: () => 'Defeat a world boss', arena: () => `Clear Coliseum wave ${o[1]}`, level: () => `Reach level ${o[1]}`, killType: () => `Defeat ${o[2]} ${MONSTERS[o[1]] ? MONSTERS[o[1]].name : o[1]}`, collect: () => `Bring ${o[2]} ${ITEMS[o[1]] ? ITEMS[o[1]].icon + ' ' + ITEMS[o[1]].name : o[1]}`, elite: () => `Defeat ${o[1]} elite monster` }[o[0]] || (() => ''))();
const objGoal = o => ({ kill: o[1], killType: o[2], collect: o[2], elite: o[1] }[o[0]] || 1);
function questSteps() {
  const out = []; P.story = P.story || { i: 0, prog: 0 }; P.chains = P.chains || {};
  if (P.story.i < STORY.length) out.push({ s: STORY[P.story.i], st: P.story, story: true });
  for (const cid in CHAINS) { const c = P.chains[cid] || (P.chains[cid] = { i: 0, prog: 0 }); if (c.i < CHAINS[cid].steps.length) out.push({ s: CHAINS[cid].steps[c.i], st: c, chain: cid }); }
  return out;
}
function completeStep(q) {
  const s = q.s; P.gold += s.gold || 0; if (s.xp) gainXP(s.xp); for (const [id, n] of s.items || []) addItem(P, id, n);
  q.st.i++; q.st.prog = 0; AUDIO.sfx('ach', 0.8); achEvent('storyStep');
  if (q.story) { UI.toast(`📖 Story complete: ${s.title}`, '#ffd34a'); const nx = STORY[q.st.i]; UI.msg(nx ? `📖 Next — ${nx.title}: ${nx.desc}` : '📖 You have completed the main story. You are a true Hero of Another World!', '#ffd34a'); if (!nx) ultBanner('LEGEND', 'Hero of Another World'); }
  else { const C = CHAINS[q.chain], nx = C.steps[q.st.i]; UI.toast(`📜 ${C.title}: step complete! +${s.gold}g`, '#7fd4ff'); UI.msg(nx ? `📜 ${C.title} — next: ${nx.desc}` : `📜 ${C.title} complete! ${CITIES.find(c => c.id === q.chain).name} thanks you.`, '#7fd4ff'); }
}
function questEvent(kind, d = {}) {
  if (!P || !G.started) return;
  for (const q of questSteps()) {
    const o = q.s.obj; let hit = false;
    if (kind === 'kill') {
      if (o[0] === 'kill') { q.st.prog++; hit = q.st.prog >= o[1]; }
      if (o[0] === 'killType' && (d.type === o[1] || (MONSTERS[d.type] && MONSTERS[d.type].base === o[1]))) { q.st.prog++; hit = q.st.prog >= o[2]; }
      if (o[0] === 'elite' && d.elite) { q.st.prog++; hit = q.st.prog >= o[1]; }
      if (o[0] === 'boss' && d.boss && !String(d.boss).startsWith('dun')) hit = true;
    }
    if (kind === 'dunBoss' && o[0] === 'guardian' && d.floor >= o[1]) hit = true;
    if (kind === 'arena' && o[0] === 'arena' && d.wave >= o[1]) hit = true;
    if (kind === 'talk' && o[0] === 'talk' && d.city === o[1]) hit = true;
    if (kind === 'poll') {
      if (o[0] === 'visit') { const c = insideCity(P.x, P.z); hit = G.scene === 'world' && c && c.id === o[1]; }
      if (o[0] === 'floor') hit = (achData().s.dunDeep || 0) >= o[1];
      if (o[0] === 'level') hit = P.lv >= o[1];
      if (o[0] === 'collect') { q.st.prog = Math.min(o[2], countItem(P, o[1])); if (q.st.prog >= o[2]) { removeItem(P, o[1], o[2]); hit = true; } }
    }
    if (hit) completeStep(q);
  }
}
{
  const _ae = achEvent;
  achEvent = function (kind, d = {}) {
    const r = _ae.apply(this, arguments);
    try {
      if (kind === 'kill') { questEvent('kill', d); if (typeof partyKill === 'function') partyKill(d); }
      if (kind === 'dunBoss' && G.dun) questEvent('dunBoss', { floor: G.dun.floor });
    } catch (e) { console.error(e); }
    return r;
  };
  const _qt = UI.questsTab;
  UI.questsTab = function () {
    const d = _qt.call(this), top = h('div', 'list');
    const steps = questSteps();
    top.appendChild(h('h4', '', '📖 Main story'));
    const sq = steps.find(q => q.story);
    if (sq) { const o = sq.s.obj, g = objGoal(o); top.appendChild(h('div', 'row', `<span class="big">📖</span><div><b>Chapter ${P.story.i + 1}/${STORY.length}: ${sq.s.title}</b><small>${sq.s.desc}</small><small>Objective: ${objText(o)}${g > 1 ? ` (${sq.st.prog}/${g})` : ''} · Reward ${fmtNum(sq.s.gold)}g${sq.s.xp ? `, ${fmtNum(sq.s.xp)} XP` : ''}${(sq.s.items || []).map(([id, n]) => `, ${n}× ${ITEMS[id].icon}`).join('')}</small></div>`)); }
    else top.appendChild(h('p', '', '👑 Story complete — Hero of Another World.'));
    top.appendChild(h('h4', '', '📜 City quest chains'));
    for (const cid in CHAINS) {
      const C = CHAINS[cid], st = P.chains[cid], s = C.steps[st.i], city = CITIES.find(c => c.id === cid);
      if (!s) { top.appendChild(h('div', 'row off', `<span class="big">✅</span><div><b>${C.title}</b><small>${city.name} · complete</small></div>`)); continue; }
      const g = objGoal(s.obj);
      top.appendChild(h('div', 'row', `<span class="big">📜</span><div><b>${C.title} (${st.i + 1}/${C.steps.length})</b><small>${city.name} · ${s.desc}</small><small>${objText(s.obj)}${g > 1 ? ` (${st.prog}/${g})` : ''} · Reward ${fmtNum(s.gold)}g${(s.items || []).map(([id, n]) => `, ${n}× ${ITEMS[id].icon}`).join('')}</small></div>`));
    }
    top.appendChild(h('h4', '', '⚔️ Guild quests'));
    d.insertBefore(top, d.firstChild);
    return d;
  };
}

// ---------------- player market stall ----------------
const STALL_MAX = 8;
function stallData() { return P.stall || (P.stall = { items: [], gold: 0, sold: 0 }); }
let _stallT = 40;
function stallTick(dt) {
  const S = P && P.stall; if (!S || !S.items.length) return;
  if ((_stallT -= dt) > 0) return; _stallT = 40;
  for (let i = S.items.length - 1; i >= 0; i--) {
    const L = S.items[i], v = Math.max(1, itemValue(L.it)), ratio = L.price / v, chance = clamp(1.25 - ratio * 0.55, 0.04, 0.85) * (evNow('market') ? 1.5 : 1) * 0.5;
    if (Math.random() < chance) {
      const n = L.it.n ? Math.min(L.it.n, 1 + ((Math.random() * Math.min(5, L.it.n)) | 0)) : 1;
      S.gold += L.price * n; S.sold += n; const nm = UI.itemLabel(L.it).name;
      if (L.it.n && L.it.n > n) L.it.n -= n; else S.items.splice(i, 1);
      UI.msg(`🧺 Your market stall sold ${n}× ${nm} for ${fmtNum(L.price * n)}g — collect it at any General Store.`, '#ffd34a');
    }
  }
}
UI.stallPanel = function (city) {
  const S = stallData(), d = h('div', 'list');
  d.appendChild(h('p', '', `Rent a stall in the market and let shoppers buy your goods while you adventure. Price items near their value and they sell quickly; overprice them and they'll sit for a while. Up to ${STALL_MAX} listings.`));
  const top = h('div', 'baginfo', `💰 Earnings waiting: <b>${fmtNum(S.gold)}g</b> · Items sold so far: ${S.sold}`); d.appendChild(top);
  if (S.gold) d.appendChild(this.btn(`Collect ${fmtNum(S.gold)}g`, () => { P.gold += S.gold; S.gold = 0; AUDIO.sfx('buy'); this.stallPanel(city); }, 'gold'));
  d.appendChild(h('h4', '', `On your stall (${S.items.length}/${STALL_MAX})`));
  S.items.forEach((L, i) => { const lb = UI.itemLabel(L.it), row = h('div', 'row', `<span class="big">${lb.icon}</span><div><b>${esc(lb.name)}${L.it.n ? ' ×' + L.it.n : ''}</b><small>${fmtNum(L.price)}g each · worth about ${itemValue(L.it)}g</small></div>`); row.appendChild(this.btn('Take back', () => { if (addItem(P, L.it.n ? L.it.id : L.it, L.it.n || 1)) return UI.msg('Bag full.', '#ff9a9a'); S.items.splice(i, 1); this.stallPanel(city); }, 'small')); d.appendChild(row); });
  if (S.items.length < STALL_MAX) {
    d.appendChild(h('h4', '', 'List something from your bag'));
    P.inv.forEach((it, i) => {
      if (it.cat === 'tmap' || it.cat === 'quest') return;
      const lb = UI.itemLabel(it), v = itemValue(it), row = h('div', 'row', `<span class="big">${lb.icon}</span><div><b>${esc(lb.name)}${it.n ? ' ×' + it.n : ''}</b><small>Worth about ${v}g each</small></div>`), acts = h('div', 'acts');
      for (const [lab, k] of [['Cheap', 1.1], ['Fair', 1.5], ['Pricey', 2.2]]) acts.appendChild(this.btn(`${lab} · ${fmtNum(Math.max(1, Math.round(v * k)))}g`, () => { P.inv.splice(i, 1); S.items.push({ it, price: Math.max(1, Math.round(v * k)) }); _stallT = Math.min(_stallT, 20); this.stallPanel(city); }, 'small'));
      row.appendChild(acts); d.appendChild(row);
    });
  }
  this.open(`🧺 Market Stall — ${city.name}`, d, { pause: true, id: 'shop', wide: true });
};
{
  const _tp = UI.tradePanel;
  UI.tradePanel = function (type, city) {
    const r = _tp.apply(this, arguments);
    const tabs = this.modal.querySelector('.subtabs');
    if (tabs && type === 'general') tabs.appendChild(this.btn(`🧺 Market stall${P.stall && P.stall.gold ? ` (${fmtNum(P.stall.gold)}g!)` : ''}`, () => this.stallPanel(city)));
    if (tabs && (type === 'weapon' || type === 'armor' || type === 'magic')) tabs.appendChild(this.btn('💎 Gems & Enchanting', () => this.jewelPanel()));
    return r;
  };
}

// ---------------- bestiary codex ----------------
UI._codexCat = 'surface';
UI.codexTab = function () {
  const d = h('div', 'list'), A = achData(), cat = this._codexCat;
  const tabs = h('div', 'subtabs');
  for (const [k, l] of [['surface', '🌲 Wilds'], ['dungeon', '🕳️ Dungeons'], ['bosses', '💀 Bosses'], ['fish', '🐟 Fish']]) tabs.appendChild(this.btn(l, () => { this._codexCat = k; this.openMenu('codex'); }, cat === k ? 'on' : ''));
  d.appendChild(tabs);
  if (cat === 'fish') {
    const all = [...new Set(Object.values(FISH_TABLE).flat().map(x => x[0]).concat(['moonfish']))], log = P.fishLog || {};
    d.appendChild(h('p', 'dim', `Caught ${all.filter(id => log[id]).length}/${all.length} kinds.`));
    const grid = h('div', 'codexgrid'); grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px';
    for (const id of all) grid.appendChild(h('div', 'row' + (log[id] ? '' : ' off'), log[id] ? `<span class="big">${ITEMS[id].icon}</span><div><b>${ITEMS[id].name}</b><small>Caught ${log[id]} · ${ITEMS[id].value}g</small></div>` : `<span class="big">❔</span><div><b>???</b><small>Not caught yet</small></div>`));
    d.appendChild(grid); return d;
  }
  if (cat === 'bosses') {
    for (const B of BOSSES) { const k = A.s['boss_' + B.id] || 0; d.appendChild(h('div', 'row' + (k ? '' : ' off'), `<span class="big">${k ? '💀' : '❔'}</span><div><b>${k ? B.name : '???'}</b><small>${k ? `${MONSTERS[B.type].name} · ${B.element ? EL[B.element].icon : ''} · defeated ${k}×` : 'A powerful being roams the world…'}</small></div>`)); }
    return d;
  }
  const isPetLike = t => /^(pet|spirit|mount)_/.test(t) || MONSTERS[t].summon || MONSTERS[t].companion;
  const list = MON_TYPES.filter(t => !isPetLike(t) && (cat === 'dungeon' ? !!MONSTERS[t].base : !MONSTERS[t].base));
  const known = list.filter(t => A.s[t]).length;
  d.appendChild(h('p', 'dim', `Discovered ${known}/${list.length}. Defeat 10 of a kind to learn its drops; 50 for full mastery (+1% damage against it).`));
  const grid = h('div', 'codexgrid'); grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px';
  for (const t of list) {
    const M = MONSTERS[t], k = A.s[t] || 0;
    if (!k) { grid.appendChild(h('div', 'row off', `<span class="big">❔</span><div><b>???</b><small>Not yet encountered</small></div>`)); continue; }
    const drops = k >= 10 ? (M.drops || []).map(x => ITEMS[x[0]] ? ITEMS[x[0]].icon : '').join(' ') : '🔒 (10 kills)';
    grid.appendChild(h('div', 'row', `<span class="big">${k >= 50 ? '⭐' : M.passive ? '🦌' : '👾'}</span><div><b>${M.name}</b><small>Defeated ${k}${M.el ? ' · ' + EL[M.el].icon : ''}${M.passive ? ' · passive' : ''}</small><small>Drops: ${drops || '—'}</small></div>`));
  }
  d.appendChild(grid);
  return d;
};
{
  // codex mastery: +1% damage against kinds you've defeated 50 times
  const _ah = applyHit;
  applyHit = function (src, tgt, base, opt) { if (src === P && tgt && tgt.type && G.started) { const k = achData().s[tgt.type] || 0; if (k >= 50) base *= 1.01 + Math.min(0.04, (k - 50) / 5000); } return _ah.call(this, src, tgt, base, opt); };
}

// ---------------- gear sets ----------------
{
  const _st = UI.statsTab;
  UI.statsTab = function () {
    const d = _st.call(this); P.gearSets = P.gearSets || [null, null, null];
    d.appendChild(h('h4', '', '🎽 Gear sets'));
    d.appendChild(h('p', 'dim', 'Save what you are wearing and switch back to it in one click (items must be in your bag or already equipped).'));
    P.gearSets.forEach((gs, i) => {
      const row = h('div', 'row', `<span class="big">${['①', '②', '③'][i]}</span><div><b>${gs ? esc(gs.name) : 'Empty set'}</b><small>${gs ? Object.keys(gs.uids).map(sl => { const it = findGear(gs.uids[sl]); return it ? it.icon : '❌'; }).join(' ') : '—'}</small></div>`), acts = h('div', 'acts');
      acts.appendChild(this.btn('💾 Save current', () => { const uids = {}; for (const sl in P.eq) if (P.eq[sl] && P.eq[sl].uid != null && P.eq[sl].cat === 'equip') uids[sl] = P.eq[sl].uid; P.gearSets[i] = { name: `${(P.eq.weapon && P.eq.weapon.name) || 'Set'} set`, uids }; UI.msg('Gear set saved.', '#8fe38f'); this.openMenu('stats'); }, 'small'));
      if (gs) acts.appendChild(this.btn('🔁 Equip', () => { let n = 0; for (const sl in gs.uids) { const idx = P.inv.findIndex(it => it.uid === gs.uids[sl]); if (idx >= 0) { equipItem(idx); n++; } } UI.msg(n ? `Switched to ${gs.name}.` : 'Already wearing that set.', '#8fe38f'); this.openMenu('stats'); }, 'small gold'));
      row.appendChild(acts); d.appendChild(row);
    });
    if (P.prestige != null) d.insertBefore(h('p', '', `🌟 Prestige class: <b>${PRESTIGE[P.cls][P.prestige][1]} ${PRESTIGE[P.cls][P.prestige][0]}</b>`), d.firstChild);
    return d;
  };
}
function findGear(uid) { for (const sl in P.eq) if (P.eq[sl] && P.eq[sl].uid === uid) return P.eq[sl]; return P.inv.find(it => it.uid === uid); }

// ---------------- photo mode ----------------
let _photoHint = null;
function togglePhoto() {
  G.photo = !G.photo;
  if (!document.getElementById('photocss')) { const s = document.createElement('style'); s.id = 'photocss'; s.textContent = 'body.photo #hud,body.photo #minimap,body.photo #log,body.photo #toast,body.photo #prompt,body.photo #labels,body.photo #floats,body.photo #xhair,body.photo #topright,body.photo #touch,body.photo .touchui,body.photo #vignette{display:none!important}#photohint{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);background:rgba(10,10,20,.6);color:#fff;padding:6px 12px;border-radius:10px;font:13px sans-serif;z-index:50;display:flex;gap:8px;align-items:center}#photohint button{font:inherit;padding:3px 10px;border-radius:7px;border:1px solid #fff6;background:#fff2;color:#fff;cursor:pointer}'; document.head.appendChild(s); }
  document.body.classList.toggle('photo', G.photo);
  if (G.photo) {
    _photoHint = document.createElement('div'); _photoHint.id = 'photohint';
    _photoHint.innerHTML = `📷 Photo mode — orbit and zoom the camera. <button id="ph_snap">📸 Save picture</button><button id="ph_freeze">⏸ Freeze</button><button id="ph_exit">✕ Exit (${keyName('photo')})</button>`;
    document.body.appendChild(_photoHint);
    _photoHint.querySelector('#ph_snap').onclick = () => { G.snap = true; };
    _photoHint.querySelector('#ph_freeze').onclick = e => { G.paused = !G.paused; e.target.textContent = G.paused ? '▶ Resume' : '⏸ Freeze'; };
    _photoHint.querySelector('#ph_exit').onclick = () => togglePhoto();
  } else { if (_photoHint) _photoHint.remove(); _photoHint = null; if (!UI.isOpen()) G.paused = false; }
}
{
  const _r = render;
  render = function (dt) {
    const r = _r.apply(this, arguments);
    if (G.snap) {
      G.snap = false;
      try {
        const url = canvas.toDataURL('image/png'), a = document.createElement('a'); a.href = url; a.download = `reborn-${Date.now()}.png`; document.body.appendChild(a); a.click(); a.remove();
        const d = h('div', 'list'); d.appendChild(h('p', 'dim', 'If the download did not start, right-click (or long-press) the picture to save it.')); const img = document.createElement('img'); img.src = url; img.style.cssText = 'max-width:100%;border-radius:8px'; d.appendChild(img);
        UI.toast('📸 Snapshot taken!', '#ffffff'); setTimeout(() => { if (G.photo) togglePhoto(); UI.open('📸 Your picture', d, { pause: true, id: 'photo', wide: true }); }, 50);
      } catch (e) { UI.msg('Could not capture the picture here.', '#ff9a9a'); }
    }
    return r;
  };
}

// ---------------- per-frame ----------------
{
  let pollT = 0;
  const _up = updateProjs;
  updateProjs = function (dt) {
    const r = _up.apply(this, arguments);
    try { if (G.started && P) { arenaTick(dt); stallTick(dt); if ((pollT -= dt) <= 0) { pollT = 1; questEvent('poll'); } } } catch (e) { console.error(e); }
    return r;
  };
}
