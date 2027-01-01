// ============================================================================
//  VENDOR MARKERS & WAYPOINTS — shop signs on the minimap, a city guide map
//  for every town with each vendor labelled, and a "Guide me" waypoint with a
//  minimap arrow, a light beacon and a distance readout.
// ============================================================================
function cityVendors(city) {
  const cd = G.cityData.find(c => c.city.id === city.id); if (!cd) return [];
  const out = [];
  for (const b of cd.buildings) { const S = SHOP_TYPES[b.type]; if (!S || !b.door) continue; out.push({ type: b.type, name: S.name, sign: S.sign, col: S.col, x: b.door[0], z: b.door[1], b }); }
  for (const n of G.npcs) if (n.role === 'merchant' && n.city && n.city.id === city.id) out.push({ type: 'merchant', name: 'Travelling Merchant (today only)', sign: '🐪', col: 0xc8a0ff, x: n.x, z: n.z });
  if (typeof waystones === 'function') for (const w of waystones()) if (w.id === 'w_' + city.id) out.push({ type: 'waystone', name: 'Waystone & Raid Gate', sign: '✨', col: 0x7fd4ff, x: w.x, z: w.z });
  // keep one entry per shop type (some towns have two of the same), nearest the plaza first
  out.sort((a, b) => dist2(a.x, a.z, city.x, city.z) - dist2(b.x, b.z, city.x, city.z));
  return out;
}
function setWaypoint(x, z, label, icon = '📍') { P.waypoint = { x, z, label, icon }; UI.toast(`${icon} Waypoint set: ${label}`, '#7fd4ff'); }
function clearWaypoint() { P.waypoint = null; }
function waypointTick(dt) {
  const W = P && P.waypoint; const el = UI._wpEl;
  if (!W || !G.started || G.scene !== 'world' || G.dun) { if (el) el.style.display = 'none'; return; }
  const d = Math.hypot(W.x - P.x, W.z - P.z);
  if (d < 4) { UI.toast(`${W.icon} You've arrived: ${W.label}`, '#8fe38f'); AUDIO.sfx('coin', 0.5); clearWaypoint(); return; }
  if (el) { el.style.display = 'flex'; el.querySelector('span').textContent = `${W.icon} ${W.label} · ${Math.round(d)}m`; }
  // light beacon over the target
  if (d < 140 && Math.random() < dt * 14) { const y = groundY(W.x, W.z); emit(W.x + (Math.random() - 0.5) * 0.6, y + 0.3, W.z + (Math.random() - 0.5) * 0.6, 1, [0.5, 0.85, 1], { speed: 0.2, up: 7, grav: -1, life: 1.6, size: 0.18, boost: 2 }); }
}
{
  // waypoint HUD chip under the minimap
  const _bh = UI.buildHUD;
  UI.buildHUD = function () {
    const r = _bh.apply(this, arguments);
    if (!document.getElementById('wpt')) {
      const s = document.createElement('style'); s.textContent = '#wpt{position:fixed;right:12px;top:224px;z-index:6;display:none;align-items:center;gap:6px;background:rgba(10,14,24,.72);color:#dff3ff;border:1px solid #7fd4ff66;border-radius:10px;padding:4px 6px 4px 10px;font:13px sans-serif;pointer-events:auto}#wpt button{background:none;border:0;color:#9ab;cursor:pointer;font-size:14px}body.photo #wpt{display:none!important}'; document.head.appendChild(s);
      const el = document.createElement('div'); el.id = 'wpt'; el.innerHTML = '<span></span><button title="Clear waypoint">✕</button>'; el.querySelector('button').onclick = () => clearWaypoint(); document.body.appendChild(el);
    }
    UI._wpEl = document.getElementById('wpt');
    return r;
  };
  const _mm = UI.drawMinimap;
  UI.drawMinimap = function () {
    const r = _mm.apply(this, arguments);
    if (SETTINGS.miniSize === 'off' || G.scene !== 'world' || G.dun || !P || !G.started) return r;
    const ctx = this.miniCtx, W = 200, zoom = 4, S = this.biomeMap.width, [mx, mz] = this.w2m(P.x, P.z, S);
    const toM = (x, z) => { const [a, b] = this.w2m(x, z, S); return [(a - mx) * zoom + W / 2, (b - mz) * zoom + W / 2]; };
    ctx.save(); ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2 - 2, 0, 7); ctx.clip(); ctx.textAlign = 'center';
    const c = nearCity(P.x, P.z, CITY_R + 60);
    if (c) { ctx.font = '13px sans-serif'; const seen = new Set(); for (const v of cityVendors(c)) { const [a, b] = toM(v.x, v.z); if (a < -10 || a > W + 10 || b < -10 || b > W + 10) continue; const k = v.type + Math.round(a / 14) + ',' + Math.round(b / 14); if (seen.has(k)) continue; seen.add(k); ctx.fillStyle = 'rgba(10,12,20,.65)'; ctx.beginPath(); ctx.arc(a, b, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(v.sign, a, b + 5); } }
    const Wp = P.waypoint;
    if (Wp) {
      let [a, b] = toM(Wp.x, Wp.z); const dx = a - W / 2, dy = b - W / 2, dd = Math.hypot(dx, dy);
      if (dd > W / 2 - 14) { const ang = Math.atan2(dy, dx); a = W / 2 + Math.cos(ang) * (W / 2 - 12); b = W / 2 + Math.sin(ang) * (W / 2 - 12); ctx.save(); ctx.translate(a, b); ctx.rotate(ang); ctx.fillStyle = '#7fd4ff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); }
      else { ctx.font = '16px sans-serif'; ctx.fillText(Wp.icon, a, b + 3); }
    }
    ctx.restore(); return r;
  };
  const _map = UI.mapTab;
  UI.mapTab = function () {
    const d = _map.call(this);
    const box = h('div', 'list'); box.appendChild(h('h4', '', '🏙️ City guides — find every vendor'));
    const row = h('div', 'subtabs'); for (const c of CITIES) row.appendChild(this.btn(`🏰 ${c.name}`, () => this.cityMap(c))); box.appendChild(row);
    if (P.waypoint) box.appendChild(this.btn(`✕ Clear waypoint (${P.waypoint.label})`, () => { clearWaypoint(); this.openMenu('map'); }, 'small'));
    d.insertBefore(box, d.children[1] || null);
    return d;
  };
  const _up = updateProjs;
  updateProjs = function (dt) { const r = _up.apply(this, arguments); try { waypointTick(dt); } catch (e) { console.error(e); } return r; };
}
UI.cityMap = function (city) {
  const d = h('div', 'mapwrap'), cv = document.createElement('canvas'), N = 520; cv.width = cv.height = N; d.appendChild(cv);
  const ctx = cv.getContext('2d'), Rr = (city.R || CITY_R) + 12, sc = N / (Rr * 2), tm = (x, z) => [(x - city.x) * sc + N / 2, (z - city.z) * sc + N / 2];
  const st = CITY_STYLES[city.id] || {}, hex = v => '#' + (v >>> 0).toString(16).padStart(6, '0');
  ctx.fillStyle = '#1a2a1a'; ctx.fillRect(0, 0, N, N);
  ctx.fillStyle = hex(st.ground || 0x8a7a5a); ctx.beginPath(); ctx.arc(N / 2, N / 2, (city.R || CITY_R) * sc, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = AVE_W * sc; for (const r of city.rings || []) { ctx.beginPath(); ctx.arc(N / 2, N / 2, r * sc, 0, 7); ctx.stroke(); }
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; ctx.beginPath(); ctx.moveTo(N / 2, N / 2); ctx.lineTo(N / 2 + Math.cos(a) * (city.R + 12) * sc, N / 2 + Math.sin(a) * (city.R + 12) * sc); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.arc(N / 2, N / 2, (city.plaza || 15) * sc, 0, 7); ctx.fill();
  const cd = G.cityData.find(c => c.city.id === city.id), vend = cityVendors(city);
  if (cd) for (const b of cd.buildings) { ctx.save(); ctx.translate(...tm(b.x, b.z)); ctx.rotate(-b.rot); ctx.fillStyle = SHOP_TYPES[b.type] ? hex(SHOP_TYPES[b.type].col) : 'rgba(60,50,45,.85)'; ctx.fillRect(-b.w * sc / 2, -b.d * sc / 2, b.w * sc, b.d * sc); ctx.restore(); }
  ctx.textAlign = 'center';
  vend.forEach((v, i) => { const [a, b] = tm(v.x, v.z); ctx.fillStyle = 'rgba(8,10,18,.85)'; ctx.beginPath(); ctx.arc(a, b, 11, 0, 7); ctx.fill(); ctx.font = '15px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(v.sign, a, b + 5); ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.arc(a + 10, b - 9, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#000'; ctx.font = 'bold 10px sans-serif'; ctx.fillText(i + 1, a + 10, b - 5.5); });
  if (P.waypoint) { const [a, b] = tm(P.waypoint.x, P.waypoint.z); ctx.font = '20px sans-serif'; ctx.fillText('📍', a, b - 10); }
  if (G.scene === 'world' && !G.dun && dist2(P.x, P.z, city.x, city.z) < (Rr + 40) ** 2) { const [a, b] = tm(P.x, P.z); ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.arc(a, b, 6, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.font = 'bold 16px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(`${city.name} — N ↑`, N / 2, 22);
  const list = h('div', 'list'); list.appendChild(h('p', 'dim', 'Pick a vendor to set a waypoint: a 📍 arrow on your minimap and a beam of light lead you to their door.'));
  vend.forEach((v, i) => { const r = h('div', 'row', `<span class="big">${v.sign}</span><div><b><span style="display:inline-block;min-width:18px;border-radius:9px;background:#ffd34a;color:#000;text-align:center;font-size:11px;margin-right:4px">${i + 1}</span>${v.name}</b><small>${G.scene === 'world' && !G.dun ? Math.round(Math.hypot(v.x - P.x, v.z - P.z)) + 'm away' : ''}</small></div>`); r.appendChild(this.btn('📍 Guide me', () => { setWaypoint(v.x, v.z, `${v.name} (${city.name})`, v.sign); this.closeAll(); }, 'small gold')); list.appendChild(r); });
  d.appendChild(list); d.appendChild(this.btn('← World map', () => this.openMenu('map'), 'small'));
  this.open(`🏰 ${city.name} — City Guide`, d, { pause: true, id: 'citymap', wide: true });
};

// ---------------- city mesh streaming ----------------
// Big cities are heavy: keep only nearby ones on the GPU and re-bake a city's mesh as you approach it.
const CITY_LOAD_R = 280, CITY_UNLOAD_R = 360;
function cityStreamTick(force) {
  const tv = !G.started && UI.panel !== 'create' && typeof TITLE !== 'undefined' ? TITLE : null, px = G.started && P ? P.x : tv ? tv.x : 0, pz = G.started && P ? P.z : tv ? tv.z : 0;
  for (const cd of G.cityData) {
    const d = Math.hypot(cd.city.x - px, cd.city.z - pz) - cd.city.R;
    if (cd.tiles.length && d > CITY_UNLOAD_R && (force || G.scene === 'world')) { for (const t of cd.tiles) freeMesh(t.mesh); cd.tiles = []; cd.unloaded = true; }
    else if (cd.unloaded && d < CITY_LOAD_R) {
      if (G.started && P && !G.dead && performance.now() - (cityStreamTick._saved || 0) > 30000) { cityStreamTick._saved = performance.now(); try { saveGame(); } catch (e) { } } // save first, just in case
      _cityMeshOnly = true; let nd;
      try { nd = buildCity(cd.city); } finally { _cityMeshOnly = false; }
      cd.tiles = nd.tiles; cd.unloaded = false; freeMesh(nd.fountain.mesh);
    }
  }
}
{
  const _up = updateProjs;
  let t = 0;
  updateProjs = function (dt) { const r = _up.apply(this, arguments); if ((t -= dt) <= 0) { t = 1.5; try { cityStreamTick(); } catch (e) { console.error(e); } } return r; };
}

// ---------------- site mesh streaming ----------------
// Sites keep their colliders forever, but their meshes are freed when far away and re-baked on approach.
function structStreamTick() {
  if (!G.started || G.scene !== 'world') return;
  const px = P.x, pz = P.z;
  for (const s of STRUCTS) {
    if (!s.built) continue;
    const d2 = dist2(s.x, s.z, px, pz);
    if (s.mesh && d2 > 420 * 420) { freeMesh(s.mesh); s.mesh = null; }
    else if (!s.mesh && d2 < 250 * 250) {
      const keep = { chests: s.chests, ladder: s.ladder, deck: s.deck, door: s.door, veins: s.veins, vendor: s.vendor };
      _noStatic = true; s.built = false;
      try { bakeStruct(s); } finally { _noStatic = false; s.built = true; }
      Object.assign(s, Object.fromEntries(Object.entries(keep).filter(([, v]) => v !== undefined)));
    }
  }
}
{
  const _up = updateProjs;
  let t = 0;
  updateProjs = function (dt) { const r = _up.apply(this, arguments); if ((t -= dt) <= 0) { t = 2; try { structStreamTick(); } catch (e) { console.error(e); } } return r; };
}
