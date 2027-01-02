// ============================================================================
//  SPELL EFFECTS — magic circles when casting, element trails on spell
//  projectiles, per-element impacts (lightning from the sky, flame columns,
//  ice shards, rock spikes, light beams, void vortices, meteors falling in)
//  and short flashes of light. Purely visual: damage is untouched here.
// ============================================================================
const FLASHES = [];
function flash(x, y, z, col, r = 9, i = 2.2, t = 0.25) { if (FLASHES.length > 10) FLASHES.shift(); FLASHES.push({ x, y, z, c: col, r, i, t, max: t }); }
const SCHOOL_COL = { arcane: [0.72, 0.45, 1] };
const fxCol = (sk) => sk.element && sk.element !== 'none' ? EL[sk.element].col : SCHOOL_COL[sk.school] || (sk.eclipseArt ? [0.62, 0.3, 1] : [0.75, 0.6, 1]);
const fxEl = (sk) => sk.element && sk.element !== 'none' ? sk.element : 'arcane';
const isSpell = (sk, caster) => { const b = sk.chainOf ? SKILLS[sk.chainOf] : sk; return !!b && (b.cls === 'mage' || b.eclipseArt || (caster && caster.cls === 'mage') || (caster === P && P.cls === 'mage') || b.cls === 'chronomancer'); };

// one burst of an element's signature particles at a point
function elementBurst(el, x, y, z, r, big) {
  const k = big ? 1.8 : 1;
  switch (el) {
    case 'fire':
      emit(x, y + 0.2, z, Math.round(26 * k), [1, 0.55, 0.15], { spread: r * 1.2, up: 7 * k, speed: 1, grav: -1, life: 0.7, size: 0.45, boost: 1.6 });
      emit(x, y + 0.2, z, Math.round(18 * k), [1, 0.85, 0.35], { spread: r * 0.8, up: 4, speed: 3, life: 0.5, size: 0.18, boost: 2 });
      emit(x, y + 1.5, z, Math.round(10 * k), [0.25, 0.22, 0.22], { spread: r, up: 2.5, speed: 0.6, grav: -0.5, life: 1.4, size: 0.7, soft: true, alpha: 0.5, grow: 1 });
      break;
    case 'water':
      for (let q = 0; q < 10 * k; q++) { const a = Math.random() * 6.28, d = Math.random() * r; emit(x + Math.cos(a) * d, y + 0.1, z + Math.sin(a) * d, 1, [0.75, 0.92, 1], { up: 7 + Math.random() * 4, speed: 0.5, grav: 14, life: 0.6, size: 0.22, boost: 1.4 }); }
      emit(x, y + 0.3, z, Math.round(16 * k), [0.85, 0.95, 1], { spread: r * 1.6, up: 0.6, speed: 1, grav: 0, life: 1.1, size: 0.8, soft: true, alpha: 0.35, grow: 1.2 });
      break;
    case 'earth':
      emit(x, y + 0.1, z, Math.round(22 * k), [0.55, 0.42, 0.3], { spread: r, up: 8, speed: 2.5, grav: 16, life: 0.8, size: 0.32 });
      emit(x, y + 0.3, z, Math.round(14 * k), [0.6, 0.52, 0.42], { spread: r * 1.5, up: 1, speed: 2, grav: 0, life: 1, size: 0.9, soft: true, alpha: 0.4, grow: 1 });
      break;
    case 'wind': {
      for (let q = 0; q < 24 * k; q++) { const a = q / (24 * k) * 6.28 * 2, d = r * (0.3 + (q % 7) / 9); emit(x + Math.cos(a) * d, y + 0.3 + q * 0.08, z + Math.sin(a) * d, 1, [0.85, 1, 0.92], { vx: -Math.sin(a) * 6, vz: Math.cos(a) * 6, up: 1, speed: 0, grav: 0, life: 0.5, size: 0.16, boost: 1.5 }); }
      break;
    }
    case 'light':
      emit(x, y + 0.2, z, Math.round(30 * k), [1, 0.95, 0.65], { spread: r * 1.2, up: 6, speed: 1.5, grav: -1, life: 0.8, size: 0.2, boost: 2.2 });
      emit(x, y + 0.5, z, Math.round(8 * k), [1, 1, 0.9], { spread: r * 0.5, up: 3, speed: 0.4, grav: 0, life: 0.6, size: 0.9, soft: true, alpha: 0.6, boost: 1.6 });
      break;
    case 'dark':
      for (let q = 0; q < 22 * k; q++) { const a = Math.random() * 6.28, d = r * (0.6 + Math.random() * 0.5); emit(x + Math.cos(a) * d, y + 0.2, z + Math.sin(a) * d, 1, Math.random() < 0.5 ? [0.55, 0.2, 0.9] : [0.12, 0.05, 0.2], { vx: -Math.cos(a) * d * 2.2, vz: -Math.sin(a) * d * 2.2, up: 2.5, speed: 0, grav: -1, life: 0.7, size: 0.3, boost: 1.4 }); }
      break;
    default:
      emit(x, y + 0.4, z, Math.round(28 * k), [0.75, 0.5, 1], { spread: r, up: 4, speed: 3, grav: 0, life: 0.6, size: 0.2, boost: 2 });
      emit(x, y + 0.4, z, Math.round(10 * k), [1, 0.85, 1], { spread: r * 0.4, up: 2, speed: 5, grav: 0, life: 0.35, size: 0.12, boost: 2.5 });
  }
}
// a jagged bolt from the sky
function lightningBolt(x, y, z, col = [0.8, 0.9, 1]) {
  let px = x + (Math.random() - 0.5) * 2, pz = z + (Math.random() - 0.5) * 2;
  for (let h = 16; h > 0; h -= 0.5) { px += (Math.random() - 0.5) * 0.7; pz += (Math.random() - 0.5) * 0.7; const f = h / 16; emit(px * f + x * (1 - f), y + h, pz * f + z * (1 - f), 2, col, { speed: 0.2, up: 0, grav: 0, drag: 0, life: 0.18, size: 0.28, boost: 3 }); }
  flash(x, y + 3, z, [0.75, 0.85, 1], 14, 4, 0.18); UI.shakeT = Math.max(UI.shakeT || 0, 0.12);
}
// a column of light / fire from the sky
function skyBeam(x, y, z, col, r) {
  for (let h = 0; h < 18; h += 0.6) emit(x + (Math.random() - 0.5) * r * 0.5, y + h, z + (Math.random() - 0.5) * r * 0.5, 2, col, { speed: 0.3, up: -2, grav: 0, life: 0.35, size: 0.5, boost: 2 });
}
// something big falling in over `delay` seconds (meteor, cataclysm, starfall)
function fallingStar(x, y, z, col, delay, size = 1) {
  const sx = x + 7, sz = z + 4, sy = y + 22, steps = Math.max(4, Math.round(delay / 0.05));
  for (let s = 0; s < steps; s++) G.pending.push({ t: s * delay / steps, fn: () => {
    const f = s / steps, px = sx + (x - sx) * f, py = sy + (y - sy) * f, pz = sz + (z - sz) * f;
    sprites.sprite(px, py, pz, 1.2 * size, [...col, 0.95]); sprites.sprite(px, py, pz, 2.6 * size, [...col, 0.3]);
    emit(px, py, pz, 6, col, { speed: 1, up: 0.5, grav: 0, life: 0.5, size: 0.4 * size, boost: 1.8 });
    emit(px, py, pz, 2, [0.25, 0.2, 0.2], { speed: 0.4, up: 0.5, grav: -0.5, life: 1, size: 0.8 * size, soft: true, alpha: 0.5 });
  } });
}
function magicCircle(x, y, z, col, r = 1.6, t = 0.6) {
  G.fx.push({ x, z, r, t, max: t, col, ring: true }); G.fx.push({ x, z, r: r * 0.62, t: t * 0.8, max: t * 0.8, col: col.map(v => Math.min(1, v * 0.6 + 0.4)), ring: true });
  for (let q = 0; q < 14; q++) { const a = q / 14 * 6.28; emit(x + Math.cos(a) * r, y + 0.1, z + Math.sin(a) * r, 1, col, { up: 2.5, speed: 0, grav: -0.5, life: 0.7, size: 0.14, boost: 2 }); }
}
// the effect plan for each kind of spell
function spellFx(caster, sk, aim) {
  const col = fxCol(sk), el = fxEl(sk), y0 = caster.y || groundY(caster.x, caster.z), big = !!sk.eclipseArt || !!sk.ult || (sk.pow || 0) >= 4;
  magicCircle(caster.x, y0, caster.z, col, big ? 2.4 : 1.6);
  flash(caster.x, y0 + 1.5, caster.z, col, big ? 10 : 7, big ? 2.2 : 1.4, 0.3);
  if (sk.kind === 'ground') {
    let tx = aim.x, tz = aim.z; const d = Math.hypot(tx - caster.x, tz - caster.z), rng = sk.range || 14;
    if (d > rng) { tx = caster.x + (tx - caster.x) / d * rng; tz = caster.z + (tz - caster.z) / d * rng; }
    const ty = groundY(tx, tz), delay = sk.delay || 0.15, hits = sk.hits || 1;
    magicCircle(tx, ty, tz, col, sk.r, delay + hits * 0.25 + 0.2);
    if (sk.delay >= 0.6 && (el === 'fire' || el === 'light' || el === 'arcane')) fallingStar(tx, ty, tz, col, delay, big ? 1.8 : 1.1);
    for (let h = 0; h < hits; h++) G.pending.push({ t: delay + h * 0.25, fn: () => {
      const px = hits > 1 ? tx + (Math.random() - 0.5) * sk.r * 1.2 : tx, pz = hits > 1 ? tz + (Math.random() - 0.5) * sk.r * 1.2 : tz;
      if (el === 'wind') lightningBolt(px, ty, pz);
      else if (el === 'light') skyBeam(px, ty, pz, [1, 0.95, 0.7], Math.min(2, sk.r));
      elementBurst(el, px, ty, pz, Math.min(sk.r, hits > 1 ? 2 : sk.r), big && h === 0);
      if (h === 0 || h === hits - 1) flash(px, ty + 1.5, pz, col, sk.r * 2.5, big ? 3.5 : 2, 0.3);
      if (big && h === 0) { UI.shakeT = Math.max(UI.shakeT || 0, 0.35); for (let k = 0; k < 3; k++) G.fx.push({ x: tx, z: tz, r: sk.r * (0.6 + k * 0.35), t: 0.4 + k * 0.15, max: 0.4 + k * 0.15, col }); }
    } });
  } else if (sk.kind === 'nova') {
    const hits = sk.hits || 1;
    for (let h = 0; h < hits; h++) G.pending.push({ t: h * 0.22, fn: () => {
      for (let k = 0; k < 3; k++) G.fx.push({ x: caster.x, z: caster.z, r: sk.r * (0.45 + k * 0.28), t: 0.3 + k * 0.1, max: 0.3 + k * 0.1, col, ring: k > 0 });
      for (let q = 0; q < 6; q++) { const a = q / 6 * 6.28 + h; elementBurst(el, caster.x + Math.cos(a) * sk.r * 0.6, y0, caster.z + Math.sin(a) * sk.r * 0.6, 1, false); }
      flash(caster.x, y0 + 1.2, caster.z, col, sk.r * 2.2, big ? 3 : 1.8, 0.25);
      if (big && h === 0) UI.shakeT = Math.max(UI.shakeT || 0, 0.3);
    } });
  } else if (sk.kind === 'melee') {
    const dir = aim.ang;
    for (let q = 0; q < 16; q++) { const a = dir - (sk.arc || 1.2) / 2 + (sk.arc || 1.2) * q / 15, rr = sk.r * (0.5 + Math.random() * 0.5); elementBurst(el === 'arcane' ? 'none' : el, caster.x + Math.sin(a) * rr, y0, caster.z + Math.cos(a) * rr, 0.4, false); }
  } else if (sk.kind === 'dash') {
    for (let s = 0; s < 6; s++) G.pending.push({ t: s * 0.04, fn: () => { elementBurst(el, caster.x, (caster.y || 0) + 0.6, caster.z, 0.8, false); if (el === 'fire') emit(caster.x, (caster.y || 0) + 1.2, caster.z, 10, [1, 0.6, 0.15], { spread: 1.2, up: 1, speed: 2, grav: -1, life: 0.6, size: 0.5, boost: 1.8 }); } });
  } else if (sk.kind === 'buff' || sk.kind === 'heal') {
    skyBeam(caster.x, y0, caster.z, col, 1);
  }
}
{
  const _cs = castSkill;
  castSkill = function (caster, id, lv, aim) {
    const r = _cs.apply(this, arguments);
    try { const sk = skillAt(id, lv); if (isSpell(sk, caster) || sk.eclipseArt || (sk.ult && sk.cls !== 'pet')) spellFx(caster, sk, aim); } catch (e) { console.error(e); }
    return r;
  };
  // element trails and glowing cores on friendly spell projectiles
  const _up = updateProjs;
  updateProjs = function (dt) {
    for (const p of G.projs) {
      if (p.arrow || p.team !== 'ally') continue;
      const el = p.element || 'none', c = p.col;
      sprites.sprite(p.x, p.y, p.z, p.size * 2.6, [...c, 0.22]); sprites.sprite(p.x, p.y, p.z, p.size * 0.55, [1, 1, 1, 0.85]);
      if (Math.random() > dt * 60) continue;
      if (el === 'fire') { emit(p.x, p.y, p.z, 2, [1, 0.6, 0.18], { speed: 0.6, up: 1.2, grav: -1, life: 0.4, size: p.size * 0.7, boost: 1.6 }); if (Math.random() < 0.3) emit(p.x, p.y, p.z, 1, [0.3, 0.28, 0.28], { speed: 0.3, up: 1, grav: -0.5, life: 0.9, size: p.size * 1.4, soft: true, alpha: 0.4, grow: 1 }); }
      else if (el === 'water') emit(p.x, p.y, p.z, 2, [0.75, 0.92, 1], { speed: 0.6, up: 0.4, grav: 7, life: 0.4, size: p.size * 0.4, boost: 1.4 });
      else if (el === 'earth') emit(p.x, p.y, p.z, 1, [0.5, 0.4, 0.3], { speed: 1.5, up: 1, grav: 12, life: 0.5, size: p.size * 0.35 });
      else if (el === 'wind') { const a = R.time * 20 + p.x; emit(p.x + Math.cos(a) * p.size, p.y + Math.sin(a) * p.size, p.z, 1, [0.85, 1, 0.92], { speed: 0, up: 0, grav: 0, life: 0.3, size: p.size * 0.35, boost: 1.6 }); }
      else if (el === 'light') emit(p.x, p.y, p.z, 2, [1, 0.95, 0.7], { speed: 1.2, up: 0.4, grav: 0, life: 0.35, size: p.size * 0.3, boost: 2.2 });
      else if (el === 'dark') emit(p.x, p.y, p.z, 2, Math.random() < 0.5 ? [0.5, 0.2, 0.85] : [0.1, 0.04, 0.16], { speed: 0.5, up: 0.8, grav: -0.5, life: 0.6, size: p.size * 0.6, boost: 1.3 });
      else emit(p.x, p.y, p.z, 2, [0.78, 0.55, 1], { speed: 0.8, up: 0.3, grav: 0, life: 0.35, size: p.size * 0.35, boost: 2 });
    }
    return _up.apply(this, arguments);
  };
  const _ex = explodeAt;
  explodeAt = function (p, direct) {
    const r = _ex.apply(this, arguments);
    if (p.team === 'ally') { elementBurst(p.element && p.element !== 'none' ? p.element : 'arcane', p.x, p.y - 0.8, p.z, p.explode * 0.7, p.explode >= 3.5); flash(p.x, p.y, p.z, p.col, p.explode * 3, 2.4, 0.22); G.fx.push({ x: p.x, z: p.z, r: p.explode * 1.25, t: 0.45, max: 0.45, col: p.col, ring: true }); }
    return r;
  };
}
