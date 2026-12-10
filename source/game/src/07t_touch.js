// ============================================================================
//  TOUCH CONTROLS — phones and tablets.
//  Left thumb: floating joystick (push far to sprint). Right thumb: attack,
//  four skill buttons, interact, potions, ultimates. Drag anywhere else on
//  the right side to turn the camera; pinch to zoom. Buttons press the same
//  actions as the keyboard bindings, so everything else just works.
// ============================================================================
const TOUCH = {
  on: false, last: 0, mx: 0, mz: 0, stick: null, cam: null, pinch: null, el: null, btns: {}, sprintAuto: false,
  recent() { return this.on && performance.now() - this.last < 5000; },
  isTouchDevice() { return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches; },
  build() {
    if (this.el) return;
    const ui = document.getElementById('ui'), el = document.createElement('div'); el.id = 'touch'; this.el = el;
    el.innerHTML = `
      <div class="tzone tleft"></div><div class="tzone tright"></div>
      <div class="tstick"><div class="tknob"></div></div>
      <div class="ttop">
        <button class="tb tsm" data-a="pause" aria-label="Menu">☰</button>
        <button class="tb tsm" data-a="bag" aria-label="Bag">🎒</button>
        <button class="tb tsm" data-a="map" aria-label="Map">🗺️</button>
        <button class="tb tsm" data-a="quests" aria-label="Quests">📜</button>
        <button class="tb tsm" data-tog="cam" aria-label="Camera">🎥</button>
      </div>
      <div class="tpad">
        <button class="tb tatk" data-a="attack" aria-label="Attack">⚔️</button>
        <button class="tb tsk s1" data-a="skill1"><span class="ic"></span><i class="cd"></i></button>
        <button class="tb tsk s2" data-a="skill2"><span class="ic"></span><i class="cd"></i></button>
        <button class="tb tsk s3" data-a="skill3"><span class="ic"></span><i class="cd"></i></button>
        <button class="tb tsk s4" data-a="skill4"><span class="ic"></span><i class="cd"></i></button>
        <button class="tb tint" data-a="interact" aria-label="Interact">✋</button>
        <button class="tb tmini tph" data-a="potionHP">🧪<b></b></button>
        <button class="tb tmini tpm" data-a="potionMP">🫙<b></b></button>
        <button class="tb tmini tct" data-a="contract" aria-label="Contract">🤝</button>
        <button class="tb tmini tlk" data-a="lockOn" aria-label="Lock on">🎯</button>
        <button class="tb tult u1" data-a="ult1"><span class="ic"></span><i class="cd"></i></button>
        <button class="tb tult u2" data-a="ult2"><span class="ic"></span><i class="cd"></i></button>
      </div>`;
    ui.appendChild(el);
    el.querySelectorAll('.tb').forEach(b => { this.btns[b.dataset.a || b.dataset.tog] = b; this.wireBtn(b); });
    const L = el.querySelector('.tleft'), Rz = el.querySelector('.tright');
    L.addEventListener('touchstart', e => this.stickStart(e), { passive: false });
    Rz.addEventListener('touchstart', e => this.camStart(e), { passive: false });
    addEventListener('touchmove', e => this.move(e), { passive: false });
    addEventListener('touchend', e => this.end(e), { passive: false });
    addEventListener('touchcancel', e => this.end(e), { passive: false });
  },
  key(a) { return kbBind(a); },
  press(a) { const k = this.key(a); if (!k) return; if (!keys[k]) keysHit[k] = true; keys[k] = true; },
  release(a) { const k = this.key(a); if (k) keys[k] = false; },
  wireBtn(b) {
    const a = b.dataset.a;
    b.addEventListener('touchstart', e => {
      e.preventDefault(); e.stopPropagation(); this.last = performance.now(); AUDIO.init();
      b.classList.add('down'); b._tid = e.changedTouches[0].identifier;
      if (b.dataset.tog === 'cam') { setCamMode(isTPS() ? 'top' : 'tps'); return; }
      this.press(a);
    }, { passive: false });
    const up = e => { for (const t of e.changedTouches) if (t.identifier === b._tid) { b.classList.remove('down'); b._tid = null; if (a) this.release(a); } };
    b.addEventListener('touchend', up); b.addEventListener('touchcancel', up);
  },
  // ---- joystick ----
  stickStart(e) {
    e.preventDefault(); this.last = performance.now(); AUDIO.init();
    if (this.stick) return; const t = e.changedTouches[0];
    this.stick = { id: t.identifier, x0: t.clientX, y0: t.clientY };
    const s = this.el.querySelector('.tstick'); s.style.left = t.clientX + 'px'; s.style.top = t.clientY + 'px'; s.classList.add('on');
  },
  camStart(e) {
    e.preventDefault(); this.last = performance.now(); AUDIO.init();
    for (const t of e.changedTouches) {
      if (!this.cam) this.cam = { id: t.identifier, x: t.clientX, y: t.clientY, t0: performance.now(), x0: t.clientX, y0: t.clientY };
      else if (!this.pinch) { this.pinch = { id: t.identifier, x: t.clientX, y: t.clientY, d0: Math.hypot(t.clientX - this.cam.x, t.clientY - this.cam.y), z0: G.camZoom }; }
    }
  },
  move(e) {
    if (!this.on) return;
    for (const t of e.changedTouches) {
      if (this.stick && t.identifier === this.stick.id) {
        e.preventDefault();
        const R0 = Math.min(70, innerWidth * 0.12), dx = t.clientX - this.stick.x0, dy = t.clientY - this.stick.y0, d = Math.hypot(dx, dy), k = Math.min(1, d / R0);
        const nx = d ? dx / d : 0, ny = d ? dy / d : 0;
        this.mx = nx * k; this.mz = -ny * k;
        this.el.querySelector('.tknob').style.transform = `translate(${nx * k * R0}px,${ny * k * R0}px)`;
        // pushing past the ring sprints
        this.sprintAuto = d > R0 * 1.35; this.el.querySelector('.tstick').classList.toggle('sprint', this.sprintAuto);
      } else if (this.cam && t.identifier === this.cam.id) {
        e.preventDefault();
        const dx = t.clientX - this.cam.x, dy = t.clientY - this.cam.y; this.cam.x = t.clientX; this.cam.y = t.clientY;
        if (this.pinch) continue;
        const s = 0.006 * (SETTINGS.mouseSens || 1);
        G.camYaw -= dx * s * (SETTINGS.invertCam && !isTPS() ? -1 : 1);
        if (isTPS()) TPS.pitch = clamp(TPS.pitch + dy * s * (SETTINGS.invertY ? -1 : 1), -0.55, 1.25);
      } else if (this.pinch && t.identifier === this.pinch.id) {
        e.preventDefault(); this.pinch.x = t.clientX; this.pinch.y = t.clientY;
      }
      if (this.pinch && this.cam) { const d = Math.hypot(this.pinch.x - this.cam.x, this.pinch.y - this.cam.y); G.camZoom = clamp(this.pinch.z0 * this.pinch.d0 / Math.max(20, d), 0.55, isTPS() ? 1.5 : 1.6); }
    }
  },
  end(e) {
    for (const t of e.changedTouches) {
      if (this.stick && t.identifier === this.stick.id) { this.stick = null; this.mx = this.mz = 0; this.sprintAuto = false; const s = this.el.querySelector('.tstick'); s.classList.remove('on', 'sprint'); s.style.left = s.style.top = ''; this.el.querySelector('.tknob').style.transform = ''; }
      if (this.cam && t.identifier === this.cam.id) {
        // a quick tap on the right side attacks
        if (performance.now() - this.cam.t0 < 220 && Math.hypot(t.clientX - this.cam.x0, t.clientY - this.cam.y0) < 12 && !this.pinch && G.started && !UI.isOpen()) { this.press('attack'); setTimeout(() => this.release('attack'), 60); }
        this.cam = null; this.pinch = null;
      }
      if (this.pinch && t.identifier === this.pinch.id) this.pinch = null;
    }
  },
  // ---- per frame: show/hide, cooldowns, labels ----
  update() {
    if (!this.on) return;
    const show = G.started && P && !UI.isOpen();
    this.el.classList.toggle('show', !!show);
    document.body.classList.toggle('touchui', true);
    if (!show) { if (this.stick) this.end({ changedTouches: [{ identifier: this.stick.id }] }); return; }
    // skills
    for (let i = 0; i < 4; i++) {
      const b = this.btns['skill' + (i + 1)], id = P.slots[i], S = id && SKILLS[id];
      b.classList.toggle('empty', !S);
      const ic = b.querySelector('.ic'); if (ic._id !== id) { ic._id = id; ic.textContent = S ? S.icon : ''; }
      if (S) { const s = P.skills[id], sk = skillAt(id, s ? s.lv : 1), cd = Math.max(0, P.cds[id] || 0); b.querySelector('.cd').style.height = (cd > 0 ? Math.min(100, cd / sk.cd * 100) : 0) + '%'; b.classList.toggle('nomp', P.mp < sk.mp); }
    }
    // ultimates (level 70)
    const ults = typeof CLASS_ULTS !== 'undefined' && CLASS_ULTS[P.cls] ? CLASS_ULTS[P.cls] : [];
    ['ult1', 'ult2'].forEach((k, i) => { const b = this.btns[k], id = ults[i], has = id && P.skills[id]; b.style.display = has ? '' : 'none'; if (has) { const ic = b.querySelector('.ic'); if (ic._id !== id) { ic._id = id; ic.textContent = SKILLS[id].icon; } const cd = Math.max(0, P.cds[id] || 0), sk = skillAt(id, P.skills[id].lv); b.querySelector('.cd').style.height = (cd > 0 ? cd / sk.cd * 100 : 0) + '%'; } });
    this.btns.interact.classList.toggle('lit', !!G.interact);
    this.btns.contract.style.display = P.cls === 'beastmaster' ? '' : 'none';
    this.btns.lockOn.style.display = isTPS() ? '' : 'none';
    this.btns.potionHP.querySelector('b').textContent = countItem(P, 'hp_potion') || '';
    this.btns.potionMP.querySelector('b').textContent = countItem(P, 'mp_potion') || '';
    this.btns.cam.classList.toggle('lit', isTPS());
  },
  enable() {
    if (this.on) return; this.on = true; this.build(); document.body.classList.add('touchui');
    if (P && G.started) UI.buildHUD();
  },
};
// switch on at the first touch; switch off again if a mouse/keyboard takes over
addEventListener('touchstart', () => { TOUCH.last = performance.now(); if (!TOUCH.on) TOUCH.enable(); }, { capture: true, passive: true });
addEventListener('keydown', () => { if (TOUCH.on && performance.now() - TOUCH.last > 1500) { TOUCH.on = false; document.body.classList.remove('touchui'); TOUCH.el && TOUCH.el.classList.remove('show'); } }, { capture: true });
if (TOUCH.isTouchDevice() && matchMedia('(pointer:coarse)').matches) TOUCH.enable();

// scale the HUD to the window: bigger on large monitors, compact on phones
function fitUI() {
  const w = innerWidth, h = innerHeight; let s = Math.min(w / 1600, h / 900);
  s = Math.min(Math.min(w, h) < 520 ? 0.72 : 1.6, Math.max(0.6, s));
  const R = document.documentElement.style; R.setProperty('--uis', s.toFixed(3));
  // touch pad: must fit between the top button row and the bottom edge
  const land = w > h, top = land ? 64 : 0, k = Math.max(0.5, Math.min(1.1, (h - top - 16) / 262, land ? w * 0.42 / 262 : (w - 150) / 262));
  R.setProperty('--tpk', k.toFixed(3)); R.setProperty('--tsk', (land ? Math.max(0.6, Math.min(1.05, h / 420)) : Math.min(0.9, w / 430)).toFixed(3)); R.setProperty('--ttk', (land && h < 430 ? Math.max(0.78, h / 430) : 1).toFixed(3));
}
// iPhone/iPad: browsers can't go full screen there, but a Home Screen web app opens with no browser bars
const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_STANDALONE = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
function showIOSTip(force) {
  if (!IS_IOS || IS_STANDALONE() || document.getElementById('iostip')) return;
  try { if (!force && localStorage.getItem('rbaw_iostip')) return; } catch (e) { }
  const d = document.createElement('div'); d.id = 'iostip';
  d.innerHTML = '📲 <b>Play full screen:</b> tap the <b>Share</b> button, then <b>Add to Home Screen</b>, and open the game from its new icon. <button aria-label="Close">✕</button>';
  d.querySelector('button').onclick = () => { d.remove(); try { localStorage.setItem('rbaw_iostip', '1'); } catch (e) { } };
  document.body.appendChild(d); setTimeout(() => d.isConnected && d.remove(), 14000);
}
setTimeout(() => showIOSTip(false), 2500);
// iOS bug: a Home Screen web app often doesn't see a controller that was already on when the app opened.
// Turning the controller off and on (or pressing a button) with the game open makes iOS hand it over.
function showPadTip(force) {
  if (!IS_IOS || !IS_STANDALONE() || document.getElementById('iostip') || (typeof pad !== 'undefined' && pad.connected)) return;
  try { if (!force && localStorage.getItem('rbaw_padtip')) return; } catch (e) { }
  const d = document.createElement('div'); d.id = 'iostip';
  d.innerHTML = '🎮 <b>Using a controller?</b> iPhone only passes it to Home Screen apps after the app opens: <b>switch your controller off and back on now</b>, then press a button. <button data-n="1">Don\'t show again</button> <button aria-label="Close">✕</button>';
  const bs = d.querySelectorAll('button');
  bs[0].onclick = () => { d.remove(); try { localStorage.setItem('rbaw_padtip', '1'); } catch (e) { } };
  bs[1].onclick = () => d.remove();
  document.body.appendChild(d);
  const iv = setInterval(() => { if (!d.isConnected) return clearInterval(iv); if (typeof pad !== 'undefined' && pad.connected) { d.remove(); clearInterval(iv); } }, 500);
  setTimeout(() => d.isConnected && d.remove(), 30000);
}
setTimeout(() => showPadTip(false), 3000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => showPadTip(false), 1500); });
addEventListener('resize', fitUI); addEventListener('orientationchange', () => setTimeout(fitUI, 250)); fitUI();
