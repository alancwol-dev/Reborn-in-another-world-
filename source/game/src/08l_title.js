// =====================================================================
// Title screen and menu polish: logo, landscape flight, richer menu sounds
// =====================================================================
// slow flights over different parts of the world, one after another
var TITLE = { x: 0, z: 0, left: 99, i: -1, t: 1e9, len: 26, cut: 0, shots: null };
function titleShots() {
  // city views are framed from outside the walls; the rest look across open country
  const C = id => CITIES.find(c => c.id === id), R0 = c => c.R || CITY_R, out = [], e = C('elderwood'), s = C('sunreach'), f = C('frosthollow'), m = C('stonepeak');
  const city = (c, a, biome, time) => out.push({ x: c.x, z: c.z, r: R0(c) + 22, a, da: 0.022, h: 17, ty: 5, biome, time });
  if (e) city(e, 2.5, 'forest', 7.2); out.push({ x: 0, z: 0, r: 34, a: 0.4, da: 0.03, h: 9, ty: 4, biome: 'forest', time: 17.6 });
  if ((typeof TOUCH !== 'undefined' && TOUCH.on) || GFX.preset === 'low') return out; // phones stay near the start, to save memory
  if (f) city(f, 0.9, 'snow', 8); if (s) city(s, -1.2, 'desert', 17.4); if (m) city(m, 1.9, 'mountain', 9.5); return out;
}
function titleCamera(dt) {
  const T = TITLE; if (!T.shots) T.shots = titleShots(); if (T.left <= 6 || T.t > T.len || T.t > 0.05) T.t += dt; else if ((T.wait += dt) > 4) T.left = 0; // stay dark until the place has loaded
  if (T.t > T.len) { T.i = (T.i + 1) % T.shots.length; T.t = 0; T.wait = 0; T.left = 99; const s = T.shots[T.i]; T.x = s.x; T.z = s.z; const g = terrainHeight(s.x, s.z); T.y = Math.max(0, g); if (typeof cityStreamTick === 'function') cityStreamTick(true); }
  const s = T.shots[T.i], a = s.a + s.da * T.t, x = s.x + Math.sin(a) * s.r, z = s.z + Math.cos(a) * s.r, y = Math.max(terrainHeight(x, z) + 5, T.y + s.h - T.t * 0.12);
  const el = document.getElementById('tfade'); if (el) el.style.opacity = Math.max(0, 1 - T.t / 1.6, (T.t - (T.len - 1.2)) / 1.2).toFixed(2);
  return { eye: [x, y, z], target: [s.x - Math.sin(a) * 6, T.y + s.ty, s.z - Math.cos(a) * 6], time: s.time, biome: s.biome };
}
{ const _op = UI.open; UI.open = function (title, body, opts) { const r = _op.apply(this, arguments); this.modal.classList.toggle('ttlon', this.panel === 'title'); return r; }; }
UI.title = function () {
  G.paused = false; const last = latestSave(), n = saveIndex().length, first = !this._titleSeen; this._titleSeen = true;
  const d = h('div', 'ttl' + (first ? ' intro' : ''));
  d.appendChild(h('div', 'tshade')); const fade = h('div'); fade.id = 'tfade'; d.appendChild(fade);
  const logo = h('div', 'tlogo'); logo.innerHTML = `<div class="thalo"></div><img class="tlogoimg" alt="Reborn in Another World" src="${ART.logo}">`; d.appendChild(logo);
  const m = h('div', 'tmenu'), add = (label, fn, cls = '') => m.appendChild(this.btn(label, fn, 'tbtn ' + cls));
  if (last) add(`<b>Continue</b><small>${esc(last.char)} · Lv ${last.lv} ${CLASSES[last.cls]?.name || ''} · ${fmtDate(last.date)}</small>`, () => { AUDIO.ui('start'); this.loadAndStart(last.id); }, 'lead');
  add('<b>New Game</b>', () => { AUDIO.ui('start', 0.7); this.creation(); }, last ? '' : 'lead');
  if (n) add(`<b>Load Game</b>`, () => this.loadMenu(() => this.title()));
  add('<b>Multiplayer</b>', () => this.mpMenu(() => this.title(), true)); add('<b>Settings</b>', () => this.settings(() => this.title()));
  const row = h('div', 'trow'); for (const [t, f] of [['Controls', () => this.controls(() => this.title())], ['How to play', () => this.howToPlay(() => this.title())], ['Credits', () => this.credits(() => this.title())]]) row.appendChild(this.btn(t, f, 'tbtn tsm')); if (typeof PC !== 'undefined' && PC) row.appendChild(this.btn('Quit', () => __host.exit(), 'tbtn tsm')); m.appendChild(row); d.appendChild(m);
  d.appendChild(h('div', 'tfoot', `<span>v${GAME_VERSION}</span><span>${pad.connected || this.padMode ? `${glyph('interact')} Select` : 'Keyboard, mouse, touch or controller'}</span>`));
  this.open('', d, { id: 'title', silent: true }); const p = $('#modal .panel'); $('#modal .close').style.display = 'none'; p.classList.add('titlepanel', 'full'); this._backFn = null;
};

// ---------------- menu sounds ----------------
{
  // moving between buttons with a controller or keys
  const _nm = UI.navMove; UI.navMove = function (dx, dy) { const a = this.modal.querySelector('.focus'); _nm.call(this, dx, dy); const b = this.modal.querySelector('.focus'); if (a !== b) AUDIO.ui('move'); };
  // moving over them with a mouse
  let over = null; addEventListener('mouseover', e => { const b = e.target && e.target.closest ? e.target.closest('.btn,.tab,.slot,.close,.tn') : null; if (b === over) return; over = b; if (b && !b.disabled && !(typeof TOUCH !== 'undefined' && TOUCH.on)) AUDIO.ui('hover'); }, { passive: true });
  // tabs, and item squares, which are not ordinary buttons
  document.addEventListener('click', e => { const t = e.target && e.target.closest ? e.target : null; if (!t) return; if (t.closest('.tab')) AUDIO.ui('tab'); else if (t.closest('.slot,.eqslot,.tn') && !t.closest('.btn')) AUDIO.ui('pick'); }, true);
  document.addEventListener('input', e => { if (e.target && e.target.type === 'range') AUDIO.ui('tick'); }, true);
  const _bk = UI.back; UI.back = function () { AUDIO.ui('back'); return _bk.apply(this, arguments); };
}
if (UI.panel === 'title') UI.title(); // the game opened the plain title while loading
