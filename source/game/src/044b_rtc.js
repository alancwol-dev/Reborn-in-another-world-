// ============================================================================
//  RTC — direct peer-to-peer co-op over WebRTC with copy-paste invite codes.
//  Works for anyone who has the game open (no shared room needed): the host
//  makes an invite code per friend, the friend answers with a reply code.
//  Presents the same small interface as a named room (presence / onPeers /
//  leave) so NET runs on either transport unchanged. The host relays.
// ============================================================================
const RTC = {
  ICE: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' },
    // free public relay for networks that block direct links (phones on mobile data, strict routers)
    { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }],
  SIG: 'wss://0.peerjs.com/peerjs', SIG_KEY: 'peerjs', ID_PREFIX: 'reborn-aw-',
  role: null, conns: {}, pending: {}, peers: {}, mine: {}, handlers: [], errHandlers: [], hostConn: null, status: '',
  supported() { return typeof RTCPeerConnection === 'function'; },
  rid() { return Math.random().toString(36).slice(2, 10); },
  // ---- invite codes: compressed JSON, base64url ----
  async pack(o, tag = 'ISK') {
    let bytes = new TextEncoder().encode(JSON.stringify(o)), z = 0;
    if (typeof CompressionStream === 'function') { try { bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); z = 1; } catch (e) { } }
    let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return tag + (z ? '1' : '0') + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  async unpackRaw(code, tag) {
    code = String(code || '').replace(/\s+/g, '');
    const m = new RegExp('^' + tag + '([01])([A-Za-z0-9_-]+)$').exec(code); if (!m) throw new Error('That doesn\'t look like the right kind of code.');
    const b = atob(m[2].replace(/-/g, '+').replace(/_/g, '/')); let bytes = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) bytes[i] = b.charCodeAt(i);
    if (m[1] === '1') bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    return JSON.parse(new TextDecoder().decode(bytes));
  },
  async unpack(code) { const o = await this.unpackRaw(code, 'ISK'); if (!o || typeof o !== 'object' || typeof o.sdp !== 'string' || o.sdp.length > 20000) throw new Error('Bad code.'); return o; },
  waitIce(pc, ms = 5000) {
    return new Promise(res => {
      if (pc.iceGatheringState === 'complete') return res();
      const t = setTimeout(res, ms);
      pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
    });
  },
  newPC(id) {
    const pc = new RTCPeerConnection({ iceServers: this.ICE });
    pc.addEventListener('connectionstatechange', () => {
      if (pc.connectionState === 'failed') { UI.msg('Direct connection failed — one of your networks is blocking it. Try again, or another network.', '#ff9a9a'); this.drop(id); }
      if (pc.connectionState === 'disconnected') setTimeout(() => { if (pc.connectionState === 'disconnected') this.drop(id); }, 6000);
    });
    return pc;
  },
  wire(dc, id) {
    dc.onopen = () => {
      this.conns[id] = this.conns[id] || {}; this.conns[id].dc = dc; delete this.pending[id];
      if (this.role === 'host') { this.sendTo(id, { t: 'you', id }); for (const k in this.peers) this.sendTo(id, { t: 'p', id: k, p: this.peers[k].p }); this.sendTo(id, { t: 'p', id: 'host', p: this.mine }); }
      else this.sendTo('host', { t: 'p', p: this.mine });
      this.status = 'connected';
      if (UI.panel === 'mp' && UI._mpBack) UI.mpMenu(UI._mpBack);
    };
    dc.onclose = () => this.drop(id);
    dc.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } this.recv(id, m); };
  },
  sendTo(id, m) { const c = this.conns[id]; if (c && c.dc && c.dc.readyState === 'open') { try { c.dc.send(JSON.stringify(m)); } catch (e) { } } },
  recv(from, m) {
    if (!m || typeof m !== 'object') return;
    if (this.role === 'host') {
      if (m.t === 'p' && m.p && typeof m.p === 'object') {
        const joined = !this.peers[from]; this.peers[from] = { p: m.p };
        for (const k in this.conns) if (k !== from) this.sendTo(k, { t: 'p', id: from, p: m.p });
        this.fire(joined ? [from] : [], []);
      }
    } else {
      if (m.t === 'you' && typeof m.id === 'string' && m.id.length < 40) this.selfId = m.id;
      if (m.t === 'p' && typeof m.id === 'string' && m.p && typeof m.p === 'object') { const joined = !this.peers[m.id]; this.peers[m.id] = { p: m.p }; this.fire(joined ? [m.id] : [], []); }
      if (m.t === 'left' && typeof m.id === 'string' && this.peers[m.id]) { const p = this.peerObj(m.id); delete this.peers[m.id]; this.fire([], [p]); }
    }
  },
  drop(id) {
    const c = this.conns[id] || this.pending[id]; if (!c) return;
    try { c.dc && c.dc.close(); } catch (e) { } try { c.pc && c.pc.close(); } catch (e) { }
    delete this.conns[id]; delete this.pending[id];
    if (this.role === 'host') {
      if (this.peers[id]) { const p = this.peerObj(id); delete this.peers[id]; for (const k in this.conns) this.sendTo(k, { t: 'left', id }); this.fire([], [p]); }
    } else if (id === 'host') {
      const gone = Object.keys(this.peers).map(k => this.peerObj(k)); this.peers = {}; this.fire([], gone);
      this.status = 'lost'; for (const f of this.errHandlers) try { f({ code: 'host_left', message: 'The host closed the connection.' }); } catch (e) { }
    }
  },
  // the label everyone else uses for this player ('rtc-host' for the host; guests learn theirs from the host)
  selfPeer() { return this.role === 'host' ? 'rtc-host' : this.selfId ? 'rtc-' + this.selfId : null; },
  peerList() { const me = this.selfPeer(), out = Object.keys(this.peers).map(k => this.peerObj(k)); if (me) out.unshift({ peer: me, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: this.mine, updatedAt: Date.now() }); return out; },
  peerObj(id) { return { peer: 'rtc-' + id, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: (this.peers[id] && this.peers[id].p) || {}, updatedAt: Date.now() }; },
  fire(joinedIds, left) {
    const peers = Object.keys(this.peers).map(k => this.peerObj(k));
    const ch = { peers, joined: peers.filter(p => joinedIds.includes(p.peer.slice(4))), left, updated: peers };
    for (const h of this.handlers) try { h(ch); } catch (e) { console.warn(e); }
  },
  // ---- the room-like interface NET uses ----
  presence(patch) {
    Object.assign(this.mine, patch);
    if (this.role === 'host') for (const k in this.conns) this.sendTo(k, { t: 'p', id: 'host', p: this.mine });
    else this.sendTo('host', { t: 'p', p: this.mine });
    return Promise.resolve();
  },
  onPeers(h, err) { this.handlers.push(h); if (err) this.errHandlers.push(err); return () => { this.handlers = this.handlers.filter(x => x !== h); this.errHandlers = this.errHandlers.filter(x => x !== err); }; },
  async leave() {
    for (const k of Object.keys(this.conns)) this.drop(k);
    for (const k of Object.keys(this.pending)) this.drop(k);
    this.conns = {}; this.pending = {}; this.peers = {}; this.mine = {}; this.role = null; this.status = ''; this.selfId = null;
  },
  connectedCount() { return Object.values(this.conns).filter(c => c.dc && c.dc.readyState === 'open').length; },
  // ---- host: one invite per friend ----
  async invite() {
    const id = this.rid(), pc = this.newPC(id);
    const dc = pc.createDataChannel('g', { ordered: false, maxRetransmits: 2 });
    this.pending[id] = { pc, dc }; this.wire(dc, id);
    await pc.setLocalDescription(await pc.createOffer());
    await this.waitIce(pc);
    return this.pack({ v: 1, t: 'o', id, sdp: pc.localDescription.sdp });
  },
  async accept(code) {
    const o = await this.unpack(code); if (o.t !== 'a') throw new Error('That is an invite code — paste the friend\'s REPLY code here.');
    const p = this.pending[o.id]; if (!p) throw new Error('That reply belongs to a different invite. Make a new invite for this friend.');
    await p.pc.setRemoteDescription({ type: 'answer', sdp: o.sdp });
    this.conns[o.id] = { pc: p.pc, dc: p.dc };
  },
  // ---- guest: answer the host's invite ----
  async answer(code) {
    const o = await this.unpack(code); if (o.t !== 'o') throw new Error('That is a reply code — paste the HOST\'s invite code here.');
    await this.leave();
    this.role = 'guest'; this.status = 'answering';
    const pc = this.newPC('host');
    this.conns.host = { pc };
    pc.ondatachannel = e => { this.conns.host.dc = e.channel; this.wire(e.channel, 'host'); };
    await pc.setRemoteDescription({ type: 'offer', sdp: o.sdp });
    await pc.setLocalDescription(await pc.createAnswer());
    await this.waitIce(pc);
    return this.pack({ v: 1, t: 'a', id: o.id, sdp: pc.localDescription.sdp });
  },

  // ==========================================================================
  //  EASY MODE: 5-letter game codes. A free public signalling server (PeerJS)
  //  only passes the connection setup between the two browsers; the game data
  //  then flows directly between them (or through the public relay).
  // ==========================================================================
  ws: null, code: '', hb: null,
  codeAlpha: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
  newCode() { let c = ''; for (let i = 0; i < 5; i++) c += this.codeAlpha[(Math.random() * this.codeAlpha.length) | 0]; return c; },
  cleanCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0').slice(0, 5); },
  sigOpen(id) {
    return new Promise((res, rej) => {
      let ws; try { ws = new WebSocket(`${this.SIG}?key=${this.SIG_KEY}&id=${encodeURIComponent(id)}&token=${this.rid()}&version=1.5.4`); } catch (e) { return rej(new Error('Your browser blocked the connection to the matchmaking server.')); }
      const to = setTimeout(() => { try { ws.close(); } catch (e) { } rej(new Error('Could not reach the matchmaking server. Check your internet connection.')); }, 12000);
      ws.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch (err) { return; }
        if (m.type === 'OPEN') { clearTimeout(to); this.ws = ws; this.hb = setInterval(() => { try { ws.readyState === 1 && ws.send(JSON.stringify({ type: 'HEARTBEAT' })); } catch (er) { } }, 5000); res(ws); return; }
        if (m.type === 'ID-TAKEN') { clearTimeout(to); try { ws.close(); } catch (er) { } rej(Object.assign(new Error('taken'), { taken: true })); return; }
        if (m.type === 'ERROR' && ws !== this.ws) { clearTimeout(to); rej(new Error('Matchmaking server error: ' + ((m.payload && m.payload.msg) || 'unknown'))); return; }
        this.onSig(m);
      };
      ws.onerror = () => { };
      ws.onclose = () => { clearTimeout(to); if (this.ws === ws) { this.ws = null; clearInterval(this.hb); if (this.role === 'host' && this.code) this.status = 'sig-lost'; } rej(new Error('Could not reach the matchmaking server.')); };
    });
  },
  sigSend(type, dst, payload) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ type, dst, payload })); },
  sigClose() { clearInterval(this.hb); if (this.ws) { try { this.ws.close(); } catch (e) { } } this.ws = null; },
  // host: register the code as our id and answer whoever calls it
  async hostWithCode() {
    await this.leave(); this.role = 'host';
    for (let tries = 0; tries < 4; tries++) {
      const c = this.newCode();
      try { await this.sigOpen(this.ID_PREFIX + c); this.code = c; this.status = 'hosting'; return c; }
      catch (e) { if (!e.taken) { this.role = null; throw e; } }
    }
    this.role = null; throw new Error('Could not get a free game code — try again.');
  },
  // guest: connect to a host's code
  async joinWithCode(code) {
    code = this.cleanCode(code); if (code.length !== 5) throw new Error('Game codes are 5 letters/numbers.');
    await this.leave(); this.role = 'guest'; this.status = 'connecting'; this.code = code;
    try { await this.sigOpen(this.ID_PREFIX + 'g' + this.rid() + this.rid()); } catch (e) { this.role = null; this.status = ''; throw e; }
    const pc = this.newPC('host'), dc = pc.createDataChannel('g', { ordered: false, maxRetransmits: 2 });
    this.conns.host = { pc, dc }; this.wire(dc, 'host');
    const hostId = this.ID_PREFIX + code, cid = this.rid();
    this._join = { hostId, cid, pc };
    pc.onicecandidate = e => { if (e.candidate) this.sigSend('CANDIDATE', hostId, { connectionId: cid, candidate: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); };
    await pc.setLocalDescription(await pc.createOffer());
    this.sigSend('OFFER', hostId, { connectionId: cid, sdp: { type: 'offer', sdp: pc.localDescription.sdp }, type: 'data', game: 'reborn' });
    return new Promise((res, rej) => {
      const t0 = Date.now();
      const iv = setInterval(() => {
        if (dc.readyState === 'open') { clearInterval(iv); this.sigClose(); this.status = 'connected'; res(true); }
        else if (this._joinErr) { clearInterval(iv); const m = this._joinErr; this._joinErr = null; this.leave(); rej(new Error(m)); }
        else if (Date.now() - t0 > 25000) { clearInterval(iv); this.leave(); rej(new Error(pc.connectionState === 'failed' || pc.iceConnectionState === 'failed' ? 'Found the game, but your networks could not connect. Try a different Wi-Fi or mobile data.' : 'No answer from that code. Check it, and that your friend is still hosting.')); }
      }, 200);
    });
  },
  onSig(m) {
    const p = m.payload || {};
    if (this.role === 'host') {
      if (m.type === 'OFFER' && typeof m.src === 'string' && p.sdp && typeof p.sdp.sdp === 'string' && p.sdp.sdp.length < 20000) {
        if (Object.keys(this.conns).length >= 7) return;
        const id = m.src.slice(-12).replace(/[^a-z0-9]/gi, '') || this.rid(), pc = this.newPC(id);
        this.pending[id] = { pc, sigId: m.src, cid: p.connectionId };
        pc.onicecandidate = e => { if (e.candidate) this.sigSend('CANDIDATE', m.src, { connectionId: p.connectionId, candidate: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); };
        pc.ondatachannel = e => { this.pending[id].dc = e.channel; this.conns[id] = { pc, dc: e.channel, sigId: m.src }; this.wire(e.channel, id); };
        (async () => {
          try {
            await pc.setRemoteDescription(p.sdp);
            for (const c of (this._early && this._early[m.src]) || []) try { await pc.addIceCandidate(c); } catch (e) { }
            if (this._early) delete this._early[m.src];
            await pc.setLocalDescription(await pc.createAnswer());
            this.sigSend('ANSWER', m.src, { connectionId: p.connectionId, sdp: { type: 'answer', sdp: pc.localDescription.sdp }, type: 'data' });
          } catch (e) { this.drop(id); }
        })();
      } else if (m.type === 'CANDIDATE' && p.candidate) {
        const ent = Object.values(this.pending).concat(Object.values(this.conns)).find(c => c.sigId === m.src);
        if (ent && ent.pc.remoteDescription) ent.pc.addIceCandidate(p.candidate).catch(() => { });
        else { this._early = this._early || {}; (this._early[m.src] = this._early[m.src] || []).push(p.candidate); }
      }
    } else if (this.role === 'guest' && this._join) {
      const J = this._join;
      if (m.type === 'ANSWER' && p.sdp && p.connectionId === J.cid) J.pc.setRemoteDescription(p.sdp).then(async () => { for (const c of J.early || []) try { await J.pc.addIceCandidate(c); } catch (e) { } J.early = null; }).catch(() => { this._joinErr = 'The host sent a bad answer. Try again.'; });
      else if (m.type === 'CANDIDATE' && p.candidate && p.connectionId === J.cid) { if (J.pc.remoteDescription) J.pc.addIceCandidate(p.candidate).catch(() => { }); else (J.early = J.early || []).push(p.candidate); }
      else if (m.type === 'EXPIRE' || (m.type === 'ERROR' && /not|unavail/i.test((p && p.msg) || ''))) this._joinErr = `No game is being hosted with code ${this.code}. Check the code with your friend.`;
    }
  },
};
{ const leave0 = RTC.leave; RTC.leave = async function () { this.sigClose(); this.code = ''; this._join = null; this._early = null; return leave0.call(this); }; }
