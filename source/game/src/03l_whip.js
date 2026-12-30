// ============================================================================
//  WHIP — braided leather whip: wrapped handle with a turk's-head knot and a
//  jointed, tapering lash that hangs and sways at rest and rolls out into a
//  crack when attacking. Loose whips (loot, shop, racks) are shown coiled.
// ============================================================================
const WHIP_SEG = 12, WHIP_LEN = 0.12;
const _whipMeshCache = {};
function whipColours(tier) {
  const mc = hexRGB(TIERS[clamp(tier, 0, MAX_TIER)].col), gem = TIERS[clamp(tier, 0, MAX_TIER)].glow ? hexRGB(TIERS[clamp(tier, 0, MAX_TIER)].glow) : tier >= 5 ? hexRGB(0xff9030) : tier >= 4 ? hexRGB(0x60e0ff) : null;
  const leather = HD.mix([0.36, 0.22, 0.12], mc, 0.25), dark = HD.sh(leather, 0.6), light = HD.mix(leather, [0.75, 0.6, 0.42], 0.35);
  return { mc, gem, leather, dark, light, gold: hexRGB(0xd8b04a) };
}
// braided colour: alternating diagonal plaits
const braid = (C, k) => (pt, u) => (((u * 8 + pt.y * 60) | 0) % 2 ? C.leather : HD.mix(C.leather, C.light, 0.55 * k));
function whipHandleMesh(tier, mb = new MB()) {
  const C = whipColours(tier);
  const _ps = MB.autoSmooth; MB.autoSmooth = true;
  try {
    // knob / pommel knot
    mb.mat(0); HD.part(mb, [[-0.2, 0.03, 0.03, 0.03], [-0.17, 0.052, 0.052, 0.052], [-0.13, 0.045, 0.045, 0.045], [-0.11, 0.036, 0.036, 0.036]], { nu: 16, dens: 160, capA: true, paint: hdPaint(C.dark, { noise: 0.12, fn: (pt, u) => (((u * 10) | 0) % 2 ? C.dark : C.leather) }) });
    // wrapped grip: diagonal leather wrapping over a slightly swelling core
    HD.part(mb, [[-0.11, 0.032, 0.032, 0.032], [0.0, 0.036, 0.036, 0.036], [0.12, 0.033, 0.033, 0.033], [0.17, 0.028, 0.028, 0.028]], { nu: 16, dens: 120, paint: hdPaint(C.leather, { noise: 0.08, fn: (pt, u) => ((u * 6 + pt.y * 22) % 1 < 0.18 ? C.dark : C.leather) }) });
    // metal ferrule (tier coloured) + optional gem
    mb.mat(10); HD.part(mb, [[0.16, 0.036, 0.036, 0.036], [0.2, 0.034, 0.034, 0.034], [0.22, 0.026, 0.026, 0.026]], { nu: 16, dens: 160, paint: hdPaint(HD.sh(C.mc, 0.9), { noise: 0.03, fn: (pt, u, v) => v > 0.45 && v < 0.6 ? C.gold : null }) }); mb.mat(0);
    if (C.gem) mb.glow(0.8).sphere(0, -0.215, 0, 0.026, 0.026, 0.026, 8, C.gem).glow(0);
    // turk's-head knot at the transition
    HD.part(mb, [[0.22, 0.026, 0.026, 0.026], [0.245, 0.03, 0.03, 0.03], [0.27, 0.022, 0.022, 0.022]], { nu: 14, dens: 200, paint: hdPaint(C.light, { noise: 0.1, fn: (pt, u) => (((u * 12) | 0) % 2 ? C.light : C.dark) }) });
  } finally { MB.autoSmooth = _ps; }
  return mb;
}
// one lash segment: a braided tapering tube from y=0 to y=WHIP_LEN
function whipSegMesh(tier, i) {
  const C = whipColours(tier), r0 = 0.019 * (1 - i / WHIP_SEG * 0.82), r1 = 0.019 * (1 - (i + 1) / WHIP_SEG * 0.82), mb = new MB();
  const _ps = MB.autoSmooth; MB.autoSmooth = true;
  try {
    HD.part(mb, [[-0.006, r0, r0, r0], [WHIP_LEN + 0.004, r1, r1, r1]], { nu: 10, dens: 90, paint: braid(C, 1 - i / WHIP_SEG * 0.5) });
    if (i === WHIP_SEG - 1) { // fall + frayed cracker at the tip
      HD.tube(mb, [[0, WHIP_LEN, 0], [0.004, WHIP_LEN + 0.08, 0.003], [-0.004, WHIP_LEN + 0.15, 0.006]], [0.006, 0.005, 0.004], C.dark, 5);
      for (let k = 0; k < 5; k++) { const a = k * 1.26; HD.tube(mb, [[0, WHIP_LEN + 0.15, 0.006], [Math.cos(a) * 0.01, WHIP_LEN + 0.21, 0.006 + Math.sin(a) * 0.01]], [0.003, 0.0005], [0.9, 0.86, 0.78], 3); }
      if (C.gem) mb.glow(0.6).sphere(0, WHIP_LEN + 0.2, 0.006, 0.01, 0.01, 0.01, 6, C.gem).glow(0);
    }
  } finally { MB.autoSmooth = _ps; }
  return mb.build();
}
// coiled whip for loot / shops / item previews
{
  const _wm = weaponMesh;
  weaponMesh = function (type, tier) {
    if (type !== 'whip' || typeof HD === 'undefined') return _wm.apply(this, arguments);
    const mb = whipHandleMesh(tier), C = whipColours(tier);
    const _ps = MB.autoSmooth; MB.autoSmooth = true;
    try {
      // the lash coiled in three loops hanging beside the handle, tail trailing out
      const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * 6.2832 * 3, r = 0.15 - t * 0.02; pts.push([Math.cos(a) * r + 0.0, 0.28 + 0.06 + Math.sin(a) * r * 0.25 + t * 0.03, Math.sin(a) * r + 0.16]); }
      for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([0.13 - t * 0.05, 0.37 + t * 0.25, 0.16 + Math.sin(t * 3) * 0.05]); }
      HD.tube(mb, pts, t => 0.018 * (1 - t * 0.75), t => (((t * 120) | 0) % 2 ? C.leather : C.light), 8);
      HD.tube(mb, [[0, 0.27, 0], [0, 0.3, 0.05], [0.03, 0.33, 0.12]], [0.02, 0.019, 0.018], C.leather, 8);
    } finally { MB.autoSmooth = _ps; }
    return mb.build();
  };
}
// equipped: handle + jointed lash
{
  const _sw = setWeapon;
  setWeapon = function (model, type, tier) {
    const r = _sw.apply(this, arguments);
    const p = model.parts;
    if (p.lash) p.lash = null;
    if (type === 'whip' && p.weapon && typeof HD !== 'undefined') {
      if (p.weapon.mesh) freeMesh(p.weapon.mesh);
      p.weapon.mesh = whipHandleMesh(tier).build();
      p.weapon.pos = [0, -0.44, 0.07];
      let parent = p.weapon, seg0 = null; const lash = [];
      for (let i = 0; i < WHIP_SEG; i++) { const n = new Node(whipSegMesh(tier, i)); n.pos = i === 0 ? [0, 0.27, 0] : [0, WHIP_LEN, 0]; parent.add(n); lash.push(n); parent = n; }
      p.lash = lash; model.whipT = 0;
    }
    return r;
  };
}
// lash motion: hangs and sways at rest, trails on the wind-up, a wave rolls out and cracks
{
  const _ah = animHumanoid;
  animHumanoid = function (m, walk, phase, attackT) {
    const r = _ah.apply(this, arguments);
    const L = m.parts && m.parts.lash; if (!L) return r;
    const t = R.time + (m.seed || 0);
    if (attackT > 0 && m.style === 'whip') {
      const a = 1 - attackT, up = aSeg(a, 0, 0.3), crack = aSeg(a, 0.3, 0.62), rec = aSeg(a, 0.62, 1);
      for (let i = 0; i < L.length; i++) {
        const f = i / (L.length - 1);
        let bend;
        if (a < 0.3) bend = 0.18 + up * (-0.55 + f * 0.25);                                     // trailing behind as the arm goes up
        else if (a < 0.62) { const front = crack * 1.25 - f; bend = front > 0 ? Math.sin(Math.min(1, front * 2.5) * 3.14) * -0.5 * (1 - f * 0.3) + 0.02 : -0.35 + f * 0.1; } // the loop rolls down the lash
        else bend = lerp(0.02, 0.2, rec) + Math.sin(t * 9 - i * 0.8) * 0.08 * (1 - rec);
        L[i].rot = [bend, Math.sin(t * 7 - i) * 0.05 * (a < 0.62 ? 1 : 1 - rec), 0];
      }
      if (a > 0.55 && a < 0.6 && !m._cracked) { m._cracked = true; const tip = L[L.length - 1]; if (typeof emit === 'function' && m.pos) emit(m.pos[0] + Math.sin(m.rot[1]) * 1.9, m.pos[1] + 1.1, m.pos[2] + Math.cos(m.rot[1]) * 1.9, 6, [1, 0.95, 0.8], { speed: 2.2, up: 0.6, life: 0.25, size: 0.07, boost: 2 }); }
    } else {
      m._cracked = false;
      const sway = Math.sin(t * 1.6) * 0.06 + walk * Math.sin(phase) * 0.12;
      for (let i = 0; i < L.length; i++) L[i].rot = [0.2 + Math.sin(t * 2.1 - i * 0.5) * 0.04 * (1 + i * 0.15) + (i < 3 ? 0.05 : 0), sway * (0.5 + i * 0.08), Math.sin(t * 1.3 - i * 0.4) * 0.05];
    }
    return r;
  };
}
