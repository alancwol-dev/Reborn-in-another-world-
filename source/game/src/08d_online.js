// ============================================================================
//  PLAYERS ONLINE — a live count of everyone playing the game right now and
//  their classes, shown in the 🌍 Online tab (after Party).
//  There's no game server: each running game keeps a tiny retained message
//  ({class, level, time}) on the same public relay that multiplayer uses and
//  reads everyone else's. Character names are shown unless a player turns
//  that off (Online tab → hide my name). When a game closes, the relay
//  clears its message (a "last will"); stale ones also expire after 3 min.
//  Settings → "Appear in the online count" turns your own entry off.
// ============================================================================
const ONLINE = {
  ws: null, id: Math.random().toString(36).slice(2, 10), list: {}, state: 'off', broker: '', buf: new Uint8Array(0), hb: 0, tries: 0, nextTry: 0,
  TOPIC: 'rebornaw/v1/online/',
  pkt(first, body) { return MQTT.pkt(first, body); },
  // CONNECT with a retained, empty "last will" on our own topic, so we vanish if the tab dies
  connectPkt() {
    const flags = 0x02 | 0x04 | 0x20;
    return MQTT.pkt(0x10, MQTT.cat([MQTT.s('MQTT'), new Uint8Array([4, flags, 0, 60]), MQTT.s('rbol_' + this.id), MQTT.s(this.TOPIC + this.id), MQTT.s('')]));
  },
  pubRetained(topic, payload) { return MQTT.pkt(0x31, MQTT.cat([MQTT.s(topic), MQTT.te.encode(payload)])); },
  visible() { return SETTINGS.onlineCount !== false && typeof P !== 'undefined' && P && G.started; },
  showName() { return SETTINGS.onlineName !== false; },
  dispName(n) { return cleanName(typeof xbS === 'function' ? xbS(n) : n); },
  me() { const o = { c: P.cls, l: P.lv, t: Date.now() }; if (this.showName()) o.n = this.dispName(P.name); if (typeof xbI === 'function' && xbI()) o.b = 1; return JSON.stringify(o); },
  start() {
    if (this.ws || typeof WebSocket !== 'function' || performance.now() < this.nextTry) return;
    const brokers = typeof RELAY !== 'undefined' ? RELAY.brokers() : [], url = brokers[this.tries % Math.max(1, brokers.length)];
    if (!url) return;
    this.tries++; this.state = 'connecting'; this.broker = url;
    let ws; try { ws = new WebSocket(url, 'mqtt'); } catch (e) { this.fail(); return; }
    ws.binaryType = 'arraybuffer'; this.ws = ws; this.buf = new Uint8Array(0);
    const to = setTimeout(() => { if (this.state === 'connecting') { try { ws.close(); } catch (e) { } } }, 6000);
    ws.onopen = () => ws.send(this.connectPkt());
    ws.onmessage = ev => {
      const merged = MQTT.cat([this.buf, new Uint8Array(ev.data)]), { out, rest } = MQTT.parse(merged); this.buf = rest.slice();
      for (const p of out) {
        if (p.type === 2) { clearTimeout(to); this.state = 'on'; this.tries = 0; ws.send(MQTT.subscribe(7, [this.TOPIC + '+'])); this.beat(true); }
        if (p.type === 3) {
          const tl = (p.body[0] << 8) | p.body[1], topic = MQTT.td.decode(p.body.subarray(2, 2 + tl)); let pos = 2 + tl; if ((p.flags >> 1) & 3) pos += 2;
          const id = topic.slice(this.TOPIC.length).slice(0, 24), body = p.body.subarray(pos);
          if (!id) continue;
          if (!body.length) { delete this.list[id]; continue; }
          try { const o = JSON.parse(MQTT.td.decode(body)); if (o && CLASSES[o.c] && typeof o.t === 'number') this.list[id] = { c: o.c, l: num(o.l) | 0, t: o.t, n: typeof o.n === 'string' && o.n ? cleanName(o.n) : '', b: o.b === 1 }; } catch (e) { }
        }
      }
    };
    ws.onclose = () => { clearTimeout(to); if (this.ws === ws) { this.ws = null; this.fail(); } };
    ws.onerror = () => { };
  },
  fail() { this.state = 'off'; this.nextTry = performance.now() + Math.min(60000, 4000 * this.tries); },
  beat(force) {
    const ws = this.ws; if (!ws || ws.readyState !== 1 || this.state !== 'on') return;
    try {
      if (this.visible()) ws.send(this.pubRetained(this.TOPIC + this.id, this.me())); else if (force || this.list[this.id]) ws.send(this.pubRetained(this.TOPIC + this.id, ''));
      ws.send(MQTT.ping);
    } catch (e) { }
  },
  tick() {
    if (!this.ws) this.start();
    const now = performance.now();
    if (now - this.hb > 45000) { this.hb = now; this.beat(); }
    // tidy up entries whose owners vanished without a will
    const cut = Date.now() - 3 * 60 * 1000;
    for (const k in this.list) if (this.list[k].t < cut) { delete this.list[k]; if (this.ws && this.ws.readyState === 1) try { this.ws.send(this.pubRetained(this.TOPIC + k, '')); } catch (e) { } }
  },
  counts() { const c = {}; for (const k in this.list) { const e = this.list[k]; c[e.c] = (c[e.c] || 0) + 1; } return c; },
};
setInterval(() => { try { if (G.started) ONLINE.tick(); } catch (e) { } }, 5000);
addEventListener('pagehide', () => { try { if (ONLINE.ws && ONLINE.ws.readyState === 1) { ONLINE.ws.send(ONLINE.pubRetained(ONLINE.TOPIC + ONLINE.id, '')); ONLINE.ws.send(MQTT.disconnect); } } catch (e) { } });

UI.onlineTab = function () {
  const d = h('div', 'list');
  const ids = Object.keys(ONLINE.list), n = ids.length, c = ONLINE.counts();
  d.appendChild(h('h3', '', `🌍 Players online: <b>${ONLINE.state === 'on' ? n : '…'}</b>`));
  if (ONLINE.state !== 'on') d.appendChild(h('p', 'dim', ONLINE.state === 'connecting' ? 'Connecting to the online count…' : 'Couldn\'t reach the online count right now (your network may block it). It retries on its own.'));
  if (ONLINE.state === 'on') {
    const grid = h('div', 'onlinegrid');
    for (const cls of Object.keys(CLASSES)) {
      const C = CLASSES[cls], k = c[cls] || 0;
      grid.appendChild(h('div', 'onlinecard' + (k ? '' : ' none'), `<span class="big">${C.icon}</span><b>${k}</b><small>${esc(C.name)}${k === 1 ? '' : 's'}</small>`));
    }
    d.appendChild(grid);
    // everyone, by class and level
    const rows = ids.map(k => ONLINE.list[k]).sort((a, b) => b.l - a.l);
    if (rows.length) {
      d.appendChild(h('h4', '', '👥 Who\'s playing'));
      const tbl = h('div', 'onlinelist');
      for (const k of ids.slice().sort((a, b) => ONLINE.list[b].l - ONLINE.list[a].l)) {
        const e = ONLINE.list[k], C = CLASSES[e.c], mine = k === ONLINE.id;
        tbl.appendChild(h('div', 'onlinerow' + (mine ? ' me' : ''), `<span class="oc">${C.icon}</span><b>${e.n ? esc(e.n) : '<i class="dim">Anonymous</i>'}</b>${e.b && typeof xbB !== 'undefined' ? xbB : ''}${mine ? ' <small>(you)</small>' : ''}<span class="ocls">${esc(C.name)}</span><span class="olv">Lv ${e.l}</span>`));
      }
      d.appendChild(tbl);
    }
    d.appendChild(h('p', 'dim', `Includes you${SETTINGS.onlineCount === false ? ' — except you\'ve hidden yourself' : ''}. Players show their character name, class and level${ONLINE.showName() ? '' : ' (your name is hidden, so you show as Anonymous)'}. Updates live.`));
  }
  d.appendChild(this.btn(SETTINGS.onlineCount === false ? '👁 Show me in the online count' : '🙈 Hide me from the online count', () => { SETTINGS.onlineCount = SETTINGS.onlineCount === false; saveSettings(); ONLINE.beat(true); UI.openMenu('online'); }, 'small'));
  d.appendChild(this.btn(ONLINE.showName() ? '🏷️ Hide my name (show as Anonymous)' : '🏷️ Show my name', () => { SETTINGS.onlineName = !ONLINE.showName(); saveSettings(); ONLINE.beat(true); UI.openMenu('online'); }, 'small'));
  return d;
};
{
  const _mt = UI.menuTabs; UI.menuTabs = function () { const t = _mt.call(this); const n = Object.keys(ONLINE.list).length; t.push(['online', `🌍 Online${ONLINE.state === 'on' ? ` (${n})` : ''}`]); return t; };
  const _om = UI.openMenu;
  UI.openMenu = function (tab) {
    if (tab === 'online') { ONLINE.tick(); this.open(`${esc(P.name)}`, this.onlineTab(), { tabs: this.menuTabs(), tab, wide: true, pause: true, id: 'menu' }); this.curTab = tab; clearInterval(this._olT); this._olT = setInterval(() => { if (this.curTab === 'online' && this.isOpen() && this.panel === 'menu') { const body = $('#modal .pbody'); if (body) { const st = body.scrollTop; body.replaceChildren(this.onlineTab()); body.scrollTop = st; } } else clearInterval(this._olT); }, 3000); return; }
    return _om.apply(this, arguments);
  };
}
