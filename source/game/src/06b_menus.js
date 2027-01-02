// ============================================================================
//  MENUS — title screen, new-game flow, pause, save/load, settings, controls,
//  multiplayer lobby, chat, forge, décor. Extends the UI object.
// ============================================================================
const GAME_VERSION = '1.21';
Object.assign(UI, {
  _backFn: null,
  back() { if (this._backFn) { const f = this._backFn; this._backFn = null; f(); } else this.closeAll(); },
  // open a panel whose ✕ / B / Esc returns to `back`
  sub(title, body, opts, back) { const c = this.open(title, body, opts); this._backFn = back || null; const x = $('#modal .close'); if (x && back) x.onclick = () => this.back(); return c; },

  // ---------------- title screen ----------------
  title() {
    G.paused = false;
    const last = latestSave();
    const d = h('div', 'title');
    d.innerHTML = `<h1>Reborn in Another World</h1><h2>An Isekai Adventure</h2>`;
    const acts = h('div', 'acts col menu');
    if (last) acts.appendChild(this.btn(`▶ Continue<small>${esc(last.name)} · ${esc(last.char)} Lv ${last.lv} ${CLASSES[last.cls]?.name || ''} · ${fmtDate(last.date)}</small>`, () => this.loadAndStart(last.id), 'gold big menuitem'));
    acts.appendChild(this.btn('✦ New Game<small>Wake up in a strange forest and choose your path</small>', () => this.creation(), 'big menuitem'));
    acts.appendChild(this.btn(`📂 Load Game<small>${saveIndex().length} saved game${saveIndex().length === 1 ? '' : 's'}</small>`, () => this.loadMenu(() => this.title()), 'menuitem'));
    acts.appendChild(this.btn(`🌐 Multiplayer<small>Host or join a co-op world with friends</small>`, () => this.mpMenu(() => this.title(), true), 'menuitem'));
    acts.appendChild(this.btn('⚙️ Settings<small>Graphics, controller type, display</small>', () => this.settings(() => this.title()), 'menuitem'));
    acts.appendChild(this.btn('🎮 Controls<small>Remap keyboard, Xbox and PlayStation buttons</small>', () => this.controls(() => this.title()), 'menuitem'));
    acts.appendChild(this.btn('📖 How to Play', () => this.howToPlay(() => this.title()), 'menuitem small'));
    acts.appendChild(this.btn('✨ Credits', () => this.credits(() => this.title()), 'menuitem small'));
    d.appendChild(acts);
    d.appendChild(h('p', 'dim', `v${GAME_VERSION} · ${pad.connected ? (detectPadType() === 'ps' ? '🎮 PlayStation controller detected' : '🎮 Xbox controller detected') : 'Keyboard & mouse — plug in an Xbox or PlayStation controller any time'}`));
    this.open('', d, { id: 'title' });
    $('#modal .close').style.display = 'none'; $('#modal .panel').classList.add('titlepanel');
    this._backFn = null;
  },
  refreshTitle() { if (this.panel === 'title') this.title(); },
  loadAndStart(id) {
    const s = loadSlot(id); if (!s) { this.msg('That save could not be read.', '#ff9a9a'); return; }
    if (NET.isGuest()) NET.leave(true);
    this.closeAll(); $('#modal').classList.remove('side'); startFromSave(s); P.lastSlot = id.startsWith('auto-') ? null : id;
  },

  // ---------------- new game flow ----------------
  difficultyPick() {
    const d = h('div', 'list');
    d.appendChild(h('p', '', 'Choose your difficulty. It affects monster health and damage, and how often materials and skill books drop. You can\'t change it later for this character.'));
    for (const k in DIFFICULTY) {
      const D = DIFFICULTY[k], on = (this._diff || 'normal') === k;
      const b = this.btn(`<b>${D.name}</b><small>${D.desc}</small><small class="dim">Monster HP ×${D.hp} · Damage ×${D.dmg} · Materials ×${D.mat} · Skill books ×${D.book}${D.lvl ? ` · +${D.lvl} levels` : ''}</small>`, () => { this._diff = k; this.difficultyPick(); }, 'classcard wide' + (on ? ' on' : ''));
      d.appendChild(b);
    }
    d.appendChild(this.btn('⚔️ Begin your new life', () => { this.closeAll(); $('#modal').classList.remove('side'); startNewGame(this._name, this._cls, this._look, this._picked, this._diff || 'normal'); }, 'gold big'));
    d.appendChild(this.btn('← Back', () => this.skillPick(), 'small'));
    this.open('Difficulty', d, { id: 'create', wide: true }); $('#modal .close').style.display = 'none';
  },

  // ---------------- pause ----------------
  pauseMenu() {
    const d = h('div', 'acts col menu');
    d.appendChild(h('p', 'dim', `${esc(P.name)} · Lv ${P.lv} ${CLASSES[P.cls].name} · ${DIFFICULTY[P.difficulty || 'normal'].name} · Played ${fmtTime(P.playtime)} · ${esc(locationName())}${NET.online() ? ` · 🌐 Online (${NET.code}) — the world keeps running` : ''}`));
    d.appendChild(this.btn('▶ Resume', () => this.closeAll(), 'gold big menuitem'));
    d.appendChild(this.btn('💾 Save Game<small>Save anywhere, with a name</small>', () => this.saveMenu(() => this.pauseMenu()), 'menuitem'));
    d.appendChild(this.btn('📂 Load Game', () => this.loadMenu(() => this.pauseMenu()), 'menuitem'));
    d.appendChild(this.btn(`🌐 Multiplayer<small>${NET.online() ? `In session ${NET.code} (${NET.isHost() ? 'host' : 'guest'}) · ${Object.keys(NET.remote).length} other player(s)` : 'Host or join co-op'}</small>`, () => this.mpMenu(() => this.pauseMenu()), 'menuitem'));
    d.appendChild(this.btn(`🏆 Achievements<small>${Object.keys(achData().done).length} / ${ACHIEVEMENTS.length} unlocked</small>`, () => this.openMenu('ach'), 'menuitem'));
    if (!(typeof IS_STANDALONE === 'function' && IS_STANDALONE())) d.appendChild(this.btn(`⛶ Full screen<small>${typeof IS_IOS !== 'undefined' && IS_IOS ? 'On iPhone/iPad: add the game to your Home Screen' : document.fullscreenElement || document.webkitFullscreenElement ? 'Tap to leave full screen' : 'Hide the browser bars'}</small>`, () => toggleFullscreen(), 'menuitem'));
    d.appendChild(this.btn('⚙️ Settings', () => this.settings(() => this.pauseMenu()), 'menuitem'));
    d.appendChild(this.btn('🎮 Controls', () => this.controls(() => this.pauseMenu()), 'menuitem'));
    d.appendChild(this.btn('📖 How to Play', () => this.howToPlay(() => this.pauseMenu()), 'menuitem small'));
    const q = this.btn('🏠 Quit to Title<small>Your progress is autosaved first</small>', () => { if (!q._armed) { q._armed = true; q.innerHTML = 'Click again to quit to the title screen'; return; } saveGame(); NET.leave(true).then(() => location.reload()); }, 'danger menuitem');
    d.appendChild(q);
    this.open('⏸ Paused', d, { pause: !NET.online(), id: 'pause' });
    this._backFn = null;
  },
  systemMenu() { this.pauseMenu(); },

  // ---------------- save / load ----------------
  saveRow(meta, actions) {
    const row = h('div', 'row saverow');
    const D = DIFFICULTY[meta.diff] || DIFFICULTY.normal;
    row.appendChild(h('span', 'big', meta.auto ? '🔄' : '💾'));
    const info = h('div'); info.innerHTML = `<b></b><small></small><small class="dim"></small>`;
    info.querySelector('b').textContent = meta.name;
    info.querySelectorAll('small')[0].textContent = `${meta.char} · Lv ${meta.lv} ${CLASSES[meta.cls]?.name || ''} · ${D.name} · ${meta.loc || ''}${meta.day ? ' · Day ' + meta.day : ''}`;
    info.querySelectorAll('small')[1].textContent = `Saved ${fmtDate(meta.date)} · Played ${fmtTime(meta.playtime)}`;
    row.appendChild(info);
    const ac = h('div', 'saveacts'); for (const a of actions) ac.appendChild(a); row.appendChild(ac);
    return row;
  },
  loadMenu(back) {
    const d = h('div', 'list');
    const ix = saveIndex().sort((a, b) => b.date - a.date);
    if (!ix.length) d.appendChild(h('p', 'dim', 'No saved games yet.'));
    for (const meta of ix) {
      const del = this.btn('🗑', () => { if (!del._armed) { del._armed = true; del.textContent = 'Delete?'; return; } deleteSlot(meta.id); this.loadMenu(back); }, 'small danger');
      const fil = this.btn('File', () => exportSaveFile([meta]), 'small');
      const exp = this.btn('Code', async () => { const data = loadSlot(meta.id); if (!data) return; const code = await RTC.pack({ m: meta, d: data }, 'ISKSAVE'); const t = h('textarea', 'codebox'); t.value = code; t.readOnly = true; t.onclick = () => t.select(); exp.closest('.row').after(t); try { await navigator.clipboard.writeText(code); this.msg('Save code copied — paste it into Import on the other copy of the game.', '#8fe38f'); } catch (e) { t.select(); this.msg('Select the code and copy it.', '#ffd34a'); } }, 'small');
      d.appendChild(this.saveRow(meta, [this.btn('Load', () => this.loadAndStart(meta.id), 'small gold'), fil, exp, del]));
    }
    d.appendChild(h('h3', '', '📤 Save files'));
    d.appendChild(h('p', 'dim', 'Keep a backup, or move characters to another phone, computer or browser: export saves as a file, then import that file on the other device. Press <b>File</b> on a save above to export just that one.'));
    const fb = h('div', 'acts col menu'); d.appendChild(fb);
    if (ix.length) fb.appendChild(this.btn(`📤 Export all saves<small>${ix.length} save(s) in one file</small>`, () => exportSaveFile(ix), 'menuitem'));
    const fin = document.createElement('input'); fin.type = 'file'; fin.accept = '.json,.rbsave,.txt,application/json,text/plain'; fin.multiple = true; fin.style.display = 'none';
    fin.onchange = async () => { const fs = [...fin.files]; fin.value = ''; let n = 0, bad = 0;
      for (const f of fs) { try { n += await importSaveText(await f.text()); } catch (e) { bad++; } }
      if (n) { this.msg(`📥 Imported ${n} save(s).`, '#8fe38f'); this.loadMenu(back); } else this.msg(bad ? 'That file isn\'t a Reborn save file.' : 'No saves found in that file.', '#ff9a9a'); };
    d.appendChild(fin);
    fb.appendChild(this.btn('📥 Import save file<small>Choose a .json save file exported from the game</small>', () => fin.click(), 'menuitem'));
    d.appendChild(h('h3', '', '📋 Save codes'));
    d.appendChild(h('p', 'dim', 'Or copy a save as text: press Code on a save, then paste the code here on the other copy of the game.'));
    const imp = h('textarea', 'codebox'); imp.placeholder = 'Paste a save code'; imp.dataset.nav = 1; d.appendChild(imp);
    d.appendChild(this.btn('Import code', async () => {
      try { const n = await importSaveText(imp.value); if (!n) throw new Error('That save code is incomplete.'); this.msg('Save imported.', '#8fe38f'); this.loadMenu(back); }
      catch (e) { this.msg(e.message || 'Could not import that code.', '#ff9a9a'); }
    }, 'gold'));
    this.sub('📂 Load Game', d, { pause: true, id: 'load', wide: true }, back);
  },
  saveMenu(back) {
    const d = h('div', 'list');
    const inp = h('input', 'name'); inp.maxLength = 40; inp.dataset.nav = 1;
    inp.value = `${P.name} — ${locationName()} (Day ${G.day})`;
    d.appendChild(h('p', 'dim', 'Name this save. It records the date and time automatically.'));
    d.appendChild(inp);
    d.appendChild(this.btn('💾 Save as new', () => { const name = inp.value.trim() || 'Untitled save'; if (saveGame(newSlotId(), name)) { this.toast('💾 Saved: ' + name, '#8fe38f'); this.saveMenu(back); } }, 'gold'));
    const ix = saveIndex().filter(s => !s.auto).sort((a, b) => b.date - a.date);
    if (ix.length) d.appendChild(h('h4', '', 'Or overwrite an existing save'));
    for (const meta of ix) {
      const ow = this.btn('Overwrite', () => { if (!ow._armed) { ow._armed = true; ow.textContent = 'Confirm'; return; } const name = inp.value.trim() || meta.name; if (saveGame(meta.id, name)) { this.toast('💾 Saved: ' + name, '#8fe38f'); this.saveMenu(back); } }, 'small');
      d.appendChild(this.saveRow(meta, [ow]));
    }
    this.sub('💾 Save Game', d, { pause: !NET.online(), id: 'save', wide: true }, back);
    setTimeout(() => { inp.focus(); inp.select(); }, 50);
  },

  // ---------------- settings ----------------
  settings(back) {
    const d = h('div', 'list');
    const row = (label, desc, ctrl) => { const r = h('div', 'row'); r.innerHTML = `<div><b>${label}</b><small>${desc}</small></div>`; r.appendChild(ctrl); d.appendChild(r); };
    const cycle = (opts, cur, onPick) => { const b = this.btn(opts.find(o => o[0] === cur)?.[1] || cur, () => { const i = opts.findIndex(o => o[0] === cur); onPick(opts[(i + 1) % opts.length][0]); this.settings(back); }, 'small setbtn'); return b; };
    row('🖥️ Graphics', 'Low: fastest. Medium: shadows, glow, grass. High: + contact shadows, depth of field & sun shafts. Ultra: sharper shadows, higher resolution.',
      cycle([['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], GFX.preset, nx => { Object.assign(GFX, GFX_PRESETS[nx]); GFX.preset = nx; GFX.high = nx !== 'low'; try { localStorage.setItem('isekai_gfx', nx); } catch (e) { } R.resize(); }));
    row('🎮 Controller buttons', `Which button icons to show. Auto detects your pad${pad.connected ? ` (now: ${detectPadType() === 'ps' ? 'PlayStation' : 'Xbox'})` : ''}.`,
      cycle([['auto', 'Auto-detect'], ['xbox', 'Xbox (A B X Y)'], ['ps', 'PlayStation (✕ ○ □ △)']], SETTINGS.padType, v => { SETTINGS.padType = v; saveSettings(); if (P && G.started) this.buildHUD(); }));
    row('🎥 Camera view', 'Top-down, or over-the-shoulder 3rd person with a crosshair, lock-on and long view distance.', cycle([['top', 'Top-down'], ['tps', 'Over-the-shoulder']], SETTINGS.camMode, v => { setCamMode(v); }));
    row('🖱️ Over-the-shoulder mouse', 'Free cursor: aim with the cursor and hold the right button to turn the camera. Locked: the camera follows the mouse (Esc frees it).', cycle([['drag', 'Free cursor'], ['locked', 'Locked mouse look']], SETTINGS.mouseLook || 'drag', v => { SETTINGS.mouseLook = v; saveSettings(); if (v !== 'locked' && document.pointerLockElement) { TPS.quiet = true; document.exitPointerLock(); } }));
    row('🖱️ Mouse look sensitivity', 'Over-the-shoulder view.', cycle([[0.5, 'Low'], [1, 'Normal'], [1.6, 'High'], [2.4, 'Very high']], SETTINGS.mouseSens, v => { SETTINGS.mouseSens = v; saveSettings(); }));
    row('↕️ Invert look up/down', 'Over-the-shoulder view (mouse and right stick).', cycle([[false, 'Off'], [true, 'On']], SETTINGS.invertY, v => { SETTINGS.invertY = v; saveSettings(); }));
    row('📷 Camera rotate speed', 'For L2/LT + right stick and the rotate keys.', cycle([[0.5, 'Slow'], [1, 'Normal'], [1.6, 'Fast']], SETTINGS.camSpeed, v => { SETTINGS.camSpeed = v; saveSettings(); }));
    row('↔️ Invert camera rotation', '', cycle([[false, 'Off'], [true, 'On']], SETTINGS.invertCam, v => { SETTINGS.invertCam = v; saveSettings(); }));
    row('🗺️ Minimap', `Size of the corner map (${keyLabel(kbBind('miniSize'))} cycles it in game).`, cycle([['small', 'Small'], ['medium', 'Medium'], ['large', 'Large'], ['off', 'Hidden']], SETTINGS.miniSize || 'small', v => { SETTINGS.miniSize = v; saveSettings(); }));
    const vol = (key, def) => {
      const wrap = h('div', 'volrow'), r = h('input', 'vol'); r.type = 'range'; r.min = 0; r.max = 100; r.step = 5; r.value = Math.round((SETTINGS[key] ?? def) * 100); r.dataset.nav = 1;
      const out = h('span', 'volv', r.value + '%');
      r.addEventListener('input', () => { SETTINGS[key] = r.value / 100; out.textContent = r.value + '%'; AUDIO.init(); AUDIO.applyVolumes(); });
      r.addEventListener('change', () => { saveSettings(); AUDIO.ui('click'); });
      r.addEventListener('keydown', e => e.stopPropagation());
      wrap.append(r, out); return wrap;
    };
    d.appendChild(h('h3', '', '🔊 Sound'));
    row('🔊 Master volume', '', vol('volMaster', 0.8));
    row('🎵 Music', 'Adaptive music: calm exploring, livelier in towns, drums in battle, a boss theme.', vol('volMusic', 0.5));
    row('⚔️ Sound effects', 'Combat, magic, footsteps, crafting, monsters.', vol('volSfx', 0.85));
    row('🌲 Ambience', 'Wind, birds, crickets, water, town bustle, campfires.', vol('volAmb', 0.7));
    row('🖱️ Menu sounds', '', vol('volUi', 0.6));
    d.appendChild(h('h3', '', '🎮 Display & controls'));
    row('🧍 Character detail', 'High: sculpted muscles, faces, fur, hair and layered outfits. Medium: lighter version for older phones. Classic: the original simpler models.', cycle([['high', 'High'], ['medium', 'Medium'], ['classic', 'Classic']], SETTINGS.charDetail || 'high', v => { SETTINGS.charDetail = v; saveSettings(); if (P && G.started) { makePlayerModel(); for (const k in NET.remote) { const r = NET.remote[k]; if (r && r.proxy) r.proxy.key = null; } } }));
    row('💢 Screen shake', '', cycle([[true, 'On'], [false, 'Off']], SETTINGS.shake, v => { SETTINGS.shake = v; saveSettings(); }));
    row('🔢 Damage numbers', '', cycle([[true, 'On'], [false, 'Off']], SETTINGS.dmgNums, v => { SETTINGS.dmgNums = v; saveSettings(); }));
    row('☠️ Enemy status attacks', 'Poison, bleeding, burning, chill and freeze from enemy hits.', cycle([['on', 'On'], ['mild', 'Mild'], ['off', 'Off']], SETTINGS.afflict || 'on', v => { SETTINGS.afflict = v; saveSettings(); }));
    row('⚠️ Dungeon traps', 'On: full traps and sealed stairs. Mild: fewer traps at half damage that never kill, no trapdoors or sealed stairs. Applies from the next floor you enter.', cycle([['on', 'On'], ['mild', 'Mild'], ['off', 'Off']], SETTINGS.traps || 'on', v => { SETTINGS.traps = v; saveSettings(); }));
    row('💡 Control hints on screen', '', cycle([[true, 'On'], [false, 'Off']], SETTINGS.hints, v => { SETTINGS.hints = v; saveSettings(); if (P && G.started) this.buildHUD(); }));
    if (P && G.started) d.appendChild(h('p', 'dim', `Difficulty for this character: ${DIFFICULTY[P.difficulty || 'normal'].name} (chosen when you started).`));
    { // sound section first
      const kids = [...d.children], i0 = kids.findIndex(k => k.tagName === 'H3' && k.textContent.includes('Sound')), i1 = kids.findIndex(k => k.tagName === 'H3' && k.textContent.includes('Display'));
      if (i0 > 0 && i1 > i0) { const move = kids.slice(i0, i1 + 1); const disp = move.pop(); d.prepend(...move); d.insertBefore(disp, move[move.length - 1].nextSibling); }
    }
    this.sub('⚙️ Settings', d, { pause: !NET.online(), id: 'settings', wide: true }, back);
  },

  // ---------------- controls / rebinding ----------------
  controls(back) {
    if (back) this._ctlBack = back; back = this._ctlBack;
    const t = detectPadType();
    const d = h('div', 'list ctlwrap');
    if (typeof IS_IOS !== 'undefined' && IS_IOS && IS_STANDALONE() && !pad.connected) d.appendChild(h('p', 'warn', '🎮 No controller detected. On iPhone/iPad Home Screen apps, switch the controller off and back on while the game is open, tap the screen once, then press a controller button. If it still isn\'t seen, iOS isn\'t passing it to Home Screen apps on your device — play from Safari instead (tap ••• in the address bar → Hide Toolbar for a bigger view).'));
    if (typeof IS_IOS !== 'undefined' && IS_IOS && !pad.connected) { let n = -1; try { n = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean).length : -1; } catch (e) { } d.appendChild(h('p', 'dim', `Controller check: ${n < 0 ? 'this browser mode offers no controller support' : `controller support present · ${n} seen · ${PADDIAG.ev} connect event(s)`} · ${IS_STANDALONE() ? 'Home Screen app' : 'Safari'}`)); }
    d.appendChild(h('p', 'dim', `Click a binding, then press the new key or controller button (Esc cancels a keyboard rebind). Showing ${t === 'ps' ? 'PlayStation' : 'Xbox'} button names — change this in Settings. Menus always use the stick/D-pad, ${PAD_GLYPHS[t][0]} to confirm and ${PAD_GLYPHS[t][1]} to go back. Mouse: left click attacks, wheel zooms, middle-drag rotates.`));
    const tbl = h('div', 'ctlgrid');
    tbl.innerHTML = `<div class="ch">Action</div><div class="ch">Keyboard</div><div class="ch">${t === 'ps' ? 'PlayStation' : 'Xbox'}</div>`;
    for (const [a, label] of ACTIONS) {
      tbl.appendChild(h('div', 'cl', esc(label)));
      const waitingK = REBIND.action === a && REBIND.device === 'kb', waitingP = REBIND.action === a && REBIND.device === 'pad';
      tbl.appendChild(this.btn(waitingK ? 'Press a key…' : esc(keyLabel(kbBind(a))), () => { startRebind(a, 'kb'); this.controls(); }, 'small bind' + (waitingK ? ' waiting' : '')));
      tbl.appendChild(this.btn(waitingP ? 'Press a button…' : esc(padLabel(padBind(a), t)), () => { startRebind(a, 'pad'); this.controls(); }, 'small bind' + (waitingP ? ' waiting' : '')));
    }
    d.appendChild(tbl);
    d.appendChild(h('p', 'dim', 'Fixed on controller: left stick moves, right stick aims (auto-aim when idle), hold L2/LT + right stick to rotate the camera.'));
    const acts = h('div', 'acts');
    acts.appendChild(this.btn('Reset keyboard', () => { SETTINGS.kb = {}; saveSettings(); this.controls(); }, 'small'));
    acts.appendChild(this.btn('Reset controller', () => { SETTINGS.pad = {}; saveSettings(); this.controls(); }, 'small'));
    d.appendChild(acts);
    this.sub('🎮 Controls', d, { pause: !NET.online(), id: 'ctl', wide: true }, () => { REBIND.action = null; (back || (() => this.closeAll()))(); });
  },

  howToPlay(back) {
    const g = a => glyph(a, false) + ' / ' + glyph(a, true);
    this.sub('📖 How to Play', `<div class="howto">
      <p><b>You woke up in another world.</b> Explore, fight monsters, level up and build a life here.</p>
      <h4>Basics</h4><ul>
      <li>Move with WASD or the left stick. Attack with ${g('attack')}, skills with ${g('skill1')} ${g('skill2')} ${g('skill3')} ${g('skill4')}.</li>
      <li>${g('interact')} talks to people, gathers plants and ore, and opens doors.</li>
      <li>Levelling up gives stat points; spend them in Character (${g('stats')}). Skills level up as you use them.</li></ul>
      <h4>Classes</h4><ul><li><b>Fighter</b> — tough melee. <b>Archer</b> — fast ranged crits. <b>Mage</b> — learns elemental spells from Grimoires. <b>Beastmaster</b> — weaken a monster below 40% HP and press ${g('contract')} to contract it (up to 3); beasts share XP and evolve with an Evolution Codex.</li></ul>
      <h4>Elements</h4><p>Water › Fire › Wind › Earth › Water. Light and Dark hurt each other. Orange damage numbers mean "super effective".</p>
      <h4>Towns</h4><ul><li>Inns heal, revive beasts and save. The Guild gives quests and ranks. Smiths and Armourers sell gear and <b>forge</b> late-game Adamantite, Celestial and Abyssal equipment. Armourers sell storage rings (ring slot) and the very expensive Pocket Realm Amulet (amulet slot).</li>
      <li>At Lv ${HOUSE_REQ.level} and guild rank ${HOUSE_REQ.rank}, buy a house at an Estate Office. Carpenters in later towns sell marble, gold, crystal glass and more for grand furniture and new floors and walls.</li></ul>
      <h4>Elites</h4><p>Glowing, larger "Elite" monsters are tougher but drop rare materials, books and better gear.</p>
      <h4>Saving</h4><p>Save any time from the pause menu (${g('pause')}) with a name; ${g('quickSave')} quick-saves. The game also autosaves.</p>
      <h4>Online co-op</h4><p>From Multiplayer, host a session and share the 5-letter code, or join a friend's. Each player keeps their own character and loot; kills nearby give everyone XP. Press ${g('chat')} to chat.</p></div>`, { pause: !NET.online(), id: 'howto', wide: true }, back);
  },
  credits(back) {
    this.sub('✨ Credits', `<div class="howto"><p><b>Reborn in Another World</b> — a top-down isekai action RPG.</p><p>Design: you. Code, low-poly models, shaders and world generation: built with Claude.</p><p>Everything you see is generated from code — no external art. Engine: a hand-written WebGL2 renderer designed to port to OpenGL on PS5 homebrew.</p></div>`, { id: 'credits' }, back);
  },

  // ---------------- multiplayer ----------------
  mpMenu(back, fromTitle) {
    this._mpBack = back;
    const d = h('div', 'list mp'), can = P && G.started, needChar = () => { this.msg('Load or create a character first, then open Multiplayer from the pause menu.', '#ff9a9a'); };
    const re = () => this.panel === 'mp' && this.mpMenu(back, fromTitle);
    const copy = (text, what = 'Code') => { try { navigator.clipboard.writeText(text).then(() => this.msg(`${what} copied — send it to your friend.`, '#8fe38f')).catch(() => this.msg('Select the code and copy it.', '#ffd34a')); } catch (e) { this.msg('Select the code and copy it.', '#ffd34a'); } };
    const codeBox = (val, ph) => { const t = h('textarea', 'codebox'); t.value = val || ''; t.placeholder = ph || ''; t.spellcheck = false; t.rows = 3; t.dataset.nav = 1; if (val) { t.readOnly = true; t.onclick = () => t.select(); } return t; };
    const playerList = () => {
      const ul = h('div', 'mpplayers');
      ul.appendChild(h('div', 'mpp me', `<span class="av">${P ? CLASSES[P.cls].icon : '🧭'}</span><div><b>${esc(P ? P.name : 'You')}</b><small>${P ? `Lv ${P.lv} ${CLASSES[P.cls].name}` : ''} · you${NET.isHost() ? ' · host' : ''}</small></div>`));
      for (const k in NET.remote) { const p = NET.remote[k].p, r = h('div', 'mpp'); r.innerHTML = `<span class="av">${p.role === 'host' ? '👑' : '🧑'}</span><div><b></b><small></small></div>`; r.querySelector('b').textContent = cleanName(p.name) + (p.role === 'host' ? ' (host)' : ''); r.querySelector('small').textContent = p.lv ? `Lv ${p.lv | 0}${p.cls && CLASSES[p.cls] ? ' ' + CLASSES[p.cls].name : ''}` : 'connected'; r.appendChild(this.btn(CHAT.muted.has(k) ? '🔈 Unmute' : '🔇 Mute', () => { CHAT.muted.has(k) ? CHAT.muted.delete(k) : CHAT.muted.add(k); re(); }, 'small')); ul.appendChild(r); }
      return ul;
    };
    const direct = NET.online() && (NET.nr === RTC || NET.nr === RELAY), NC = direct ? NET.nr.code : '';
    // ======================= in a session =======================
    if (NET.online()) {
      if (direct && NET.isHost() && NC) {
        const card = h('div', 'mpcard host');
        card.innerHTML = `<div class="mph">Your game code</div><div class="bigcode">${NC.split('').map(c => `<span>${c}</span>`).join('')}</div><p class="dim">Friends open the game, tap <b>Multiplayer → Join a game</b> and type this code. Up to 7 friends.</p>`;
        const row = h('div', 'mpbtns');
        row.appendChild(this.btn('📋 Copy code', () => copy(NC), 'gold'));
        if (navigator.share) row.appendChild(this.btn('📤 Share', () => navigator.share({ title: 'Reborn in Another World', text: `Join my game in Reborn in Another World! Multiplayer → Join a game → code ${NC}` }).catch(() => { })));
        card.appendChild(row);
        if (NET.nr.status === 'sig-lost' || NET.nr.status === 'lost') card.appendChild(h('p', 'warn', '⚠️ Lost the link to the game server — reconnecting…'));
        d.appendChild(card);
      } else if (!direct) d.appendChild(h('div', 'mpcard host', `<div class="mph">Room code</div><div class="bigcode">${esc(NET.code).split('').map(c => `<span>${c}</span>`).join('')}</div>`));
      d.appendChild(h('h4', '', `Players (${1 + Object.keys(NET.remote).length})`));
      d.appendChild(playerList());
      d.appendChild(CHAT.card());
      if (NET.isGuest() && !NET.hostPeer()) d.appendChild(h('p', 'dim', '⏳ Waiting for the host’s world to arrive…'));
      if (NET.isHost() && !Object.keys(NET.remote).length) d.appendChild(h('p', 'dim', '⏳ Waiting for friends to join… you can keep playing meanwhile — close this menu.'));
      if (NET.nr === RTC && NET.isHost() && !RTC.code) this.mpManualHost(d, re);
      if (NET.nr === RTC && NET.isGuest() && this._reply && !NET.hostPeer()) { d.appendChild(h('p', '', '<b>Your reply code</b> — send this back to the host:')); const t = h('textarea', 'codebox'); t.value = this._reply; t.readOnly = true; t.rows = 3; d.appendChild(t); d.appendChild(this.btn('📋 Copy reply', () => copy(this._reply, 'Reply'), 'small')); }
      d.appendChild(this.btn('🚪 Leave multiplayer', () => { this._invite = this._reply = null; NET.leave().then(re); }, 'danger'));
      this.sub('🌐 Multiplayer', d, { id: 'mp', wide: true }, back);
      // refresh the player list when someone joins or leaves
      const sig = () => Object.keys(NET.remote).join() + '|' + !!NET.hostPeer() + '|' + (NET.nr && NET.nr.status) + '|' + NET.state;
      const s0 = sig(); clearInterval(this._mpT); this._mpT = setInterval(() => { if (this.panel !== 'mp') return clearInterval(this._mpT); if (sig() !== s0) { clearInterval(this._mpT); re(); } }, 1000);
      return;
    }
    // ======================= not connected =======================
    d.appendChild(h('p', 'mpintro', 'Play together with friends. Everyone brings <b>their own character</b>; you all share the host’s world, monsters and time of day. Kills near you give everyone XP and each player gets their own loot.'));
    if (!can) d.appendChild(h('p', 'warn', '👤 First load or create the character you want to bring, then open Multiplayer from the pause menu.'));
    if (NET.available()) {
      const grid = h('div', 'mpgrid');
      const hc = h('div', 'mpcard host'); hc.innerHTML = `<div class="mph">👑 Host a game</div><p class="dim">Get a 5-letter code to give your friends.</p>`;
      const hb = this.btn('Host a game', async () => {
        if (!can) return needChar(); hb.disabled = true; hb.textContent = 'Getting a code…';
        const ok = await NET.start('host', NET.genCode()); if (!ok) this.msg('Couldn’t open a room.', '#ff9a9a');
        re();
      }, 'gold big');
      hc.appendChild(hb); grid.appendChild(hc);
      const jc = h('div', 'mpcard join'); jc.innerHTML = `<div class="mph">🔗 Join a game</div><p class="dim">Type the code your friend gives you.</p>`;
      const inp = h('input', 'codeinput'); inp.maxLength = 5; inp.placeholder = 'CODE'; inp.autocomplete = 'off'; inp.autocapitalize = 'characters'; inp.spellcheck = false; inp.dataset.nav = 1;
      inp.value = this._lastJoin || '';
      inp.addEventListener('input', () => { const p = inp.selectionStart; inp.value = inp.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5); inp.setSelectionRange(p, p); inp.classList.remove('err'); });
      const st = h('div', 'mpstatus');
      const jb = this.btn('Join', async () => {
        if (!can) return needChar(); const c = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 5) { inp.classList.add('err'); st.textContent = 'Codes are 5 letters.'; return; }
        this._lastJoin = c; jb.disabled = true; inp.disabled = true; st.className = 'mpstatus busy'; st.textContent = `Connecting to ${c}…`;
        try { const ok = await NET.start('guest', c); if (!ok) throw new Error('Couldn’t join that room.'); re(); }
        catch (e) { jb.disabled = false; inp.disabled = false; st.className = 'mpstatus err'; st.textContent = e.message || String(e); AUDIO.ui('error'); }
      }, 'gold big');
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); jb.click(); } });
      jc.append(inp, jb, st); grid.appendChild(jc);
      d.appendChild(grid);
      d.appendChild(h('p', 'dim small', 'On claude.ai, games use Claude’s own room system: everyone opens this same game page on claude.ai. To play with anyone else, use the GitHub version of the game — its codes work on any network.'));
    } else if (RELAY.supported()) {
      const grid = h('div', 'mpgrid');
      const hc = h('div', 'mpcard host'); hc.innerHTML = `<div class="mph">👑 Host a game</div><p class="dim">Get a 5-letter code to give your friends.</p>`;
      const hb = this.btn('Host a game', async () => {
        if (!can) return needChar(); hb.disabled = true; hb.textContent = 'Getting a code…';
        try { await NET.hostCode(); } catch (e) { this.msg(e.message || String(e), '#ff9a9a'); }
        re();
      }, 'gold big');
      hc.appendChild(hb); grid.appendChild(hc);
      const jc = h('div', 'mpcard join'); jc.innerHTML = `<div class="mph">🔗 Join a game</div><p class="dim">Type the code your friend gives you.</p>`;
      const inp = h('input', 'codeinput'); inp.maxLength = 5; inp.placeholder = 'CODE'; inp.autocomplete = 'off'; inp.autocapitalize = 'characters'; inp.spellcheck = false; inp.dataset.nav = 1;
      inp.value = this._lastJoin || '';
      inp.addEventListener('input', () => { const p = inp.selectionStart; inp.value = RTC.cleanCode(inp.value); inp.setSelectionRange(p, p); inp.classList.remove('err'); });
      const st = h('div', 'mpstatus');
      const jb = this.btn('Join', async () => {
        if (!can) return needChar(); const c = RTC.cleanCode(inp.value); if (c.length !== 5) { inp.classList.add('err'); st.textContent = 'Codes are 5 letters/numbers.'; return; }
        this._lastJoin = c; jb.disabled = true; inp.disabled = true; st.className = 'mpstatus busy'; st.textContent = `Connecting to ${c}…`;
        try { await NET.joinCode(c); re(); }
        catch (e) { jb.disabled = false; inp.disabled = false; st.className = 'mpstatus err'; st.textContent = e.message || String(e); AUDIO.ui('error'); }
      }, 'gold big');
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); jb.click(); } });
      jc.append(inp, jb, st); grid.appendChild(jc);
      d.appendChild(grid);
      d.appendChild(h('p', 'dim small', 'Codes connect everyone through a free public game server, so it works on any network — home Wi-Fi, mobile data, school or office. Both of you just need an internet connection.'));
      if (RTC.supported()) {
      const adv = h('details', 'mpadv'); adv.innerHTML = '<summary>Advanced: direct connection with manual invite codes</summary>';
      const ab = h('div', 'list');
      ab.appendChild(h('p', 'dim', 'Only if the normal codes can’t reach a game server: connect your devices directly by swapping two long codes. This may not work on mobile data or strict networks.'));
      ab.appendChild(this.btn('👑 Host with manual codes', () => { if (!can) return needChar(); this._invite = null; NET.hostDirect().then(re); }, 'menuitem'));
      const inv = codeBox('', 'Paste the host’s invite code here'); ab.appendChild(inv);
      ab.appendChild(this.btn('🌐 Answer an invite code', async () => { if (!can) return needChar(); try { this.msg('Preparing your reply… (a few seconds)', '#9fd0ff'); this._reply = await NET.joinDirect(inv.value); re(); } catch (e) { this.msg(e.message || String(e), '#ff9a9a'); } }, 'menuitem'));
      adv.appendChild(ab); d.appendChild(adv);
      }
    } else {
      const c = h('div', 'mpcard'); c.innerHTML = `<div class="mph">🌐 Online play isn’t available here</div><p>This browser can’t open online connections. Try Chrome, Edge, Firefox or Safari.</p>`; d.appendChild(c);
    }
    this.sub('🌐 Multiplayer', d, { id: 'mp', wide: true }, back);
  },
  mpManualHost(d, re) {
    const copyBtn = (label, text) => this.btn(label, () => { try { navigator.clipboard.writeText(text); this.msg('Copied.', '#8fe38f'); } catch (e) { } }, 'small');
    const codeBox = (val, ph) => { const t = h('textarea', 'codebox'); t.value = val || ''; t.placeholder = ph || ''; t.rows = 3; t.dataset.nav = 1; if (val) { t.readOnly = true; t.onclick = () => t.select(); } return t; };
    d.appendChild(h('h4', '', '✉️ Manual invite'));
    d.appendChild(h('p', 'dim', '1) Make an invite and send it to one friend. 2) They paste it under Advanced → Answer an invite code and send you their reply. 3) Paste the reply below.'));
    if (this._invite) { d.appendChild(codeBox(this._invite)); d.appendChild(copyBtn('📋 Copy invite', this._invite)); }
    d.appendChild(this.btn(this._invite ? '➕ Make another invite' : '➕ Make an invite', async () => { try { this._invite = await RTC.invite(); } catch (e) { this.msg('Could not create an invite: ' + (e.message || e), '#ff9a9a'); } re(); }, 'menuitem'));
    const rep = codeBox('', 'Paste your friend’s reply here'); d.appendChild(rep);
    d.appendChild(this.btn('🔗 Connect friend', async () => { try { await RTC.accept(rep.value); this._invite = null; this.msg('Connecting…', '#8fe38f'); setTimeout(re, 4000); } catch (e) { this.msg(e.message || String(e), '#ff9a9a'); } }, 'menuitem'));
  },
  openChat() {
    if (this.chatOpen) return;
    this.chatOpen = true;
    const box = h('div', 'chatbox'); const inp = h('input'); inp.maxLength = 120; inp.placeholder = 'Say something… (Enter to send, Esc to cancel)';
    box.appendChild(inp); document.getElementById('ui').appendChild(box); inp.focus();
    const done = () => { this.chatOpen = false; box.remove(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { NET.sendChat(inp.value); done(); } else if (e.key === 'Escape') done(); e.stopPropagation(); });
    inp.addEventListener('blur', () => setTimeout(done, 100));
  },

  // ---------------- forge (late-game gear) ----------------
  forgePanel(type, city) {
    const d = h('div', 'list');
    d.appendChild(h('p', 'dim', 'Forge legendary gear from rare materials dropped by elite and high-level monsters. Choose the slot you want.'));
    const wt = CLASSES[P.cls].weaponType;
    for (const R0 of FORGE) {
      const T = TIERS[R0.tier], ok = hasMats(R0.mats) && P.gold >= R0.gold;
      const box = h('div', 'beast');
      box.innerHTML = `<div class="btitle"><span class="big">⚒️</span><div><b style="color:#${(T.glow || T.col).toString(16).padStart(6, '0')}">${T.name} tier</b> <small>Recommended Lv ${T.lv}</small><small>Needs ${Object.entries(R0.mats).map(([k, n]) => `${ITEMS[k].icon}${ITEMS[k].name} ${countItem(P, k)}/${n}`).join(', ')} + ${R0.gold}g</small></div></div>`;
      const acts = h('div', 'acts');
      const slots = type === 'weapon' ? [['weapon', `${WEAPON_NAMES[wt][R0.tier]}`]] : [['head', 'Helm'], ['body', 'Armour'], ['feet', 'Boots'], ['acc', 'Charm']];
      for (const [slot, label] of slots) acts.appendChild(this.btn(`Forge ${label}`, () => {
        if (!hasMats(R0.mats) || P.gold < R0.gold) { this.msg('Missing materials or gold.', '#ff9a9a'); return; }
        const it = slot === 'weapon' ? makeWeapon(wt, R0.tier) : makeArmor(slot, R0.tier);
        if (addItem(P, it) > 0) { this.msg('Bag full!', '#ff9a9a'); return; }
        takeMats(R0.mats); P.gold -= R0.gold; this.toast(`⚒️ Forged ${it.name}!`, '#ffd34a'); achEvent('forge'); emit(P.x, P.y + 1, P.z, 50, [1, 0.7, 0.3], { speed: 4, up: 5, boost: 2 }); this.forgePanel(type, city);
      }, 'small' + (ok ? ' gold' : ' off')));
      box.appendChild(acts); d.appendChild(box);
    }
    this.sub('⚒️ Forge — ' + city.name, d, { pause: true, id: 'shop', wide: true }, () => this.openShop(type, city));
  },
});

// house finishes inside the decorate panel
const _origBuildPanel = UI.buildPanel;
UI.buildPanel = function () {
  _origBuildPanel.call(this);
  if (G.scene !== 'house') return;
  const body = $('#modal .pbody'); if (!body) return;
  const hd = homeData(); hd.floor = hd.floor || 'wood'; hd.wall = hd.wall || 'plaster'; hd.ceiling = hd.ceiling || 'plaster';
  const sec = h('div', 'list');
  sec.appendChild(h('h4', '', '🧱 Floors, walls & ceilings'));
  const KN = { floor: 'Floor', wall: 'Walls', ceiling: 'Ceiling' };
  for (const kind of ['floor', 'wall', 'ceiling'].filter(k => FINISHES[k])) {
    const chips = h('div', 'chips');
    for (const k in FINISHES[kind]) {
      if (typeof finishUnlocked === 'function' && !finishUnlocked(kind, k) && hd[kind] !== k) continue;
      const F = FINISHES[kind][k], cur = hd[kind] === k, ok = hasMats(F.cost) && P.gold >= F.gold;
      const costTxt = Object.entries(F.cost).map(([m, n]) => `${ITEMS[m].icon}${n}`).join(' ') + (F.gold ? ` ${F.gold}g` : '') || 'free';
      chips.appendChild(this.btn(`<span class="sw" style="background:#${F.col.toString(16).padStart(6, '0')}"></span> ${F.name}<small>${cur ? 'Current' : costTxt || 'Free'}</small>`, () => {
        if (cur) return; if (!ok) { UI.msg('Not enough materials or gold.', '#ff9a9a'); return; }
        takeMats(F.cost); P.gold -= F.gold; hd[kind] = k; buildSceneMesh(); UI.msg(`${KN[kind]} changed to ${F.name}.`, '#8fe38f'); UI.buildPanel();
      }, 'chip' + (cur ? ' on' : ok ? '' : ' off')));
    }
    sec.appendChild(h('div', 'dim', KN[kind])); sec.appendChild(chips);
  }
  body.appendChild(sec);
};

// full screen where the browser allows it; on iPhone/iPad explain the Home Screen route instead
function toggleFullscreen() {
  const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!rq || (typeof IS_IOS !== 'undefined' && IS_IOS)) { UI.closeAll(); return showIOSTip(true); }
  try { if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const r = rq.call(el, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => { }); } } catch (e) { }
  UI.closeAll();
}

// ---- save files: export saves to a .json file and read them back ----
function saveFileName(ix) {
  const one = ix.length === 1 ? ix[0] : null, d = new Date(), pad2 = n => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const nm = one ? `${one.char || one.name || 'save'} Lv${one.lv || ''}`.replace(/[^\p{L}\p{N} _.-]+/gu, '').trim().replace(/\s+/g, ' ') : 'all saves';
  return `Reborn ${nm} ${stamp}.json`;
}
async function exportSaveFile(ix) {
  const saves = []; for (const meta of ix) { const data = loadSlot(meta.id); if (data) saves.push({ m: meta, d: data }); }
  if (!saves.length) return UI.msg('Nothing to export.', '#ff9a9a');
  const text = JSON.stringify({ format: 'reborn-save', v: 1, game: GAME_VERSION, exported: Date.now(), saves }), name = saveFileName(ix);
  const ok = () => UI.msg(`📤 Exported ${saves.length} save(s) as “${name}”.`, '#8fe38f');
  // inside claude.ai the page may only hand files over through the platform's downloads capability
  if (window.claude && typeof window.claude.use === 'function') {
    try { const dl = await window.claude.use('downloads'); if (dl) { try { await dl.save({ filename: name, data: text }); ok(); } catch (e) { UI.msg(e && e.code === 'declined' ? 'Export cancelled.' : 'Could not save the file here — use Code instead.', '#ffd34a'); } return; } } catch (e) { }
  }
  const blob = new Blob([text], { type: 'application/json' });
  // iPhone/iPad (especially Home Screen apps): the share sheet's "Save to Files" is the reliable route
  if (typeof IS_IOS !== 'undefined' && IS_IOS && navigator.canShare) {
    try { const f = new File([blob], name, { type: 'application/json' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); ok(); return; } }
    catch (e) { if (e && e.name === 'AbortError') return UI.msg('Export cancelled.', '#ffd34a'); }
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000); ok();
}
// accepts a save file (one or many saves) or an old pasted save code; returns how many saves were added
async function importSaveText(text) {
  text = String(text || '').trim(); if (!text) return 0;
  let list;
  if (text[0] === '{') { const o = JSON.parse(text); if (o.format !== 'reborn-save' || !Array.isArray(o.saves)) throw new Error('Not a save file'); list = o.saves; }
  else { const o = await RTC.unpackRaw(text, 'ISKSAVE'); list = [o]; }
  let n = 0; const ix = saveIndex(), added = [];
  for (const o of list) {
    if (!o || !o.m || !o.d || !o.d.P) continue;
    const id = newSlotId() + n, meta = Object.assign({}, o.m, { id, auto: false, name: String(o.m.name || 'Imported save').replace(/ \(imported\)$/, '').slice(0, 60) + ' (imported)' });
    try { localStorage.setItem(SAVE_PREFIX + id, JSON.stringify(o.d)); } catch (e) { throw new Error('Not enough storage space for this save.'); }
    added.push(meta); n++;
  }
  if (n) writeIndex([...added, ...ix]);
  return n;
}
