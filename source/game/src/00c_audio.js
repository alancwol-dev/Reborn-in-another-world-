// ============================================================================
//  AUDIO — everything is synthesised live with WebAudio (no sound files):
//  sound effects, footsteps, biome ambience, and adaptive generative music.
// ============================================================================
const AUDIO = (() => {
  let ctx = null, master, comp, bus = {}, noiseBuf = null, voices = 0;
  const S = () => (typeof SETTINGS !== 'undefined' ? SETTINGS : {});
  const vols = () => { const s = S(); return { master: s.volMaster ?? 0.8, music: s.volMusic ?? 0.5, sfx: s.volSfx ?? 0.85, amb: s.volAmb ?? 0.7, ui: s.volUi ?? 0.6 }; };
  const MUSIC_LEVEL = 0.32, AMB_LEVEL = 0.9;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    master = ctx.createGain(); master.connect(comp); comp.connect(ctx.destination);
    for (const k of ['music', 'sfx', 'amb', 'ui']) { bus[k] = ctx.createGain(); bus[k].connect(master); }
    // a little shared reverb for space
    const rv = ctx.createConvolver(), len = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    rv.buffer = ir; bus.verb = ctx.createGain(); bus.verb.gain.value = 0.22; bus.verb.connect(rv); rv.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    applyVolumes();
    // iOS unlock: play a silent buffer inside the gesture
    const b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, 22050); b.connect(ctx.destination); b.start(0);
    if (ctx.state === 'suspended') ctx.resume();
    AMB.start(); MUSIC.start(); TRACKS.load('menu'); setTimeout(() => TRACKS.load('victory'), 3000);
  }
  function applyVolumes() {
    if (!ctx) return; const v = vols(), t = ctx.currentTime;
    master.gain.setTargetAtTime(v.master, t, 0.05);
    bus.music.gain.setTargetAtTime(v.music * MUSIC_LEVEL, t, 0.05); bus.sfx.gain.setTargetAtTime(v.sfx, t, 0.05);
    bus.amb.gain.setTargetAtTime(v.amb * AMB_LEVEL, t, 0.05); bus.ui.gain.setTargetAtTime(v.ui, t, 0.05);
  }
  ['pointerdown', 'touchend', 'keydown', 'mousedown'].forEach(ev => addEventListener(ev, init, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });

  // ---------------- primitives ----------------
  const now = () => ctx.currentTime;
  function track(node, dur) { voices++; setTimeout(() => { voices--; try { node.disconnect(); } catch (e) { } }, (dur + 0.3) * 1000); }
  function env(g, t, a, peak, d, curve = 'exp') {
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a);
    if (curve === 'exp') g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); else g.gain.linearRampToValueAtTime(0, t + a + d);
  }
  function tone(dest, { type = 'sine', f = 440, f2 = null, t = now(), a = 0.005, d = 0.2, v = 0.3, detune = 0, glide = null, verb = 0 }) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + (glide || a + d));
    env(g, t, a, v, d); o.connect(g); g.connect(dest); if (verb) { const s = ctx.createGain(); s.gain.value = verb; g.connect(s); s.connect(bus.verb); }
    o.start(t); o.stop(t + a + d + 0.05); track(g, a + d + (t - now())); return o;
  }
  function noise(dest, { t = now(), a = 0.003, d = 0.15, v = 0.3, ft = 'bandpass', f = 1200, f2 = null, q = 1, verb = 0, rate = 1 }) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.playbackRate.value = rate; s.loop = true; fl.type = ft; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + a + d);
    env(g, t, a, v, d); s.connect(fl); fl.connect(g); g.connect(dest); if (verb) { const sv = ctx.createGain(); sv.gain.value = verb; g.connect(sv); sv.connect(bus.verb); }
    s.start(t, Math.random() * 1.5); s.stop(t + a + d + 0.05); track(g, a + d + (t - now()));
  }
  // positional output: distance falloff from the player, stereo pan from the camera's right vector
  function spot(pos, vol = 1, range = 42) {
    let g = vol, pan = 0;
    if (pos && typeof P !== 'undefined' && P) {
      const dx = pos.x - P.x, dz = pos.z - P.z, d = Math.hypot(dx, dz);
      if (d > range) return null;
      g *= Math.pow(1 - d / range, 1.6);
      const v = typeof R !== 'undefined' && R.view; if (v && d > 0.5) pan = clamp((dx * v[0] + dz * v[8]) / Math.max(4, d), -0.85, 0.85);
    }
    if (g < 0.01) return null;
    const out = ctx.createGain(); out.gain.value = g;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; out.connect(p); p.connect(bus.sfx); track(p, 2.5); } else out.connect(bus.sfx);
    track(out, 2.5); return out;
  }
  const ready = () => ctx && ctx.state === 'running' && voices < 70;
  const rr = (a, b) => a + Math.random() * (b - a);

  // ---------------- sound effect recipes ----------------
  const EL_CAST = {
    fire: (o, t) => { noise(o, { t, a: 0.02, d: 0.45, v: 0.5, ft: 'lowpass', f: 900, f2: 3000, q: 0.7 }); tone(o, { type: 'sawtooth', f: 90, f2: 50, t, d: 0.4, v: 0.18 }); for (let i = 0; i < 5; i++) noise(o, { t: t + rr(0.05, 0.4), d: 0.03, v: 0.25, ft: 'highpass', f: 3000 }); },
    water: (o, t) => { for (let i = 0; i < 5; i++) tone(o, { f: rr(300, 500), f2: rr(900, 1500), t: t + i * 0.05, d: 0.08, v: 0.16 }); noise(o, { t, a: 0.03, d: 0.4, v: 0.25, ft: 'bandpass', f: 700, f2: 2400, q: 1.5 }); },
    earth: (o, t) => { tone(o, { type: 'triangle', f: 70, f2: 35, t, d: 0.5, v: 0.5 }); noise(o, { t, a: 0.01, d: 0.5, v: 0.45, ft: 'lowpass', f: 400, q: 0.7 }); for (let i = 0; i < 4; i++) noise(o, { t: t + rr(0.1, 0.45), d: 0.05, v: 0.2, ft: 'bandpass', f: 1500 }); },
    wind: (o, t) => { noise(o, { t, a: 0.08, d: 0.5, v: 0.45, ft: 'bandpass', f: 500, f2: 2600, q: 3 }); noise(o, { t: t + 0.05, a: 0.05, d: 0.35, v: 0.2, ft: 'bandpass', f: 1800, f2: 600, q: 4 }); },
    light: (o, t) => { [1047, 1319, 1568, 2093].forEach((f, i) => tone(o, { f, t: t + i * 0.05, d: 0.7, v: 0.12, verb: 0.6 })); noise(o, { t, a: 0.1, d: 0.5, v: 0.1, ft: 'highpass', f: 6000 }); },
    dark: (o, t) => { tone(o, { type: 'sawtooth', f: 110, f2: 55, t, a: 0.05, d: 0.6, v: 0.18, detune: -20 }); tone(o, { type: 'sawtooth', f: 116, f2: 52, t, a: 0.05, d: 0.6, v: 0.15 }); noise(o, { t, a: 0.1, d: 0.5, v: 0.2, ft: 'lowpass', f: 600, f2: 200 }); },
    none: (o, t) => { tone(o, { type: 'triangle', f: 600, f2: 1200, t, d: 0.2, v: 0.15 }); noise(o, { t, d: 0.2, v: 0.15, f: 2000, q: 2 }); },
  };
  const FX = {
    swing: (o, t) => noise(o, { t, a: 0.03, d: 0.16, v: 0.45, ft: 'bandpass', f: 600, f2: 2800, q: 1.4 }),
    swingHeavy: (o, t) => { noise(o, { t, a: 0.05, d: 0.25, v: 0.55, ft: 'bandpass', f: 300, f2: 1500, q: 1.2 }); },
    whip: (o, t) => { noise(o, { t, a: 0.08, d: 0.05, v: 0.3, ft: 'bandpass', f: 800, f2: 3000, q: 2 }); noise(o, { t: t + 0.12, d: 0.04, v: 0.7, ft: 'highpass', f: 2500 }); },
    bow: (o, t) => { tone(o, { type: 'triangle', f: 220, f2: 180, t, d: 0.18, v: 0.35 }); noise(o, { t, d: 0.12, v: 0.25, ft: 'bandpass', f: 2500, f2: 1200, q: 2 }); },
    bolt: (o, t) => { tone(o, { type: 'sine', f: 500, f2: 1400, t, d: 0.15, v: 0.2 }); noise(o, { t, a: 0.02, d: 0.2, v: 0.18, ft: 'bandpass', f: 1500, f2: 4000, q: 3 }); },
    hit: (o, t) => { tone(o, { type: 'sine', f: 160, f2: 60, t, d: 0.12, v: 0.55 }); noise(o, { t, d: 0.08, v: 0.4, ft: 'bandpass', f: rr(900, 1500), q: 1 }); },
    crit: (o, t) => { FX.hit(o, t); tone(o, { type: 'square', f: 1400, f2: 900, t, d: 0.12, v: 0.08 }); noise(o, { t, d: 0.18, v: 0.3, ft: 'highpass', f: 3500 }); },
    hurt: (o, t) => { tone(o, { type: 'sawtooth', f: 180, f2: 110, t, d: 0.18, v: 0.16 }); noise(o, { t, d: 0.12, v: 0.4, ft: 'lowpass', f: 900 }); },
    block: (o, t) => { [1200, 1810, 2650].forEach(f => tone(o, { type: 'square', f, t, d: 0.25, v: 0.05, verb: 0.3 })); noise(o, { t, d: 0.05, v: 0.4, ft: 'highpass', f: 2000 }); },
    die_mon: (o, t) => { tone(o, { type: 'sawtooth', f: rr(300, 420), f2: 70, t, d: 0.45, v: 0.14 }); noise(o, { t: t + 0.05, a: 0.02, d: 0.4, v: 0.25, ft: 'lowpass', f: 1200, f2: 300 }); },
    die_hum: (o, t) => { tone(o, { type: 'sawtooth', f: 200, f2: 90, t, a: 0.02, d: 0.5, v: 0.13 }); tone(o, { type: 'sine', f: 140, f2: 70, t: t + 0.25, d: 0.3, v: 0.3 }); },
    die_boss: (o, t) => { tone(o, { type: 'sawtooth', f: 160, f2: 30, t, a: 0.05, d: 2.2, v: 0.25, verb: 0.6 }); tone(o, { type: 'sine', f: 55, f2: 25, t, d: 2.4, v: 0.6 }); noise(o, { t, a: 0.1, d: 2, v: 0.4, ft: 'lowpass', f: 700, f2: 100 }); },
    poof: (o, t) => noise(o, { t, a: 0.01, d: 0.3, v: 0.25, ft: 'bandpass', f: 1800, f2: 400, q: 1 }),
    coin: (o, t) => { tone(o, { type: 'square', f: 1975, t, d: 0.08, v: 0.06 }); tone(o, { type: 'square', f: 2637, t: t + 0.07, d: 0.25, v: 0.06 }); },
    pickup: (o, t) => { tone(o, { type: 'triangle', f: 660, f2: 990, t, d: 0.1, v: 0.18 }); },
    levelup: (o, t) => { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(o, { type: 'triangle', f, t: t + i * 0.09, d: 0.6, v: 0.16, verb: 0.5 }); tone(o, { type: 'sine', f: f * 2, t: t + i * 0.09, d: 0.4, v: 0.05 }); }); },
    ach: (o, t) => { [784, 988, 1175, 1568].forEach((f, i) => tone(o, { type: 'sine', f, t: t + i * 0.07, d: 0.9, v: 0.13, verb: 0.7 })); },
    craft: (o, t) => { [0, 0.18].forEach(dt => { [1250, 1890, 2730].forEach(f => tone(o, { type: 'square', f: f * rr(0.97, 1.03), t: t + dt, d: 0.3, v: 0.04, verb: 0.3 })); noise(o, { t: t + dt, d: 0.04, v: 0.3, ft: 'highpass', f: 3000 }); }); },
    brew: (o, t) => { for (let i = 0; i < 7; i++) tone(o, { f: rr(250, 450), f2: rr(700, 1100), t: t + i * 0.06 + rr(0, 0.03), d: 0.06, v: 0.12 }); },
    chest: (o, t) => { tone(o, { type: 'sawtooth', f: 90, f2: 140, t, a: 0.05, d: 0.35, v: 0.08 }); noise(o, { t, a: 0.05, d: 0.3, v: 0.2, ft: 'bandpass', f: 500, q: 3 }); setTimeout(() => ready() && FX.ach(bus.sfx, now()), 350); },
    door: (o, t) => { tone(o, { type: 'sawtooth', f: 130, f2: 95, t, a: 0.1, d: 0.4, v: 0.06 }); noise(o, { t, a: 0.1, d: 0.35, v: 0.15, ft: 'bandpass', f: 700, f2: 400, q: 6 }); noise(o, { t: t + 0.5, d: 0.08, v: 0.45, ft: 'lowpass', f: 500 }); },
    equip: (o, t) => { noise(o, { t, d: 0.08, v: 0.3, ft: 'bandpass', f: 2200, q: 2 }); tone(o, { type: 'square', f: 900, t: t + 0.04, d: 0.12, v: 0.04 }); },
    potion: (o, t) => { for (let i = 0; i < 3; i++) { tone(o, { f: 300, f2: 180, t: t + i * 0.16, d: 0.1, v: 0.25 }); noise(o, { t: t + i * 0.16, d: 0.08, v: 0.15, ft: 'lowpass', f: 600 }); } tone(o, { type: 'sine', f: 880, f2: 1320, t: t + 0.5, d: 0.3, v: 0.08, verb: 0.5 }); },
    eat: (o, t) => { for (let i = 0; i < 3; i++) noise(o, { t: t + i * 0.18, d: 0.07, v: 0.35, ft: 'bandpass', f: rr(1500, 2500), q: 1.5 }); },
    plant: (o, t) => { noise(o, { t, d: 0.2, v: 0.3, ft: 'lowpass', f: 700 }); tone(o, { f: 700, f2: 1000, t: t + 0.15, d: 0.15, v: 0.08 }); },
    water: (o, t) => { noise(o, { t, a: 0.05, d: 0.6, v: 0.25, ft: 'bandpass', f: 2500, q: 0.8 }); for (let i = 0; i < 6; i++) tone(o, { f: rr(600, 1200), f2: rr(1500, 2500), t: t + rr(0, 0.5), d: 0.04, v: 0.06 }); },
    harvest: (o, t) => { noise(o, { t, d: 0.15, v: 0.35, ft: 'bandpass', f: 1200, q: 1 }); FX.pickup(o, t + 0.12); },
    contract: (o, t) => { [523, 784, 1047, 1568, 2093].forEach((f, i) => tone(o, { f, t: t + i * 0.08, d: 1.0, v: 0.1, verb: 0.8 })); },
    fail: (o, t) => { tone(o, { type: 'square', f: 220, f2: 150, t, d: 0.25, v: 0.06 }); },
    evolve: (o, t) => { tone(o, { type: 'sawtooth', f: 110, f2: 880, t, a: 0.3, d: 1.4, v: 0.08, verb: 0.6 }); noise(o, { t, a: 1, d: 0.6, v: 0.25, ft: 'bandpass', f: 400, f2: 6000, q: 2 }); setTimeout(() => ready() && FX.levelup(bus.sfx, now()), 1300); },
    ult: (o, t) => { tone(o, { type: 'sine', f: 60, f2: 25, t: t + 0.25, d: 1.6, v: 0.8 }); noise(o, { t: t + 0.22, a: 0.01, d: 1.6, v: 0.6, ft: 'lowpass', f: 2500, f2: 120, verb: 0.5 }); noise(o, { t, a: 0.25, d: 0.02, v: 0.25, ft: 'bandpass', f: 300, f2: 5000, q: 2 }); },
    boom: (o, t) => { tone(o, { type: 'sine', f: 80, f2: 30, t, d: 0.7, v: 0.6 }); noise(o, { t, a: 0.005, d: 0.8, v: 0.5, ft: 'lowpass', f: 1800, f2: 150, verb: 0.3 }); },
    roar: (o, t) => { for (const dt of [0, 7, -9]) tone(o, { type: 'sawtooth', f: 95 + dt, f2: 60, t, a: 0.15, d: 1.3, v: 0.12, verb: 0.5 }); noise(o, { t, a: 0.2, d: 1.2, v: 0.35, ft: 'bandpass', f: 400, f2: 200, q: 1.5 }); },
    growl: (o, t) => { tone(o, { type: 'sawtooth', f: rr(80, 110), f2: 70, t, a: 0.06, d: 0.45, v: 0.1 }); noise(o, { t, a: 0.05, d: 0.4, v: 0.2, ft: 'bandpass', f: 350, q: 2 }); },
    howl: (o, t) => { const ob = tone(o, { type: 'sine', f: 420, f2: 620, t, a: 0.3, d: 1.4, v: 0.12, glide: 0.6, verb: 0.8 }); },
    squish: (o, t) => { tone(o, { f: 300, f2: 120, t, d: 0.15, v: 0.25 }); noise(o, { t, d: 0.12, v: 0.15, ft: 'lowpass', f: 600 }); },
    hiss: (o, t) => noise(o, { t, a: 0.05, d: 0.5, v: 0.3, ft: 'highpass', f: 4000 }),
    click: (o, t) => { for (let i = 0; i < 4; i++) noise(o, { t: t + i * 0.05, d: 0.015, v: 0.35, ft: 'highpass', f: 3500 }); },
    screech: (o, t) => { tone(o, { type: 'sawtooth', f: 1800, f2: 1200, t, a: 0.02, d: 0.5, v: 0.06 }); tone(o, { type: 'sine', f: 2400, f2: 1500, t, d: 0.5, v: 0.08 }); },
    zap: (o, t) => { tone(o, { type: 'square', f: 1200, f2: 300, t, d: 0.15, v: 0.06 }); noise(o, { t, d: 0.1, v: 0.15, ft: 'highpass', f: 3000 }); },
    grunt: (o, t) => { tone(o, { type: 'sawtooth', f: rr(130, 170), f2: 100, t, a: 0.02, d: 0.18, v: 0.12 }); noise(o, { t, d: 0.15, v: 0.12, ft: 'bandpass', f: 600, q: 2 }); },
    thud: (o, t) => { tone(o, { type: 'sine', f: 70, f2: 35, t, d: 0.35, v: 0.6 }); noise(o, { t, d: 0.2, v: 0.35, ft: 'lowpass', f: 400 }); },
    splash: (o, t) => noise(o, { t, a: 0.01, d: 0.35, v: 0.3, ft: 'bandpass', f: 1500, f2: 600, q: 0.8 }),
    death: (o, t) => { [392, 311, 261, 196].forEach((f, i) => tone(o, { type: 'triangle', f, t: t + i * 0.35, d: 1.0, v: 0.14, verb: 0.6 })); },
    quest: (o, t) => { [659, 880, 1109].forEach((f, i) => tone(o, { type: 'triangle', f, t: t + i * 0.1, d: 0.5, v: 0.13, verb: 0.4 })); },
    // footsteps by surface
    step_grass: (o, t) => noise(o, { t, a: 0.005, d: 0.09, v: 0.22, ft: 'bandpass', f: rr(900, 1400), q: 0.8 }),
    step_stone: (o, t) => { noise(o, { t, d: 0.05, v: 0.25, ft: 'bandpass', f: rr(2000, 2800), q: 1.4 }); tone(o, { f: rr(140, 180), f2: 80, t, d: 0.05, v: 0.12 }); },
    step_wood: (o, t) => { tone(o, { type: 'triangle', f: rr(170, 210), f2: 110, t, d: 0.08, v: 0.25 }); noise(o, { t, d: 0.04, v: 0.12, ft: 'bandpass', f: 1200, q: 2 }); },
    step_snow: (o, t) => { noise(o, { t, a: 0.02, d: 0.12, v: 0.25, ft: 'highpass', f: rr(2500, 3500) }); noise(o, { t, d: 0.1, v: 0.12, ft: 'lowpass', f: 500 }); },
    step_sand: (o, t) => noise(o, { t, a: 0.02, d: 0.12, v: 0.2, ft: 'highpass', f: rr(1500, 2200) }),
    step_water: (o, t) => FX.splash(o, t),
  };
  // menu sounds share one palette: a soft wooden tap, a glassy ring tuned to the title theme, and a little air
  const tap = (o, t, f, v) => { tone(o, { type: 'triangle', f, f2: f * 0.55, t, a: 0.001, d: 0.045, v }); noise(o, { t, a: 0.001, d: 0.018, v: v * 0.7, ft: 'bandpass', f: f * 4, q: 1.2 }); };
  const ring = (o, t, f, v, d = 0.35) => { tone(o, { type: 'sine', f, t, a: 0.002, d, v, verb: 0.5 }); tone(o, { type: 'sine', f: f * 2.76, t, a: 0.001, d: d * 0.3, v: v * 0.25, verb: 0.4 }); };
  const UIFX = {
    move: (o, t) => { tap(o, t, 760, 0.07); ring(o, t, 1175 * (1 + (Math.random() - 0.5) * 0.012), 0.016, 0.12); },
    hover: (o, t) => tone(o, { type: 'sine', f: 1175, f2: 1320, t, a: 0.004, d: 0.035, v: 0.022 }),
    click: (o, t) => { tap(o, t, 420, 0.17); ring(o, t + 0.012, 784, 0.055, 0.28); ring(o, t + 0.05, 1175, 0.035, 0.3); },
    tab: (o, t) => { noise(o, { t, a: 0.012, d: 0.09, v: 0.09, ft: 'bandpass', f: 1400, f2: 4200, q: 0.9 }); tap(o, t + 0.02, 620, 0.1); ring(o, t + 0.03, 988, 0.03, 0.2); },
    pick: (o, t) => { tap(o, t, 340, 0.14); noise(o, { t: t + 0.01, a: 0.004, d: 0.05, v: 0.05, ft: 'highpass', f: 3200 }); ring(o, t + 0.015, 880, 0.025, 0.16); },
    tick: (o, t) => tap(o, t, 1100, 0.055),
    open: (o, t) => { noise(o, { t, a: 0.05, d: 0.2, v: 0.1, ft: 'bandpass', f: 500, f2: 2600, q: 0.9, verb: 0.3 }); tap(o, t + 0.03, 260, 0.12); ring(o, t + 0.05, 587, 0.045, 0.4); ring(o, t + 0.1, 880, 0.04, 0.5); },
    close: (o, t) => { noise(o, { t, a: 0.02, d: 0.16, v: 0.09, ft: 'bandpass', f: 2200, f2: 480, q: 0.9, verb: 0.2 }); tap(o, t + 0.05, 220, 0.12); ring(o, t + 0.03, 587, 0.03, 0.25); },
    back: (o, t) => { tap(o, t, 320, 0.13); ring(o, t, 784, 0.035, 0.16); ring(o, t + 0.05, 587, 0.035, 0.25); },
    error: (o, t) => { tap(o, t, 170, 0.2); tap(o, t + 0.1, 140, 0.2); tone(o, { type: 'triangle', f: 196, f2: 165, t, d: 0.22, v: 0.07 }); },
    toast: (o, t) => { ring(o, t, 880, 0.06, 0.5); ring(o, t + 0.09, 1175, 0.055, 0.6); ring(o, t + 0.18, 1760, 0.03, 0.7); },
    start: (o, t) => { noise(o, { t, a: 0.5, d: 0.7, v: 0.13, ft: 'bandpass', f: 300, f2: 5200, q: 0.7, verb: 0.6 }); tone(o, { type: 'sine', f: 73, f2: 55, t: t + 0.42, a: 0.01, d: 0.8, v: 0.3 }); [293.7, 440, 587.3, 740, 880, 1174.7].forEach((f, i) => ring(o, t + 0.42 + i * 0.055, f, 0.07, 1.1)); },
  };
  const lastPlayed = {};
  function sfx(name, vol = 1, pos = null, opt = {}) {
    if (!ready()) return; const fn = FX[name]; if (!fn) return;
    const t0 = performance.now(); if (lastPlayed[name] && t0 - lastPlayed[name] < (opt.gap ?? 35)) return; lastPlayed[name] = t0;
    const o = spot(pos, vol, opt.range); if (!o) return; fn(o, now() + (opt.delay || 0));
  }
  function cast(el, pos, vol = 1) { if (!ready()) return; const o = spot(pos, vol); if (o) (EL_CAST[el] || EL_CAST.none)(o, now()); }
  function ui(name, vol = 1) {
    if (!ready()) return; const fn = UIFX[name]; if (!fn) return;
    const t0 = performance.now(); if (lastPlayed['ui' + name] && t0 - lastPlayed['ui' + name] < 30) return; lastPlayed['ui' + name] = t0;
    const g = ctx.createGain(); g.gain.value = vol; g.connect(bus.ui); track(g, 2.4); fn(g, now());
  }

  // ---------------- ambience ----------------
  const AMB = {
    layers: {}, nextEvt: {}, on: false,
    start() {
      const mk = (ft, f, q) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = ft; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(bus.amb); s.start(0, Math.random()); return { g, fl, s }; };
      this.layers.wind = mk('bandpass', 400, 0.8);
      this.layers.gust = mk('bandpass', 900, 2.5);
      this.layers.leaves = mk('highpass', 5000, 0.5);
      this.layers.water = mk('lowpass', 600, 0.4);
      this.layers.crowd = mk('bandpass', 650, 1.2);
      this.layers.fire = mk('lowpass', 400, 0.6);
      this.layers.hum = mk('lowpass', 160, 0.7);
      this.on = true;
    },
    set(name, v, f) { const L = this.layers[name]; if (!L) return; const t = now(); L.g.gain.setTargetAtTime(v, t, 0.8); if (f) L.fl.frequency.setTargetAtTime(f, t, 1.2); },
    every(key, min, max, fn) { const t = now(); if (!this.nextEvt[key]) this.nextEvt[key] = t + rr(min, max) * 0.5; if (t >= this.nextEvt[key]) { this.nextEvt[key] = t + rr(min, max); fn(); } },
    update(dt) {
      if (!this.on || !ready()) return;
      const scene = G.scene, world = scene === 'world', b = G.biome || 'plains', h = G.time ?? 12, night = typeof isNight === 'function' && isNight(h);
      const dawn = h > 4.5 && h < 8, dusk = h > 18 && h < 21;
      const city = world && typeof insideCity === 'function' && P && insideCity(P.x, P.z);
      const alt = world && P ? Math.max(0, P.y) : 0, t = now();
      const windBase = { snow: 0.55, mountain: 0.5, desert: 0.38, plains: 0.22, forest: 0.12, swamp: 0.1 }[b] ?? 0.2;
      const wind = !world ? (scene === 'realm' ? 0.05 : 0) : Math.min(0.85, windBase + alt * 0.012) * (city ? 0.5 : 1);
      this.set('wind', wind * (0.75 + 0.25 * Math.sin(t * 0.13) * Math.sin(t * 0.07)), 300 + 250 * (0.5 + 0.5 * Math.sin(t * 0.09)));
      this.set('gust', wind * 0.35 * Math.max(0, Math.sin(t * 0.21) * Math.sin(t * 0.05 + 1)), 700 + 600 * Math.sin(t * 0.3));
      this.set('leaves', world && (b === 'forest' || b === 'swamp' || b === 'plains') && !city ? (b === 'forest' ? 0.06 : 0.03) * (0.6 + 0.4 * Math.sin(t * 0.4)) : 0);
      // water: sample the terrain around the player for lakes / sea
      let wet = 0;
      if (world && P && (this._wt = (this._wt || 0) - dt) <= 0) { this._wt = 0.5; let n = 0; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; for (const r of [8, 18, 30]) if (terrainHeight(P.x + Math.cos(a) * r, P.z + Math.sin(a) * r) < WATER_Y) { n += r === 8 ? 3 : r === 18 ? 2 : 1; break; } } this._wet = Math.min(1, n / 18); }
      wet = world ? (this._wet || 0) : 0;
      this.set('water', wet * 0.35 * (0.8 + 0.2 * Math.sin(t * 0.35)), 400 + 300 * Math.sin(t * 0.17));
      this.set('crowd', city ? (night ? 0.04 : 0.16) * (0.8 + 0.2 * Math.sin(t * 0.5)) : 0, 500 + 250 * Math.sin(t * 0.8));
      // campfires / hearth
      let fire = scene === 'house' ? 0.12 : 0;
      if (world && P && typeof STRUCTS !== 'undefined') for (const s of STRUCTS) if (s.built && s.fires && s.fires.length) { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < 24) fire = Math.max(fire, 0.25 * (1 - d / 24)); }
      this.set('fire', fire); if (fire > 0.02) this.every('crackle', 0.05, 0.35, () => noise(bus.amb, { d: rr(0.01, 0.04), v: fire * rr(1, 3), ft: 'highpass', f: rr(2000, 5000) }));
      this.set('hum', scene === 'realm' ? 0.18 : scene === 'house' ? 0.05 : 0);
      if (!world) { if (scene === 'realm') this.every('shimmer', 2, 5, () => [1, 1.5, 2].forEach((m, i) => tone(bus.amb, { f: 660 * m * rr(0.99, 1.01), t: now() + i * 0.2, a: 0.4, d: 2, v: 0.03, verb: 1 }))); return; }
      if (b === 'dungeon') { // dripping water, distant rumbles and echoing groans underground
        this.set('hum', 0.07, 120); this.set('wind', 0.06, 220); this.set('gust', 0); this.set('leaves', 0); this.set('water', 0); this.set('crowd', 0);
        this.every('drip', 0.6, 2.6, () => { const o = spotRand(rr(0.25, 0.6)); if (!o) return; const f = rr(900, 1900); tone(o, { f, f2: f * 1.9, t: now(), a: 0.002, d: 0.09, v: 0.09, verb: 1 }); });
        this.every('rumble', 14, 35, () => noise(bus.amb, { a: 0.8, d: 2.5, v: 0.12, ft: 'lowpass', f: 110, verb: 0.6 }));
        this.every('groan', 20, 50, () => { const o = spotRand(0.2); o && tone(o, { type: 'sawtooth', f: rr(70, 110), f2: rr(50, 70), t: now(), a: 0.5, d: 1.6, v: 0.03, verb: 1 }); });
        return;
      }
      // creatures
      const day = !night, birdsOK = day && !city && (b === 'forest' || b === 'plains' || b === 'swamp' || (b === 'mountain' && alt < 25));
      if (birdsOK) this.every('bird', dawn ? 0.6 : 1.5, dawn ? 2.5 : 6, () => birdCall(b));
      if (day && b === 'mountain') this.every('eagle', 15, 40, () => { const o = spotRand(0.4); o && FX.screech(o, now()); });
      if (night && b !== 'snow' && b !== 'mountain' && !city) this.every('cricket', 0.4, 1.4, () => cricket(b === 'desert' ? 0.4 : 1));
      if (night && b === 'forest') this.every('owl', 8, 22, () => owl());
      if (b === 'swamp') this.every('frog', night ? 0.8 : 3, night ? 3 : 9, () => frog());
      if ((night || dusk) && (b === 'forest' || b === 'snow' || b === 'mountain') && !city) this.every('wolfhowl', 35, 90, () => { const o = spotRand(0.25); o && FX.howl(o, now()); });
      if (b === 'desert' && day) this.every('sandhiss', 4, 10, () => noise(bus.amb, { a: 0.6, d: 1.4, v: 0.05, ft: 'highpass', f: 5000 }));
      if (city) {
        this.every('smith', 2.5, 7, () => { const o = spotRand(0.22); if (!o) return; for (let i = 0; i < 3; i++) [1250, 1890, 2730].forEach(f => tone(o, { type: 'square', f: f * rr(0.98, 1.02), t: now() + i * 0.45, d: 0.25, v: 0.025, verb: 0.4 })); });
        if (day) this.every('chatter', 1.2, 4, () => { const o = spotRand(0.3); if (!o) return; const f0 = rr(160, 280); for (let i = 0; i < (3 + Math.random() * 5 | 0); i++) tone(o, { type: 'triangle', f: f0 * rr(0.85, 1.25), f2: f0 * rr(0.8, 1.2), t: now() + i * rr(0.09, 0.16), d: 0.08, v: 0.035 }); });
        this.every('bell', 50, 120, () => { [0, 1.4, 2.8].forEach(dt => [196, 392, 494, 587].forEach((f, i) => tone(bus.amb, { f, t: now() + dt, d: 3 - i * 0.4, v: 0.05 / (i + 1), verb: 1 }))); });
        if (day) this.every('cart', 12, 30, () => { const o = spotRand(0.2); if (!o) return; for (let i = 0; i < 14; i++) noise(o, { t: now() + i * 0.14, d: 0.04, v: 0.12, ft: 'bandpass', f: rr(600, 900), q: 2 }); });
      }
    },
  };
  function spotRand(vol) { const g = ctx.createGain(); g.gain.value = vol; const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (p) { p.pan.value = rr(-0.9, 0.9); g.connect(p); p.connect(bus.amb); track(p, 4); } else g.connect(bus.amb); track(g, 4); const s = ctx.createGain(); s.gain.value = 0.3; g.connect(s); s.connect(bus.verb); track(s, 4); return g; }
  function birdCall(b) {
    const o = spotRand(rr(0.25, 0.6)); if (!o) return; const t = now(), kind = Math.random() * 4 | 0, base = rr(2200, 4200);
    if (kind === 0) for (let i = 0; i < 3 + (Math.random() * 4 | 0); i++) tone(o, { f: base, f2: base * rr(1.2, 1.6), t: t + i * 0.11, d: 0.07, v: 0.09 });
    else if (kind === 1) { tone(o, { f: base * 0.8, f2: base * 1.3, t, d: 0.18, v: 0.08 }); tone(o, { f: base * 1.3, f2: base * 0.7, t: t + 0.22, d: 0.25, v: 0.08 }); }
    else if (kind === 2) for (let i = 0; i < 8; i++) tone(o, { f: base * (1 + (i % 2) * 0.25), t: t + i * 0.05, d: 0.035, v: 0.06 });
    else { tone(o, { f: 1400, f2: 1100, t, d: 0.25, v: 0.07 }); tone(o, { f: 1150, f2: 1000, t: t + 0.35, d: 0.35, v: 0.07 }); } // cuckoo-ish
  }
  function cricket(v = 1) { const o = spotRand(rr(0.15, 0.35) * v); if (!o) return; const t = now(), f = rr(4200, 5200); for (let k = 0; k < 2 + (Math.random() * 3 | 0); k++) for (let i = 0; i < 4; i++) tone(o, { f, t: t + k * 0.3 + i * 0.035, a: 0.003, d: 0.02, v: 0.05 }); }
  function owl() { const o = spotRand(0.35); if (!o) return; const t = now(); [[0, 0.35], [0.5, 0.2], [0.75, 0.6]].forEach(([dt, d]) => tone(o, { f: 380, f2: 340, t: t + dt, a: 0.05, d, v: 0.12 })); }
  function frog() { const o = spotRand(rr(0.2, 0.45)); if (!o) return; const t = now(), f = rr(90, 160); for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) { tone(o, { type: 'square', f, f2: f * 0.8, t: t + i * 0.18, d: 0.1, v: 0.05 }); } }

  // ---------------- adaptive generative music ----------------
  const MODES = {
    menu: { bpm: 64, root: 50, scale: [0, 2, 4, 7, 9], prog: [0, 5, 3, 4], pad: 0.5, lead: 0.5, drums: 0, bass: 0.4, harp: 0.6 },
    day: { bpm: 76, root: 55, scale: [0, 2, 4, 6, 7, 9, 11], prog: [0, 4, 5, 3], pad: 0.4, lead: 0.55, drums: 0, bass: 0.45, harp: 0.7 },
    night: { bpm: 60, root: 50, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 6], pad: 0.55, lead: 0.3, drums: 0, bass: 0.35, harp: 0.5 },
    town: { bpm: 104, root: 57, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 3, 4, 0, 5, 3, 4, 4], pad: 0.25, lead: 0.6, drums: 0.35, bass: 0.55, harp: 0.6, folk: true },
    combat: { bpm: 138, root: 52, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 6, 4], pad: 0.35, lead: 0.45, drums: 0.8, bass: 0.8, harp: 0.3, ost: true },
    boss: { bpm: 146, root: 45, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 1, 5, 4], pad: 0.5, lead: 0.4, drums: 1, bass: 0.9, harp: 0.2, ost: true, taiko: true },
    home: { bpm: 68, root: 53, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 3, 1, 4], pad: 0.45, lead: 0.35, drums: 0, bass: 0.35, harp: 0.8 },
    realm: { bpm: 56, root: 57, scale: [0, 2, 4, 6, 7, 9, 11], prog: [0, 1, 0, 6], pad: 0.6, lead: 0.3, drums: 0, bass: 0.25, harp: 0.8 },
    snow: { bpm: 62, root: 52, scale: [0, 2, 3, 5, 7, 9, 10], prog: [0, 3, 4, 2], pad: 0.55, lead: 0.4, drums: 0, bass: 0.3, harp: 0.6 },
    dungeon: { bpm: 60, root: 50, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 6], pad: 0.6, lead: 0.25, drums: 0, bass: 0.4, harp: 0.4 },
    desert: { bpm: 80, root: 50, scale: [0, 1, 4, 5, 7, 8, 10], prog: [0, 1, 0, 6], pad: 0.35, lead: 0.55, drums: 0.2, bass: 0.5, harp: 0.5, hand: true },
  };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  // ---------------- recorded soundtrack ----------------
  // music mode -> OST cue (the battle cue is not used; combat and boss stay generative)
  const OST_FOR = { menu: 'menu', town: 'town', day: 'overworld', snow: 'overworld', desert: 'overworld', dungeon: 'dungeon' };
  const TRACKS = {
    buf: {}, loop: {}, pending: {}, used: [],
    ready(k) { return !!this.buf[k]; },
    load(k) {
      if (typeof OST === 'undefined' || !OST[k] || this.buf[k] || this.pending[k] || !ctx) return;
      this.pending[k] = true;
      const T = OST[k], bin = atob(T.b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const done = b => { this.pending[k] = false; if (!b) return; this.buf[k] = b; this.loop[k] = this.align(T, b); this.touch(k); };
      try { const pr = ctx.decodeAudioData(u8.buffer, done, () => { this.pending[k] = false; }); if (pr && pr.catch) pr.catch(() => { this.pending[k] = false; }); } catch (e) { this.pending[k] = false; }
    },
    // keep at most three decoded cues in memory (a decoded minute is ~20 MB on phones)
    touch(k) {
      this.used = this.used.filter(x => x !== k); this.used.push(k);
      const keep = new Set([OST_FOR[MUSIC.mode], OST_FOR[MUSIC.want], 'victory']);
      for (const old of this.used.slice()) { if (this.used.length <= 3) break; if (!keep.has(old)) { delete this.buf[old]; delete this.loop[old]; this.used = this.used.filter(x => x !== old); } }
    },
    // MP3 decoders differ in how much encoder delay they strip, so find where the music really starts by
    // matching a short fingerprint of the master recording, then loop exactly one master-length of audio
    align(T, b) {
      const sr = b.sampleRate, a = b.getChannelData(0), c = b.numberOfChannels > 1 ? b.getChannelData(1) : a, fp = T.fp, k0 = 4096 / T.sr;
      let best = 0, bestS = -1e9;
      const maxO = Math.min(Math.round(sr * 0.12), a.length - Math.ceil((k0 + fp.length / T.sr) * sr) - 2);
      for (let o = 0; o < maxO; o++) {
        let s = 0;
        for (let k = 0; k < fp.length; k += 2) { const x = (k0 + k / T.sr) * sr + o, i = x | 0, f = x - i; s += fp[k] * ((a[i] + c[i]) * (1 - f) + (a[i + 1] + c[i + 1]) * f); }
        if (s > bestS) { bestS = s; best = o; }
      }
      const st = best / sr; return { start: st, end: Math.min(b.duration, st + T.n / T.sr) };
    },
    play(k, dest) {
      const b = this.buf[k]; if (!b) return null; this.touch(k);
      const s = ctx.createBufferSource(), L = this.loop[k]; s.buffer = b;
      if (!OST[k].once) { s.loop = true; s.loopStart = L.start; s.loopEnd = L.end; }
      const g = ctx.createGain(); g.gain.value = 1.5; s.connect(g); g.connect(dest); s.start(now() + 0.02, L.start); return s;
    },
  };
  // victory fanfare: ducks the current music, plays once, then the music swells back
  function victory() {
    if (!ready() || !MUSIC.gain) return;
    TRACKS.load('victory');
    const go = () => {
      if (!TRACKS.ready('victory')) return;
      const t = now(), dur = OST.victory.n / OST.victory.sr;
      MUSIC.gain.gain.cancelScheduledValues(t); MUSIC.gain.gain.setTargetAtTime(0.08, t, 0.15); MUSIC.gain.gain.setTargetAtTime(1, t + dur - 0.5, 0.8); MUSIC.holdUntil = t + dur;
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = TRACKS.buf.victory; g.gain.value = 1.5;
      s.connect(g); g.connect(bus.music); s.start(t + 0.05, TRACKS.loop.victory.start); track(g, dur + 1);
    };
    if (TRACKS.ready('victory')) go(); else setTimeout(go, 400);
  }
  const MUSIC = {
    mode: null, want: 'menu', gain: null, step: 0, nextT: 0, bar: 0, timer: null, seed: 1, motif: null, combatHold: 0,
    start() {
      this.gain = ctx.createGain(); this.gain.gain.value = 0; this.gain.connect(bus.music);
      const vs = ctx.createGain(); vs.gain.value = 0.35; this.gain.connect(vs); vs.connect(bus.verb);
      this.nextT = now() + 0.2; this.timer = setInterval(() => this.tick(), 90);
    },
    rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; },
    tick() {
      if (!ready() || !this.gain) return;
      // a supplied soundtrack cue replaces the generative score for this mode once it is decoded
      const ok = OST_FOR[this.mode];
      if (ok && !this.src && this.want === this.mode && TRACKS.ready(ok)) this.mode = null; // cross-fade into the recording
      if (this.want !== this.mode && !(now() < (this.holdUntil || 0))) {
        const fast = this.want === 'combat' || this.want === 'boss';
        if (!this._fading) { this._fading = true; this.gain.gain.cancelScheduledValues(now()); this.gain.gain.setTargetAtTime(0, now(), fast ? 0.15 : 0.6); this._swapAt = now() + (fast ? 0.5 : 1.8); }
        if (OST_FOR[this.want]) TRACKS.load(OST_FOR[this.want]);
        if (now() >= this._swapAt) { if (this.src) { try { this.src.stop(); } catch (e) { } this.src = null; } this.mode = this.want;
          const key = OST_FOR[this.mode]; if (key && TRACKS.ready(key)) this.src = TRACKS.play(key, this.gain); this._fading = false; this.step = 0; this.bar = 0; this.seed = (Math.random() * 1e9 | 0) + 1; this.motif = null; this.nextT = now() + 0.05; this.gain.gain.setTargetAtTime(1, now(), 0.8); }
        else return;
      }
      if (this.src) return;
      const M = MODES[this.mode]; if (!M) return;
      const sixteenth = 60 / M.bpm / 4;
      while (this.nextT < now() + 0.35) { this.play(M, this.step, this.nextT, sixteenth); this.nextT += sixteenth; this.step++; if (this.step % 16 === 0) this.bar++; }
    },
    chordAt(M, bar) { const deg = M.prog[bar % M.prog.length]; return [0, 2, 4].map(k => { const i = deg + k; return M.root + M.scale[i % M.scale.length] + 12 * Math.floor(i / M.scale.length); }); },
    play(M, step, t, s16) {
      const o = this.gain, st = step % 16, bar = Math.floor(step / 16), ch = this.chordAt(M, bar);
      // pad: soft detuned saw chord through a lowpass, each bar
      if (st === 0 && M.pad) {
        const dur = s16 * 16; const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = this.mode === 'boss' ? 1400 : 900; fl.Q.value = 0.5; fl.connect(o); track(fl, dur + 1);
        for (const n of ch) for (const dt of [-8, 8]) { const os = ctx.createOscillator(), g = ctx.createGain(); os.type = 'sawtooth'; os.frequency.value = mtof(n); os.detune.value = dt; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.02 * M.pad, t + dur * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.05); os.connect(g); g.connect(fl); os.start(t); os.stop(t + dur * 1.1); track(g, dur + 1); }
      }
      // bass
      if (M.bass) {
        const pat = M.ost ? [0, 3, 6, 8, 10, 12, 14] : M.folk ? [0, 6, 8, 14] : [0, 10];
        if (pat.includes(st)) tone(o, { type: M.ost ? 'sawtooth' : 'triangle', f: mtof(ch[0] - 24 + (M.folk && st >= 8 ? 7 : 0)), t, a: 0.01, d: M.ost ? s16 * 1.6 : s16 * 6, v: 0.18 * M.bass });
      }
      // harp arpeggio
      if (M.harp && (st % (M.ost ? 2 : 2) === 0)) {
        const seq = [0, 1, 2, 1, 0, 1, 2, 3]; const i = seq[(st / 2) % 8]; const n = ch[i % 3] + (i >= 3 ? 12 : 0) + 12;
        if (this.rnd() < (M.ost ? 0.9 : 0.75)) { tone(o, { type: 'triangle', f: mtof(n), t, a: 0.004, d: s16 * 5, v: 0.07 * M.harp }); tone(o, { type: 'sine', f: mtof(n + 12), t, a: 0.004, d: s16 * 3, v: 0.02 * M.harp }); }
      }
      // lead melody: a 2-bar motif, repeated with variation
      if (M.lead) {
        if (!this.motif || (bar % 4 === 0 && st === 0 && this.rnd() < 0.5)) {
          this.motif = []; let deg = 7 + (this.rnd() * 4 | 0);
          for (let k = 0; k < 32; k++) { const on = k % 4 === 0 ? this.rnd() < 0.75 : k % 2 === 0 ? this.rnd() < 0.3 : this.rnd() < 0.08; if (on) { deg += [-2, -1, -1, 0, 1, 1, 2, 3][this.rnd() * 8 | 0]; deg = Math.max(4, Math.min(14, deg)); this.motif.push([k, deg, k % 4 === 0 ? 3 + (this.rnd() * 4 | 0) : 2]); } }
        }
        const k = (bar % 2) * 16 + st, rest = bar % 8 >= 6 && this.mode !== 'combat';
        if (!rest) for (const [kk, deg, len] of this.motif) if (kk === k) {
          const nn = M.root + 12 + M.scale[deg % M.scale.length] + 12 * Math.floor(deg / M.scale.length);
          const os = ctx.createOscillator(), g = ctx.createGain(), vib = ctx.createOscillator(), vg = ctx.createGain();
          os.type = M.folk ? 'triangle' : 'sine'; os.frequency.value = mtof(nn); vib.frequency.value = 5.2; vg.gain.value = 4; vib.connect(vg); vg.connect(os.frequency);
          const d = s16 * len; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06 * M.lead, t + 0.04); g.gain.setTargetAtTime(0.0001, t + d * 0.7, d * 0.3);
          os.connect(g); g.connect(o); os.start(t); vib.start(t); os.stop(t + d + 0.4); vib.stop(t + d + 0.4); track(g, d + 1);
        }
      }
      // drums
      if (M.drums) {
        const v = M.drums;
        if (M.taiko ? st % 4 === 0 || st === 14 : M.ost ? st % 4 === 0 : st === 0 || st === 8) tone(o, { f: M.taiko ? 90 : 120, f2: 40, t, d: M.taiko ? 0.35 : 0.18, v: 0.4 * v });
        if (M.taiko && (st === 6 || st === 7)) tone(o, { f: 70, f2: 35, t, d: 0.4, v: 0.3 * v });
        if (M.ost && (st === 4 || st === 12)) noise(o, { t, d: 0.12, v: 0.22 * v, ft: 'bandpass', f: 1800, q: 0.8 });
        if (M.folk && (st === 4 || st === 12)) noise(o, { t, d: 0.06, v: 0.12 * v, ft: 'bandpass', f: 2500, q: 1 }); // tambourine-ish
        if ((M.ost || M.folk) && st % 2 === 0) noise(o, { t, d: 0.03, v: (st % 4 ? 0.04 : 0.07) * v, ft: 'highpass', f: 7000 });
        if (M.hand && (st === 0 || st === 3 || st === 6 || st === 10 || st === 12)) tone(o, { f: st === 0 ? 180 : 260, f2: 120, t, d: 0.12, v: 0.15 * v });
      }
    },
    update(dt) {
      if (!ctx) return;
      let want = 'menu';
      if (G.started && P) {
        if (G.scene === 'house') want = 'home';
        else if (G.scene === 'realm') want = 'realm';
        else if (G.scene === 'world') {
          let threat = 0, boss = false;
          for (const e of G.ents) if (!e.dead && e.team === 'enemy' && e.target && (e.target === P || e.target.pet) && Math.hypot(e.x - P.x, e.z - P.z) < 26) { threat++; if (e.boss) boss = true; }
          if (boss) this.combatHold = 6; else if (threat) this.combatHold = Math.max(this.combatHold, 4);
          this.combatHold -= dt;
          const city = typeof insideCity === 'function' && insideCity(P.x, P.z);
          if (boss || (this.combatHold > 0 && this.mode === 'boss' && G.ents.some(e => e.boss && !e.dead))) want = 'boss';
          else if (this.combatHold > 0) want = 'combat';
          else if (G.dun) want = 'dungeon';
          else if (city) want = 'town';
          else if (isNight(G.time)) want = 'night';
          else if (G.biome === 'snow') want = 'snow';
          else if (G.biome === 'desert') want = 'desert';
          else want = 'day';
        }
      }
      if (want !== this.want) { this.want = want; }
    },
  };

  // ---------------- per-frame update: footsteps, monster voices ----------------
  let stepAcc = 0, lastPX = null, lastPZ = null;
  function update(dt) {
    if (!ctx) return;
    MUSIC.update(dt); AMB.update(dt);
    if (!ready() || !G.started || !P) return;
    // footsteps
    if (lastPX !== null && !G.paused) {
      const d = Math.hypot(P.x - lastPX, P.z - lastPZ);
      if (d < 3 && P.onGround !== false) { stepAcc += d; const stride = P.sprinting ? 2.1 : 1.55; if (stepAcc > stride) { stepAcc = 0; sfx('step_' + surface(), P.sprinting ? 0.85 : 0.6, null, { gap: 120 }); } }
    }
    lastPX = P.x; lastPZ = P.z;
    // monster voices: aggro and attacks
    if (G.scene === 'world' && !G.paused) for (const e of G.ents) {
      if (e.dead || e.kind !== 'mon') continue;
      const a = e._au || (e._au = { t: !!e.target, atk: 0, idle: rr(4, 14) });
      if (e.target && !a.t && e.team === 'enemy') voice(e, 'aggro');
      a.t = !!e.target;
      if (e.attackT > 0.9 && a.atk <= 0) { voice(e, 'attack'); a.atk = 0.3; }
      a.atk -= dt; a.idle -= dt;
      if (a.idle <= 0) { a.idle = rr(6, 18); if (!e.target) voice(e, 'idle'); }
    }
  }
  function surface() {
    if (G.scene === 'house') return 'wood';
    if (G.scene === 'realm') return 'grass';
    if (P.y < WATER_Y + 0.15 && terrainHeight(P.x, P.z) < WATER_Y) return 'water';
    if (typeof cityStreetNear === 'function' && insideCity(P.x, P.z)) return 'stone';
    return { snow: 'snow', desert: 'sand', mountain: 'stone', dungeon: 'stone' }[G.biome] || 'grass';
  }
  const VOICE = {
    wolf: { aggro: 'growl', attack: 'growl', idle: 'howl' }, slime: { aggro: 'squish', attack: 'squish', idle: 'squish' }, golem: { aggro: 'thud', attack: 'thud', idle: 'thud' },
    bear: { aggro: 'roar', attack: 'growl', idle: 'growl' }, boar: { aggro: 'grunt', attack: 'grunt', idle: 'grunt' }, wisp: { aggro: 'zap', attack: 'zap', idle: 'zap' },
    spider: { aggro: 'hiss', attack: 'click', idle: 'click' }, scorpion: { aggro: 'click', attack: 'click', idle: 'click' }, serpent: { aggro: 'hiss', attack: 'hiss', idle: 'hiss' },
    hawk: { aggro: 'screech', attack: 'screech', idle: 'screech' }, yeti: { aggro: 'roar', attack: 'thud', idle: 'growl' }, drake: { aggro: 'roar', attack: 'growl', idle: 'growl' },
    bandit: { aggro: 'grunt', attack: 'swing' }, bandit_archer: { aggro: 'grunt', attack: 'bow' }, bandit_chief: { aggro: 'grunt', attack: 'swingHeavy' },
    deer: {}, rabbit: {},
  };
  function voice(e, kind) {
    if (e.boss && kind === 'aggro') return sfx('roar', 1.2, e, { range: 70 });
    const v = VOICE[e.type] || VOICE[MONSTERS[e.type]?.base] || {}; const name = v[kind]; if (!name) return;
    sfx(name, kind === 'idle' ? 0.35 : e.elite ? 0.9 : 0.6, e, { gap: 60 });
  }

  return { init, sfx, cast, ui, update, applyVolumes, victory, TRACKS, get ctx() { return ctx; }, MUSIC, AMB, FX };
})();
