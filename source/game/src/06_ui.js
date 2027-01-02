// ============================================================================
//  UI — HTML overlay: creation, HUD, menus, shops, dialogue, build menu
// ============================================================================
const $ = (s, r = document) => r.querySelector(s);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const UI = {
  panel: null, floats: [], shakeT: 0,
  init() {
    this.root = $('#ui');
    this.hud = $('#hud'); this.floatLayer = $('#floats'); this.log = $('#log'); this.toastEl = $('#toast');
    this.modal = $('#modal'); this.prompt = $('#prompt');
    this.mini = $('#minimap'); this.miniCtx = this.mini.getContext('2d');
    this.modal.addEventListener('mousedown', e => { if (e.target === this.modal && !['title', 'create', 'death'].includes(this.panel)) this.closeAll(); });
    this.buildBiomeMap();
  },
  // ---------- small feedback ----------
  float(x, y, z, text, col = '#fff', big = false) {
    if (!SETTINGS.dmgNums && /^[0-9]+!?$/.test(String(text))) return;
    let el = this.floats.find(f => !f.active);
    if (!el) { if (this.floats.length > 60) return; el = { e: h('div', 'float') }; this.floatLayer.appendChild(el.e); this.floats.push(el); }
    Object.assign(el, { active: true, x, y, z, t: 0, life: big ? 1.3 : 1.0 });
    el.e.textContent = text; el.e.style.color = col; el.e.style.fontSize = big ? '26px' : '17px'; el.e.style.display = 'block';
  },
  updateFloats(dt) {
    for (const f of this.floats) {
      if (!f.active) continue; f.t += dt;
      if (f.t > f.life) { f.active = false; f.e.style.display = 'none'; continue; }
      const s = R.worldToScreen(f.x, f.y + f.t * 1.2, f.z);
      if (!s) { f.e.style.display = 'none'; continue; }
      f.e.style.display = 'block'; f.e.style.transform = `translate(${s[0]}px,${s[1]}px) translate(-50%,-50%)`; f.e.style.opacity = 1 - Math.max(0, f.t / f.life - 0.6) / 0.4;
    }
  },
  msg(text, col = '#ddd') {
    const e = h('div', 'logline', esc(text)); e.style.color = col; this.log.appendChild(e);
    while (this.log.children.length > 7) this.log.removeChild(this.log.firstChild);
    setTimeout(() => e.classList.add('fade'), 6000); setTimeout(() => e.remove(), 7000);
  },
  toast(text, col = '#fff') {
    const e = h('div', 'toastline', esc(text)); e.style.color = col; this.toastEl.appendChild(e);
    setTimeout(() => e.classList.add('fade'), 2200); setTimeout(() => e.remove(), 3000);
  },
  hurt() { R.hurt = 0.55; const v = $('#vignette'); v.style.opacity = 0.0; clearTimeout(this._hv); this._hv = setTimeout(() => v.style.opacity = 0, 150); },
  shake(t) { if (SETTINGS.shake) this.shakeT = Math.max(this.shakeT, t); },

  // ---------- HUD ----------
  buildHUD() {
    this.mini.style.display = 'block';
    this.hud.innerHTML = `
      <div id="pframe"><div id="pname"></div>
        <div class="bar hp"><div></div><span></span></div><div class="bar mp"><div></div><span></span></div><div class="bar st"><div></div></div><div class="bar xp"><div></div><span></span></div>
        <div id="gold"></div><div id="buffs"></div></div>
      <div id="petframe"></div>
      <div id="tframe" style="display:none"><div id="tname"></div><div class="bar thp"><div></div></div></div>
      <div id="skillbar"></div>
      <div id="topright"><div id="clock"></div><div id="bname"></div></div>
      <div id="contractbar" style="display:none"><div></div><span>Contracting…</span></div>
      <div id="hint">WASD move · Mouse aim · LMB attack · 1-4 skills · E interact · Q/Z potions · I Bag · C Stats · K Skills · B Beasts · J Quests · M Map · Esc Menu</div>`;
    const sb = $('#skillbar');
    const acts = ['skill1', 'skill2', 'skill3', 'skill4'];
    sb.innerHTML = `<div class="slot atk"><div class="ic">${{ melee: '🗡️', arrow: '🏹', bolt: '✴️', whip: '➰' }[CLASSES[P.cls].attack]}</div><b>${this.padMode ? glyph('attack') : '<span class="gl">LMB</span>'}</b></div>` +
      [0, 1, 2, 3].map(i => `<div class="slot" data-i="${i}"><div class="ic"></div><div class="cd"></div><b>${glyph(acts[i])}</b><i></i><u></u></div>`).join('') +
      `<div class="slot pot"><div class="ic">🧪</div><b>${glyph('potionHP')}</b><i id="hpn"></i></div><div class="slot pot"><div class="ic">🫙</div><b>${glyph('potionMP')}</b><i id="mpn"></i></div>` +
      (P.cls === 'beastmaster' ? `<div class="slot pot"><div class="ic">🤝</div><b>${glyph('contract')}</b></div>` : '') +
      [0, 1].map(i => `<div class="slot ult${P.lv >= ULT_LEVEL ? '' : ' locked'}" data-u="${i}"><div class="ic">${P.lv >= ULT_LEVEL ? SKILLS[CLASS_ULTS[P.cls][i]].icon : '🔒'}</div><div class="cd"></div><b>${glyph(i ? 'ult2' : 'ult1')}</b><i></i></div>`).join('');
    const hint = $('#hint');
    hint.style.display = SETTINGS.hints ? '' : 'none';
    const tp = G.camMode === 'tps';
    hint.innerHTML = (this.padMode ? (tp ? 'L-stick move · R-stick look · ' : 'L-stick move · R-stick aim · ') : (tp ? (SETTINGS.mouseLook === 'locked' ? 'WASD move · Mouse look · ' : 'WASD move · Aim with cursor · RMB drag: turn camera · ') : 'WASD move · Mouse aim · ')) + [...(tp ? [['lockOn', 'lock on']] : []), ['sprint', 'sprint'], ['camMode', tp ? 'top-down' : '3rd person'], ['interact', 'interact'], ['bag', 'bag'], ['map', 'map'], ['pause', 'pause']].map(([a, l]) => `${glyph(a)} ${l}`).join(' · ') + (NET.online() ? ` · ${glyph('chat')} chat` : '');
  },
  updateHUD() {
    if (!P) return;
    const st = pStats();
    $('#pname').innerHTML = `${esc(P.name)} <small>Lv ${P.lv} ${CLASSES[P.cls].name}</small>${P.statPts ? ` <em>+${P.statPts}</em>` : ''}`;
    const bar = (sel, v, m, txt) => { const b = $(sel); b.firstElementChild.style.width = clamp(v / m, 0, 1) * 100 + '%'; b.lastElementChild.textContent = txt; };
    bar('.bar.hp', P.hp, st.maxHp, `${Math.ceil(P.hp)} / ${st.maxHp}`);
    bar('.bar.mp', P.mp, st.maxMp, `${Math.floor(P.mp)} / ${st.maxMp}`);
    { const sb = $('.bar.st'); if (sb) { sb.firstChild.style.width = (P.sta ?? 100) + '%'; sb.classList.toggle('full', (P.sta ?? 100) >= 100); } }
    bar('.bar.xp', P.xp, xpNeed(P.lv), `XP ${P.xp} / ${xpNeed(P.lv)}`);
    $('#gold').textContent = `💰 ${P.gold}g`;
    $('#buffs').innerHTML = P.buffs.map(b => `<span title="${b.id}">${SKILLS[b.id]?.icon || '⭐'}${Math.ceil(b.t)}</span>`).join('') + (P.status?.burn > 0 ? '<span>🔥</span>' : '') + (P.status?.poison > 0 ? '<span>☠️</span>' : '') + (P.status?.slow > 0 ? '<span>🐌</span>' : '') + (P.status?.bleed > 0 ? `<span title="Bleeding">🩸${P.status.bleedN > 1 ? P.status.bleedN : ''}</span>` : '') + (P.status?.chillN > 0 ? `<span title="Chilled — 3 stacks freezes you">❄️${P.status.chillN}</span>` : '') + (P.status?.freeze > 0 ? '<span title="Frozen! Press attack to break free">🧊</span>' : '') + (P.status?.weaken > 0 ? '<span title="Cursed: weaker attacks">💀</span>' : '');
    $('#petframe').innerHTML = P.pets.map(pd => { const e = petEnt(pd); const hp = e ? e.hp / e.maxHp : 0; return `<div class="pet"><span>${EL[pd.element].icon} ${esc(pd.name)} <small>Lv ${pd.lv}</small></span><div class="bar php"><div style="width:${pd.faint ? 0 : hp * 100}%"></div></div>${pd.faint ? `<small class="faint">fainted ${Math.ceil(pd.faint)}s</small>` : ''}</div>`; }).join('');
    document.querySelectorAll('#skillbar .slot[data-i]').forEach(el => {
      const id = P.slots[el.dataset.i];
      if (!id) { el.querySelector('.ic').textContent = ''; el.querySelector('i').textContent = ''; el.querySelector('u').textContent = ''; el.querySelector('.cd').style.height = '0'; el.title = ''; return; }
      const s = P.skills[id], sk = skillAt(id, s.lv), cd = P.cds[id] || 0;
      el.querySelector('.ic').textContent = SKILLS[id].icon; el.querySelector('i').textContent = sk.mp ? sk.mp : '';
      el.querySelector('u').textContent = 'Lv' + s.lv; el.querySelector('.cd').style.height = (cd > 0 ? cd / sk.cd * 100 : 0) + '%';
      el.classList.toggle('nomp', P.mp < sk.mp); el.title = SKILLS[id].name;
    });
    document.querySelectorAll('#skillbar .slot[data-u]').forEach(el => {
      const id = CLASS_ULTS[P.cls][el.dataset.u], S0 = SKILLS[id];
      if (P.lv < ULT_LEVEL) { el.title = `${S0.name} — unlocks at level ${ULT_LEVEL}`; return; }
      const sk = skillAt(id, (P.skills[id] || { lv: 1 }).lv), cd = P.cds[id] || 0;
      el.querySelector('.cd').style.height = (cd > 0 ? cd / sk.cd * 100 : 0) + '%'; el.querySelector('i').textContent = sk.mp || '';
      el.classList.toggle('nomp', P.mp < sk.mp); el.classList.toggle('ready', cd <= 0 && P.mp >= sk.mp); el.title = `${S0.name}: ${S0.desc}`;
    });
    $('#hpn').textContent = countItem(P, 'hp_potion') + countItem(P, 'hp_potion2');
    $('#mpn').textContent = countItem(P, 'mp_potion') + countItem(P, 'mp_potion2');
    // target
    const t = G.lastTarget && !G.lastTarget.dead && dist2(G.lastTarget.x, G.lastTarget.z, P.x, P.z) < 30 * 30 ? G.lastTarget : null;
    const tf = $('#tframe');
    if (t && G.scene === 'world') { tf.style.display = 'block'; $('#tname').innerHTML = `${t.element ? EL[t.element].icon : ''} ${esc(t.name)} <small>Lv ${t.lv}</small>${t.element ? ` <small style="color:${rgbCss(EL[t.element].col)}">${EL[t.element].name}</small>` : ''}`; $('.bar.thp').firstElementChild.style.width = clamp(t.hp / t.maxHp, 0, 1) * 100 + '%'; }
    else tf.style.display = 'none';
    // contract
    const cb = $('#contractbar');
    if (G.contract) { cb.style.display = 'block'; cb.firstElementChild.style.width = (1 - G.contract.t / G.contract.max) * 100 + '%'; } else cb.style.display = 'none';
    const hr = Math.floor(G.time), mn = Math.floor((G.time % 1) * 60);
    $('#clock').innerHTML = `${isNight(G.time) ? '🌙' : '☀️'} Day ${G.day} · ${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
    const city = G.scene === 'world' ? insideCity(P.x, P.z, 2) : null;
    $('#bname').textContent = G.scene === 'house' ? (G.sceneCity === '__guild' ? 'Guild Hall' : 'Your Home') : G.scene === 'realm' ? 'Pocket Realm' : city ? city.name : G.dun ? `${G.dun.D.name} · B${G.dun.floor}F` : (BIOMES[G.biome] || BIOMES.plains).name;
    this.drawMinimap();
  },
  // ---------- minimap ----------
  buildBiomeMap() {
    const S = 210, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), img = x.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const wx = (i / S - 0.5) * WORLD_HALF * 2, wz = (j / S - 0.5) * WORLD_HALF * 2;
      const hgt = rawHeight(wx, wz); let col;
      if (hgt < 0) col = [0.18, 0.42, 0.65]; else { const w = biomeWeights(wx, wz); col = [0, 0, 0]; for (const b in w) { const g = BIOMES[b].grass; col[0] += g[0] * w[b]; col[1] += g[1] * w[b]; col[2] += g[2] * w[b]; } const sh = clamp(0.75 + hgt * 0.015, 0.7, 1.15); col = col.map(v => v * sh); if (hgt > 22) col = mixRGB(col, [1, 1, 1], 0.6); }
      const o = (j * S + i) * 4; img.data[o] = col[0] * 255; img.data[o + 1] = col[1] * 255; img.data[o + 2] = col[2] * 255; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0); this.biomeMap = c;
  },
  w2m(x, z, S) { return [(x / (WORLD_HALF * 2) + 0.5) * S, (z / (WORLD_HALF * 2) + 0.5) * S]; },
  applyMiniSize() {
    const px = { small: 132, medium: 166, large: 200, off: 0 }[SETTINGS.miniSize] ?? 132, dpr = Math.min(2, window.devicePixelRatio || 1);
    this._miniKey = SETTINGS.miniSize + dpr;
    const tr = document.getElementById('topright');
    if (!px) { this.mini.style.visibility = 'hidden'; if (tr) { tr.style.top = '14px'; tr.style.width = '170px'; } return; }
    this.mini.style.visibility = 'visible';
    this.mini.style.width = this.mini.style.height = px + 'px'; this.mini.width = this.mini.height = Math.round(px * dpr);
    if (tr) { tr.style.top = (14 + px + 6) + 'px'; tr.style.width = Math.max(px, 150) + 'px'; }
  },
  drawMinimap() {
    if (this._miniKey !== SETTINGS.miniSize + Math.min(2, window.devicePixelRatio || 1) || !document.getElementById('topright')?.style.top) this.applyMiniSize();
    if (SETTINGS.miniSize === 'off') return;
    const ctx = this.miniCtx, W = 200, k = this.mini.width / 200;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, W);
    if (G.scene !== 'world') { ctx.fillStyle = '#1a1028'; ctx.fillRect(0, 0, W, W); ctx.fillStyle = '#b48aff'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(G.scene === 'realm' ? '🌌 Pocket Realm' : '🏡 Home', W / 2, W / 2); return; }
    if (G.dun && DUNM) { // dungeon floor map, revealed as you explore
      const D = G.dun.D, F = DUNM.F, sc = 2.2, cx = (P.x - D.ox) * sc, cz = (P.z - D.oz) * sc, cell = DCS * sc;
      ctx.save(); ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2 - 2, 0, 7); ctx.clip(); ctx.fillStyle = '#0c0a10'; ctx.fillRect(0, 0, W, W);
      const tm = (x, z) => [(x - D.ox) * sc - cx + W / 2, (z - D.oz) * sc - cz + W / 2];
      ctx.fillStyle = '#5a5248';
      for (let i = 0; i < DN; i++) for (let j = 0; j < DN; j++) if (F.g[i + j * DN] && G.dun.seen[i + j * DN]) ctx.fillRect(i * cell - cx + W / 2, j * cell - cz + W / 2, cell + 0.5, cell + 0.5);
      const seen = (x, z) => G.dun.seen[Math.floor((x - D.ox) / DCS) + Math.floor((z - D.oz) / DCS) * DN];
      ctx.font = '12px sans-serif';
      if (seen(DUNM.stairs.x, DUNM.stairs.z)) { const [a, b] = tm(DUNM.stairs.x, DUNM.stairs.z); ctx.fillText(F.boss && !G.dun.bossDead ? '🔒' : '⬇️', a - 7, b + 5); }
      { const [a, b] = tm(DUNM.up.x, DUNM.up.z); ctx.fillText('⬆️', a - 7, b + 5); }
      for (const c of DUNM.chests) if (!c.opened && seen(c.x, c.z)) { const [a, b] = tm(c.x, c.z); ctx.fillText('📦', a - 7, b + 5); }
      for (const e of G.ents) { if (e.dead || !inDun(e.x) || !seen(e.x, e.z)) continue; const [a, b] = tm(e.x, e.z); ctx.fillStyle = e.team === 'ally' ? '#6aff8a' : e.boss ? '#ff2a2a' : '#ff6a50'; const r = e.boss ? 4 : 1.8; ctx.fillRect(a - r, b - r, r * 2, r * 2); }
      for (const q of G.loots) { const [a, b] = tm(q.x, q.z); ctx.fillStyle = '#ffd34a'; ctx.fillRect(a - 1.5, b - 1.5, 3, 3); }
      ctx.restore();
      ctx.save(); ctx.translate(W / 2, W / 2); ctx.rotate(-P.rot + Math.PI); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(-5, 5); ctx.fill(); ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(W / 2 - 34, W - 26, 68, 18); ctx.fillStyle = '#e8d8ff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`B${G.dun.floor}F`, W / 2, W - 13); ctx.textAlign = 'left';
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2 - 2, 0, 7); ctx.stroke();
      return;
    }
    const zoom = 4, S = this.biomeMap.width, [mx, mz] = this.w2m(P.x, P.z, S);
    ctx.save(); ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2 - 2, 0, 7); ctx.clip();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.biomeMap, mx - W / zoom / 2, mz - W / zoom / 2, W / zoom, W / zoom, 0, 0, W, W);
    const toM = (x, z) => { const [a, b] = this.w2m(x, z, S); return [(a - mx) * zoom + W / 2, (b - mz) * zoom + W / 2]; };
    const ppu = zoom * S / (WORLD_HALF * 2);
    for (const cd of G.cityData) {
      const c = cd.city, [a, b] = toM(c.x, c.z);
      const CR = c.R || CITY_R;
      if (a < -CR * ppu || a > W + CR * ppu || b < -CR * ppu || b > W + CR * ppu) continue;
      ctx.save(); ctx.translate(a, b); ctx.scale(ppu, ppu);
      ctx.fillStyle = 'rgba(120,110,90,.55)'; ctx.beginPath(); ctx.arc(0, 0, CR, 0, 7); ctx.fill();
      ctx.strokeStyle = '#b8b0a0'; ctx.lineWidth = 5; for (const r of c.rings || [RING_R]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); }
      ctx.strokeStyle = '#c8c0b0'; ctx.lineWidth = AVE_W * 2; for (const [ux, uz] of citySpokes(c)) { ctx.beginPath(); ctx.moveTo(0, 0); const L = ux && uz ? CR - 6 : CR + 6; ctx.lineTo(ux * L, uz * L); ctx.stroke(); }
      ctx.fillStyle = '#c8c0b0'; ctx.beginPath(); ctx.arc(0, 0, c.plaza || PLAZA_R, 0, 7); ctx.fill();
      for (const bd of cd.buildings) { ctx.save(); ctx.translate(bd.x - c.x, bd.z - c.z); ctx.rotate(-bd.rot); ctx.fillStyle = SHOP_TYPES[bd.type] ? '#' + SHOP_TYPES[bd.type].col.toString(16).padStart(6, '0') : '#8a5a44'; ctx.fillRect(-bd.w / 2, -bd.d / 2, bd.w, bd.d); ctx.restore(); }
      ctx.strokeStyle = '#4a4440'; ctx.lineWidth = 2.2; for (let g = 0; g < 4; g++) { const a0 = g * Math.PI / 2 + 0.085, a1 = (g + 1) * Math.PI / 2 - 0.085; ctx.beginPath(); ctx.arc(0, 0, CR, a0, a1); ctx.stroke(); }
      ctx.restore();
      if (!insideCity(P.x, P.z, 6)) { ctx.fillStyle = '#ffd34a'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('🏰', a - 8, b + 5); }
    }
    ctx.font = '11px sans-serif';
    for (const s of STRUCTS) { const [a, b] = toM(s.x, s.z); if (a < -8 || a > W + 8 || b < -8 || b > W + 8) continue; ctx.fillText(STRUCT_DEF[s.type].icon, a - 6, b + 4); }
    for (const e of G.ents) { if (e.dead) continue; const [a, b] = toM(e.x, e.z); ctx.fillStyle = e.team === 'ally' ? '#6aff8a' : e.team === 'neutral' ? '#d8c8a8' : '#ff5050'; ctx.fillRect(a - 1.5, b - 1.5, 3, 3); }
    for (const q of G.loots) { const [a, b] = toM(q.x, q.z); ctx.fillStyle = '#ffd34a'; ctx.fillRect(a - 1, b - 1, 2, 2); }
    for (const k in NET.remote) { const q = NET.remote[k].proxy; if (!q || q.sc !== 'world') continue; const [a, b] = toM(q.x, q.z); ctx.fillStyle = '#5ab0ff'; ctx.beginPath(); ctx.arc(a, b, 4, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke(); }
    ctx.restore();
    ctx.save(); ctx.translate(W / 2, W / 2); ctx.rotate(-P.rot + Math.PI); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(-5, 5); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2 - 2, 0, 7); ctx.stroke();
  },

  // ---------- modal framework ----------
  open(title, body, opts = {}) {
    this._backFn = null;
    const same = this.panel === (opts.id || title) && this.modal.style.display === 'flex';
    // remember where you were in each panel (and tab) so re-drawing it after buying, selling,
    // equipping or a quantity pop-up keeps your place instead of jumping to the top
    this._saveScroll();
    const key = (opts.id || title) + ':' + (opts.tab || ''), mem = (this._scrollMem || {})[key], recent = mem && performance.now() - mem.t < 30000;
    const keep = recent ? mem.y : 0;
    if (!same) this._qtyMem = {};
    this.panel = opts.id || title; G.paused = !!opts.pause;
    this.modal.innerHTML = ''; this.modal.style.display = 'flex';
    const box = h('div', 'panel' + (opts.wide ? ' wide' : ''));
    const head = h('div', 'phead', `<span>${title}</span>`);
    if (opts.tabs) { const tb = h('div', 'tabs'); for (const [k, label] of opts.tabs) { const b = h('button', 'tab' + (k === opts.tab ? ' on' : ''), label); b.dataset.nav = 1; b.onclick = () => this.openMenu(k); tb.appendChild(b); } head.appendChild(tb); }
    const x = h('button', 'close', '✕'); x.dataset.nav = 1; x.onclick = () => this.closeAll(); head.appendChild(x);
    box.appendChild(head); const content = h('div', 'pbody'); box.appendChild(content);
    if (typeof body === 'string') content.innerHTML = body; else content.appendChild(body);
    this.modal.appendChild(box);
    this._panelKey = key;
    this.focusFirst();
    if (keep) {
      content.scrollTop = keep;
      // put the controller focus back on the same button (or the first one in view)
      const els = this.navEls(); els.forEach(e => e.classList.remove('focus'));
      const f = (recent && mem.fi >= 0 && els[mem.fi]) || els.find(e => e.getBoundingClientRect().top >= content.getBoundingClientRect().top) || els[0];
      if (f) f.classList.add('focus');
    }
    content.addEventListener('scroll', () => this._saveScroll(), { passive: true });
    if (!opts.silent && !same) AUDIO.ui('open');
    return content;
  },
  _saveScroll() {
    const pb = this.modal && this.modal.style.display === 'flex' && this.modal.querySelector('.pbody'); if (!pb || !this._panelKey) return;
    const els = this.navEls(), fi = els.findIndex(e => e.classList.contains('focus'));
    (this._scrollMem = this._scrollMem || {})[this._panelKey] = { y: pb.scrollTop, fi, t: performance.now() };
  },
  closeAll() { this._saveScroll(); this.modal.style.display = 'none'; this.modal.innerHTML = ''; this.panel = null; G.paused = false; if (G.place && !this._keepPlace) G.place = G.place; },
  isOpen() { return !!this.panel; },
  focusFirst() { const els = this.navEls(); els.forEach(e => e.classList.remove('focus')); const f = els.find(e => !e.classList.contains('tab') && !e.classList.contains('close')) || els[0]; if (f) { f.classList.add('focus'); } },
  navEls() { return [...this.modal.querySelectorAll('[data-nav]')].filter(e => e.offsetParent !== null && !e.disabled); },
  navMove(dx, dy) {
    const els = this.navEls(); if (!els.length) return;
    let cur = els.find(e => e.classList.contains('focus')) || els[0];
    const r0 = cur.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
    let best = null, bs = 1e9;
    for (const e of els) { if (e === cur) continue; const r = e.getBoundingClientRect(), ex = r.left + r.width / 2, ey = r.top + r.height / 2, vx = ex - cx, vy = ey - cy;
      const along = vx * dx + vy * dy; if (along <= 4) continue; const perp = Math.abs(vx * dy - vy * dx); const s = along + perp * 2.5; if (s < bs) { bs = s; best = e; } }
    if (best) { cur.classList.remove('focus'); best.classList.add('focus'); best.scrollIntoView({ block: 'nearest' }); if (best.onfocusnav) best.onfocusnav(); }
  },
  navClick() { const f = this.modal.querySelector('.focus'); if (f) f.click(); },
  navTab(d) { const tabs = [...this.modal.querySelectorAll('.tab')]; if (!tabs.length) return; const i = tabs.findIndex(t => t.classList.contains('on')); tabs[(i + d + tabs.length) % tabs.length].click(); },
  btn(label, fn, cls = '') { const b = h('button', 'btn ' + cls, label); b.dataset.nav = 1; b.onclick = (e) => { e.stopPropagation(); fn(); }; return b; },

  // ---------- main menus ----------
  achTab() {
    const A = achData(), d = h('div', 'achwrap'), n = Object.keys(A.done).length;
    const pts = ACHIEVEMENTS.reduce((t, a) => t + (A.done[a.id] ? 1 : 0), 0);
    d.appendChild(h('div', 'achhead', `<b>🏆 ${n} / ${ACHIEVEMENTS.length} unlocked</b><div class="bar xp"><div style="width:${pts / ACHIEVEMENTS.length * 100}%"></div></div><small>Achievements belong to this character and pay out gold when unlocked.</small>`));
    let cat = '';
    const grid = h('div', 'achgrid');
    const order = [...new Set(ACHIEVEMENTS.map(a => a.cat))], filt = this._achFilter || 'all';
    const fb = h('div', 'subtabs'); for (const [k, l] of [['all', 'All'], ['todo', 'In progress'], ['done', 'Unlocked']]) fb.appendChild(this.btn(l, () => { this._achFilter = k; this.refresh(); }, filt === k ? 'on' : '')); d.appendChild(fb);
    const list = ACHIEVEMENTS.map((a, i) => [a, i]).sort((x, y) => order.indexOf(x[0].cat) - order.indexOf(y[0].cat) || x[1] - y[1]).map(x => x[0]).filter(a => filt === 'all' || (filt === 'done') === !!A.done[a.id]);
    for (const a of list) {
      if (a.cat !== cat) { cat = a.cat; const inCat = ACHIEVEMENTS.filter(x => x.cat === cat); grid.appendChild(h('div', 'achcat', `${cat} <small>${inCat.filter(x => A.done[x.id]).length}/${inCat.length}</small>`)); }
      let v = 0; try { v = a.prog(A); } catch (e) { }
      const done = A.done[a.id], pr = clamp(v / a.goal, 0, 1);
      const when = done ? new Date(done).toLocaleDateString() : '';
      grid.appendChild(h('div', 'ach' + (done ? ' done' : ''), `<div class="ai">${a.icon}</div><div class="at"><b>${esc(a.name)}</b><small>${esc(a.desc)}</small>
        ${done ? `<span class="ok">✔ Unlocked ${when}</span>` : `<div class="bar"><div style="width:${pr * 100}%"></div></div><span class="pg">${Math.min(v, a.goal).toLocaleString()} / ${a.goal.toLocaleString()}</span>`}</div><div class="ar">${a.gold ? `${a.gold.toLocaleString()}g` : '🏅'}</div>`));
    }
    d.appendChild(grid);
    return d;
  },
  menuTabs() { return [['bag', '🎒 Bag'], ['stats', '📊 Stats'], ['skills', '✨ Skills'], ['beasts', '🐾 Beasts'], ['quests', '📜 Quests'], ['map', '🗺️ Map'], ['ach', '🏆 Achievements']]; },
  openMenu(tab) {
    const fn = { bag: () => this.bagTab(), stats: () => this.statsTab(), skills: () => this.skillsTab(), beasts: () => this.beastsTab(), quests: () => this.questsTab(), map: () => this.mapTab(), ach: () => this.achTab() }[tab];
    const body = fn();
    this.open(`${esc(P.name)}`, body, { tabs: this.menuTabs(), tab, wide: true, pause: true, id: 'menu' });
    this.curTab = tab;
  },
  refresh() { if (this.panel === 'menu') this.openMenu(this.curTab); else if (this._reopen) this._reopen(); },

  itemLabel(it) {
    if (typeof it.id === 'string' && ITEMS[it.id]) return { icon: ITEMS[it.id].icon, name: ITEMS[it.id].name, n: it.n, desc: ITEMS[it.id].desc, cat: ITEMS[it.id].cat };
    if (it.cat === 'ring') { const R = RINGS[it.id]; return { icon: R.icon, name: R.name, desc: R.desc, cat: 'ring' }; }
    return { icon: it.icon, name: it.name, desc: it.desc || equipDesc(it), cat: it.cat, tier: it.tier };
  },
  bagTab(sel = this._bagSel ?? 0) {
    const wrap = h('div', 'bagwrap');
    const left = h('div', 'bagleft');
    const eq = h('div', 'equip');
    for (const slot of ['weapon', ...(CLASS_SHIELD[P.cls] ? ['shield'] : []), 'head', 'body', 'feet', 'acc', 'ring', 'amulet']) {
      const it = P.eq[slot]; const b = h('button', 'eqslot', it ? `${it.cat === 'ring' ? RINGS[it.id].icon : it.icon}<small>${esc(it.cat === 'ring' ? RINGS[it.id].name : it.name)}</small>` : `<span>${{ weapon: '🗡️', shield: '🛡️', head: '⛑️', body: '🥋', feet: '🥾', acc: '📿', ring: '💍', amulet: '🧿' }[slot]}</span><small>${slot === 'acc' ? 'charm' : slot}</small>`);
      b.dataset.nav = 1; b.onclick = () => { if (it && slot !== 'weapon') { if (addItem(P, it) === 0) { P.eq[slot] = null; makePlayerModel(); if (slot === 'ring' && G.scene === 'realm') { } UI.msg(`Unequipped ${it.cat === 'ring' ? RINGS[it.id].name : it.name}.`); } else UI.msg('Bag full.', '#ff9a9a'); this.refresh(); } };
      eq.appendChild(b);
    }
    left.appendChild(eq);
    left.appendChild(h('div', 'baginfo', `Bag ${P.inv.length} / ${bagCap()} · 💰 ${P.gold}g`));
    const grid = h('div', 'grid');
    const detail = h('div', 'detail');
    const show = (i) => {
      this._bagSel = i; const it = P.inv[i]; detail.innerHTML = '';
      if (!it) { detail.innerHTML = '<p class="dim">Select an item.</p>'; return; }
      const L = this.itemLabel(it);
      detail.appendChild(h('div', 'dtitle', `<span class="big">${L.icon}</span> ${esc(L.name)}${L.n > 1 ? ' ×' + L.n : ''}`));
      if (L.tier !== undefined) detail.appendChild(h('div', 'tier t' + L.tier, TIERS[L.tier].name));
      detail.appendChild(h('p', '', esc(L.desc || '')));
      if (it.cat === 'equip') detail.appendChild(h('p', 'cmp', compareEquip(it)));
      const acts = h('div', 'acts');
      if (L.cat === 'consumable') acts.appendChild(this.btn('Use', () => { useItem(i); this.refresh(); }));
      if (it.cat === 'equip') acts.appendChild(this.btn('Equip', () => { equipItem(i); this.refresh(); }));
      if (it.cat === 'ring') acts.appendChild(this.btn('Equip Ring', () => { equipItem(i); this.refresh(); }));
      if (it.cat === 'book') acts.appendChild(this.btn('Read', () => { readBook(i); }));
      acts.appendChild(this.btn('Drop', () => { P.inv.splice(i, 1); this.refresh(); }, 'danger'));
      detail.appendChild(acts);
      grid.querySelectorAll('.cell').forEach(c => c.classList.toggle('sel', +c.dataset.i === i));
    };
    // loot-type tabs and sorting (same categories as home storage chests)
    const f = this._bagFilter || 'all', sort = this._bagSort || 'bag', cats = Object.keys(CHEST_CATS);
    const chips = h('div', 'subtabs bagchips');
    for (const k of cats) { const n = k === 'all' ? P.inv.length : P.inv.filter(it => itemCat(it) === k).length; chips.appendChild(this.btn(`${CHEST_CATS[k][1]} ${CHEST_CATS[k][0]} <small>${n}</small>`, () => { this._bagFilter = k; this._bagSel = null; this.refresh(); }, 'small' + (f === k ? ' on' : ''))); }
    left.appendChild(chips);
    const tools = h('div', 'subtabs bagchips');
    for (const [k, label] of [['bag', 'Bag order'], ['type', 'Type'], ['tier', 'Rarity'], ['name', 'A–Z'], ['value', 'Value'], ['count', 'Amount']]) tools.appendChild(this.btn(label, () => { this._bagSort = k; this.refresh(); }, 'small' + (sort === k ? ' on' : '')));
    tools.appendChild(this.btn('🧹 Tidy bag', () => { tidyBag(); this._bagSort = 'bag'; this._bagSel = 0; UI.msg('Bag stacked and sorted by type.', '#8fe38f'); this.refresh(); }, 'small'));
    left.appendChild(tools);
    const lab = it => this.itemLabel(it), val = it => { try { return itemValue(it) * (it.n || 1); } catch (e) { return 0; } };
    let rows = P.inv.map((it, i) => ({ it, i })).filter(o => f === 'all' || itemCat(o.it) === f);
    if (sort !== 'bag') rows.sort((a, b) => {
      if (sort === 'name') return lab(a.it).name.localeCompare(lab(b.it).name);
      if (sort === 'value') return val(b.it) - val(a.it);
      if (sort === 'count') return (b.it.n || 1) - (a.it.n || 1);
      if (sort === 'tier') return (b.it.tier || 0) - (a.it.tier || 0) || cats.indexOf(itemCat(a.it)) - cats.indexOf(itemCat(b.it)) || lab(a.it).name.localeCompare(lab(b.it).name);
      return cats.indexOf(itemCat(a.it)) - cats.indexOf(itemCat(b.it)) || (b.it.tier || 0) - (a.it.tier || 0) || lab(a.it).name.localeCompare(lab(b.it).name);
    });
    const cell = i => {
      const it = P.inv[i], c = h('button', 'cell');
      if (it) { const L = lab(it); c.innerHTML = `${L.icon}${L.n > 1 ? `<i>${L.n}</i>` : ''}`; c.title = L.name; if (L.tier !== undefined) c.classList.add('t' + L.tier); if (it.cat === 'book') c.classList.add('book'); c.dataset.i = i; c.onclick = () => show(i); c.onfocusnav = () => show(i); }
      else c.dataset.i = -1;
      c.dataset.nav = 1; grid.appendChild(c);
    };
    let lastCat = null;
    for (const o of rows) {
      if (sort === 'type' && f === 'all') { const c = itemCat(o.it); if (c !== lastCat) { lastCat = c; grid.appendChild(h('div', 'gridhead', `${CHEST_CATS[c][1]} ${CHEST_CATS[c][0]}`)); } }
      cell(o.i);
    }
    if (f === 'all') { if (sort === 'type' && P.inv.length < bagCap()) grid.appendChild(h('div', 'gridhead', '▫️ Empty slots')); for (let i = P.inv.length; i < bagCap(); i++) cell(i); }
    else if (!rows.length) grid.appendChild(h('div', 'gridhead', `No ${CHEST_CATS[f][0].toLowerCase()} in your bag.`));
    left.appendChild(grid);
    const cook = this.btn('🍳 Cooking & Alchemy', () => this.cookingPanel(), 'small');
    left.appendChild(cook);
    if (P.eq.amulet && RINGS[P.eq.amulet.id].realm && G.scene === 'world') left.appendChild(this.btn('🌌 Enter Pocket Realm', () => { this.closeAll(); enterRealm(); }, 'small'));
    wrap.appendChild(left); wrap.appendChild(detail);
    setTimeout(() => { const ok = rows.some(o => o.i === sel); show(ok ? sel : rows.length ? rows[0].i : -1); }, 0);
    return wrap;
  },
  cookingPanel() {
    const d = h('div', 'list');
    d.appendChild(h('p', 'dim', 'Combine ingredients into meals and potions. Can be done anywhere.'));
    for (const r of RECIPES) {
      const ok = hasMats(r.need), O = ITEMS[r.out];
      const row = h('div', 'row' + (ok ? '' : ' off'), `<span class="big">${O.icon}</span><div><b>${O.name}${r.n > 1 ? ' ×' + r.n : ''}</b><small>${O.desc}</small><small>Needs: ${Object.entries(r.need).map(([k, n]) => `${ITEMS[k].icon}${ITEMS[k].name} ${countItem(P, k)}/${n}`).join(', ')}</small></div>`);
      row.appendChild(this.qty(maxCraft(r.need), n => { quietRepeat(n, () => hasMats(r.need) && bagRoomFor(r.out) >= r.n, () => { addItem(P, r.out, r.n); takeMats(r.need); gainXP(2); }, d => `🍳 Made ${d * r.n} × ${O.name}!`); this.cookingPanel(); }, { label: 'Make', key: 'ck:' + r.out }));
      d.appendChild(row);
    }
    this.open('🍳 Cooking & Alchemy', d, { pause: true, id: 'cook' });
    this._reopen = () => this.cookingPanel();
  },
  statsTab() {
    const st = pStats(), d = h('div', 'stats');
    d.innerHTML = `<div class="statgrid">
      <div><b>Class</b>${CLASSES[P.cls].icon} ${CLASSES[P.cls].name}</div><div><b>Level</b>${P.lv}</div>
      <div><b>Max HP</b>${st.maxHp}</div><div><b>Max MP</b>${st.maxMp}</div>
      <div><b>Attack</b>${Math.round(st.atk)}</div><div><b>Defence</b>${Math.round(st.def)}</div>
      <div><b>Crit</b>${Math.round(st.crit * 100)}%</div><div><b>Move speed</b>${st.spd.toFixed(1)}</div>
      <div><b>Attack speed</b>+${Math.round(st.aspd * 100)}%</div><div><b>MP regen</b>${st.mpRegen.toFixed(1)}/s</div>
      <div><b>Guild rank</b>${P.guild.reg ? guildRank() : '—'} (${P.guild.pts} pts)</div><div><b>Monsters defeated</b>${P.kills}</div></div>
      <h4>Attributes ${P.statPts ? `<em>${P.statPts} points to spend</em>` : ''}</h4>`;
    const names = { vit: ['❤️ Vitality', 'Max HP, defence, regen'], str: ['💪 Strength', ['fighter', 'beastmaster', 'shadowblade'].includes(P.cls) ? 'Attack power' : 'A little attack'], agi: ['🌀 Agility', 'Crit, speed, attack speed' + (P.cls === 'archer' || P.cls === 'assassin' ? ', attack power' : '')], int: ['🔮 Intellect', 'Max MP, MP regen' + (P.cls === 'mage' || P.cls === 'chronomancer' ? ', spell power' : P.cls === 'alchemist' || P.cls === 'summoner' ? ', attack power' : '')] };
    for (const k of ['vit', 'str', 'agi', 'int']) {
      const row = h('div', 'row', `<div><b>${names[k][0]}: ${st[k]}</b><small>${names[k][1]} · +${CLASSES[P.cls].grow[k]}/level</small></div>`);
      if (P.statPts > 0) row.appendChild(this.qty(P.statPts, n => { n = Math.min(n, P.statPts); P.statPts -= n; P.stats[k] += n; AUDIO.sfx('levelup', 0.5); UI.msg(`+${n} ${names[k][0]}`, '#8fe38f'); this.refresh(); }, { label: 'Add', key: 'st:' + k }));
      d.appendChild(row);
    }
    return d;
  },
  skillsTab() {
    const d = h('div', 'list');
    d.appendChild(h('p', 'dim', `Equip up to 4 skills. Skills level up as you use them (max Lv ${SKILL_MAX_LV}). ${P.cls === 'mage' ? 'Find Grimoires to learn new elemental spells.' : 'Find Manuals to learn new techniques.'}`));
    const slots = h('div', 'slotrow');
    P.slots.forEach((id, i) => { const b = h('button', 'eqslot', id ? `${SKILLS[id].icon}<small>${SKILLS[id].name}</small>` : `<span>—</span><small>Slot ${i + 1}</small>`); b.dataset.nav = 1; b.onclick = () => { P.slots[i] = null; this.refresh(); }; slots.appendChild(b); });
    d.appendChild(slots);
    const ids = Object.keys(P.skills);
    for (const id of ids) {
      const s = P.skills[id], sk = skillAt(id, s.lv), S = SKILLS[id];
      const elTag = S.element ? `<span style="color:${rgbCss(EL[S.element].col)}">${EL[S.element].name}</span> · ` : '';
      const row = h('div', 'row', `<span class="big">${S.icon}</span><div><b>${S.name} <small>Lv ${s.lv}</small></b><small>${elTag}${S.desc}</small>
        <small>MP ${sk.mp} · CD ${sk.cd.toFixed(1)}s${sk.pow ? ` · Power ${Math.round(sk.pow * 100)}%` : ''}${sk.r ? ` · Area ${sk.r.toFixed(1)}m` : ''}${sk.n > 1 ? ` · ×${sk.n}` : ''}</small>
        <div class="bar sxp"><div style="width:${s.lv >= SKILL_MAX_LV ? 100 : s.xp / skillXpNeed(s.lv) * 100}%"></div></div><small class="dim">${skillMilestoneText(id)}</small></div>`);
      const eqd = P.slots.indexOf(id);
      if (eqd >= 0) row.appendChild(h('span', 'tag', `Slot ${eqd + 1}`));
      else row.appendChild(this.btn('Equip', () => { let i = P.slots.indexOf(null); if (i < 0) i = 3; P.slots[i] = id; this.refresh(); }, 'small'));
      d.appendChild(row);
    }
    return d;
  },
  beastsTab() {
    const d = h('div', 'list');
    if (P.cls !== 'beastmaster') { d.appendChild(h('p', 'dim', 'Only Beastmasters can contract monsters. Beast Tomes and Evolution Codices you find can be sold to Beastmasters at shops.')); return d; }
    d.appendChild(h('p', 'dim', `Weaken a monster below 40% HP, then press ${this.padMode ? 'L1' : 'F'} near it to contract it. Up to 3 beasts. Beasts share 70% of all XP and each can learn up to 3 skills of their own element.`));
    if (!P.pets.length) d.appendChild(h('p', '', 'You have no contracted beasts yet.'));
    for (const pd of P.pets) {
      const st = monStats(pd.type, pd.lv, pd.evolved), E = EVOLUTIONS[pd.type], e = petEnt(pd);
      const card = h('div', 'beast');
      card.innerHTML = `<div class="btitle"><span class="big">${EL[pd.element].icon}</span><div><b>${esc(pd.name)}</b> <small>Lv ${pd.lv} · ${EL[pd.element].name} ${evoStage(pd.evolved) ? evoStep(pd.type, evoStage(pd.evolved)).to : MONSTERS[pd.type].name} · ${'★'.repeat(evoStage(pd.evolved))}${'☆'.repeat(evoMax(pd.type) - evoStage(pd.evolved))}</small>
        <small>HP ${e ? Math.round(e.hp) : 0}/${st.maxHp} · ATK ${Math.round(st.atk)} · DEF ${Math.round(st.def)}</small>
        <div class="bar sxp"><div style="width:${pd.xp / petXpNeed(pd.lv) * 100}%"></div></div></div></div>
        <div class="bskills">${pd.skills.map(s => `<span class="tag">${SKILLS[s].icon} ${SKILLS[s].name}</span>`).join('') || '<span class="dim">No skills</span>'} <span class="dim">(${pd.skills.length}/3)</span></div>`;
      const evo = h('div', 'evo');
      const nx = evoStage(pd.evolved) + 1, NE = evoStep(pd.type, nx);
      if (!NE) evo.innerHTML = '<span class="dim">Fully evolved — the final form ✨</span>';
      else if (evoStage(P.evoKnown[pd.type]) < nx && evoStep(pd.type, nx).mythic) evo.innerHTML = `<span style="color:#ff8af0">✦ A hidden Mythic evolution exists (${evoStep(pd.type, nx).to.split(' — ')[0]}). Its codex lies only in the guardians' hoards on dungeon floors 70 and deeper.</span>`;
      else if (evoStage(P.evoKnown[pd.type]) < nx) evo.innerHTML = `<span class="dim">Next evolution (stage ${nx}/${evoMax(pd.type)}) unknown — read another Evolution Codex: ${MONSTERS[pd.type].name}. World bosses drop them.</span>`;
      else {
        const E = NE;
        const need = Object.entries(E.mats).map(([k, n]) => `${ITEMS[k].icon}${countItem(P, k)}/${n}`).join(' ');
        evo.innerHTML = `<span>Stage ${nx}: evolves into <b>${esc(evoName(pd.type, pd.element, nx))}</b> at Lv ${E.lv}. Needs ${need}</span>`;
        const can = pd.lv >= E.lv && hasMats(E.mats);
        const b = this.btn('Evolve', () => { if (evolvePet(pd)) this.refresh(); else UI.msg('Requirements not met.', '#ff9a9a'); }, can ? 'gold' : 'off'); evo.appendChild(b);
      }
      card.appendChild(evo);
      const acts = h('div', 'acts');
      const inp = h('input', 'name small'); inp.value = pd.name; inp.maxLength = 18; inp.dataset.nav = 1; inp.style.cssText = 'width:150px;font-size:14px;padding:5px 8px;margin:3px'; acts.appendChild(inp);
      acts.appendChild(this.btn('Rename', () => { const n = inp.value.trim(); if (n) { pd.name = n.slice(0, 18); if (e) e.name = pd.name; this.refresh(); } }, 'small'));
      if (pd.skills.length) acts.appendChild(this.btn('Forget skill', () => { pd.skills.pop(); this.refresh(); }, 'small'));
      const rel = this.btn('Release', () => { if (!rel._armed) { rel._armed = true; rel.textContent = `Really release ${pd.name}?`; return; } P.pets = P.pets.filter(x => x !== pd); refreshPets(); this.refresh(); }, 'small danger'); acts.appendChild(rel);
      card.appendChild(acts);
      d.appendChild(card);
    }
    return d;
  },
  questsTab() {
    const d = h('div', 'list');
    d.appendChild(h('p', 'dim', `Guild rank: <b>${P.guild.reg ? guildRank() : 'Not registered'}</b> · ${P.guild.pts} points. Take quests at any Adventurers' Guild (max 3).`));
    if (!P.quests.length) d.appendChild(h('p', '', 'No active quests.'));
    for (const q of P.quests) { const prog = q.type === 'gather' ? Math.min(countItem(P, q.target), q.n) : q.prog; d.appendChild(h('div', 'row', `<span class="big">${q.type === 'hunt' ? '⚔️' : '🌿'}</span><div><b>${q.title}</b><small>${q.desc}</small><small>Progress ${prog}/${q.n} · Reward ${q.gold}g, ${q.xp} XP, ${q.pts} guild pts</small></div>`)); }
    if (P.cls === 'beastmaster' || Object.keys(P.evoKnown).length) d.appendChild(h('p', 'dim', 'Evolutions known: ' + (Object.keys(P.evoKnown).map(k => MONSTERS[k].name).join(', ') || 'none')));
    return d;
  },
  mapTab() {
    const d = h('div', 'mapwrap'); const c = document.createElement('canvas'); c.width = c.height = 520; d.appendChild(c);
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.drawImage(this.biomeMap, 0, 0, 520, 520);
    ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
    for (const cc of CITIES) { const [x, y] = this.w2m(cc.x, cc.z, 520); ctx.fillText('🏰', x, y + 5); ctx.fillStyle = '#000'; ctx.fillText(cc.name, x + 1, y - 11); ctx.fillStyle = '#fff'; ctx.fillText(cc.name, x, y - 12); }
    const seen = new Set(); for (const [b, bx, bz] of BIOME_CENTERS) { if (seen.has(b)) continue; seen.add(b); const [x, y] = this.w2m(bx, bz + 30, 520); ctx.font = 'italic 12px serif'; ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillText(BIOMES[b].name, x, y); }
    const px = G.scene === 'world' ? P.x : G.returnPos?.[0] || 0, pz = G.scene === 'world' ? P.z : G.returnPos?.[1] || 0;
    const [x, y] = this.w2m(px, pz, 520); ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    d.appendChild(h('p', 'dim', 'Monsters grow stronger the further you travel from the forest where you woke up. Cities: Elderwood (start), Sunreach (east desert), Frosthollow (north snow), Stonepeak (west mountains).'));
    return d;
  },

  // ---------- dialogue & shops ----------
  talk(npc) {
    const lines = npc.role === 'villager' ? [...TALK_GENERIC, ...TALK_RACE[npc.race]] : [...TALK_RACE[npc.race], ...TALK_GENERIC];
    const line = lines[(Math.random() * lines.length) | 0];
    const greet = npc.role !== 'villager' ? `Welcome to the ${SHOP_TYPES[npc.role].name}! ` : '';
    const d = h('div', 'dialog');
    d.appendChild(h('div', 'speaker', `${RACES[npc.race].name !== 'Human' ? RACES[npc.race].name + ' · ' : ''}${npc.role === 'villager' ? 'Villager' : SHOP_TYPES[npc.role].name}`));
    d.appendChild(h('p', 'line', esc(greet + line)));
    const acts = h('div', 'acts');
    if (npc.role !== 'villager') acts.appendChild(this.btn(`${SHOP_TYPES[npc.role].sign} ${npc.role === 'inn' ? 'Rest' : npc.role === 'guild' ? 'Guild services' : npc.role === 'estate' ? 'Property' : 'Trade'}`, () => this.openShop(npc.role, npc.city)));
    acts.appendChild(this.btn('Chat', () => this.talk(npc)));
    acts.appendChild(this.btn('Goodbye', () => this.closeAll()));
    d.appendChild(acts);
    this.open(`💬 ${esc(npc.name)}`, d, { id: 'talk', pause: true });
  },
  openShop(type, city) {
    this._reopen = () => this.openShop(type, city);
    const fn = { inn: () => this.innPanel(city), potion: () => this.tradePanel(type, city), armor: () => this.tradePanel(type, city), weapon: () => this.tradePanel(type, city), general: () => this.tradePanel(type, city), carpenter: () => this.tradePanel(type, city), magic: () => this.tradePanel(type, city), guild: () => this.guildPanel(city), estate: () => this.estatePanel(city) }[type];
    fn();
  },
  innPanel(city) {
    const cost = 15 + CITIES.indexOf(city) * 10;
    const d = h('div', 'list');
    d.appendChild(h('p', '', `A warm bed, a hot meal, and your beasts get a good brushing. Resting restores everything, revives fainted beasts, skips to morning, saves your game and makes this inn the place you wake up if you fall.`));
    d.appendChild(this.btn(`🛏️ Rest for ${cost}g`, () => { if (P.gold < cost) { UI.msg('Not enough gold.', '#ff9a9a'); return; } P.gold -= cost; P.lastInn = city.id; this.closeAll(); restAtInn(); }, 'gold'));
    d.appendChild(this.btn('💾 Just save', () => { P.lastInn = city.id; saveGame(); UI.msg('Game saved.', '#8fe38f'); }));
    this.open(`🛏️ ${city.name} Inn`, d, { pause: true, id: 'shop' });
  },
  shopStock(type, city) {
    const out = []; const tiers = city.tiers;
    if (type === 'potion') { for (const id of ['hp_potion', 'mp_potion', 'hp_potion2', 'mp_potion2', 'antidote', 'beast_treat']) out.push({ id, price: ITEMS[id].buy }); }
    if (type === 'general') { for (const id of ['raw_meat', 'healing_herb', 'mushroom', 'berries', 'timber', 'stone_chunk', 'seed_wheat', 'seed_herb', 'seed_berry', 'seed_sun', 'seed_pumpkin', 'seed_moon', 'seed_frost', 'seed_glow', ...(typeof EXTRA_SEEDS !== 'undefined' ? EXTRA_SEEDS : [])]) out.push({ id, price: ITEMS[id].buy || ITEMS[id].value * 3 }); }
    if (type === 'carpenter') { out.push({ id: 'timber', price: ITEMS.timber.buy }); out.push({ id: 'stone_chunk', price: ITEMS.stone_chunk.buy }); out.push({ id: 'iron_ore', price: ITEMS.iron_ore.buy }); for (const m of DECOR_SHOP[city.id] || []) out.push({ id: m, price: ITEMS[m].buy }); for (const f in FURNITURE) if (typeof furnUnlocked !== 'function' || furnUnlocked(f)) out.push({ furn: f, price: FURNITURE[f].price, mats: FURNITURE[f].mats }); }
    if (type === 'weapon' || type === 'armor') for (const id of ['coal', 'leather', 'iron_ore']) out.push({ id, price: ITEMS[id].buy || ITEMS[id].value * 3 });
    if (type === 'weapon') { for (const t of tiers) for (const w of CLASS_WEAPONS[P.cls].concat(['sword', 'bow', 'staff', 'whip']).filter((v, i, a) => a.indexOf(v) === i).slice(0, 10)) { const pv = makeWeapon(w, t, mulberry(city.x + G.day * 13 + t * 7 + w.length)); out.push({ obj: () => JSON.parse(JSON.stringify(Object.assign({}, pv, { uid: _equipUid++ }))), preview: pv }); } }
    if (type === 'armor') { for (const t of tiers) for (const s of ['head', 'body', 'feet', 'acc', 'shield']) { const pv = makeArmor(s, t, mulberry(city.z + G.day * 17 + t * 5 + s.length)); out.push({ obj: () => JSON.parse(JSON.stringify(Object.assign({}, pv, { uid: _equipUid++ }))), preview: pv }); } for (const r in RINGS) out.push({ ring: r, price: RINGS[r].price }); }
    if (type === 'magic') { const rnd = mulberry(city.z * 3 + G.day); const ids = Object.keys(SKILLS).filter(k => SKILLS[k].book); for (let i = 0; i < 7; i++) { const id = ids[(rnd() * ids.length) | 0]; const b = makeBook('skill', id); out.push({ obj: () => makeBook('skill', id), preview: b, price: b.value * 4 }); }
      const bs = Object.keys(SKILLS).filter(k => SKILLS[k].cls === 'beast' && !SKILLS[k].dungeon); for (let i = 0; i < 3; i++) { const id = bs[(rnd() * bs.length) | 0]; const b = makeBook('beast', id); out.push({ obj: () => makeBook('beast', id), preview: b, price: b.value * 4 }); }
      const ev = Object.keys(EVOLUTIONS)[(rnd() * Object.keys(EVOLUTIONS).length) | 0]; const eb = makeBook('evo', ev); out.push({ obj: () => makeBook('evo', ev), preview: eb, price: eb.value * 5 }); }
    return out;
  },
  tradePanel(type, city, mode = this._tradeMode || 'buy') {
    this._tradeMode = mode;
    const S = SHOP_TYPES[type];
    const d = h('div', 'trade');
    const tabs = h('div', 'subtabs');
    tabs.appendChild(this.btn('Buy', () => { this._tradeMode = 'buy'; this.openShop(type, city); }, mode === 'buy' ? 'on' : ''));
    tabs.appendChild(this.btn('Sell', () => { this._tradeMode = 'sell'; this.openShop(type, city); }, mode === 'sell' ? 'on' : ''));
    if (type === 'weapon' || type === 'armor') { tabs.appendChild(this.btn('⚒️ Anvil', () => this.smithPanel())); tabs.appendChild(this.btn('🔱 Master Forge', () => this.forgePanel(type, city))); }
    if (type === 'potion') tabs.appendChild(this.btn('⚗️ Alchemy', () => this.alchemyPanel()));
    if (type === 'general') tabs.appendChild(this.btn('Sell all junk', () => { let g = 0; for (let i = P.inv.length - 1; i >= 0; i--) { const it = P.inv[i]; if (typeof it.id === 'string' && ITEMS[it.id] && ITEMS[it.id].cat === 'material' && !['crystal', 'timber', 'stone_chunk', 'iron_ore', 'silver_ore', 'golem_core', 'slime_gel', 'wolf_fang', 'wolf_pelt', 'bear_claw', 'bear_hide', 'boar_tusk', 'wisp_essence', 'coal', 'mithril_ore', 'leather', 'iron_ingot', 'steel_ingot', 'silver_ingot', 'mithril_ingot', 'dragon_scale', 'deer_hide', 'rabbit_fur'].includes(it.id)) { g += ITEMS[it.id].value * it.n; P.inv.splice(i, 1); } } P.gold += g; UI.msg(`Sold junk for ${g}g.`, '#ffd34a'); this.openShop(type, city); }));
    d.appendChild(tabs);
    d.appendChild(h('div', 'baginfo', `💰 ${P.gold}g · Bag ${P.inv.length}/${bagCap()}`));
    const list = h('div', 'list');
    if (mode === 'buy') {
      for (const s of this.shopStock(type, city)) {
        let icon, name, desc, price;
        if (s.id) { const I = ITEMS[s.id]; icon = I.icon; name = I.name; desc = I.desc; price = s.price; }
        else if (s.furn) { const F = FURNITURE[s.furn]; icon = F.icon; name = F.name; desc = (F.desc || 'Furniture for your home.') + ` (Owned: ${P.furnInv[s.furn] || 0})` + (F.mats ? ` · Also needs ${Object.entries(F.mats).map(([k, n]) => `${ITEMS[k].icon}${ITEMS[k].name} ${countItem(P, k)}/${n}`).join(', ')}` : ''); price = s.price; }
        else if (s.ring) { const R = RINGS[s.ring]; icon = R.icon; name = R.name; desc = R.desc; price = R.price; }
        else { const pv = s.preview; icon = pv.icon; name = pv.name; desc = pv.desc || equipDesc(pv); price = s.price || Math.round(pv.value * 2.5); if (pv.cat === 'equip') desc += ' · ' + compareEquip(pv); }
        const row = h('div', 'row' + (P.gold < price ? ' off' : ''), `<span class="big">${icon}</span><div><b>${esc(name)}</b><small>${desc}</small></div><span class="price">${price}g</span>`);
        if (s.id || s.furn) {
          const cap = Math.floor(P.gold / price), max = s.id ? Math.min(cap, bagRoomFor(s.id)) : Math.min(cap, s.mats ? maxCraft(s.mats) : 999);
          row.appendChild(this.qty(max, n => {
            if (s.id) { const left = addItem(P, s.id, n); n -= left; if (left) UI.msg('Bag full!', '#ff9a9a'); }
            else { if (s.mats) for (let k = 0; k < n; k++) takeMats(s.mats); P.furnInv[s.furn] = (P.furnInv[s.furn] || 0) + n; }
            if (n > 0) { P.gold -= price * n; AUDIO.sfx('coin'); UI.msg(`Bought ${n}× ${name} for ${fmtNum(price * n)}g.`, '#8fe38f'); }
            this.openShop(type, city);
          }, { label: 'Buy', each: price, key: 'b:' + (s.id || s.furn) }));
          list.appendChild(row); continue;
        }
        row.appendChild(this.btn('Buy', () => {
          if (P.gold < price) { UI.msg('Not enough gold.', '#ff9a9a'); return; }
          let ok;
          if (s.id) ok = addItem(P, s.id, 1) === 0;
          else if (s.furn) { if (s.mats && !hasMats(s.mats)) { UI.msg('You need the listed materials to have this made.', '#ff9a9a'); return; } if (s.mats) takeMats(s.mats); P.furnInv[s.furn] = (P.furnInv[s.furn] || 0) + 1; ok = true; }
          else if (s.ring) ok = addItem(P, { cat: 'ring', id: s.ring, uid: _equipUid++ }) === 0;
          else ok = addItem(P, s.obj()) === 0;
          if (!ok) { UI.msg('Bag full!', '#ff9a9a'); return; }
          P.gold -= price; AUDIO.sfx('coin'); UI.msg(`Bought ${name}.`, '#8fe38f'); this.openShop(type, city);
        }, 'small'));
        list.appendChild(row);
      }
    } else {
      const mult = type === 'potion' ? 1 : 1; // all shops buy everything; specialists pay more for their goods
      P.inv.forEach((it, i) => {
        const L = this.itemLabel(it); let v = itemValue(it);
        if ((type === 'potion' && L.cat === 'ingredient') || ((type === 'armor' || type === 'weapon') && it.cat === 'equip') || (type === 'magic' && it.cat === 'book')) v = Math.round(v * 1.3);
        v = Math.max(1, Math.round(v * mult));
        const row = h('div', 'row', `<span class="big">${L.icon}</span><div><b>${esc(L.name)}${L.n > 1 ? ' ×' + L.n : ''}</b><small>${v}g each</small></div>`);
        if (isStack(it.id)) {
          const total = countItem(P, it.id);
          if (P.inv.findIndex(x => x.id === it.id) !== i) return; // one row per item type
          row.querySelector('b').textContent = `${L.name}${total > 1 ? ' ×' + fmtNum(total) : ''}`;
          row.appendChild(this.qty(total, n => { removeItem(P, it.id, n); P.gold += v * n; AUDIO.sfx('coin'); UI.msg(`Sold ${n}× ${L.name} for ${fmtNum(v * n)}g.`, '#ffd34a'); this.openShop(type, city); }, { label: 'Sell', each: v, cls: '', key: 's:' + it.id, start: total }));
        } else row.appendChild(this.btn(`Sell · ${fmtNum(v)}g`, () => { P.inv.splice(i, 1); P.gold += v; AUDIO.sfx('coin'); this.openShop(type, city); }, 'small'));
        list.appendChild(row);
      });
      if (!P.inv.length) list.appendChild(h('p', 'dim', 'Nothing to sell.'));
    }
    d.appendChild(list);
    this.open(`${S.sign} ${S.name} — ${city.name}`, d, { pause: true, id: 'shop', wide: true });
  },
  guildPanel(city, tab = 'quests') {
    const d = h('div', 'list');
    if (!P.guild.reg) {
      d.appendChild(h('p', '', `"Welcome, traveller! Register as an adventurer to take quests and earn rank. It's free — we just need your name." `));
      d.appendChild(this.btn(`📜 Register as ${esc(P.name)}`, () => { P.guild.reg = true; UI.toast('Registered! Rank F Adventurer', '#7fd4ff'); this.guildPanel(city); }, 'gold'));
      this.open(`📜 Adventurers' Guild — ${city.name}`, d, { pause: true, id: 'shop' }); return;
    }
    const rank = guildRank(), ri = rankIndex(rank), next = GUILD_RANKS[ri + 1];
    d.appendChild(h('p', '', `Rank <b>${rank}</b> · ${P.guild.pts} pts${next ? ` (next rank ${next.r} at ${next.pts})` : ' (max rank!)'}`));
    // turn-ins
    for (const q of [...P.quests]) {
      const done = q.type === 'hunt' ? q.prog >= q.n : countItem(P, q.target) >= q.n;
      if (!done) continue;
      d.appendChild(this.btn(`✅ Turn in: ${q.title} (+${q.gold}g)`, () => {
        if (q.type === 'gather') removeItem(P, q.target, q.n);
        P.gold += q.gold; gainXP(q.xp); P.guild.pts += q.pts; achEvent('quest'); P.quests = P.quests.filter(x => x !== q);
        const nr = guildRank(); if (nr !== rank) UI.toast(`🎖️ Promoted to Rank ${nr}!`, '#7fd4ff');
        UI.msg(`Quest complete! +${q.gold}g +${q.xp} XP`, '#7fd4ff'); this.guildPanel(city);
      }, 'gold'));
    }
    if (!city.board || city.boardDay !== G.day) { city.board = genQuests(city); city.boardDay = G.day; }
    d.appendChild(h('h4', '', `Quest board (refreshes daily) — ${P.quests.length}/3 active`));
    for (const q of city.board) {
      const taken = P.quests.some(x => x.qid === q.qid) || q.taken;
      const row = h('div', 'row' + (taken ? ' off' : ''), `<span class="big">${q.type === 'hunt' ? '⚔️' : '🌿'}</span><div><b>${q.title}</b><small>${q.desc}</small><small>${q.gold}g · ${q.xp} XP · ${q.pts} pts</small></div>`);
      if (!taken) row.appendChild(this.btn('Accept', () => { if (P.quests.length >= 3) { UI.msg('You can only hold 3 quests.', '#ff9a9a'); return; } P.quests.push(Object.assign({}, q)); q.taken = true; this.guildPanel(city); }, 'small'));
      d.appendChild(row);
    }
    d.appendChild(h('h4', '', 'Material exchange'));
    d.appendChild(this.btn('Sell all monster materials (+20%)', () => {
      let g = 0; for (let i = P.inv.length - 1; i >= 0; i--) { const it = P.inv[i]; if (typeof it.id === 'string' && ['slime_gel', 'wolf_pelt', 'wolf_fang', 'boar_tusk', 'bear_hide', 'bear_claw', 'golem_core', 'wisp_essence', 'deer_hide', 'rabbit_fur'].includes(it.id)) { g += Math.round(ITEMS[it.id].value * 1.2) * it.n; P.inv.splice(i, 1); } }
      P.gold += g; UI.msg(`The guild paid ${g}g.`, '#ffd34a'); this.guildPanel(city);
    }));
    this.open(`📜 Adventurers' Guild — ${city.name}`, d, { pause: true, id: 'shop', wide: true });
  },
  estatePanel(city) {
    const d = h('div', 'list'); const owned = !!P.houses[city.id];
    const rk = P.guild.reg ? guildRank() : null, okRank = rk && rankIndex(rk) >= rankIndex(HOUSE_REQ.rank), okLv = P.lv >= HOUSE_REQ.level;
    d.appendChild(h('p', '', owned ? `You own a house in ${city.name}. Sleep in your own bed for free and make this city your home.` : `A cosy house just off the plaza in ${city.name}. Price: <b>${city.housePrice}g</b>.<br>Requirements: Level ${HOUSE_REQ.level} ${okLv ? '✅' : '❌'} · Guild rank ${HOUSE_REQ.rank} or higher ${okRank ? '✅' : '❌'}`));
    if (!owned) d.appendChild(this.btn(`🏠 Buy house (${city.housePrice}g)`, () => {
      if (!okLv || !okRank) { UI.msg('You don\'t meet the requirements yet.', '#ff9a9a'); return; }
      if (P.gold < city.housePrice) { UI.msg('Not enough gold.', '#ff9a9a'); return; }
      P.gold -= city.housePrice; P.houses[city.id] = { items: [] }; P.furnInv.bed = (P.furnInv.bed || 0) + 1; P.furnInv.chest = (P.furnInv.chest || 0) + 1;
      if (!P.homeCity) P.homeCity = city.id;
      UI.toast(`🏡 You bought a house in ${city.name}!`, '#ffd34a'); UI.msg('A free bed and storage chest are waiting. Enter through the house door.', '#ffd34a'); this.estatePanel(city);
    }, 'gold'));
    if (owned) d.appendChild(this.btn(P.homeCity === city.id ? '⭐ This is your home city' : '⭐ Make this my home city', () => { P.homeCity = city.id; UI.msg(`${city.name} is now your home. You'll return here if you fall.`, '#ffd34a'); this.estatePanel(city); }));
    d.appendChild(h('p', 'dim', 'Tip: The Armourer sells storage rings, and the legendary (and very expensive) Pocket Realm Amulet — a private world you can build anywhere.'));
    this.open(`🏠 Estate Office — ${city.name}`, d, { pause: true, id: 'shop' });
  },
  storagePanel() {
    const d = h('div', 'trade'); const cap = 120;
    d.appendChild(h('div', 'baginfo', `Chest ${P.storage.length}/${cap} · Bag ${P.inv.length}/${bagCap()}`));
    const cols = h('div', 'twocol'); const a = h('div', 'list'), b = h('div', 'list');
    a.appendChild(h('h4', '', '🎒 Bag')); b.appendChild(h('h4', '', '🧰 Chest'));
    P.inv.forEach((it, i) => { const L = this.itemLabel(it); const r = h('div', 'row', `<span class="big">${L.icon}</span><div><b>${esc(L.name)}${L.n > 1 ? ' ×' + L.n : ''}</b></div>`); r.appendChild(this.btn('→', () => { if (P.storage.length >= cap) return; P.inv.splice(i, 1); const ex = ITEMS[it.id] && P.storage.find(s => s.id === it.id); if (ex) ex.n += it.n; else P.storage.push(it); this.storagePanel(); }, 'small')); a.appendChild(r); });
    P.storage.forEach((it, i) => { const L = this.itemLabel(it); const r = h('div', 'row', `<span class="big">${L.icon}</span><div><b>${esc(L.name)}${L.n > 1 ? ' ×' + L.n : ''}</b></div>`); r.appendChild(this.btn('←', () => { const st = !!ITEMS[it.id]; const left = st ? addItem(P, it.id, it.n) : addItem(P, it); if (left === 0) P.storage.splice(i, 1); else if (st) it.n = left; this.storagePanel(); }, 'small')); b.appendChild(r); });
    cols.appendChild(a); cols.appendChild(b); d.appendChild(cols);
    this.open('🧰 Storage Chest', d, { pause: true, id: 'storage', wide: true });
  },
  buildPanel() {
    this._reopen = () => this.buildPanel();
    const d = h('div', 'list');
    const realm = G.scene === 'realm';
    d.appendChild(h('p', 'dim', `Pick something, then ${this.padMode ? '✕ to place, R1 rotate, ○ cancel' : 'click to place, R to rotate, right-click to cancel'}.`));
    d.appendChild(this.btn('🧹 Remove tool', () => { G.place = { remove: true }; this.closeAll(); }));
    d.appendChild(h('h4', '', '🪑 Your furniture (buy more at a Carpenter)'));
    const fr = h('div', 'chips');
    for (const f in FURNITURE) { const n = P.furnInv[f] || 0; if (!n) continue; const b = this.btn(`${FURNITURE[f].icon} ${FURNITURE[f].name} ×${n}`, () => { G.place = { k: 'f', id: f, rot: 0 }; this.closeAll(); }, 'chip'); fr.appendChild(b); }
    if (!fr.children.length) fr.appendChild(h('span', 'dim', 'None — visit a Carpenter.'));
    d.appendChild(fr);
    if (realm) {
      d.appendChild(h('h4', '', '🧱 Build pieces (cost materials + gold)'));
      const br = h('div', 'chips');
      for (const k in BUILD_PIECES) { if (typeof pieceUnlocked === 'function' && !pieceUnlocked(k)) continue; const B = BUILD_PIECES[k]; const ok = hasMats(B.cost) && P.gold >= B.gold; const b = this.btn(`${B.icon} ${B.name}<small>${Object.entries(B.cost).map(([m, n]) => `${ITEMS[m].icon}${n}`).join(' ')} ${B.gold}g</small>`, () => { G.place = { k: 'b', id: k, rot: 0 }; this.closeAll(); }, 'chip' + (ok ? '' : ' off')); br.appendChild(b); }
      d.appendChild(br);
      const L = P.realm.level, N = REALM_LEVELS[L + 1];
      d.appendChild(h('h4', '', `🌌 Realm size: ${REALM_LEVELS[L].r * 2}m (level ${L + 1}/${REALM_LEVELS.length})`));
      if (N && N.npc) d.appendChild(h('p', 'dim', '🧙 Talk to Orrin the Realmwright (by the portal) to expand the realm further.'));
      if (N && !N.npc) { d.appendChild(h('p', '', `Expand to ${N.r * 2}m: ${Object.entries(N.cost).map(([m, n]) => `${ITEMS[m].icon}${ITEMS[m].name} ${countItem(P, m)}/${n}`).join(', ')} + ${N.gold}g`)); d.appendChild(this.btn('Expand realm', () => { if (upgradeRealm()) this.buildPanel(); }, hasMats(N.cost) && P.gold >= N.gold ? 'gold' : 'off')); }
    }
    this.open(realm ? '🌌 Build your Realm' : '🏡 Decorate', d, { pause: true, id: 'build', wide: true });
  },

  // ---------- creation flow ----------
  title() {
    const s = null;
    const d = h('div', 'title');
    d.innerHTML = `<h1>Reborn in Another World</h1><h2>An Isekai Adventure</h2>`;
    const acts = h('div', 'acts col');
    if (s) acts.appendChild(this.btn(`▶ Continue — ${esc(s.P.name)} (Lv ${s.P.lv} ${CLASSES[s.P.cls].name})`, () => { this.closeAll(); startFromSave(s); }, 'gold big'));
    const ng = this.btn('✦ New Game', () => { if (s && !ng._armed) { ng._armed = true; ng.textContent = 'Start over? Your save is replaced when you next save. Click again.'; return; } this.creation(); }, 'big'); acts.appendChild(ng);
    d.appendChild(acts);
    d.appendChild(h('p', 'dim', 'Keyboard & mouse or a DualSense/Xbox controller. Best in full screen.'));
    this.open('', d, { id: 'title' });
    $('#modal .close').style.display = 'none'; $('#modal .panel').classList.add('titlepanel');
  },
  creation() {
    const look = this._look || (this._look = { skin: 0xf0c8a0, hair: 0x4a2e1a, hairStyle: 0, fem: false, eye: 0x3a6ad0 });
    const d = h('div', 'create');
    d.innerHTML = `<p class="story">You open your eyes. Sunlight filters through unfamiliar trees. The last thing you remember is… nothing. Not even your own name.<br><br>A soft voice echoes in your mind: <i>"Who are you?"</i></p>`;
    const nm = h('input', 'name'); nm.placeholder = 'Your name'; nm.maxLength = 16; nm.value = this._name || ''; nm.dataset.nav = 1;
    nm.oninput = () => this._name = nm.value; d.appendChild(nm);
    const opt = (label, values, key, fmt) => {
      const row = h('div', 'optrow', `<span>${label}</span>`);
      values.forEach(v => { const b = this.btn(fmt(v), () => { look[key] = v; updatePreview(); this.creation(); }, 'swatch' + (look[key] === v ? ' on' : '')); if (typeof v === 'number' && key !== 'hairStyle') b.style.background = '#' + v.toString(16).padStart(6, '0'); row.appendChild(b); });
      d.appendChild(row);
    };
    opt('Body type', [false, true], 'fem', v => v ? '♀ Feminine' : '♂ Masculine');
    d.appendChild(h('p', 'dim small preview-tip', 'Your character is shown on the left (top on a phone held upright) — drag it to turn it around.'));
    opt('Skin', [0xffe0c8, 0xf0c8a0, 0xd8a878, 0xa87850, 0x7a5232], 'skin', () => '');
    opt('Hair', [0x1a1a1a, 0x4a2e1a, 0xc08a3a, 0xf0e0a0, 0xe0e0e8, 0xc03030, 0x3a6ad0, 0xf090c0, 0x40a060], 'hair', () => '');
    opt('Style', [0, 1, 2, 3], 'hairStyle', v => ['Short', 'Long', 'Tail', 'Spiky'][v]);
    opt('Eyes', [0x3a6ad0, 0x3a9a5a, 0x8a5a2a, 0x9a3ad0, 0xd04040, 0xd0a030], 'eye', () => '');
    d.appendChild(this.btn('Next: Choose your class →', () => { if (!nm.value.trim()) { nm.focus(); nm.classList.add('err'); return; } this._name = nm.value.trim(); this.classPick(); }, 'gold big'));
    const updatePreview = () => { this._prevCls = null; const old = G.preview; G.preview = buildHumanoid({ ...look, outfit: 0x8a8070, outfit2: 0x4a4038, weapon: null }); if (old) freeNode(old); };
    if (!G.preview || this._prevCls) updatePreview();
    this.open('Who are you?', d, { id: 'create' }); $('#modal .close').style.display = 'none'; $('#modal').classList.add('side');
  },
  classPick() {
    const d = h('div', 'classes');
    for (const k in CLASSES) {
      const C = CLASSES[k];
      const sel = (this._clsSel || 'fighter') === k;
      const b = this.btn(`<span class="big">${C.icon}</span><b>${C.name}</b><small>${C.desc}</small><small class="dim">VIT ${C.base.vit} · STR ${C.base.str} · AGI ${C.base.agi} · INT ${C.base.int}</small>`, () => {
        if (this._clsSel === k && !TOUCH.recent()) { this._cls = k; this._picked = []; this.skillPick(); return; } // second click on desktop = continue
        this._clsSel = k; this.classPick();
      }, 'classcard' + (sel ? ' on' : ''));
      b.onfocusnav = () => { if (this._prevCls === k) return; this._prevCls = k; const old = G.preview; G.preview = buildHumanoid(playerLookOpts(this._look, k, null)); if (old) freeNode(old); };
      b.onmouseenter = b.onfocusnav; d.appendChild(b);
    }
    { const k = this._clsSel || 'fighter'; if (this._prevCls !== k) { this._prevCls = k; const old = G.preview; G.preview = buildHumanoid(playerLookOpts(this._look, k, null)); if (old) freeNode(old); } }
    const k0 = this._clsSel || 'fighter';
    d.appendChild(this.btn(`Continue as ${CLASSES[k0].icon} ${CLASSES[k0].name} →`, () => { this._cls = k0; this._picked = []; this.skillPick(); }, 'gold big'));
    d.appendChild(this.btn('← Back', () => { this._prevCls = null; this.creation(); }, 'small'));
    this.open('Choose your class', d, { id: 'create' }); $('#modal .close').style.display = 'none';
  },
  skillPick() {
    const C = CLASSES[this._cls], picked = this._picked;
    const d = h('div', 'skillpick');
    d.appendChild(h('p', '', `The voice speaks again: <i>"Two gifts, from the ${C.name}'s pool. Choose wisely."</i> (${picked.length}/2)`));
    const grid = h('div', 'skgrid');
    for (const id of C.pool) {
      const S = SKILLS[id], on = picked.includes(id);
      grid.appendChild(this.btn(`<span class="big">${S.icon}</span><b>${S.name}</b><small>${S.desc}</small><small class="dim">${S.mp ? 'MP ' + S.mp + ' · ' : ''}CD ${S.cd}s${S.element ? ' · ' + EL[S.element].name : ''}</small>`, () => {
        if (on) picked.splice(picked.indexOf(id), 1); else if (picked.length < 2) picked.push(id); this.skillPick();
      }, 'skcard' + (on ? ' on' : '')));
    }
    d.appendChild(grid);
    const go = this.btn('Next: Difficulty →', () => { if (picked.length !== 2) return; this.difficultyPick(); }, 'gold big' + (picked.length === 2 ? '' : ' off'));
    d.appendChild(go);
    d.appendChild(this.btn('← Back', () => this.classPick(), 'small'));
    this.open('Choose two skills', d, { id: 'create', wide: true }); $('#modal .close').style.display = 'none';
  },
  systemMenu() {
    const d = h('div', 'acts col');
    d.appendChild(this.btn('▶ Resume', () => this.closeAll(), 'big'));
    d.appendChild(this.btn('💾 Save game', () => { saveGame(); UI.msg('Game saved.', '#8fe38f'); this.closeAll(); }));
    d.appendChild(this.btn('⛶ Toggle full screen', () => { const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen; if (!rq || (typeof IS_IOS !== 'undefined' && IS_IOS)) { this.closeAll(); return showIOSTip(true); } try { if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else rq.call(el); } catch (e) { } }));
    const order = ['low', 'medium', 'high', 'ultra'];
    d.appendChild(this.btn(`🖥️ Graphics: ${GFX_PRESETS[GFX.preset].name} — click to change`, () => {
      const nx = order[(order.indexOf(GFX.preset) + 1) % order.length];
      Object.assign(GFX, GFX_PRESETS[nx]); GFX.preset = nx; GFX.high = nx !== 'low';
      try { localStorage.setItem('isekai_gfx', nx); } catch (e) { }
      R.resize(); this.systemMenu(); UI.msg(`Graphics set to ${GFX_PRESETS[nx].name}.`, '#8fe38f');
    }));
    d.appendChild(h('p', 'dim', 'Low: fastest. Medium: shadows, glow, grass. High: + contact shadows & depth of field. Ultra: sharper shadows & higher resolution.'));
    d.appendChild(this.btn('🎮 Controls', () => this.controls()));
    d.appendChild(this.btn('🏠 Save & quit to title', () => { saveGame(); location.reload(); }, 'danger'));
    this.open('Menu', d, { pause: true, id: 'sys' });
  },
  controls() {
    this.open('Controls', `<table class="ctl"><tr><th></th><th>Keyboard / Mouse</th><th>Controller</th></tr>
      <tr><td>Move</td><td>WASD</td><td>Left stick</td></tr><tr><td>Aim</td><td>Mouse</td><td>Right stick (auto-aims otherwise)</td></tr>
      <tr><td>Attack</td><td>Left click / Space</td><td>R2</td></tr><tr><td>Skills 1–4</td><td>1 2 3 4</td><td>□ △ ○ R1</td></tr>
      <tr><td>Interact / talk</td><td>E</td><td>✕</td></tr><tr><td>Contract (Beastmaster)</td><td>F</td><td>L1</td></tr>
      <tr><td>HP / MP potion</td><td>Q / Z</td><td>D-pad ↑ / ↓</td></tr><tr><td>Rotate camera</td><td>, and . / Middle-drag</td><td>L2 + right stick</td></tr>
      <tr><td>Zoom</td><td>Mouse wheel</td><td>D-pad ← / →</td></tr><tr><td>Menus</td><td>I C K B J M</td><td>Options (menu), Touchpad/Share (map)</td></tr>
      <tr><td>Build mode (home)</td><td>B · R rotate · Right-click cancel</td><td>△ · R1 rotate · ○ cancel</td></tr>
      <tr><td>Pocket Realm</td><td>P</td><td>From Bag menu</td></tr></table>`, { pause: true, id: 'ctl', wide: true });
  },
  deathScreen(lost) {
    G.dead = true;
    const d = h('div', 'acts col');
    d.appendChild(h('p', '', `You collapse… The world fades to white.<br>You lost ${lost}g.`));
    d.appendChild(this.btn('Wake up', () => { G.dead = false; this.closeAll(); respawn(); }, 'gold big'));
    this.open('💀 Defeated', d, { pause: true, id: 'death' }); $('#modal .close').style.display = 'none';
  },
};

function equipDesc(it) {
  if (it.cat !== 'equip') return '';
  const p = [];
  if (it.atk) p.push(`ATK +${it.atk}`); if (it.def) p.push(`DEF +${it.def}`);
  for (const b in it.bonus || {}) p.push(`${b.toUpperCase()} +${it.bonus[b]}`);
  if (it.block) p.push(`BLOCK ${Math.round(it.block * 100)}%`);
  if (it.slot === 'weapon') p.push(`(${Object.keys(CLASSES).filter(k => canWield(k, it.wtype)).map(k => CLASSES[k].name).join(' / ')} weapon)`);
  if (it.slot === 'shield') p.push('(Fighter / Beastmaster, with a one-handed weapon)');
  if (it.slot === 'weapon' && WEAPON_DEFS[it.wtype]) { const W = WEAPON_DEFS[it.wtype]; p.push(`${W.label}${W.oneH ? ' · one-handed' : ''}${W.desc ? ': ' + W.desc : ''}`); }
  if (it.crafted) p.push(`Made by ${esc(it.crafted)}`);
  return p.join(' · ');
}
function compareEquip(it) {
  const cur = P.eq[it.slot]; if (!cur) return '<span class="up">Empty slot</span>';
  if (it.slot === 'weapon' && !canWield(P.cls, it.wtype)) return '<span class="down">Not your class weapon</span>';
  if (it.slot === 'shield' && !CLASS_SHIELD[P.cls]) return '<span class="down">Your class can\'t use shields</span>';
  const a = (it.atk || 0) + (it.def || 0), b = (cur.atk || 0) + (cur.def || 0);
  return a > b ? `<span class="up">▲ +${a - b} vs equipped</span>` : a < b ? `<span class="down">▼ ${a - b} vs equipped</span>` : '= same as equipped';
}
function useItem(i) {
  const it = P.inv[i], I = ITEMS[it.id]; if (!I || I.cat !== 'consumable') return;
  if (I.petHeal) { if (!P.pets.length) { UI.msg('You have no beasts.', '#aaaaaa'); return; } for (const pd of P.pets) pd.faint = 0; for (const e of G.ents) if (e.pet) { if (e.faint) { e.faint = 0; e.x = P.x; e.z = P.z - 1; } e.hp = Math.min(e.maxHp, Math.max(e.hp, 1) + I.petHeal); } }
  if (I.heal) healEnt(P, I.heal);
  if (I.mana) { P.mp = Math.min(pStats().maxMp, P.mp + I.mana); UI.float(P.x, P.y + 2, P.z, '+' + I.mana + ' MP', '#6ab0ff'); }
  if (I.buffStr) addBuff(P.buffs, I.buffT ? 'elixir_str' : 'war_cry', { str: I.buffStr }, I.buffT || 60);
  if (I.buffSpd) addBuff(P.buffs, 'elixir_swift', { spd: I.buffSpd }, I.buffT || 60);
  if (I.buffDef) addBuff(P.buffs, 'elixir_iron', { def: I.buffDef }, I.buffT || 60);
  if (I.buffCrit) addBuff(P.buffs, 'elixir_hawk', { crit: I.buffCrit }, I.buffT || 60);
  if (I.cure) { P.status = {}; UI.float(P.x, P.y + 2, P.z, 'Cured', '#9fe39f'); }
  if (I.healPct) { const st = pStats(); healEnt(P, st.maxHp * I.healPct); P.mp = st.maxMp * (I.manaPct || 0) || P.mp; }
  removeItem(P, it.id, 1); achEvent('potion');
}
function quickPotion(kind) {
  const ids = kind === 'hp' ? ['hp_potion2', 'hp_potion', 'grilled_meat', 'herb_stew'] : ['mp_potion2', 'mp_potion', 'berry_tart'];
  const st = pStats();
  const pick = kind === 'hp' && st.maxHp - P.hp < 100 ? ids.slice().reverse() : ids;
  for (const id of pick) { const i = P.inv.findIndex(x => x.id === id); if (i >= 0) { useItem(i); return; } }
  UI.msg(`No ${kind === 'hp' ? 'healing' : 'mana'} items!`, '#ff9a9a');
}
function equipItem(i) {
  let it = P.inv[i];
  if (it.cat === 'ring') { const sl = RINGS[it.id].amulet ? 'amulet' : 'ring', old = P.eq[sl]; P.inv.splice(i, 1); P.eq[sl] = it; if (old) P.inv.push(old); UI.msg(`Equipped ${RINGS[it.id].name}. Bag: ${bagCap()} slots.`, '#8fe38f'); if (RINGS[it.id].realm) UI.msg('Press P (or use the Bag menu) to enter your Pocket Realm.', '#b48aff'); return; }
  if (it.slot === 'weapon' && !canWield(P.cls, it.wtype)) { UI.msg(`A ${CLASSES[P.cls].name} can't use that weapon. Sell it!`, '#ff9a9a'); return; }
  if (it.slot === 'shield' && !canShield(P.cls, P.eq.weapon && P.eq.weapon.wtype)) { UI.msg(CLASS_SHIELD[P.cls] ? 'Shields need a one-handed weapon (sword or whip).' : `A ${CLASSES[P.cls].name} can't use shields.`, '#ff9a9a'); return; }
  if (it.slot === 'weapon' && P.eq.shield && !ONE_HANDED[it.wtype]) { if (addItem(P, P.eq.shield)) { UI.msg('Make room in your bag for your shield first.', '#ff9a9a'); return; } P.eq.shield = null; i = P.inv.indexOf(it); }
  const old = P.eq[it.slot]; P.inv.splice(i, 1); P.eq[it.slot] = it; if (old) P.inv.splice(i, 0, old);
  makePlayerModel();
  const st = pStats(); P.hp = Math.min(P.hp, st.maxHp); P.mp = Math.min(P.mp, st.maxMp);
  UI.msg(`Equipped ${it.name}.`, '#8fe38f');
}
function readBook(i) {
  const b = P.inv[i];
  if (b.kind === 'skill') {
    const S = SKILLS[b.id];
    if (S.cls !== P.cls) { UI.msg(`Only a ${CLASSES[S.cls].name} can learn this. Sell it at an Arcane Library for a good price.`, '#ff9a9a'); return; }
    if (P.skills[b.id]) { addSkillXp(b.id, skillXpNeed(P.skills[b.id].lv)); UI.msg(`You already know ${S.name} — studying it again levels it up!`, '#b48aff'); }
    else { P.skills[b.id] = { lv: 1, xp: 0 }; const e = P.slots.indexOf(null); if (e >= 0) P.slots[e] = b.id; UI.toast(`📖 Learned ${S.icon} ${S.name}!`, '#b48aff'); UI.msg(e >= 0 ? `${S.name} was added to slot ${e + 1}.` : 'Equip it from the Skills tab (K).', '#b48aff'); }
    P.inv.splice(i, 1); achEvent('book'); UI.refresh(); return;
  }
  if (b.kind === 'evo') {
    if (P.cls !== 'beastmaster') { UI.msg('The codex is full of Beastmaster lore. You could sell it.', '#ff9a9a'); return; }
    const known = evoStage(P.evoKnown[b.id]), max = evoMax(b.id);
    if (known >= max) { UI.msg(`You already know the whole ${MONSTERS[b.id].name} evolution path (${max} stages). Sell it to a library!`, '#ffd34a'); return; }
    P.evoKnown[b.id] = known + 1; P.inv.splice(i, 1); achEvent('book'); const E = evoStep(b.id, known + 1);
    UI.toast(`📙 Evolution stage ${known + 1}/${max} learned: ${MONSTERS[b.id].name} → ${E.to}`, '#ffd34a');
    UI.msg(`Needs Lv ${E.lv} and ${Object.entries(E.mats).map(([k, n]) => `${n}× ${ITEMS[k].name}`).join(', ')}.`, '#ffd34a'); UI.refresh(); return;
  }
  if (b.kind === 'beast') {
    if (P.cls !== 'beastmaster') { UI.msg('Only a Beastmaster can teach beasts.', '#ff9a9a'); return; }
    const S = SKILLS[b.id];
    const d = h('div', 'list');
    d.appendChild(h('p', '', `${S.icon} <b>${S.name}</b> — ${S.desc}<br>Only <b style="color:${rgbCss(EL[S.element].col)}">${EL[S.element].name}</b> beasts can learn it.`));
    for (const pd of P.pets) {
      const ok = pd.element === S.element, known = pd.skills.includes(b.id), full = pd.skills.length >= 3;
      const why = !ok ? `${EL[pd.element].name} beasts can't learn ${EL[S.element].name} skills` : known ? 'Already knows it' : full ? 'Knows 3 skills (forget one first)' : '';
      const row = h('div', 'row' + (why ? ' off' : ''), `<span class="big">${EL[pd.element].icon}</span><div><b>${esc(pd.name)}</b><small>${why || 'Can learn this!'}</small></div>`);
      if (!why) row.appendChild(UI.btn('Teach', () => { pd.skills.push(b.id); P.inv.splice(P.inv.indexOf(b), 1); achEvent('book'); UI.toast(`${pd.name} learned ${S.name}!`, '#8fe38f'); UI.closeAll(); }, 'small'));
      d.appendChild(row);
    }
    if (!P.pets.length) d.appendChild(h('p', 'dim', 'You have no beasts to teach.'));
    UI.open('📘 Teach a beast', d, { pause: true, id: 'teach' });
  }
}

// stack partial piles (respecting the stack limit) and sort the bag by type → rarity → name
function tidyBag() {
  const tot = {}, rest = [];
  for (const it of P.inv) { if (isStack(it.id)) tot[it.id] = (tot[it.id] || 0) + (it.n || 1); else rest.push(it); }
  for (const id in tot) { let n = tot[id]; while (n > 0) { const a = Math.min(n, STACK_MAX); rest.push({ id, n: a }); n -= a; } }
  const cats = Object.keys(CHEST_CATS);
  rest.sort((a, b) => cats.indexOf(itemCat(a)) - cats.indexOf(itemCat(b)) || (b.tier || 0) - (a.tier || 0) || String(UI.itemLabel(a).name).localeCompare(UI.itemLabel(b).name));
  P.inv.length = 0; P.inv.push(...rest);
}
