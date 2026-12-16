// ============================================================================
//  NET — online co-op through the artifact "room" capability.
//  One player hosts (authoritative monsters, time of day); others join with
//  a 5-letter code. Each player keeps their own character, bag and loot.
//  Everything travels in presence (absolute state, ~12 Hz), so no special
//  send permissions are needed. All remote data is untrusted: clamped/escaped.
// ============================================================================
const NET = {
  room: null, nr: null, state: 'off', code: '', remote: {}, seq: 0, out: { fx: [], hits: [], kills: [], dmg: [], mfx: [] }, chat: null,
  sendT: 0, unsub: [], lastHostSeen: 0, ready: false,
  available() { return !!this.room; },
  isHost() { return this.state === 'host'; },
  isGuest() { return this.state === 'guest'; },
  online() { return this.state === 'host' || this.state === 'guest'; },
  hostPeer() { for (const k in this.remote) if (this.remote[k].p.role === 'host') return this.remote[k]; return null; },
  initState: 'waiting', lastErr: '',
  async init(tries = 0) {
    // the platform bridge can appear a moment after the page starts, and use() may take a while to answer
    if (!(window.claude && typeof window.claude.use === 'function')) { if (tries < 40) setTimeout(() => this.init(tries + 1), 750); else this.initState = 'unavailable'; return; }
    try {
      const r = await window.claude.use('room');
      if (r) { this.room = r; this.ready = true; this.initState = 'ready'; try { r.onConnection(c => { this.connected = c; }, e => { this.lastErr = e && e.code || 'error'; this.initState = 'unavailable'; this.room = null; }); } catch (e) { } }
      else this.initState = 'unavailable';
    } catch (e) { this.initState = 'unavailable'; this.lastErr = e && e.code || String(e); }
    if (UI.panel === 'title') UI.title(); else if (UI.panel === 'mp' && UI._mpBack) UI.mpMenu(UI._mpBack);
  },
  genCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 5; i++) s += A[(Math.random() * A.length) | 0]; return s; },
  async start(role, code) {
    if (!this.room) { UI.msg('Online play is not available in this view.', '#ff9a9a'); return false; }
    await this.leave(true);
    this.state = 'connecting'; this.code = code.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
    try {
      this.nr = await this.room.join('isekai-' + this.code.toLowerCase());
    } catch (e) { this.state = 'off'; UI.msg('Could not join the session (' + (e && e.code || 'error') + ').', '#ff9a9a'); return false; }
    this.attach(role);
    return true;
  },
  // shared by both transports (the claude.ai room, or a direct WebRTC link)
  attach(role) {
    this.state = role; this.remote = {}; this.out = { fx: [], hits: [], kills: [], dmg: [], mfx: [] };
    this.unsub.push(this.nr.onPeers(ch => this.onPeers(ch), err => { UI.msg(err.code === 'host_left' ? '🌐 The host has left — you are back in your own world.' : 'Connection lost (' + err.code + '). Open Multiplayer to re-join.', '#ff9a9a'); this.leave(true); }));
    this.sendNow();
    const direct = this.nr === RTC || this.nr === RELAY;
    if (role === 'guest') { // drop local monsters: the host owns the world
      G.ents = G.ents.filter(e => e.pet); G.projs = []; G.loots = [];
      if (!direct) {
        UI.toast(`🌐 Joined session ${this.code}`, '#7fd4ff');
        setTimeout(() => { if (this.isGuest() && !this.hostPeer()) UI.msg(`No host found yet for ${this.code}. Check the code, and that the host is hosting in the same game page on claude.ai.`, '#ffd34a'); }, 8000);
      }
    } else UI.toast(direct ? (this.nr.code ? `🌐 Hosting — your game code is ${this.nr.code}` : '🌐 Hosting a direct game — invite friends from Multiplayer') : `🌐 Hosting session ${this.code}`, '#7fd4ff');
  },
  async hostCode() { await this.leave(true); const c = await RELAY.host(); this.code = c; this.nr = RELAY; this.attach('host'); return c; },
  async joinCode(code) { await this.leave(true); await RELAY.join(code); this.code = RELAY.code; this.nr = RELAY; this.attach('guest'); UI.toast('🌐 Connected! Welcome to your friend\'s world.', '#7fd4ff'); },
  async hostDirect() { await this.leave(true); await RTC.leave(); RTC.role = 'host'; this.code = 'DIRECT'; this.nr = RTC; this.attach('host'); },
  async joinDirect(inviteCode) {
    await this.leave(true);
    const reply = await RTC.answer(inviteCode);
    this.code = 'DIRECT'; this.nr = RTC; this.attach('guest');
    return reply;
  },
  async leave(silent) {
    for (const u of this.unsub) try { u(); } catch (e) { }
    this.unsub = [];
    if (this.nr) { try { await this.nr.leave(); } catch (e) { } }
    const was = this.state; this.nr = null; this.state = 'off';
    for (const k in this.remote) this.dropRemote(k);
    this.remote = {};
    G.ents = G.ents.filter(e => !e.mirror);
    if (!silent && was !== 'off') UI.msg('You left the online session.', '#dddddd');
  },
  onPeers(ch) {
    for (const p of ch.peers) {
      if (p.isMe || p.kind !== 'viewer') continue;
      const pres = p.presence && p.presence.g;
      if (!pres || typeof pres !== 'object') continue;
      let r = this.remote[p.peer];
      if (!r) { r = this.remote[p.peer] = { peer: p.peer, p: pres, seen: { fx: 0, hits: 0, kills: 0, dmg: 0, mfx: 0, chat: 0 }, proxy: null, agent: null, pets: [] }; this.prime(r, pres); UI.msg(`🌐 ${cleanName(pres.name)} joined the session.`, '#7fd4ff'); }
      r.p = pres; r.t = performance.now();
    }
    for (const p of ch.left) if (this.remote[p.peer]) { UI.msg(`🌐 ${cleanName(this.remote[p.peer].p.name)} left.`, '#dddddd'); this.dropRemote(p.peer); delete this.remote[p.peer]; }
  },
  // don't replay events that happened before we arrived
  prime(r, p) { for (const k of ['fx', 'hits', 'kills', 'dmg', 'mfx']) { const a = Array.isArray(p[k]) ? p[k] : []; r.seen[k] = a.reduce((m, x) => Math.max(m, num(x[0])), 0); } r.seen.chat = Array.isArray(p.chat) ? num(p.chat[0]) : 0; },
  dropRemote(k) { const r = this.remote[k]; if (!r) return; if (r.proxy) freeNode(r.proxy.model); if (r.agent) r.agent.dead = true; for (const pp of r.pets) pp.dead = true; },
  push(list, item, max = 14) { item.unshift(++this.seq); this.out[list].unshift(item); if (this.out[list].length > max) this.out[list].length = max; },
  // ---- outgoing ----
  reportFx(kind, id, ang, tx, tz, lv) { if (this.online()) this.push('fx', [kind, id || '', r2(ang), r1(tx), r1(tz), lv | 0], 6); },
  reportHit(tgt, base, opts) { this.push('hits', [tgt.nid, Math.round(base), ELEMENTS.indexOf(opts.element || 'none'), effCode(opts.eff), opts.knock ? 1 : 0, opts.execute ? 1 : 0], 16); },
  queueKill(e) { this.push('kills', [e.nid, MON_TYPES.indexOf(e.type), e.lv, ELEMENTS.indexOf(e.element), r1(e.x), r1(e.z), e.xp, e.elite || 0], 10); },
  queueDmg(peer, base, opts) { this.push('dmg', [peer, Math.round(base), ELEMENTS.indexOf(opts.element || 'none'), effCode(opts.eff)], 12); },
  queueMonShot(e, ang) { this.push('mfx', [e.nid, r2(ang), ELEMENTS.indexOf(e.element)], 8); },
  sendChat(text) { text = String(text).replace(/[\u0000-\u001f\u00ad\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '').slice(0, 120); if (!text) return; this.chat = [++this.seq, text]; this.sendNow(); UI.msg(`💬 ${P.name}: ${text}`, '#bfe8ff'); },
  payload() {
    const st = pStats();
    const g = {
      v: 1, role: this.state, name: cleanName(P.name), cls: P.cls, lv: P.lv, hp: Math.round(P.hp), mhp: st.maxHp, sc: typeof netScene === 'function' ? netScene() : G.scene,
      look: [P.look.skin, P.look.hair, P.look.hairStyle, P.look.fem ? 1 : 0, P.look.eye || 0x3a6ad0, typeof xbI === 'function' && xbI() ? 1 : 0], arm: [P.eq.head?.tier ?? -1, P.eq.body?.tier ?? -1, P.eq.feet?.tier ?? -1, P.eq.weapon?.tier ?? 0],
      x: r2(P.x), z: r2(P.z), r: r2(P.rot), w: r2(P.walk), at: P.attackT > 0 ? 1 : 0, dead: G.dead ? 1 : 0,
      pets: G.ents.filter(e => e.pet && !e.faint).map(e => [MON_TYPES.indexOf(e.type), ELEMENTS.indexOf(e.element), evoStage(e.evolved), r1(e.x), r1(e.z), r2(e.rot), r2(e.walk)]),
      fx: this.out.fx, hits: this.out.hits, chat: this.chat,
    };
    if (this.isHost()) {
      g.time = r2(G.time); g.day = G.day; g.dun = G.dun && DUNM ? [G.dun.D.idx, G.dun.floor, G.dun.bossDead ? 1 : 0] : 0; g.kills = this.out.kills; g.dmg = this.out.dmg; g.mfx = this.out.mfx;
      const players = [P, ...this.agents()];
      const mons = G.ents.filter(e => !e.pet && !e.dead && players.some(p => dist2(p.x, p.z, e.x, e.z) < 70 * 70))
        .sort((a, b) => Math.min(...players.map(p => dist2(p.x, p.z, a.x, a.z))) - Math.min(...players.map(p => dist2(p.x, p.z, b.x, b.z)))).slice(0, 30);
      g.mons = mons.map(e => [e.nid, MON_TYPES.indexOf(e.type), ELEMENTS.indexOf(e.element), e.lv, r1(e.x), r1(e.z), r2(e.rot), Math.round(clamp(e.hp / e.maxHp, 0, 1) * 100), (e.elite ? 1 : 0) | (e.elite === 2 ? 32 : 0) | ((e.status.stun > 0) ? 2 : 0) | (e.attackT > 0.5 ? 4 : 0) | (e.dun && e.boss ? 64 : 0), r2(e.walk), e.boss ? BOSSES.indexOf(e.boss) + 1 : 0, evoStage(e.evolved), affixMask(e.affix)]);
    }
    // presence must stay under 4 KiB of UTF-8 JSON or the platform refuses the whole update
    const bytes = o => new TextEncoder().encode(JSON.stringify({ g: o })).length;
    while (bytes(g) > 3800 && g.mons && g.mons.length) g.mons.length = Math.floor(g.mons.length * 0.75);
    for (const k of ['fx', 'hits', 'kills', 'dmg', 'mfx']) while (bytes(g) > 3800 && Array.isArray(g[k]) && g[k].length > 1) g[k] = g[k].slice(0, Math.ceil(g[k].length / 2));
    return g;
  },
  sendNow() {
    if (!this.nr || !P) return;
    try { this.nr.presence({ g: this.payload() }).catch(e => { const c = e && e.code || 'error'; if (c !== 'upstream_error' && this._warned !== c) { this._warned = c; UI.msg(`Online sync problem (${c}). Try leaving and re-joining the session.`, '#ff9a9a'); console.warn('presence rejected', e); } }); } catch (e) { }
  },
  agents() { const out = []; for (const k in this.remote) { const a = this.remote[k].agent; if (a && !a.dead) out.push(a); } return out; },
  // ---- per frame ----
  update(dt) {
    if (!this.online() || !P) return;
    this.sendT -= dt; if (this.sendT <= 0) { this.sendT = 0.085; this.sendNow(); }
    const host = this.hostPeer();
    for (const k in this.remote) {
      const r = this.remote[k], p = r.p;
      this.syncProxy(r, p, dt);
      // events from this peer
      this.each(r, 'fx', p.fx, ev => { if (r.proxy && p.sc === (typeof netScene === 'function' ? netScene() : G.scene)) replayFx(r.proxy, ev); });
      this.each(r, 'chat', p.chat ? [p.chat] : [], ev => UI.msg(`💬 ${cleanName(p.name)}: ${String(ev[1]).slice(0, 120)}`, '#bfe8ff'));
      if (this.isHost()) this.each(r, 'hits', p.hits, ev => {
        const mon = G.ents.find(e => e.nid === num(ev[1]) && !e.dead && !e.pet); if (!mon || !r.agent) return;
        r.agent.x = num(p.x); r.agent.z = num(p.z);
        applyHit(r.agent, mon, clamp(num(ev[2]), 0, 99999), { element: ELEMENTS[ev[3]] || 'none', eff: decodeEff(ev[4]), knock: ev[5] ? 2 : 0, dir: Math.atan2(mon.x - r.agent.x, mon.z - r.agent.z), execute: !!ev[6], noCrit: true });
      });
    }
    if (this.isGuest() && host) this.guestFromHost(host, dt);
    if (this.isGuest() && !host && G.ents.some(e => e.mirror)) G.ents = G.ents.filter(e => !e.mirror);
  },
  each(r, key, list, fn) {
    if (!Array.isArray(list)) return;
    const fresh = list.filter(x => Array.isArray(x) && num(x[0]) > r.seen[key]).sort((a, b) => num(a[0]) - num(b[0]));
    for (const ev of fresh) { r.seen[key] = num(ev[0]); try { fn(ev); } catch (e) { } }
  },
  syncProxy(r, p, dt) {
    const look = Array.isArray(p.look) ? p.look : [], arm = Array.isArray(p.arm) ? p.arm : [];
    const cls = CLASSES[p.cls] ? p.cls : 'fighter';
    const key = JSON.stringify([cls, look, arm]);
    if (!r.proxy || r.proxy.key !== key) {
      if (r.proxy) freeNode(r.proxy.model);
      const lk = { skin: num(look[0]) || 0xf0c8a0, hair: num(look[1]) || 0x4a2e1a, hairStyle: clamp(num(look[2]), 0, 3), fem: !!look[3], eye: num(look[4]) || 0x3a6ad0, x: !!look[5] && xbN(p.name) };
      const eq = { weapon: { tier: clamp(num(arm[3]), 0, MAX_TIER) }, head: arm[0] >= 0 ? { tier: clamp(num(arm[0]), 0, MAX_TIER) } : null, body: arm[1] >= 0 ? { tier: clamp(num(arm[1]), 0, MAX_TIER) } : null, feet: arm[2] >= 0 ? { tier: clamp(num(arm[2]), 0, MAX_TIER) } : null };
      const old = r.proxy;
      r.proxy = { visual: true, remote: true, key, peer: r.peer, model: buildHumanoid(playerLookOpts(lk, cls, eq)), x: old ? old.x : num(p.x), z: old ? old.z : num(p.z), y: 0, rot: 0, walk: 0, phase: 0, attackT: 0, atk: 0, buffs: [], status: {}, cls, team: 'ally', r: 0.45 };
      r.agent = r.agent || { kind: 'remote', peer: r.peer, team: 'ally', x: 0, z: 0, y: 0, r: 0.45, status: {}, buffs: [], hp: 1, maxHp: 1 };
    }
    const q = r.proxy, k = Math.min(1, dt * 12);
    const tx = num(p.x), tz = num(p.z);
    if (Math.abs(tx - q.x) > 25 || Math.abs(tz - q.z) > 25) { q.x = tx; q.z = tz; }
    q.x += (tx - q.x) * k; q.z += (tz - q.z) * k; q.rot += angDiff(q.rot, num(p.r)) * k;
    q.walk = clamp(num(p.w), 0, 1); q.phase += dt * 6.5 * q.walk; if (p.at) q.attackT = Math.max(q.attackT, 0.6); q.attackT = Math.max(0, q.attackT - dt * 3);
    q.y = p.sc === 'world' ? groundY(q.x, q.z) : 0; q.name = cleanName(p.name); q.lv = num(p.lv); q.hp = num(p.hp); q.mhp = Math.max(1, num(p.mhp)); q.sc = p.sc; q.dead = !!p.dead;
    const a = r.agent; a.x = q.x; a.z = q.z; a.y = q.y; a.hp = q.hp; a.maxHp = q.mhp; a.dead = q.dead || q.sc !== 'world' || p.sc !== 'world';
    // remote beasts (visual)
    const pets = Array.isArray(p.pets) ? p.pets.slice(0, 3) : [];
    while (r.pets.length > pets.length) r.pets.pop();
    pets.forEach((d, i) => {
      const type = MON_TYPES[d[0]] || 'slime', el = ELEMENTS[d[1]] || 'earth', ev = clamp(num(d[2]), 0, 4) | 0;
      let pp = r.pets[i];
      if (!pp || pp.type !== type || pp.element !== el || pp.evolved !== ev) { pp = r.pets[i] = { type, element: el, evolved: ev, model: buildMonster(type, el, ev), x: num(d[3]), z: num(d[4]), rot: 0, walk: 0, phase: 0 }; if (ev) { const sc = 1.15 + 0.15 * ev; pp.model.scl = [sc, sc, sc]; } }
      pp.x += (num(d[3]) - pp.x) * k; pp.z += (num(d[4]) - pp.z) * k; pp.rot += angDiff(pp.rot, num(d[5])) * k; pp.walk = clamp(num(d[6]), 0, 1); pp.phase += dt * MONSTERS[type].spd * 1.6 * (0.3 + pp.walk);
      pp.y = q.y !== undefined && p.sc === 'world' ? groundY(pp.x, pp.z) : 0;
    });
  },
  guestFromHost(host, dt) {
    const p = host.p;
    if (typeof p.time === 'number' && Math.abs(p.time - G.time) > 0.05 && Math.abs(p.time - G.time) < 23.9) G.time = clamp(p.time, 0, 23.99);
    if (typeof p.day === 'number') G.day = Math.max(1, p.day | 0);
    // co-op dungeons: guests follow the host floor by floor
    const hd = Array.isArray(p.dun) ? p.dun : null; this.hostDun = hd;
    if (hd && !this._hdPrev && !G.dun) { const s = dunList()[hd[0]]; if (s) UI.msg(`🕳️ ${cleanName(p.name)} entered ${dunInfo(s).name}. Go to its entrance (🕳️ on your map) to join them.`, '#c8b8ff'); }
    this._hdPrev = hd;
    if (G.dun && G.started) {
      if (!hd || hd[0] !== G.dun.D.idx) { leaveDungeon(); UI.msg('The host left the dungeon — you climb back to the surface.', '#ffd34a'); }
      else { if (hd[1] !== G.dun.floor) enterFloor(hd[1]); G.dun.hostBossDead = !!hd[2]; }
    }
    // mirror monsters
    const list = Array.isArray(p.mons) ? p.mons : [], seen = new Set(), k = Math.min(1, dt * 10);
    for (const d of list) {
      const nid = num(d[0]), type = MON_TYPES[d[1]]; if (!type) continue; seen.add(nid);
      let e = G.ents.find(x => x.mirror && x.nid === nid);
      const el = MONSTERS[type].passive || MONSTERS[type].noElement ? (ELEMENTS[d[2]] || null) : (ELEMENTS[d[2]] || 'earth'), lv = clamp(num(d[3]), 1, 250), elite = d[8] & 1 ? (d[8] & 32 ? 2 : 1) : 0, stg = clamp(num(d[11]), 0, 4) | 0, aff = maskAffix(num(d[12]));
      if (!e) {
        const st = monStats(type, lv, stg, true); if (elite) eliteStats(st, elite, aff);
        e = { kind: 'mon', mirror: true, visual: true, nid, type, element: el, lv, elite: 0, evolved: stg, team: MONSTERS[type].passive ? 'neutral' : 'enemy', name: monName(type, el, stg),
          hp: st.maxHp, maxHp: st.maxHp, def: st.def, atk: 0, xp: 0, spd: MONSTERS[type].spd, r: MONSTERS[type].size * 0.55, x: num(d[4]), z: num(d[5]), y: 0, rot: num(d[6]), status: {}, buffs: [], phase: 0, walk: 0, attackT: 0, flash: 0, model: buildEnemyModel(type, el, stg, { seed: nid }) };
        if (elite) applyEliteToEnt(e, elite, aff);
        if ((d[8] & 64) && G.dun && DUNM && DUNM.F.bossDef) { const [, , bn] = DUNM.F.bossDef, sc = MONSTERS[type].humanoid ? 1.4 : 2.0 + Math.min(G.dun.floor, 100) / 100, DB = { id: 'dunboss', name: `${bn} (Floor ${G.dun.floor})`, scale: sc, type, element: el }, bs = bossStats(DB, lv); Object.assign(e, { boss: DB, name: DB.name, maxHp: bs.maxHp, hp: bs.maxHp, def: bs.def, r: e.r * sc * 0.85 }); e.model.scl = [sc, sc, sc]; }
        const B = BOSSES[num(d[10]) - 1]; if (B) { const bs = bossStats(B, lv); Object.assign(e, { boss: B, name: B.name, maxHp: bs.maxHp, hp: bs.maxHp, def: bs.def, r: e.r * B.scale * 0.85 }); e.model.scl = [B.scale, B.scale, B.scale]; }
        G.ents.push(e);
      }
      e.x += (num(d[4]) - e.x) * k; e.z += (num(d[5]) - e.z) * k; e.rot += angDiff(e.rot, num(d[6])) * k; e.y = groundY(e.x, e.z);
      e.hp = e.maxHp * clamp(num(d[7]), 0, 100) / 100; e.status.stun = d[8] & 2 ? 0.2 : 0; if (d[8] & 4) e.attackT = 1; e.walk = clamp(num(d[9]), 0, 1);
      e.attackT = Math.max(0, e.attackT - dt * 3); e.flash = Math.max(0, (e.flash || 0) - dt);
    }
    // kills → xp, loot, quests for nearby players; then remove mirrors the host no longer lists
    this.each(host, 'kills', p.kills, ev => {
      const type = MON_TYPES[ev[2]]; if (!type) return;
      const x = num(ev[5]), z = num(ev[6]), m = G.ents.find(e => e.mirror && e.nid === num(ev[1]));
      if (m) { m.dead = true; emit(m.x, m.y + 0.6, m.z, 30, m.element ? EL[m.element].col : [0.8, 0.7, 0.6], { speed: 4, up: 4, life: 0.9, size: 0.22 }); }
      if (G.scene !== 'world' || dist2(x, z, P.x, P.z) > 45 * 45) return;
      const fake = { type, lv: clamp(num(ev[3]), 1, 250), element: ELEMENTS[ev[4]] || null, x, z, xp: clamp(num(ev[7]), 0, 99999), elite: clamp(num(ev[8]), 0, 2) | 0, evolved: false, boss: m && m.boss };
      gainXP(fake.xp); UI.float(x, groundY(x, z) + 2.5, z, `+${fake.xp} XP`, '#b48aff');
      for (const pd of P.pets) if (!pd.faint) petGainXP(pd, Math.round(fake.xp * 0.7));
      P.kills++; achEvent('kill', { type, element: fake.element, elite: fake.elite, x, z, boss: fake.boss && fake.boss.id });
      for (const q of P.quests) if (q.type === 'hunt' && q.target === type && q.prog < q.n) { q.prog++; if (q.prog === q.n) UI.msg(`Quest ready: ${q.title} — return to any Guild.`, '#7fd4ff'); }
      dropLoot(fake);
    });
    for (const e of G.ents) if (e.mirror && !seen.has(e.nid)) e.dead = true;
    // damage the host's monsters dealt to me
    this.each(host, 'dmg', p.dmg, ev => { if (ev[1] !== this.myPeer()) return; applyHit({ team: 'enemy', status: {} }, P, clamp(num(ev[2]), 0, 99999), { element: ELEMENTS[ev[3]] || 'none', eff: decodeEff(ev[4]) }); });
    // monster projectiles (visual)
    this.each(host, 'mfx', p.mfx, ev => { const m = G.ents.find(e => e.mirror && e.nid === num(ev[1])); if (!m) return; const el = ELEMENTS[ev[3]] || 'none'; fireProj(m, m.x, m.y + 1.1, m.z, num(ev[2]), { speed: 14, dmg: 0, element: el, size: 0.4, range: 14 }); });
  },
  myPeer() { const nr = this.nr; if (!nr) return null; if (typeof nr.selfPeer === 'function') return nr.selfPeer(); if (typeof nr.peers !== 'function') return null; const me = nr.peers().find(p => p.isMe && p.sameTab); return me ? me.peer : null; },
  // visuals: remote players & their beasts join the actor list
  drawList(list, decalsFn) {
    for (const k in this.remote) {
      const r = this.remote[k], q = r.proxy; if (!q || q.sc !== (typeof netScene === 'function' ? netScene() : G.scene) || q.dead) continue;
      animHumanoid(q.model, q.walk, q.phase, q.attackT); q.model.pos = [q.x, q.y, q.z]; q.model.rot[1] = q.rot;
      list.push({ node: q.model }); decalsFn(q.x, q.y, q.z, 0.55);
      rings.flat(q.x, q.y + 0.06, q.z, 0.75, [0.4, 0.75, 1, 0.55]);
      for (const pp of r.pets) { animMonster(pp.model, pp.type, pp.walk, pp.phase, 0); pp.model.pos = [pp.x, pp.y, pp.z]; pp.model.rot[1] = pp.rot; list.push({ node: pp.model }); decalsFn(pp.x, pp.y, pp.z, 0.5); }
    }
  },
};
const MON_TYPES = Object.keys(MONSTERS);
function num(v) { v = +v; return Number.isFinite(v) ? v : 0; }
function r1(v) { return Math.round(v * 10) / 10; }
function r2(v) { return Math.round(v * 100) / 100; }
function cleanName(s) { return String(s ?? 'Player').replace(/[\u0000-\u001f<>\u00ad\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '').slice(0, 16) || 'Player'; }
const EFF_KEYS = ['burn', 'poison', 'slow', 'stun', 'weaken', 'knock', 'bleed', 'chill', 'freeze'];
function effCode(eff) { if (!eff) return 0; let c = 0; EFF_KEYS.forEach((k, i) => { if (eff[k]) c |= 1 << i; }); return c; }
function decodeEff(c) { c = num(c); if (!c) return null; const o = {}; const v = { burn: 3, poison: 4, slow: 2, stun: 1.2, weaken: 4, knock: 3, bleed: 6, chill: 3, freeze: 1.5 }; EFF_KEYS.forEach((k, i) => { if (c & (1 << i)) o[k] = v[k]; }); return o; }
// replay a remote player's action locally (visual only: proxy.visual blocks damage)
function replayFx(q, ev) {
  const kind = ev[1], id = String(ev[2]), ang = num(ev[3]), tx = num(ev[4]), tz = num(ev[5]), lv = clamp(num(ev[6]), 1, SKILL_MAX_LV);
  q.rot = ang; q.attackT = 1;
  if (kind === 'sk' && SKILLS[id]) { castSkill(q, id, lv, { ang, x: tx, z: tz }); return; }
  const C = CLASSES[q.cls] || CLASSES.fighter;
  if (C.attack === 'melee' || C.attack === 'whip') slashFx(q.x, q.y, q.z, ang, C.range, C.attack === 'whip' ? [0.9, 0.7, 0.4] : [1, 1, 1]);
  else if (C.attack === 'arrow') fireProj(q, q.x + Math.sin(ang) * 0.6, q.y + 1.2, q.z + Math.cos(ang) * 0.6, ang, { speed: 30, dmg: 0, size: 0.3, arrow: true, range: C.range });
  else fireProj(q, q.x + Math.sin(ang) * 0.6, q.y + 1.3, q.z + Math.cos(ang) * 0.6, ang, { speed: 22, dmg: 0, size: 0.35, col: [0.7, 0.6, 1], range: C.range });
}
NET.init();
