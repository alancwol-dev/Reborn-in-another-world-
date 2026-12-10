// ============================================================================
//  RELAY — online co-op through a public MQTT message server (over secure
//  WebSockets). Every player connects *outward* to the same server and the
//  server passes game updates between them, so it works on any network
//  (home Wi-Fi, mobile data, school/office networks) with no accounts and no
//  direct device-to-device link. Same simple 5-letter game codes.
//  Presents the same interface as the other transports (presence / onPeers /
//  leave / selfPeer), so NET runs on it unchanged.
// ============================================================================
const RELAY_BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const MQTT = {
  te: new TextEncoder(), td: new TextDecoder(),
  len(n) { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; },
  cat(parts) { let n = 0; for (const p of parts) n += p.length; const out = new Uint8Array(n); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out; },
  s(str) { const b = this.te.encode(str); return this.cat([new Uint8Array([b.length >> 8, b.length & 255]), b]); },
  pkt(first, body) { return this.cat([new Uint8Array([first, ...this.len(body.length)]), body]); },
  connect(id, keep, willTopic, willMsg) { const flags = 0x02 | (willTopic ? 0x04 : 0); return this.pkt(0x10, this.cat([this.s('MQTT'), new Uint8Array([4, flags, keep >> 8, keep & 255]), this.s(id), ...(willTopic ? [this.s(willTopic), this.s(willMsg)] : [])])); },
  subscribe(pid, topics) { return this.pkt(0x82, this.cat([new Uint8Array([pid >> 8, pid & 255]), ...topics.flatMap(t => [this.s(t), new Uint8Array([0])])])); },
  publish(topic, payload) { return this.pkt(0x30, this.cat([this.s(topic), typeof payload === 'string' ? this.te.encode(payload) : payload])); },
  ping: new Uint8Array([0xc0, 0]), disconnect: new Uint8Array([0xe0, 0]),
  // split a byte stream into packets: [{type, flags, body}]
  parse(buf) {
    const out = []; let i = 0;
    while (buf.length - i >= 2) {
      let mul = 1, n = 0, j = i + 1, b;
      do { if (j >= buf.length) return { out, rest: buf.subarray(i) }; b = buf[j++]; n += (b & 127) * mul; mul *= 128; } while (b & 128 && mul < 268435456);
      if (buf.length - j < n) break;
      out.push({ type: buf[i] >> 4, flags: buf[i] & 15, body: buf.subarray(j, j + n) }); i = j + n;
    }
    return { out, rest: buf.subarray(i) };
  },
};
const RELAY = {
  ws: null, role: null, code: '', id: '', status: '', broker: '', peers: {}, handlers: [], errHandlers: [], buf: new Uint8Array(0), pid: 1,
  lastSend: 0, pending: null, hostId: null, timers: [],
  supported() { return typeof WebSocket === 'function' && typeof TextEncoder === 'function'; },
  brokers() { return (window.RELAY_BROKERS_OVERRIDE || RELAY_BROKERS).slice(); },
  topic(sub) { return `rebornaw/v1/${this.code}/${sub}`; },
  selfPeer() { return this.id ? 'mq-' + this.id : null; },
  // ---- connection ----
  // connect + MQTT handshake; resolves with the open socket (not yet adopted)
  open(url, timeout = 5000) {
    return new Promise((res, rej) => {
      let done = false, ws;
      const fail = msg => { if (done) return; done = true; try { ws && ws.close(); } catch (e) { } rej(new Error(msg)); };
      const t = setTimeout(() => fail('timed out'), timeout);
      try { ws = new WebSocket(url, 'mqtt'); } catch (e) { clearTimeout(t); return fail('blocked'); }
      ws.binaryType = 'arraybuffer';
      ws.onerror = () => { clearTimeout(t); fail('unreachable'); };
      ws.onclose = () => { clearTimeout(t); if (!done) fail('closed'); else this.onClosed(ws); };
      ws.onopen = () => { ws.send(MQTT.connect('rbaw_' + this.id + '_' + Math.random().toString(36).slice(2, 6), 30, this.topic('x/' + this.id), '1')); };
      ws.onmessage = ev => {
        const { out } = MQTT.parse(new Uint8Array(ev.data)), ack = out.find(p => p.type === 2);
        if (!ack) return; clearTimeout(t); if (ack.body[1] !== 0) return fail('refused');
        done = true; ws.onmessage = null; ws.url0 = url; res(ws);
      };
    });
  },
  adopt(ws) { this.ws = ws; this.broker = ws.url0; this.buf = new Uint8Array(0); ws.onmessage = e => { if (ws === this.ws) this.onData(e.data); }; },
  onData(data) {
    const merged = MQTT.cat([this.buf, new Uint8Array(data)]);
    const { out, rest } = MQTT.parse(merged); this.buf = rest.slice();
    for (const p of out) {
      if (p.type !== 3) continue; // only PUBLISH matters
      const tl = (p.body[0] << 8) | p.body[1], topic = MQTT.td.decode(p.body.subarray(2, 2 + tl)); let pos = 2 + tl; if ((p.flags >> 1) & 3) pos += 2;
      this.onMsg(topic, p.body.subarray(pos));
    }
  },
  onMsg(topic, bytes) {
    const parts = topic.split('/'), kind = parts[3], from = String(parts[4] || '').slice(0, 24);
    if (!from || from === this.id) return;
    if (kind === 'x') return this.gone(from);
    if (kind === 'h') { if (this.role === 'host') this.sendNow(true); return; } // a newcomer says hello: answer at once
    if (kind !== 'p' || bytes.length > 12000) return;
    let msg; try { msg = JSON.parse(MQTT.td.decode(bytes)); } catch (e) { return; }
    if (!msg || typeof msg !== 'object' || !msg.g || typeof msg.g !== 'object') return;
    const isNew = !this.peers[from];
    this.peers[from] = { p: msg, t: performance.now() };
    if (msg.g.role === 'host') this.hostId = from;
    this.fire([from], []);
    if (isNew && this.role === 'host') this.sendNow(true); // let newcomers see us straight away
  },
  gone(id) {
    if (!this.peers[id]) return;
    delete this.peers[id]; this.fire([], [id]);
    if (this.role === 'guest' && id === this.hostId) { this.hostId = null; for (const h of this.errHandlers) try { h({ code: 'host_left' }); } catch (e) { } }
  },
  onClosed(ws) {
    if (ws !== this.ws || !this.role) return;
    this.status = 'lost'; this.ws = null;
    // try to get back on the same server quietly
    const role = this.role; setTimeout(async () => { if (this.role !== role || this.ws) return; try { this.adopt(await this.open(this.broker, 6000)); this.subscribeAll(); this.status = 'ok'; this.sendNow(true); } catch (e) { for (const h of this.errHandlers) try { h({ code: 'connection_lost' }); } catch (e2) { } } }, 1500);
  },
  subscribeAll() { if (this.ws) this.ws.send(MQTT.subscribe(this.pid++, [this.topic('p/+'), this.topic('x/+'), this.topic('h/+')])); },
  hello() { if (this.ws && this.ws.readyState === 1) try { this.ws.send(MQTT.publish(this.topic('h/' + this.id), '1')); } catch (e) { } },
  peerObj(id) { return { peer: 'mq-' + id, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: this.peers[id] ? this.peers[id].p : {}, updatedAt: Date.now() }; },
  fire(joined, left) { const ch = { peers: joined.filter(k => this.peers[k]).map(k => this.peerObj(k)), left: left.map(k => ({ peer: 'mq-' + k })) }; for (const h of this.handlers) try { h(ch); } catch (e) { console.error(e); } },
  // ---- the transport interface NET uses ----
  presence(patch) { this.pending = patch; this.sendNow(); return Promise.resolve(); },
  sendNow(force) {
    const now = performance.now();
    if (!this.ws || this.ws.readyState !== 1 || !this.pending) return;
    if (!force && now - this.lastSend < 95) return; // ~10 updates a second is plenty
    if (this.ws.bufferedAmount > 48000) return;      // slow link: skip a frame rather than queue
    this.lastSend = now;
    try { this.ws.send(MQTT.publish(this.topic('p/' + this.id), JSON.stringify(this.pending))); } catch (e) { }
  },
  onPeers(h, err) { this.handlers.push(h); if (err) this.errHandlers.push(err); return () => { this.handlers = this.handlers.filter(x => x !== h); this.errHandlers = this.errHandlers.filter(x => x !== err); }; },
  async leave() {
    const ws = this.ws; this.role = null; this.ws = null;
    for (const t of this.timers) clearInterval(t); this.timers = [];
    if (ws) { try { if (ws.readyState === 1) { ws.send(MQTT.publish(this.topic('x/' + this.id), '1')); ws.send(MQTT.disconnect); } ws.close(); } catch (e) { } }
    this.peers = {}; this.hostId = null; this.status = ''; this.pending = null;
  },
  startTimers() {
    // keep-alive, and drop players we haven't heard from in a while
    this.timers.push(setInterval(() => { if (this.ws && this.ws.readyState === 1) try { this.ws.send(MQTT.ping); } catch (e) { } }, 20000));
    this.timers.push(setInterval(() => { const now = performance.now(); for (const k in this.peers) if (now - this.peers[k].t > 10000) this.gone(k); }, 2000));
  },
  newCode() { return RTC.newCode(); },
  async host() {
    await this.leave(); this.id = Math.random().toString(36).slice(2, 10); this.code = this.newCode(); this.status = 'connecting';
    const tries = this.brokers().map(u => this.open(u).catch(() => null));
    let chosen = null;
    for (const p of tries) { const ws = await p; if (ws && !chosen) chosen = ws; else if (ws) try { ws.close(); } catch (e) { } } // first working server in priority order
    if (!chosen) { this.status = ''; throw new Error('Couldn’t reach any of the game servers. Check your internet connection and try again.'); }
    this.adopt(chosen); this.role = 'host'; this.status = 'ok'; this.subscribeAll(); this.startTimers();
    return this.code;
  },
  async join(code) {
    await this.leave(); this.id = Math.random().toString(36).slice(2, 10); this.code = RTC.cleanCode(code); this.status = 'connecting';
    const socks = [], cleanup = keep => { for (const w of socks) if (w !== keep) try { w.onmessage = null; w.close(); } catch (e) { } };
    let reached = 0;
    const found = await new Promise(resolve => {
      let pending = 0, settled = false;
      const finish = v => { if (!settled) { settled = true; resolve(v); } };
      for (const url of this.brokers()) {
        pending++;
        this.open(url).then(ws => {
          if (settled) { try { ws.close(); } catch (e) { } return; }
          reached++; socks.push(ws); let buf = new Uint8Array(0);
          ws.send(MQTT.subscribe(this.pid++, [this.topic('p/+'), this.topic('x/+'), this.topic('h/+')]));
          const hi = () => { try { if (ws.readyState === 1) ws.send(MQTT.publish(this.topic('h/' + this.id), '1')); } catch (e) { } };
          hi(); const hiT = setInterval(hi, 1000); setTimeout(() => clearInterval(hiT), 9000);
          ws.onmessage = ev => { // look for the host's world on this server
            const { out, rest } = MQTT.parse(MQTT.cat([buf, new Uint8Array(ev.data)])); buf = rest.slice();
            for (const p of out) {
              if (p.type !== 3) continue;
              const tl = (p.body[0] << 8) | p.body[1], topic = MQTT.td.decode(p.body.subarray(2, 2 + tl)), parts = topic.split('/');
              if (parts[3] !== 'p' || parts[4] === this.id) continue;
              try { const m = JSON.parse(MQTT.td.decode(p.body.subarray(2 + tl))); if (m && m.g && m.g.role === 'host') { clearInterval(hiT); finish({ ws, topic, bytes: p.body.slice(2 + tl) }); return; } } catch (e) { }
            }
          };
        }).catch(() => { }).finally(() => { if (--pending === 0) setTimeout(() => finish(null), reached ? 9000 : 0); });
      }
      setTimeout(() => finish(null), 15000);
    });
    if (!found) { cleanup(null); this.status = ''; throw new Error(reached ? `No game found with code ${this.code}. Check the code, and that your friend is still hosting.` : 'Couldn’t reach any of the game servers. Check your internet connection and try again.'); }
    cleanup(found.ws); this.adopt(found.ws); this.role = 'guest'; this.status = 'ok'; this.startTimers();
    this.onMsg(found.topic, found.bytes); // the host's first update
  },
};
