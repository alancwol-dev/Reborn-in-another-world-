// ============================================================================
//  PROXIMITY VOICE CHAT — talk to the players near you in a multiplayer
//  session. Peer-to-peer WebRTC audio; the connection offers travel inside
//  the normal multiplayer updates, so it works with every join method.
//  Volume fades with distance (full within 6m, silent past 35m) and is
//  panned left/right. Open mic or push-to-talk (` key by default).
//  Turn it on from Pause → Voice chat. Needs microphone permission; if the
//  microphone isn't available you can still listen.
// ============================================================================
ACTIONS.push(['voice', 'Voice: push-to-talk (hold) / mute toggle']);
Object.assign(DEFAULT_KB, { voice: '`' }); Object.assign(DEFAULT_PAD, { voice: -1 });
const VOICE = {
  on: false, mode: 'open', muted: false, vol: 1, stream: null, ctx: null, micAn: null, peers: {}, out: [], seen: {}, seq: 0, ptt: false, listenOnly: false, lastTick: 0,
  NEAR: 6, FAR: 35,
  supported() { return typeof RTCPeerConnection === 'function' && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); },
  async enable() {
    if (this.on) return;
    if (typeof RTCPeerConnection !== 'function') { UI.msg('🎙 Voice chat isn\'t supported in this browser.', '#ff9a9a'); return; }
    try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); await this.ctx.resume(); } catch (e) { }
    this.listenOnly = false;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      try { const src = this.ctx.createMediaStreamSource(this.stream); this.micAn = this.ctx.createAnalyser(); this.micAn.fftSize = 256; src.connect(this.micAn); } catch (e) { }
    } catch (e) {
      this.stream = null; this.listenOnly = true;
      UI.msg('🎙 No microphone access (permission denied, or this page can\'t use the mic). You can still hear other players. Tip: the GitHub version of the game can use your mic.', '#ffd34a');
    }
    this.on = true; this.applyMic();
    UI.toast(this.listenOnly ? '🔈 Voice chat: listening only' : '🎙 Voice chat on', '#7fd4ff');
  },
  disable() {
    this.on = false;
    for (const k in this.peers) this.close(k);
    if (this.stream) for (const t of this.stream.getTracks()) t.stop();
    this.stream = null; this.micAn = null; this.out = [];
    UI.toast('🔇 Voice chat off', '#aaaaaa');
  },
  talking() { return this.on && !this.muted && !!this.stream && (this.mode === 'open' || this.ptt); },
  applyMic() { if (this.stream) for (const t of this.stream.getAudioTracks()) t.enabled = this.talking(); },
  level(an) { if (!an) return 0; const a = new Uint8Array(an.fftSize); an.getByteTimeDomainData(a); let m = 0; for (const v of a) m = Math.max(m, Math.abs(v - 128)); return m / 128; },
  // ---- signalling (rides in presence) ----
  async send(to, msg) { try { const s = await RTC.pack(msg, 'VC'); this.out.push([++this.seq, to, s, performance.now()]); } catch (e) { } },
  async recv(from, packed) {
    let m; try { m = await RTC.unpackRaw(packed, 'VC'); } catch (e) { return; }
    if (!m || typeof m.sdp !== 'string' || m.sdp.length > 20000) return;
    if (m.t === 'o') {
      // an offer: (re)build our side and answer
      this.close(from);
      const P0 = this.makePeer(from, false);
      try { await P0.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); const a = await P0.pc.createAnswer(); await P0.pc.setLocalDescription(a); await this.gathered(P0.pc); this.send(from, { t: 'a', id: m.id, sdp: P0.pc.localDescription.sdp }); } catch (e) { this.close(from); }
    } else if (m.t === 'a') {
      const P0 = this.peers[from]; if (!P0 || !P0.offerer || !P0.pc || P0.pc.signalingState !== 'have-local-offer' || m.id !== P0.oid) return;   // a reply to an older call: ignore
      try { await P0.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); P0.t0 = performance.now(); } catch (e) { this.close(from); }
    }
  },
  gathered(pc) { return new Promise(res => { if (pc.iceGatheringState === 'complete') return res(); const t = setTimeout(res, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } }); }); },
  makePeer(peer, offerer) {
    const pc = new RTCPeerConnection({ iceServers: RTC.ICE });
    const P0 = this.peers[peer] = { pc, offerer, t0: performance.now(), gain: null, pan: null, an: null, el: null, speaking: 0, state: 'connecting' };
    if (this.stream) for (const t of this.stream.getAudioTracks()) pc.addTrack(t, this.stream); else pc.addTransceiver('audio', { direction: 'recvonly' });
    pc.ontrack = ev => this.attach(peer, ev.streams[0] || new MediaStream([ev.track]));
    pc.onconnectionstatechange = () => { P0.state = pc.connectionState; if (pc.connectionState === 'failed') { this.close(peer); P0.failed = performance.now(); this.peers[peer] = { failed: performance.now(), state: 'failed' }; } };
    return P0;
  },
  async offer(peer) {
    const P0 = this.makePeer(peer, true); P0.oid = Math.random().toString(36).slice(2, 8);
    try { const o = await P0.pc.createOffer(); await P0.pc.setLocalDescription(o); await this.gathered(P0.pc); this.send(peer, { t: 'o', id: P0.oid, sdp: P0.pc.localDescription.sdp }); P0.t0 = performance.now(); } catch (e) { this.close(peer); }
  },
  attach(peer, stream) {
    const P0 = this.peers[peer]; if (!P0 || P0.el) return;
    // Chrome only feeds remote WebRTC audio into Web Audio if a media element is also playing it
    const el = new Audio(); el.srcObject = stream; el.muted = true; el.play().catch(() => { }); P0.el = el;
    try {
      const ctx = this.ctx || (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
      const src = ctx.createMediaStreamSource(stream), g = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, an = ctx.createAnalyser();
      an.fftSize = 256; g.gain.value = 0; src.connect(an); src.connect(g); if (pan) { g.connect(pan); pan.connect(ctx.destination); } else g.connect(ctx.destination);
      Object.assign(P0, { gain: g, pan, an });
    } catch (e) { el.muted = false; }   // no Web Audio: play it straight (no distance fade)
    P0.state = 'connected';
  },
  close(peer) {
    const P0 = this.peers[peer]; if (!P0) return;
    try { P0.pc && P0.pc.close(); } catch (e) { }
    try { if (P0.el) { P0.el.srcObject = null; } if (P0.gain) P0.gain.disconnect(); if (P0.pan) P0.pan.disconnect(); } catch (e) { }
    delete this.peers[peer];
  },
  // ---- per frame ----
  update(dt) {
    if (!this.on) return;
    if (!NET.online()) { for (const k in this.peers) this.close(k); return; }
    const me = NET.myPeer(), now = performance.now();
    this.out = this.out.filter(o => now - o[3] < 9000).slice(-3);
    const ptt = aHeld('voice'); if (this.mode === 'ptt' && ptt !== this.ptt) { this.ptt = ptt; this.applyMic(); }
    for (const k in NET.remote) {
      const r = NET.remote[k], p = r.p || {};
      // incoming signalling addressed to us
      if (Array.isArray(p.sig)) for (const s of p.sig) { if (!Array.isArray(s) || s[1] !== me) continue; const q = num(s[0]); if (q <= (this.seen[k] || 0)) continue; this.seen[k] = q; this.recv(k, String(s[2])); }
      const want = p.vc === 1, P0 = this.peers[k];
      if (!want) { if (P0) this.close(k); continue; }
      // the lower peer id calls; retry stale or failed links
      if (!P0 && me && me < k && now - this.lastTick > 400) { this.lastTick = now; this.offer(k); }
      else if (P0 && P0.pc && P0.state !== 'connected' && now - P0.t0 > 35000) this.close(k);
      else if (P0 && P0.failed && now - P0.failed > 8000) delete this.peers[k];
    }
    for (const k in this.peers) if (!NET.remote[k]) this.close(k);
    // distance fade and panning
    const ctx = this.ctx;
    for (const k in this.peers) {
      const P0 = this.peers[k], q = NET.remote[k] && NET.remote[k].proxy; if (!P0.gain || !ctx) continue;
      let v = 0, pan = 0;
      if (q && q.sc === (typeof netScene === 'function' ? netScene() : G.scene) && !q.dead) {
        const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz);
        v = clamp(1 - (d - this.NEAR) / (this.FAR - this.NEAR), 0, 1); v = v * v * this.vol;
        const yaw = G.camYaw || 0, rx = -Math.cos(yaw), rz = Math.sin(yaw);
        pan = clamp((dx * rx + dz * rz) / Math.max(4, d), -1, 1) * 0.6;
      }
      P0.gain.gain.setTargetAtTime(v, ctx.currentTime, 0.12); if (P0.pan) P0.pan.pan.setTargetAtTime(pan, ctx.currentTime, 0.12);
      P0.speaking = v > 0.02 && this.level(P0.an) > 0.06 ? 0.4 : Math.max(0, P0.speaking - dt);
    }
  },
};
function voiceIcon(peer) { const P0 = VOICE.peers[peer]; return P0 && P0.speaking > 0 ? '🔊 ' : P0 && P0.gain ? '🎧 ' : ''; }
UI.voiceMenu = function () {
  const d = h('div', 'acts col menu');
  d.appendChild(h('p', 'dim', 'Talk to players near you in a multiplayer session. Voices get quieter with distance and fade out past 35m. Needs microphone permission; without a mic you can still listen. Some strict networks may block voice even when the game connects.'));
  if (!NET.online()) d.appendChild(h('p', 'warn', 'You\'re not in a multiplayer session yet — voice starts working when you join one.'));
  d.appendChild(this.btn(VOICE.on ? '🔇 Turn voice chat off' : '🎙 Turn voice chat on', async () => { if (VOICE.on) VOICE.disable(); else await VOICE.enable(); this.voiceMenu(); }, VOICE.on ? 'menuitem' : 'menuitem gold'));
  if (VOICE.on) {
    d.appendChild(this.btn(`Mode: <b>${VOICE.mode === 'open' ? 'Open mic' : 'Push-to-talk'}</b><small>${VOICE.mode === 'open' ? `Press ${keyLabel(kbBind('voice'))} to mute / unmute` : `Hold ${keyLabel(kbBind('voice'))} to talk`}</small>`, () => { VOICE.mode = VOICE.mode === 'open' ? 'ptt' : 'open'; VOICE.ptt = false; VOICE.applyMic(); this.voiceMenu(); }, 'menuitem'));
    if (VOICE.mode === 'open') d.appendChild(this.btn(VOICE.muted ? '🎙 Unmute my mic' : '🔇 Mute my mic', () => { VOICE.muted = !VOICE.muted; VOICE.applyMic(); this.voiceMenu(); }, 'menuitem small'));
    const row = h('div', 'devrow'); row.appendChild(h('b', '', `🔊 Voice volume ${Math.round(VOICE.vol * 100)}%`));
    for (const [l, k] of [['−', -0.25], ['+', 0.25]]) row.appendChild(this.btn(l, () => { VOICE.vol = clamp(VOICE.vol + k, 0, 2); this.voiceMenu(); }, 'small'));
    d.appendChild(row);
    const list = Object.keys(NET.remote);
    d.appendChild(h('h4', '', 'Players'));
    if (!list.length) d.appendChild(h('p', 'dim', 'Nobody else is here yet.'));
    for (const k of list) { const r = NET.remote[k], P0 = VOICE.peers[k]; d.appendChild(h('div', 'row', `<span class="big">${CLASSES[r.p.cls] ? CLASSES[r.p.cls].icon : '🧑'}</span><div><b>${esc(cleanName(r.p.name))}</b><small>${r.p.vc !== 1 ? 'Voice chat off' : !P0 ? 'Connecting…' : P0.state === 'failed' ? 'Couldn\'t connect (network) — retrying' : P0.gain || P0.el ? '🎧 Connected' : 'Connecting…'}</small></div>`)); }
  }
  d.appendChild(this.btn('← Back', () => this.pauseMenu(), 'menuitem small'));
  this.open('🎙 Voice chat', d, { pause: !NET.online(), id: 'voice' });
};
{
  // presence: our voice flag and any signalling, kept under the size limit
  const _pl = NET.payload;
  NET.payload = function () {
    const g = _pl.apply(this, arguments);
    g.vc = VOICE.on ? 1 : 0;
    if (VOICE.out.length) {
      g.sig = VOICE.out.map(o => [o[0], o[1], o[2]]);
      const bytes = o => new TextEncoder().encode(JSON.stringify({ g: o })).length;
      while (bytes(g) > 3900 && g.mons && g.mons.length) g.mons.length = Math.floor(g.mons.length * 0.7);
      while (bytes(g) > 3900 && g.sig.length > 1) g.sig.shift();
    }
    return g;
  };
  const _nu = NET.update;
  NET.update = function (dt) { const r = _nu.apply(this, arguments); try { VOICE.update(dt); } catch (e) { console.error(e); } return r; };
  // pause menu entry
  const _pm = UI.pauseMenu;
  UI.pauseMenu = function () {
    const _open = this.open;
    this.open = function (title, d, opts) { this.open = _open; const set = [...d.querySelectorAll('button')].find(b => /Settings/.test(b.textContent)); d.insertBefore(UI.btn(`🎙 Voice chat<small>${VOICE.on ? (VOICE.listenOnly ? 'On (listening only)' : VOICE.mode === 'open' ? (VOICE.muted ? 'On · mic muted' : 'On · open mic') : 'On · push-to-talk') : 'Off · proximity voice in multiplayer'}</small>`, () => UI.voiceMenu(), 'menuitem'), set || null); return _open.call(this, title, d, opts); };
    try { return _pm.apply(this, arguments); } finally { this.open = _open; }
  };
}
