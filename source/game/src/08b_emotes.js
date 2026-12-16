// ============================================================================
//  EMOTES — press Y (or Pause → Emotes) to open the emote wheel. Other
//  players see your emote in multiplayer: the animation, a bubble above your
//  head and any effects. Each class also has its own signature emote.
// ============================================================================
ACTIONS.push(['emote', 'Emote wheel']);
Object.assign(DEFAULT_KB, { emote: 'y' }); Object.assign(DEFAULT_PAD, { emote: -1 });
const sinT = (t, f) => Math.sin(t * f);
const EMOTES = {
  wave: { name: 'Wave', icon: '👋', dur: 2.2, pose: (p, t) => { p.armR.rot = [-2.7, 0, 0.35 + sinT(t, 10) * 0.35]; p.foreR.rot = [-0.35, 0, 0]; } },
  cheer: { name: 'Cheer', icon: '🎉', dur: 2.4, pose: (p, t) => { p.armL.rot = [-2.9, 0, -0.3]; p.armR.rot = [-2.9, 0, 0.3]; p.foreL.rot = p.foreR.rot = [-0.2, 0, 0]; p.body.pos[1] += Math.abs(sinT(t, 8)) * 0.14; }, fx: e => confetti(e) },
  dance: { name: 'Dance', icon: '💃', dur: 4, pose: (p, t) => { p.body.rot[1] = sinT(t, 5) * 0.5; p.body.pos[1] += Math.abs(sinT(t, 10)) * 0.1; p.armL.rot = [-1.6 - sinT(t, 5) * 1.1, 0, -0.5]; p.armR.rot = [-1.6 + sinT(t, 5) * 1.1, 0, 0.5]; p.legL.rot[0] = Math.max(0, sinT(t, 10)) * 0.6; p.legR.rot[0] = Math.max(0, -sinT(t, 10)) * 0.6; p.head.rot[2] = sinT(t, 5) * 0.2; } },
  bow: { name: 'Bow', icon: '🙇', dur: 2, pose: (p, t, k) => { const b = Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.95; p.chest.rot[0] = b; p.head.rot[0] = b * 0.4; p.armR.rot = [-0.3, 0, 0.2]; p.foreR.rot = [-1.3, 0, 0]; } },
  laugh: { name: 'Laugh', icon: '😂', dur: 2.2, pose: (p, t) => { p.chest.rot[0] = -0.25 + sinT(t, 18) * 0.06; p.head.rot[0] = -0.35; p.armL.rot = [-0.6, 0, -0.3]; p.armR.rot = [-0.6, 0, 0.3]; p.foreL.rot = p.foreR.rot = [-1.4, 0, 0]; } },
  point: { name: 'Point', icon: '👉', dur: 2, pose: p => { p.armR.rot = [-1.55, 0, 0.05]; p.foreR.rot = [0, 0, 0]; } },
  thumbs: { name: 'Thumbs up', icon: '👍', dur: 1.8, pose: p => { p.armR.rot = [-1.3, 0, 0.2]; p.foreR.rot = [-1.4, 0, 0]; } },
  heart: { name: 'Love', icon: '❤️', dur: 2.2, pose: p => { p.armL.rot = [-2.6, 0, 0.5]; p.armR.rot = [-2.6, 0, -0.5]; p.foreL.rot = p.foreR.rot = [-1.2, 0, 0]; }, fx: e => { for (let i = 0; i < 6; i++) G.pending.push({ t: i * 0.25, fn: () => emit(e.x, (e.y || 0) + 2.4, e.z, 2, [1, 0.35, 0.55], { speed: 0.6, up: 1.5, grav: -0.5, life: 1.2, size: 0.25, boost: 1.6 }) }); } },
  flex: { name: 'Flex', icon: '💪', dur: 2.2, pose: (p, t) => { p.armL.rot = [0, 0, -1.4]; p.armR.rot = [0, 0, 1.4]; p.foreL.rot = p.foreR.rot = [-1.9 - sinT(t, 6) * 0.15, 0, 0]; p.chest.rot[0] = -0.12; } },
  sad: { name: 'Sad', icon: '😢', dur: 2.4, pose: p => { p.head.rot[0] = 0.55; p.chest.rot[0] = 0.3; p.armL.rot = [0.1, 0, -0.05]; p.armR.rot = [0.1, 0, 0.05]; } },
  angry: { name: 'Angry', icon: '💢', dur: 1.8, pose: (p, t) => { p.armL.rot = [-0.3, 0, -0.4]; p.armR.rot = [-0.3, 0, 0.4]; p.foreL.rot = p.foreR.rot = [-1.6, 0, 0]; p.body.pos[0] += sinT(t, 30) * 0.02; } },
  sit: { name: 'Sit', icon: '🪑', dur: 9999, pose: p => { p.legL.rot[0] = p.legR.rot[0] = -1.45; p.shinL.rot[0] = p.shinR.rot[0] = 1.5; p.body.pos[1] -= 0.48; p.armL.rot = [-0.5, 0, -0.1]; p.armR.rot = [-0.5, 0, 0.1]; p.foreL.rot = p.foreR.rot = [-0.6, 0, 0]; } },
  // class signatures
  salute: { name: 'Blade Salute', icon: '⚔️', cls: 'fighter', dur: 2.4, pose: p => { p.armR.rot = [-2.95, 0, 0.12]; p.foreR.rot = [0, 0, 0]; p.chest.rot[0] = -0.1; }, fx: e => G.pending.push({ t: 0.5, fn: () => { emit(e.x, (e.y || 0) + 3.2, e.z, 30, [1, 0.9, 0.5], { speed: 3, up: 2, life: 0.6, size: 0.14, boost: 2 }); if (typeof flash === 'function') flash(e.x, (e.y || 0) + 3, e.z, [1, 0.9, 0.6], 6, 1.6, 0.25); } }) },
  trickshot: { name: 'Trick Shot', icon: '🎆', cls: 'archer', dur: 2.6, pose: p => { p.armL.rot = [-2.4, 0, -0.2]; p.armR.rot = [-2.2, 0, 0.3]; p.foreR.rot = [-1.2, 0, 0]; p.chest.rot[0] = -0.25; }, fx: e => { const y = (e.y || 0) + 1.8; for (let s = 0; s < 10; s++) G.pending.push({ t: 0.35 + s * 0.06, fn: () => emit(e.x, y + s * 1.4, e.z, 2, [1, 0.95, 0.7], { speed: 0.2, up: 0, grav: 0, life: 0.3, size: 0.12, boost: 2 }) }); G.pending.push({ t: 1, fn: () => { for (const c of [[1, 0.3, 0.3], [0.3, 1, 0.4], [0.4, 0.6, 1], [1, 0.9, 0.3]]) emit(e.x, y + 15, e.z, 25, c, { speed: 9, up: 1, grav: 3, life: 1.2, size: 0.18, boost: 2.4 }); AUDIO.sfx('poof', 0.5); } }); } },
  arcana: { name: 'Arcane Fireworks', icon: '✨', cls: 'mage', dur: 2.6, pose: (p, t) => { p.armL.rot = [-2.4, 0, -0.6]; p.armR.rot = [-2.4, 0, 0.6]; p.foreL.rot = p.foreR.rot = [-0.3, 0, 0]; p.body.pos[1] += 0.05 + sinT(t, 3) * 0.05; }, fx: e => { for (let i = 0; i < 8; i++) G.pending.push({ t: i * 0.22, fn: () => { const c = [[0.7, 0.4, 1], [0.3, 0.9, 1], [1, 0.6, 0.2], [1, 1, 0.6]][i % 4]; emit(e.x + (Math.random() - 0.5) * 3, (e.y || 0) + 3 + Math.random() * 2, e.z + (Math.random() - 0.5) * 3, 16, c, { speed: 4, up: 1, grav: 1, life: 0.8, size: 0.14, boost: 2.4 }); } }); } },
  howl: { name: 'Howl', icon: '🐺', cls: 'beastmaster', dur: 2.4, pose: p => { p.head.rot[0] = -0.75; p.chest.rot[0] = -0.3; p.armL.rot = [0.2, 0, -0.5]; p.armR.rot = [0.2, 0, 0.5]; }, fx: e => { AUDIO.sfx('roar', 0.5); for (let k = 0; k < 3; k++) G.fx.push({ x: e.x, z: e.z, r: 2 + k * 1.6, t: 0.5 + k * 0.2, max: 0.5 + k * 0.2, col: [0.9, 0.7, 0.4], ring: true }); } },
  spirits: { name: 'Spirit Dance', icon: '👻', cls: 'summoner', dur: 3, pose: (p, t) => { p.armL.rot = [-1.3, 0, -1.0]; p.armR.rot = [-1.3, 0, 1.0]; p.foreL.rot = p.foreR.rot = [-0.3, 0, 0]; p.body.rot[1] = t * 2; }, fx: e => { for (let i = 0; i < 24; i++) G.pending.push({ t: i * 0.1, fn: () => { const a = i * 0.7; emit(e.x + Math.cos(a) * 1.6, (e.y || 0) + 1 + (i % 6) * 0.3, e.z + Math.sin(a) * 1.6, 2, [0.6, 0.85, 1], { speed: 0.2, up: 0.6, grav: -0.3, life: 1, size: 0.22, boost: 1.8 }); } }); } },
};
function confetti(e) { for (const c of [[1, 0.3, 0.3], [0.3, 0.9, 0.4], [0.3, 0.6, 1], [1, 0.85, 0.2], [0.9, 0.4, 1]]) emit(e.x, (e.y || 0) + 2.4, e.z, 10, c, { speed: 3, up: 4, grav: 6, life: 1.4, size: 0.1, flutter: 2 }); }
// start an emote on an actor (you or a remote player's proxy)
function startEmote(ent, id) {
  const E = EMOTES[id]; if (!E || !ent || !ent.model) return;
  ent.model._emote = { id, t0: R.time };
  UI.float(ent.x, (ent.y || 0) + 3, ent.z, E.icon, '#ffffff');
  if (E.fx) try { E.fx(ent); } catch (err) { }
}
function doEmote(id) {
  if (!P || G.scene !== 'world' || G.dead) return;
  const E = EMOTES[id]; if (!E || (E.cls && E.cls !== P.cls)) return;
  if (G.mounted) dismount();
  startEmote(P, id); NET.reportFx('em', id, P.rot, 0, 0, 0);
  AUDIO.ui('open');
}
UI.emoteWheel = function () {
  const d = h('div', 'emotegrid');
  const mine = Object.keys(EMOTES).filter(k => !EMOTES[k].cls || EMOTES[k].cls === P.cls);
  for (const k of mine) { const E = EMOTES[k]; d.appendChild(this.btn(`<span>${E.icon}</span><small>${E.name}${E.cls ? ' ★' : ''}</small>`, () => { this.closeAll(); doEmote(k); }, 'emotebtn' + (E.cls ? ' cls' : ''))); }
  d.appendChild(h('p', 'dim', `★ = your class's signature emote. Other players see your emotes in multiplayer. Moving cancels an emote. Key: ${keyLabel(kbBind('emote'))}.`));
  this.open('😀 Emotes', d, { id: 'emotes', pause: false });
};
{
  // pose the body after the normal animation
  const _ah = animHumanoid;
  animHumanoid = function (m, walk, phase, attackT) {
    const r = _ah.apply(this, arguments);
    const em = m && m._emote; if (!em || !m.parts || !m.parts.armR) return r;
    const E = EMOTES[em.id], t = R.time - em.t0;
    if (!E || t > E.dur || (walk > 0.25 && em.id !== 'dance') || attackT > 0.3) { m._emote = null; return r; }
    try { E.pose(m.parts, t, t / E.dur); } catch (err) { }
    return r;
  };
  // emotes from other players
  const _rf = replayFx;
  replayFx = function (q, ev) { if (ev[1] === 'em') { if (EMOTES[String(ev[2])]) { q.rot = num(ev[3]); startEmote(q, String(ev[2])); } return; } return _rf.apply(this, arguments); };
  // the key, and a pause-menu entry
  const _pm = UI.pauseMenu;
  UI.pauseMenu = function () {
    const _open = this.open;
    this.open = function (title, d, opts) { this.open = _open; const set = [...d.querySelectorAll('button')].find(b => /Settings/.test(b.textContent)); d.insertBefore(UI.btn(`😀 Emotes<small>Wave, dance, cheer and your class's signature emote (${keyLabel(kbBind('emote'))})</small>`, () => UI.emoteWheel(), 'menuitem'), set || null); return _open.call(this, title, d, opts); };
    try { return _pm.apply(this, arguments); } finally { this.open = _open; }
  };
}
{
  const _hgi = handleGameInput;
  handleGameInput = function (dt) {
    const r = _hgi.apply(this, arguments);
    if (UI.chatOpen || UI.isOpen() || !P) return r;
    if (aHit('emote')) UI.emoteWheel();
    if (typeof VOICE !== 'undefined' && VOICE.on && VOICE.mode === 'open' && aHit('voice')) { VOICE.muted = !VOICE.muted; VOICE.applyMic(); UI.toast(VOICE.muted ? '🔇 Mic muted' : '🎙 Mic live', '#7fd4ff'); }
    return r;
  };
}
