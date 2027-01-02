// ============================================================================
//  OVER-THE-SHOULDER CAMERA — orbit (mouse look / right stick), collision,
//  crosshair aiming by raycast, lock-on. Top-down mode stays the default.
// ============================================================================
const TPS = { pitch: 0.26, cur: 5.2, lock: null, aimEnt: null, sx: 0, sy: 0, canLock: true, hadLock: false, quiet: false, shoulder: 0.7 };
G.camMode = SETTINGS.camMode === 'tps' ? 'tps' : 'top';
const isTPS = () => G.camMode === 'tps' && G.started;

function setCamMode(v) {
  SETTINGS.camMode = v; saveSettings(); G.camMode = v; TPS.lock = null;
  if (v !== 'tps' && document.pointerLockElement) { TPS.quiet = true; document.exitPointerLock(); }
  if (v === 'tps') { TPS.pitch = 0.26; TPS.cur = 5.2; G.camZoom = clamp(G.camZoom, 0.6, 1.3); }
  if (P && G.started && !UI.isOpen()) {
    UI.buildHUD();
    UI.toast(v === 'tps' ? '🎥 Over-the-shoulder view' : '🎥 Top-down view', '#9fd0ff');
    if (v === 'tps') UI.msg(UI.padMode ? 'Right stick looks around. Press R3 to lock on, L3 to switch views.' : lockMode() ? `Click the game to use mouse look (Esc frees the mouse). ${keyLabel(kbBind('lockOn'))} locks on, ${keyLabel(kbBind('camMode'))} switches views.` : `Aim with the mouse cursor. Hold the right mouse button and drag to turn the camera. ${keyLabel(kbBind('lockOn'))} locks on, ${keyLabel(kbBind('camMode'))} switches views.`, '#9fd0ff');
  }
}
const lockMode = () => SETTINGS.mouseLook === 'locked';
function tryPointerLock() {
  if (!lockMode() || !isTPS() || UI.isOpen() || document.pointerLockElement || !TPS.canLock) return;
  try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { TPS.canLock = false; }); } catch (e) { TPS.canLock = false; }
}
canvas.addEventListener('mousedown', e => { if (e.button === 0) tryPointerLock(); });
document.addEventListener('pointerlockerror', () => { TPS.canLock = false; if (isTPS()) UI.msg('Mouse look is unavailable here — hold the right mouse button and drag to look around.', '#9fd0ff'); });
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  if (locked) TPS.hadLock = true;
  else if (lockMode() && TPS.hadLock && !TPS.quiet && isTPS() && !UI.isOpen() && !G.dead) UI.pauseMenu();
  TPS.quiet = false;
});
canvas.addEventListener('mousemove', e => {
  if (!isTPS() || UI.isOpen()) return;
  const locked = document.pointerLockElement === canvas;
  if (!locked && !mouse.right) return;
  const s = 0.0024 * (SETTINGS.mouseSens || 1);
  G.camYaw -= e.movementX * s;
  TPS.pitch = clamp(TPS.pitch + e.movementY * s * (SETTINGS.invertY ? -1 : 1), -0.55, 1.25);
  if (TPS.lock && Math.abs(e.movementX) > 40) TPS.lock = null; // a hard flick breaks the lock
});

// ---- camera placement with collision ----
const _camCols = [];
function camBlocked(x, y, z) {
  if (G.scene === 'world') {
    if (y < groundY(x, z) + 0.3) return true;
    nearbyColliders(x, z, _camCols);
    for (const o of _camCols) if (o.cam && y < groundY(o.x, o.z) + 7.5 && (o.w ? Math.abs(x - o.x) < o.w / 2 + 0.25 && Math.abs(z - o.z) < o.d / 2 + 0.25 : dist2(x, z, o.x, o.z) < (o.r + 0.25) ** 2)) return true;
    return false;
  }
  if (y < 0.3) return true;
  if (G.scene === 'house') return Math.abs(x) > ROOM.w / 2 - 0.3 || Math.abs(z) > ROOM.d / 2 - 0.3 || y > 3.0;
  return false;
}
function tpsCamera(dt) {
  const yaw = G.camYaw, pitch = TPS.pitch;
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const sh = TPS.shoulder * (G.scene === 'house' ? 0.6 : 1);
  const pivot = [P.x + rx * sh, P.y + 1.62, P.z + rz * sh];
  const want = 5.2 * G.camZoom * (G.scene === 'house' ? 0.75 : 1);
  const bx = Math.sin(yaw) * Math.cos(pitch), by = Math.sin(pitch), bz = Math.cos(yaw) * Math.cos(pitch);
  // the shoulder pivot itself may be inside a wall; fall back to the head
  if (camBlocked(pivot[0], pivot[1], pivot[2])) { pivot[0] = P.x; pivot[2] = P.z; }
  let d = want;
  for (let s = 0.35; s <= want; s += 0.18) if (camBlocked(pivot[0] + bx * s, pivot[1] + by * s, pivot[2] + bz * s)) { d = Math.max(0.45, s - 0.3); break; }
  TPS.cur = d < TPS.cur ? d : lerp(TPS.cur, d, Math.min(1, dt * 3.5));
  const eye = [pivot[0] + bx * TPS.cur, pivot[1] + by * TPS.cur, pivot[2] + bz * TPS.cur];
  const gy = sceneGround(eye[0], eye[2]) + 0.3; if (eye[1] < gy) eye[1] = gy;
  const target = [pivot[0] - bx * 12, pivot[1] - by * 12, pivot[2] - bz * 12];
  return { eye, target };
}

// ---- aiming: ray from the crosshair into the world ----
function screenRay(sx, sy) {
  const nx = sx / innerWidth * 2 - 1, ny = 1 - sy / innerHeight * 2, m = R.invVP;
  const un = z => { const w = m[3] * nx + m[7] * ny + m[11] * z + m[15]; return [(m[0] * nx + m[4] * ny + m[8] * z + m[12]) / w, (m[1] * nx + m[5] * ny + m[9] * z + m[13]) / w, (m[2] * nx + m[6] * ny + m[10] * z + m[14]) / w]; };
  const a = un(-1), b = un(1), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d);
  return { o: a, d: d.map(v => v / l) };
}
const hostile = e => !e.dead && !e.faint && !e.pet && e.team !== 'ally';
function tpsAim(dt, ml, vx, vz) {
  const world = G.scene === 'world';
  const locked = document.pointerLockElement === canvas;
  const centre = locked || UI.padMode || (lockMode() && !TPS.canLock);
  const sx = centre ? innerWidth / 2 : mouse.x, sy = centre ? innerHeight * 0.5 : mouse.y;
  TPS.sx = sx; TPS.sy = sy;
  // camera from the right stick / rotate keys
  const inv = SETTINGS.invertCam ? -1 : 1, cs = (SETTINGS.camSpeed || 1);
  if (pad.connected && !UI.isOpen()) { G.camYaw -= pad.ax[2] * dt * 2.8 * cs * inv; TPS.pitch = clamp(TPS.pitch + pad.ax[3] * dt * 1.8 * cs * (SETTINGS.invertY ? -1 : 1), -0.55, 1.25); if (TPS.lock && Math.abs(pad.ax[2]) > 0.85) TPS.lock = null; }
  if (aHeld('camLeft')) G.camYaw += dt * 2.2 * cs * inv; if (aHeld('camRight')) G.camYaw -= dt * 2.2 * cs * inv;
  // lock-on upkeep
  const L = TPS.lock;
  if (L && (!hostile(L) || dist2(L.x, L.z, P.x, P.z) > 34 * 34 || !world)) TPS.lock = null;
  if (TPS.lock) {
    const t = TPS.lock, want = Math.atan2(P.x - t.x, P.z - t.z);
    G.camYaw += angDiff(G.camYaw, want) * Math.min(1, dt * 5);
    const dd = Math.sqrt(dist2(t.x, t.z, P.x, P.z));
    TPS.pitch = lerp(TPS.pitch, clamp(0.32 - dd * 0.006, 0.12, 0.4), Math.min(1, dt * 3));
  }
  if (!world && G.scene !== 'house' && G.scene !== 'realm') return;
  // ray cast (needs this frame's camera; R holds last frame's, which is close enough)
  const ray = screenRay(sx, sy);
  let hitT = 1e9, hitE = null;
  if (world) for (const e of G.ents) {
    if (!hostile(e)) continue;
    const cy = e.y + e.r * 1.1 + (MONSTERS[e.type].fly ? 0.3 : 0), rr = e.r * 1.25 + 0.45;
    const ox = e.x - ray.o[0], oy = cy - ray.o[1], oz = e.z - ray.o[2];
    const tc = ox * ray.d[0] + oy * ray.d[1] + oz * ray.d[2]; if (tc < 0 || tc > 70) continue;
    const d2 = ox * ox + oy * oy + oz * oz - tc * tc; if (d2 > rr * rr) continue;
    const t = tc - Math.sqrt(rr * rr - d2); if (t < hitT) { hitT = t; hitE = e; }
  }
  let gT = -1;
  for (let t = 1.5, prev = 1.5; t < 90; prev = t, t += t < 20 ? 0.4 : 1.2) {
    const x = ray.o[0] + ray.d[0] * t, y = ray.o[1] + ray.d[1] * t, z = ray.o[2] + ray.d[2] * t;
    if (y < sceneGround(x, z)) { let a = prev, b = t; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (ray.o[1] + ray.d[1] * m < sceneGround(ray.o[0] + ray.d[0] * m, ray.o[2] + ray.d[2] * m)) b = m; else a = m; } gT = b; break; }
  }
  // controller aim assist: nearest foe close to the centre of view
  if (!hitE && UI.padMode && world) {
    const fx = -Math.sin(G.camYaw), fz = -Math.cos(G.camYaw); let bs = 1e9;
    for (const e of G.ents) { if (!hostile(e)) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d > 20 || d < 0.1) continue; const a = Math.acos(clamp((dx * fx + dz * fz) / d, -1, 1)); if (a > 0.3) continue; const s = a * 30 + d; if (s < bs) { bs = s; hitE = e; } }
  }
  TPS.aimEnt = TPS.lock || hitE;
  if (TPS.lock) G.aim = [TPS.lock.x, TPS.lock.y, TPS.lock.z];
  else if (hitE && (gT < 0 || hitT <= gT + 1 || UI.padMode)) G.aim = [hitE.x, hitE.y, hitE.z];
  else if (gT > 0) G.aim = [ray.o[0] + ray.d[0] * gT, ray.o[1] + ray.d[1] * gT, ray.o[2] + ray.d[2] * gT];
  else { const t = 40; G.aim = [ray.o[0] + ray.d[0] * t, P.y, ray.o[2] + ray.d[2] * t]; }
  // building placement stays close to the player
  if (G.place) { const dx = G.aim[0] - P.x, dz = G.aim[2] - P.z, d = Math.hypot(dx, dz); if (d > 7) { G.aim[0] = P.x + dx / d * 7; G.aim[2] = P.z + dz / d * 7; } }
  if (G.lastTarget !== TPS.lock && TPS.lock) G.lastTarget = TPS.lock;
  // facing: toward the crosshair when fighting or locked on, otherwise toward travel
  const fighting = TPS.lock || mouse.down || aHeld('attack') || P.attackT > 0.05 || G.place;
  const turn = want => { P.rot += angDiff(P.rot, want) * Math.min(1, dt * 14); };
  if (P.dash || window.DBGCAM) return;
  if (fighting) turn(Math.atan2(G.aim[0] - P.x, G.aim[2] - P.z));
  else if (ml > 0.2) turn(Math.atan2(vx, vz));
}
// snap facing to the crosshair the instant an attack or skill fires
function tpsFaceAim() { if (isTPS() && !TPS.lock && G.aim) P.rot = Math.atan2(G.aim[0] - P.x, G.aim[2] - P.z); else if (isTPS() && TPS.lock) P.rot = Math.atan2(TPS.lock.x - P.x, TPS.lock.z - P.z); }

function toggleLock() {
  if (!isTPS()) return;
  if (TPS.lock) { TPS.lock = null; return; }
  const fx = -Math.sin(G.camYaw), fz = -Math.cos(G.camYaw); let best = null, bs = 1e9;
  for (const e of G.ents) { if (!hostile(e)) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d > 28) continue; const a = d < 0.1 ? 0 : Math.acos(clamp((dx * fx + dz * fz) / d, -1, 1)); if (a > 1.1 && d > 5) continue; const s = a * 12 + d * 0.4 + (e.team === 'neutral' ? 6 : 0); if (s < bs) { bs = s; best = e; } }
  if (best) { TPS.lock = best; G.lastTarget = best; } else UI.msg('No target in view.', '#aaaaaa');
}

// ---- crosshair element ----
function updateCrosshair() {
  const el = document.getElementById('xhair'); if (!el) return;
  const show = isTPS() && !UI.isOpen() && !G.dead && G.scene === 'world' && !G.place;
  const cur = show && !lockMode() && !UI.padMode ? 'none' : ''; if (canvas.style.cursor !== cur) canvas.style.cursor = cur;
  el.style.display = show ? 'block' : 'none'; if (!show) return;
  let x = TPS.sx, y = TPS.sy;
  if (TPS.lock) { const L = TPS.lock, p = R.worldToScreen(L.x, L.y + L.r * 1.1 + (MONSTERS[L.type].fly ? 0.3 : 0), L.z); if (p) { x = p[0]; y = p[1]; } }
  el.style.transform = `translate(${x}px,${y}px)`;
  el.className = TPS.lock ? 'lock' : TPS.aimEnt ? 'hot' : '';
}
