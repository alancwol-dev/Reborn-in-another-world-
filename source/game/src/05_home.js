// ============================================================================
//  HOMES — city house interiors, Pocket Realm, build & decorate mode
// ============================================================================
const ROOM = { w: 14, d: 10 };
let sceneShell = null, sceneMesh = null, sceneLights = [], sceneColliders = [], realmStars = [];

function homeData() { return G.scene === 'house' ? P.houses[G.sceneCity] : G.scene === 'realm' ? P.realm : null; }
function realmRadius() { return REALM_LEVELS[P.realm.level].r * 2; }
function sceneGround(x, z) { return G.scene === 'world' ? groundY(x, z) : 0; }

function enterHouse(cityId) {
  if (G.scene === 'world') G.returnPos = [P.x, P.z];
  G.scene = 'house'; G.sceneCity = cityId;
  P.x = 0; P.z = ROOM.d / 2 - 1.5; P.rot = Math.PI; P.y = 0;
  buildSceneMesh(); placePetsNearPlayer();
  UI.toast(`🏡 Your home in ${CITIES.find(c => c.id === cityId).name}`, '#ffd34a');
  UI.msg('Press B (or △) to decorate. Walk to the door and interact to leave.', '#dddddd');
}
function enterRealm() {
  migrateEq(); if (!P.eq.amulet || !RINGS[P.eq.amulet.id].realm) { UI.msg('You need the Pocket Realm Amulet equipped.', '#ff9a9a'); return; }
  if (G.scene === 'world' && P.combatT > 0) { UI.msg("You can't open the realm during combat.", '#ff9a9a'); return; }
  if (G.scene === 'realm') return;
  if (!P.realm) P.realm = { level: 0, items: [] };
  if (G.scene === 'world') G.returnPos = [P.x, P.z];
  G.scene = 'realm'; P.x = 0; P.z = 3; P.y = 0; achEvent('realm');
  buildSceneMesh(); placePetsNearPlayer();
  UI.toast('🌌 Pocket Realm', '#b48aff');
  UI.msg('Your own world. Press B (or △) to build. Use the portal to return.', '#dddddd');
}
function leaveScene() {
  G.scene = 'world';
  const [x, z] = G.returnPos || [CITIES[0].x, CITIES[0].z + 10];
  P.x = x; P.z = z; P.y = groundY(x, z); G.place = null;
  placePetsNearPlayer(); freeMesh(sceneMesh); sceneMesh = null; sceneLights = [];
  UI.closeAll();
}
function placePetsNearPlayer() { let i = 0; for (const e of G.ents) if (e.pet) { e.x = P.x + (i - 1) * 1.5; e.z = P.z - 1.5; e.y = sceneGround(e.x, e.z); e.target = null; i++; } }

function buildSceneMesh() {
  freeMesh(sceneMesh);
  const mb = new MB();
  if (G.scene === 'house') {
    const hd = homeData() || {}, FL = FINISHES.floor[hd.floor || 'wood'], WL = FINISHES.wall[hd.wall || 'plaster'];
    const W = ROOM.w, D = ROOM.d, wood = hexRGB(FL.col), wall = hexRGB(WL.col), tim = hexRGB(0x5a3a22);
    mb.mat(FL.mat); for (let i = 0; i < W; i++) mb.box(-W / 2 + i + 0.5, -0.2, 0, 1, 0.2, D, wood.map(v => v * (0.92 + (i % 2) * 0.1)));
    mb.mat(WL.mat); mb.box(0, 0, -D / 2 - 0.2, W + 0.8, 3.4, 0.4, wall); // back
    mb.box(-W / 2 - 0.2, 0, 0, 0.4, 3.4, D, wall); mb.box(W / 2 + 0.2, 0, 0, 0.4, 3.4, D, wall);
    mb.mat(0); for (const x of [-3, 3]) { mb.box(x, 1.2, -D / 2 + 0.01, 1.6, 1.3, 0.05, hexRGB(0xbfe0ff)); mb.box(x, 1.2, -D / 2 + 0.03, 0.08, 1.3, 0.05, tim); }
    // low front wall (cut away for top-down view) with door
    mb.box(-W / 4 - 0.75, 0, D / 2 + 0.2, W / 2 - 1.5, 0.6, 0.4, wall); mb.box(W / 4 + 0.75, 0, D / 2 + 0.2, W / 2 - 1.5, 0.6, 0.4, wall);
    mb.box(0, -0.18, D / 2 + 0.6, 1.8, 0.1, 1.2, hexRGB(0x8a6a4a));
    for (const s of [-1, 1]) for (let i = 0; i <= 4; i++) mb.box(s * (W / 2 + 0.2), 0, -D / 2 + i * D / 4, 0.5, 3.5, 0.3, tim);
    sceneColliders = [];
    // upper front wall, door and ceiling: only shown in the over-the-shoulder view
    const sb = new MB();
    sb.mat(WL.mat);
    sb.box(-W / 4 - 0.75, 0.6, D / 2 + 0.2, W / 2 - 1.5, 2.8, 0.4, wall); sb.box(W / 4 + 0.75, 0.6, D / 2 + 0.2, W / 2 - 1.5, 2.8, 0.4, wall);
    sb.box(0, 2.5, D / 2 + 0.2, 3, 0.9, 0.4, wall);
    sb.mat(8); sb.box(0, 0, D / 2 + 0.35, 2.2, 2.5, 0.12, hexRGB(0x6a4428)); sb.mat(0); sb.box(0.7, 1.15, D / 2 + 0.26, 0.12, 0.12, 0.1, hexRGB(0xd8b04a));
    for (const x of [-3.6, 3.6]) { sb.box(x, 1.2, D / 2 + 0.01, 1.6, 1.3, 0.05, hexRGB(0xbfe0ff)); sb.box(x, 1.2, D / 2 - 0.01, 0.08, 1.3, 0.05, tim); }
    const CL = FINISHES.ceiling ? FINISHES.ceiling[hd.ceiling || 'plaster'] || FINISHES.ceiling.plaster : null, cc = CL ? hexRGB(CL.col) : wall.map(v => v * 0.9), cb = CL ? hexRGB(CL.beam) : tim;
    sb.mat(CL ? CL.mat : 7); sb.box(0, 3.4, 0, W + 0.8, 0.25, D + 0.8, cc);
    sb.mat(CL && CL.mat === 10 ? 10 : 8); for (let i = -Math.floor(W / 4); i <= Math.floor(W / 4); i++) sb.box(i * 2, 3.15, 0, 0.3, 0.25, D, cb);
    sb.box(0, 3.1, 0, W, 0.3, 0.35, cb);
    sb.mat(0);
    freeMesh(sceneShell); sceneShell = sb.build();
  } else if (G.scene === 'realm') {
    const R0 = realmRadius(), grass = hexRGB(typeof realmGroundCol === 'function' ? realmGroundCol() : 0x5aa04a), dirt = hexRGB(0x7a5a3a);
    const N = Math.ceil(R0 / 2) + 1;
    for (let j = -N; j < N; j++) for (let i = -N; i < N; i++) {
      const cx = i * 2 + 1, cz = j * 2 + 1; if (cx * cx + cz * cz > R0 * R0) continue;
      const h = hash2(i, j, 5);
      mb.mat(6).box(cx, -0.3, cz, 2, 0.3, 2, grass.map(v => v * (0.9 + h * 0.15))); mb.mat(5);
      const edge = (cx + 2) ** 2 + cz * cz > R0 * R0 || (cx - 2) ** 2 + cz * cz > R0 * R0 || cx * cx + (cz + 2) ** 2 > R0 * R0 || cx * cx + (cz - 2) ** 2 > R0 * R0;
      const depth = edge ? 1.5 + h * 2 : 1 + h;
      mb.box(cx, -0.3 - depth, cz, 2, depth, 2, dirt.map(v => v * (0.8 + h * 0.2)));
      mb.mat(0); if (edge && h > 0.6) mb.cyl(cx, -0.3 - depth - 1.5, cz, 0.05, 0.8, 1.5, 5, hexRGB(0x6a5a4a));
    }
    // floating islets
    const rnd = mulberry(7);
    for (let k = 0; k < 10; k++) { const a = rnd() * 6.28, r = R0 + 8 + rnd() * 18, s = 0.8 + rnd() * 2; mb.sphere(Math.cos(a) * r, -3 + rnd() * 6, Math.sin(a) * r, s * 1.5, s, s * 1.5, 6, hexRGB(0x6a5a4a), 0.3, rnd); mb.box(Math.cos(a) * r, -3 + rnd() * 6 + s * 0.5, Math.sin(a) * r, s * 1.6, 0.3, s * 1.6, grass); }
    realmStars = []; for (let k = 0; k < 220; k++) { const a = rnd() * 6.28, e = rnd() * 1.2 - 0.3, r = 120; realmStars.push([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r, 0.3 + rnd() * 0.6]); }
  }
  sceneMesh = mb.build();
  rebuildSceneColliders();
}
function itemFootprint(it) {
  if (it.k === 'b') { const ry = it.rot * Math.PI / 2; return { cx: it.gx * 2 + 1, cz: it.gz * 2 + 1, ry }; }
  const F = FURNITURE[it.id]; const odd = it.rot % 2 === 1; const w = odd ? F.d : F.w, d = odd ? F.w : F.d;
  return { cx: it.gx + w / 2, cz: it.gz + d / 2, ry: it.rot * Math.PI / 2, w, d };
}
function rebuildSceneColliders() {
  sceneColliders = []; sceneLights = [];
  const h = homeData(); if (!h) return;
  for (const it of h.items) {
    const fp = itemFootprint(it);
    if (it.k === 'f') {
      const F = FURNITURE[it.id];
      if (!F.flat && !F.wall) sceneColliders.push({ x: fp.cx, z: fp.cz, w: fp.w - 0.15, d: fp.d - 0.15 });
      if (F.light) sceneLights.push({ x: fp.cx, y: 1.6, z: fp.cz, r: 9, c: [1, 0.7, 0.35], i: 1 });
    } else {
      const B = BUILD_PIECES[it.id];
      if (B.kind === 'wall' && !B.door) { const odd = it.rot % 2 === 1; const p = M4.pt(M4.trs(fp.cx, 0, fp.cz, 0, fp.ry, 0, 1, 1, 1), 0, 0, -0.9); sceneColliders.push({ x: p[0], z: p[2], w: odd ? 0.35 : 2.1, d: odd ? 2.1 : 0.35 }); }
      if (B.kind === 'pillar') sceneColliders.push({ x: fp.cx, z: fp.cz, w: 0.7, d: 0.7 });
      if (it.id === 'tree') sceneColliders.push({ x: fp.cx, z: fp.cz, r: 0.3 });
      if (B.light) sceneLights.push({ x: fp.cx, y: 1.5, z: fp.cz, r: 10, c: [1, 0.75, 0.4], i: 1 });
    }
  }
}
function sceneCollide(x, z, r) {
  for (const o of sceneColliders) {
    if (o.w) { const nx = clamp(x, o.x - o.w / 2, o.x + o.w / 2), nz = clamp(z, o.z - o.d / 2, o.z + o.d / 2); const dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz); if (d < r && d > 0.0001) { x = nx + dx / d * r; z = nz + dz / d * r; } }
    else { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), m = r + o.r; if (d < m && d > 0.0001) { x = o.x + dx / d * m; z = o.z + dz / d * m; } }
  }
  if (G.scene === 'house') { x = clamp(x, -ROOM.w / 2 + r, ROOM.w / 2 - r); z = clamp(z, -ROOM.d / 2 + r, ROOM.d / 2 + 0.6); if (z > ROOM.d / 2 - r && Math.abs(x) > 0.9) z = ROOM.d / 2 - r; }
  else if (G.scene === 'realm') { const R0 = realmRadius() - 0.6, d = Math.hypot(x, z); if (d > R0) { x = x / d * R0; z = z / d * R0; } }
  return [x, z];
}
function roofOverPlayer() {
  const h = homeData(); if (!h) return false;
  const gx = Math.floor(P.x / 2), gz = Math.floor(P.z / 2);
  return h.items.some(it => it.k === 'b' && it.id === 'roof_wood' && Math.abs(it.gx - gx) <= 1 && Math.abs(it.gz - gz) <= 1);
}
function drawScene() {
  if (sceneMesh) R.drawMesh(sceneMesh, M4.ident());
  if (sceneShell && G.scene === 'house' && isTPS() && R.pass !== 'shadow') R.drawMesh(sceneShell, M4.ident());
  const h = homeData(); if (!h) return;
  const hideRoof = roofOverPlayer();
  for (const it of h.items) {
    if (hideRoof && it.id === 'roof_wood') continue;
    const fp = itemFootprint(it);
    R.drawMesh(furnitureMesh(it.id), M4.trs(fp.cx, it.id === 'roof_wood' || it.k === 'f' ? 0 : -0.02, fp.cz, 0, fp.ry, 0, 1, 1, 1));
    if (it.id === 'farm_plot') drawPlot(`h-${G.scene}-${G.sceneCity || ''}-${Math.round(fp.cx * 10)}-${Math.round(fp.cz * 10)}`, fp.cx, 0.12, fp.cz, 0.58);
  }
  if (G.scene === 'realm') { R.drawMesh(portalMesh, M4.trs(0, 0, -1, 0, G.camYaw, 0, 1, 1, 1), null, [0.25, 0.1, 0.4]); if (R.pass === 'main' && Math.random() < 0.5) emit(Math.sin(G.camYaw) * 0.1 + (Math.random() - 0.5) * 2, 0.6 + Math.random() * 2, -1, 1, [0.75, 0.55, 1], { speed: 0.4, up: 0.6, grav: -0.4, life: 1.2, size: 0.18 }); }
}

// ---------------- placement ----------------
G.place = null; // { k:'f'|'b', id, rot } or { remove:true }
function placementCell() {
  const a = G.aim, pl = G.place;
  if (pl.k === 'b') return { gx: Math.floor(a[0] / 2), gz: Math.floor(a[2] / 2) };
  const F = FURNITURE[pl.id], odd = pl.rot % 2 === 1, w = odd ? F.d : F.w, d = odd ? F.w : F.d;
  return { gx: Math.round(a[0] - w / 2), gz: Math.round(a[2] - d / 2) };
}
function placementValid(it) {
  const h = homeData(); const fp = itemFootprint(it);
  if (G.scene === 'house') { if (it.k === 'b') return false; if (fp.cx - fp.w / 2 < -ROOM.w / 2 - 0.01 || fp.cx + fp.w / 2 > ROOM.w / 2 + 0.01 || fp.cz - fp.d / 2 < -ROOM.d / 2 - 0.01 || fp.cz + fp.d / 2 > ROOM.d / 2 + 0.01) return false; }
  else { const R0 = realmRadius(); if (Math.hypot(fp.cx, fp.cz) > R0 - 1) return false; if (Math.hypot(fp.cx, fp.cz + 1) < 2.2) return false; /* portal */ }
  if (it.k === 'f') {
    const F = FURNITURE[it.id];
    for (const o of h.items) {
      if (o.k !== 'f') continue; const O = FURNITURE[o.id]; if (!!O.flat !== !!F.flat) continue;
      const of = itemFootprint(o);
      if (Math.abs(of.cx - fp.cx) < (of.w + fp.w) / 2 - 0.05 && Math.abs(of.cz - fp.cz) < (of.d + fp.d) / 2 - 0.05) return false;
    }
    return true;
  }
  const B = BUILD_PIECES[it.id];
  for (const o of h.items) {
    if (o.k !== 'b' || o.gx !== it.gx || o.gz !== it.gz) continue;
    const OB = BUILD_PIECES[o.id];
    if (OB.kind !== B.kind) continue;
    if (B.kind === 'wall' && o.rot !== it.rot) continue;
    return false;
  }
  return true;
}
function doPlace() {
  const pl = G.place; if (!pl) return;
  const h = homeData();
  if (pl.remove) {
    let best = -1, bd = 2.2 * 2.2;
    h.items.forEach((it, i) => { const fp = itemFootprint(it); const d = dist2(fp.cx, fp.cz, G.aim[0], G.aim[2]); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    const it = h.items.splice(best, 1)[0];
    if (it.k === 'f') { P.furnInv[it.id] = (P.furnInv[it.id] || 0) + 1; UI.msg(`Picked up ${FURNITURE[it.id].name}.`, '#dddddd'); }
    else { const B = BUILD_PIECES[it.id]; for (const k in B.cost) addItem(P, k, Math.floor(B.cost[k] / 2)); UI.msg(`Removed ${B.name} (half materials refunded).`, '#dddddd'); }
    rebuildSceneColliders(); return;
  }
  const c = placementCell(); const it = { k: pl.k, id: pl.id, gx: c.gx, gz: c.gz, rot: pl.rot };
  if (!placementValid(it)) { UI.msg("Can't place that there.", '#ff9a9a'); return; }
  if (pl.k === 'f') {
    if (!(P.furnInv[pl.id] > 0)) { UI.msg(`You don't own a ${FURNITURE[pl.id].name}. Buy one from a Carpenter.`, '#ff9a9a'); return; }
    P.furnInv[pl.id]--;
    if (!P.furnInv[pl.id]) G.place = null;
  } else {
    const B = BUILD_PIECES[pl.id];
    if (!hasMats(B.cost) || P.gold < B.gold) { UI.msg(`Not enough materials for ${B.name}.`, '#ff9a9a'); return; }
    takeMats(B.cost); P.gold -= B.gold;
  }
  h.items.push(it); achEvent('place');
  emit(itemFootprint(it).cx, 0.3, itemFootprint(it).cz, 15, [1, 0.9, 0.6], { speed: 2, up: 2 });
  rebuildSceneColliders();
  UI.refreshBuild && UI.refreshBuild();
}
function drawGhost() {
  const pl = G.place; if (!pl || pl.remove) {
    if (pl && pl.remove) rings.flat(G.aim[0], 0.05, G.aim[2], 1.2, [1, 0.3, 0.3, 0.9]);
    return;
  }
  const c = placementCell(); const it = { k: pl.k, id: pl.id, gx: c.gx, gz: c.gz, rot: pl.rot };
  const fp = itemFootprint(it), ok = placementValid(it);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  R.drawMesh(furnitureMesh(pl.id), M4.trs(fp.cx, 0.02, fp.cz, 0, fp.ry, 0, 1, 1, 1), ok ? [0.3, 1, 0.4, 0.5] : [1, 0.25, 0.25, 0.6], null, 0.65);
  gl.disable(gl.BLEND);
  if (pl.k === 'b') rings.flat(fp.cx, 0.04, fp.cz, 1.4, ok ? [0.4, 1, 0.5, 0.7] : [1, 0.3, 0.3, 0.7]);
}
function upgradeRealm() {
  const L = P.realm.level + 1; const R1 = REALM_LEVELS[L]; if (!R1) return false;
  if (!hasMats(R1.cost) || P.gold < R1.gold) { UI.msg('Not enough materials/gold to expand.', '#ff9a9a'); return false; }
  takeMats(R1.cost); P.gold -= R1.gold; P.realm.level = L; buildSceneMesh();
  UI.toast(`🌌 Realm expanded to ${R1.r * 2}m!`, '#b48aff'); return true;
}
