// ============================================================================
//  ORGANIC BODIES — replaces the boxy body/limb meshes of every humanoid
//  (player classes, NPCs, bandits) with smooth anatomical surfaces built from
//  stacked elliptical cross-sections ("lathe"). The skeleton, joints, head,
//  face animation, hair, tails and capes are kept, so animation is unchanged.
// ============================================================================
// smooth a list of rings with Catmull-Rom splines: every numeric field (and colour) is interpolated
function subdivRings(rings, steps = 2) {
  if (rings.length < 3 || steps < 2) return rings;
  const out = [], get = i => rings[Math.max(0, Math.min(rings.length - 1, i))];
  const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); };
  for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < steps; s++) {
    const t = s / steps, A = get(i - 1), B = get(i), C = get(i + 1), D = get(i + 2), r = [];
    for (let k = 0; k < Math.max(B.length, C.length); k++) {
      const pick = R_ => R_[k] ?? (typeof B[k] === 'number' ? 0 : B[k]);
      if (Array.isArray(B[k])) r[k] = B[k].map((v, j) => v + ((C[k] || B[k])[j] - v) * t);
      else if (typeof B[k] === 'number') { const v = cr(pick(A), pick(B), pick(C), pick(D), t); r[k] = (k === 1 || k === 2) ? Math.max(0.001, v) : v; } // only radii must stay positive
      else r[k] = B[k];
    }
    out.push(r);
  }
  out.push(rings[rings.length - 1]);
  return out;
}
// rings: [y, rx, rz, col, cz=0, cx=0] — consecutive rings are joined smoothly
function lathe(mb, rings, seg = 14, capT = false, capB = false) {
  rings = subdivRings(rings, 2);
  const pt = (r, a) => [ (r[5] || 0) + Math.cos(a) * r[1], r[0], (r[4] || 0) + Math.sin(a) * r[2] ];
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1];
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * 6.2832, a1 = (k + 1) / seg * 6.2832;
      const p0 = pt(A, a0), p1 = pt(A, a1), q0 = pt(B, a0), q1 = pt(B, a1);
      if (A[0] > B[0]) { mb.triC(p0, q1, q0, A[3], B[3], B[3]); mb.triC(p0, p1, q1, A[3], A[3], B[3]); }
      else { mb.triC(p0, q0, q1, A[3], B[3], B[3]); mb.triC(p0, q1, p1, A[3], B[3], A[3]); }
    }
  }
  const cap = (r, up) => { const c = [r[5] || 0, r[0] + (up ? 0.004 : -0.004), r[4] || 0]; for (let k = 0; k < seg; k++) { const a0 = k / seg * 6.2832, a1 = (k + 1) / seg * 6.2832; if (up) mb.tri(c, pt(r, a1), pt(r, a0), r[3]); else mb.tri(c, pt(r, a0), pt(r, a1), r[3]); } };
  if (capT) cap(rings[0][0] > rings[rings.length - 1][0] ? rings[0] : rings[rings.length - 1], true);
  if (capB) cap(rings[0][0] > rings[rings.length - 1][0] ? rings[rings.length - 1] : rings[0], false);
}
// rings along z (for horizontal animal torsos): [z, rx, ry, col, cy]
function latheZ(mb, rings, seg = 14, capF = true, capR = true) {
  const pt = (r, a) => [Math.cos(a) * r[1], (r[4] || 0) + Math.sin(a) * r[2], r[0]];
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1];
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * 6.2832, a1 = (k + 1) / seg * 6.2832;
      const p0 = pt(A, a0), p1 = pt(A, a1), q0 = pt(B, a0), q1 = pt(B, a1);
      mb.triC(p0, q1, q0, A[3], B[3], B[3]); mb.triC(p0, p1, q1, A[3], A[3], B[3]);
    }
  }
  const cap = (r, front) => { const c = [0, r[4] || 0, r[0] + (front ? 0.01 : -0.01)]; for (let k = 0; k < seg; k++) { const a0 = k / seg * 6.2832, a1 = (k + 1) / seg * 6.2832; mb.tri(c, pt(r, front ? a1 : a0), pt(r, front ? a0 : a1), r[3]); } };
  if (capR) cap(rings[0], false); if (capF) cap(rings[rings.length - 1], true);
}
const shade = (c, k) => c.map(v => Math.min(1, v * k));
{
  const _origHum = buildHumanoid;
  buildHumanoid = function (opt) {
    const root = _origHum(opt);
    if (opt.blocky) return root;
    const _ps = MB.autoSmooth; MB.autoSmooth = true;
    try { rebuildBody(root, opt); rebuildHead(root, opt); } catch (e) { console.warn('organic body failed', e); }
    finally { MB.autoSmooth = _ps; }
    return root;
  };
}
function rebuildBody(root, opt) {
  const P_ = root.parts, fem = !!opt.fem, cls = opt.cls, role = opt.role, arm = opt.armor || {};
  const skin = hexRGB(opt.skin ?? 0xf0c8a0), out = hexRGB(opt.outfit ?? 0x3a5a8a), out2 = hexRGB(opt.outfit2 ?? 0x2a2a35), acc = hexRGB(opt.accent ?? 0xd8b04a);
  const metal = t => hexRGB(TIERS[clamp(t, 0, MAX_TIER)].col).map(v => v * 0.8);
  const tierGlow = t => TIERS[clamp(t, 0, MAX_TIER)].glow ? hexRGB(TIERS[clamp(t, 0, MAX_TIER)].glow) : (t >= 5 ? hexRGB(0xff9030) : hexRGB(0x60e0ff));
  const leather = hexRGB(0x6a4428), skinD = shade(skin, 0.9), skinS = shade(skin, 0.82);
  const boot = arm.feet != null ? (arm.feet >= 2 ? metal(arm.feet) : shade(leather, 0.85)) : hexRGB(0x3a2a1e);
  const tw = fem ? 0.44 : 0.54, CY = 0.95, S = 16;
  const swap = (node, mb) => { if (node.mesh) freeMesh(node.mesh); node.mesh = mb.build(); };

  // ---------------- legs ----------------
  for (const s of [-1, 1]) {
    const thigh = P_[s < 0 ? 'legL' : 'legR'], shin = P_[s < 0 ? 'shinL' : 'shinR'];
    let m = new MB();
    const pants = out2, pantsD = shade(out2, 0.88);
    lathe(m, [[0.06, 0.13, 0.14, pants], [-0.04, 0.14, 0.15, pants, 0.005], [-0.18, 0.13, 0.14, pants, 0.01], [-0.32, 0.11, 0.12, pants, 0.005], [-0.42, 0.095, 0.105, pantsD], [-0.5, 0.09, 0.1, pantsD, 0.008]], S);
    m.sphere(0, -0.46, 0.035, 0.085, 0.08, 0.07, 9, pantsD); // kneecap
    m.box(s * 0.13, -0.42, 0, 0.012, 0.4, 0.04, shade(pants, 0.78)); // outer seam
    swap(thigh, m);
    m = new MB();
    const bootT = arm.feet != null ? -0.1 : -0.17;
    lathe(m, [[0.04, 0.09, 0.1, pantsD, 0.008], [-0.06, 0.095, 0.11, pantsD, -0.012], [bootT + 0.02, 0.085, 0.095, pantsD, -0.01]], S);
    m.mat(arm.feet >= 2 ? 10 : 0);
    // boot: cuff, shaft hugging the calf, ankle, then the foot pointing forward
    lathe(m, [[bootT + 0.03, 0.105, 0.115, shade(boot, 1.12), -0.008], [bootT - 0.02, 0.1, 0.112, boot, -0.01], [-0.3, 0.085, 0.095, boot, -0.004], [-0.4, 0.08, 0.09, boot], [-0.43, 0.085, 0.095, shade(boot, 0.9)]], S, true);
    m.sphere(0, -0.425, 0.07, 0.085, 0.055, 0.15, 12, boot);              // foot
    m.sphere(0, -0.43, 0.17, 0.07, 0.045, 0.06, 10, shade(boot, 0.95));   // toe
    m.mat(0); m.rbox(0, -0.475, 0.07, 0.17, 0.035, 0.36, shade(boot, 0.5), 0.6); // sole
    m.box(0, -0.475, -0.07, 0.15, 0.05, 0.1, shade(boot, 0.45));                 // heel
    if (arm.feet == null || arm.feet < 2) for (let k = 0; k < 3; k++) m.box(0, -0.37 + k * 0.05, 0.1, 0.1, 0.012, 0.01, shade(boot, 0.55)); // laces
    if (arm.feet >= 2) { m.mat(10); lathe(m, [[-0.1, 0.11, 0.12, shade(metal(arm.feet), 1.1), 0.01], [-0.32, 0.095, 0.105, metal(arm.feet), 0.01]], S); m.sphere(0, -0.02, 0.07, 0.07, 0.07, 0.04, 8, shade(metal(arm.feet), 1.15)); m.mat(0); if (arm.feet >= 4) m.glow(0.6).box(0, -0.05, 0.11, 0.04, 0.04, 0.01, tierGlow(arm.feet)).glow(0); }
    swap(shin, m);
  }

  // ---------------- hips / pelvis ----------------
  let m = new MB();
  const hipW = fem ? 0.27 : 0.25;
  lathe(m, [[0.7, 0.16, 0.12, out2], [0.78, hipW * 0.95, 0.15, out2], [0.9, hipW, 0.16, out2, 0.005], [1.0, hipW * 0.94, 0.15, out2], [1.07, hipW * 0.9, 0.145, out2]], S, true, true);
  // belt with buckle and a pouch
  lathe(m, [[0.86, hipW + 0.012, 0.162, shade(leather, 0.8)], [0.95, hipW * 0.98 + 0.012, 0.158, shade(leather, 0.8)]], S);
  m.mat(10).rbox(0, 0.865, 0.15, 0.1, 0.085, 0.035, acc, 0.4).mat(0); m.box(0, 0.885, 0.168, 0.05, 0.045, 0.01, shade(acc, 0.5));
  m.rbox(hipW * 0.85, 0.72, 0.07, 0.12, 0.15, 0.09, leather, 0.7); m.box(hipW * 0.85, 0.85, 0.115, 0.12, 0.035, 0.02, shade(leather, 0.75));
  const skirt = (top, bot, rT, rB, col, n = 18, wave = 0.012) => { for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, w = (k % 2) * wave; m.quad([Math.cos(a) * rT, top, Math.sin(a) * rT * 0.62], [Math.cos(b) * rT, top, Math.sin(b) * rT * 0.62], [Math.cos(b) * (rB + w), bot, Math.sin(b) * (rB + w) * 0.78], [Math.cos(a) * (rB + w), bot, Math.sin(a) * (rB + w) * 0.78], k % 2 ? col : shade(col, 0.93)); } };
  if (fem && cls !== 'mage') { skirt(0.93, 0.48, 0.26, 0.37, out); skirt(0.5, 0.46, 0.37, 0.38, acc); }
  else if (cls !== 'mage') skirt(1.0, 0.6, 0.25, 0.3, shade(out, 0.92), 16, 0.008); // tunic hem
  if (cls === 'mage') { skirt(0.97, -0.06, 0.29, 0.46, out, 20, 0.02); skirt(-0.02, -0.09, 0.46, 0.47, acc, 20, 0.02); m.box(0, 0.1, 0.33, 0.1, 0.82, 0.02, acc); }
  if (cls === 'fighter' || arm.body >= 2) { const pc = arm.body >= 2 ? metal(arm.body) : leather; m.mat(arm.body >= 2 ? 10 : 0); for (const s of [-1, 0, 1]) m.rbox(s * 0.15, 0.58, 0.13 - Math.abs(s) * 0.02, 0.15, 0.27, 0.05, shade(pc, s ? 0.9 : 1), 0.4); m.mat(0); }
  if (role === 'weapon' || role === 'armor' || role === 'carpenter') m.rbox(0, 0.48, 0.17, 0.42, 0.5, 0.035, shade(leather, 0.9), 0.3);
  if (role === 'potion' || role === 'inn' || role === 'general') { m.box(0, 0.47, 0.17, 0.4, 0.46, 0.02, [0.95, 0.94, 0.9]); m.box(0, 0.88, 0.172, 0.42, 0.04, 0.02, acc); }
  swap(P_.body, m);

  // ---------------- torso ----------------
  m = new MB();
  const sh = tw / 2 + 0.03, chestZ = fem ? 0.012 : 0.018;
  const torso = fem
    ? [[0.9, 0.22, 0.14, out], [1.02, 0.19, 0.125, out], [1.12, 0.205, 0.13, out], [1.24, 0.22, 0.145, out, chestZ], [1.34, 0.215, 0.14, out, 0.005], [1.42, sh, 0.12, out], [1.47, 0.12, 0.09, out]]
    : [[0.9, 0.23, 0.145, out], [1.02, 0.225, 0.14, out], [1.14, 0.25, 0.15, out, 0.006], [1.26, 0.275, 0.16, out, chestZ], [1.36, 0.27, 0.15, out, 0.008], [1.43, sh, 0.125, out], [1.48, 0.13, 0.095, out]];
  lathe(m, torso, S, true);
  if (fem) for (const s of [-1, 1]) m.sphere(s * 0.08, 1.24, 0.085, 0.085, 0.08, 0.07, 12, out);
  else for (const s of [-1, 1]) m.sphere(s * 0.1, 1.27, 0.09, 0.11, 0.075, 0.07, 9, out); // pectorals under the shirt
  m.box(0, 1.08, 0.148, 0.018, 0.3, 0.01, shade(out, 1.3)); for (let k = 0; k < 3; k++) m.sphere(0, 1.14 + k * 0.08, 0.156, 0.016, 0.016, 0.01, 6, acc); // placket + buttons
  // neck, trapezius and collar
  lathe(m, [[1.4, 0.075, 0.075, skinD], [1.5, 0.068, 0.07, skinD, 0.006], [1.6, 0.07, 0.072, skin, 0.01]], 12);
  for (const s of [-1, 1]) m.sphere(s * 0.1, 1.44, -0.01, 0.1, 0.05, 0.08, 8, out);
  lathe(m, [[1.42, 0.15, 0.115, shade(out, 0.8)], [1.48, 0.12, 0.1, shade(out, 0.75)]], 14);
  // ---- class / armour overlays ----
  const plate = (t, from, to, pad) => { const pc = t >= 2 ? metal(t) : leather; m.mat(t >= 2 ? 10 : 0);
    lathe(m, torso.filter(r => r[0] >= from && r[0] <= to).map(r => [r[0], r[1] + pad, r[2] + pad, r[0] > 1.3 ? shade(pc, 1.08) : pc, (r[4] || 0) + pad * 0.3]), S);
    m.box(0, from + 0.04, 0.17 + pad, 0.04, to - from - 0.06, 0.02, shade(pc, 1.18)); // centre ridge
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) m.sphere(s * (tw / 2 - 0.01), from + 0.08 + k * 0.1, 0.1, 0.012, 0.012, 0.012, 5, shade(acc, 0.8)); // rivets
    m.mat(0);
    if (t >= 4) m.glow(0.6).bbox(0, 1.27, 0.19 + pad, 0.11, 0.11, 0.02, tierGlow(t), 0.02).glow(0);
    if (t >= 6) { m.glow(0.5); for (const s of [-1, 1]) m.box(s * (tw / 2 + 0.02), 0.95, 0.04, 0.02, 0.48, 0.18, tierGlow(t)); m.glow(0); } };
  if (arm.body != null || cls === 'fighter') plate(arm.body ?? 1, 0.98, 1.44, 0.03);
  if (cls === 'archer') {
    plate(arm.body != null ? arm.body : 1, 0.98, 1.38, 0.022);
    m.setM(M4.trs(0, 1.18, 0.18, 0, 0, 0.75, 1, 1, 1)); m.rbox(0, -0.4, 0, 0.065, 0.8, 0.025, leather, 0.5); m.setM(null); // quiver strap
  }
  if (cls === 'mage') { m.sphere(0, 1.42, 0, 0.34, 0.1, 0.24, 14, shade(out, 0.75)); m.glow(0.5).sphere(0, 1.36, 0.22, 0.045, 0.045, 0.03, 7, [0.6, 0.85, 1]).glow(0); for (const s of [-1, 1]) m.box(s * 0.11, 1.0, 0.152, 0.028, 0.44, 0.01, acc); }
  if (cls === 'beastmaster') { const fur = hexRGB(0x9a7a5a); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.28; m.sphere(Math.cos(a) * 0.27, 1.43, Math.sin(a) * 0.18, 0.11, 0.09, 0.11, 7, shade(fur, 0.85 + (k % 3) * 0.1)); }
    for (let k = 0; k < 5; k++) { const a = -0.8 + k * 0.4; m.cyl(Math.sin(a) * 0.15, 1.22 - Math.cos(a) * 0.05, 0.165, 0.022, 0, 0.09, 5, [0.95, 0.92, 0.85]); }
    m.setM(M4.trs(0, 1.18, 0.17, 0, 0, -0.7, 1, 1, 1)); m.rbox(0, -0.37, 0, 0.06, 0.74, 0.025, leather, 0.5); m.setM(null); }
  if (role === 'guild') { m.box(0, 0.94, 0.16, 0.05, 0.5, 0.02, acc); m.bbox(0, 1.3, 0.16, 0.14, 0.14, 0.02, hexRGB(0xd8b04a), 0.02); }
  if (role === 'weapon' || role === 'armor' || role === 'carpenter') { m.rbox(0, 0.96, 0.165, 0.4, 0.44, 0.035, shade(leather, 0.9), 0.3); for (const s of [-1, 1]) m.box(s * 0.14, 1.38, 0.08, 0.04, 0.04, 0.2, shade(leather, 0.7)); }
  if (role === 'potion' || role === 'inn' || role === 'general') m.box(0, 1.0, 0.168, 0.34, 0.3, 0.02, [0.95, 0.94, 0.9]);
  m.shift(0, -CY, 0);
  // keep the original archer quiver / extras that live on the chest mesh? rebuild quiver here
  if (cls === 'archer') { m.setM(M4.trs(0.08, 1.0 - CY, -0.23, 0, 0, -0.35, 1, 1, 1)); m.cyl(0, 0, 0, 0.1, 0.115, 0.6, 12, shade(leather, 0.9)); m.cyl(0, 0.58, 0, 0.12, 0.12, 0.04, 12, acc); m.cyl(0, 0.04, 0, 0.12, 0.12, 0.04, 12, acc);
    for (let k = 0; k < 5; k++) { const ax = (k - 2) * 0.04, az = (k % 2) * 0.04 - 0.02; m.cyl(ax, 0.6, az, 0.008, 0.008, 0.3, 4, hexRGB(0x8a6a3e)); m.tri([ax - 0.035, 0.82, az], [ax + 0.035, 0.82, az], [ax, 0.95, az], [0.9, 0.9, 0.88]); m.tri([ax, 0.82, az - 0.035], [ax, 0.82, az + 0.035], [ax, 0.95, az], [0.85, 0.3, 0.3]); }
    m.setM(null); }
  swap(P_.chest, m);

  // ---------------- arms & hands ----------------
  for (const s of [-1, 1]) {
    const upper = P_[s < 0 ? 'armL' : 'armR'], fore = P_[s < 0 ? 'foreL' : 'foreR'];
    m = new MB();
    const sleeve = out, sleeveD = shade(out, 0.9);
    m.sphere(-s * 0.012, -0.035, 0, 0.088, 0.09, 0.094, 12, sleeve);                 // deltoid
    lathe(m, [[0.0, 0.092, 0.098, sleeve], [-0.1, 0.09, 0.096, sleeve, 0.006], [-0.2, 0.082, 0.088, sleeve, 0.01], [-0.32, 0.068, 0.074, sleeveD], [-0.42, 0.064, 0.07, sleeveD]], S);
    m.box(0, -0.13, 0, 0.19, 0.022, 0.2, shade(out, 1.3)); // sleeve seam
    if (cls === 'fighter' || arm.body >= 2) { const pc = metal(arm.body ?? 2); m.mat(10); m.sphere(s * 0.02, -0.01, 0, 0.135, 0.11, 0.14, 12, pc); lathe(m, [[-0.08, 0.13, 0.135, shade(pc, 0.85)], [-0.13, 0.12, 0.125, shade(pc, 0.75)]], S); m.mat(0); if ((arm.body ?? 0) >= 4) m.glow(0.5).sphere(s * 0.06, 0.03, 0, 0.03, 0.03, 0.03, 6, tierGlow(arm.body)).glow(0); }
    if (cls === 'beastmaster') lathe(m, [[-0.28, 0.085, 0.09, hexRGB(0x9a7a5a)], [-0.34, 0.08, 0.085, hexRGB(0x8a6a4a)]], S);
    swap(upper, m);
    m = new MB();
    const fc = cls === 'mage' ? shade(out, 0.9) : skin;
    lathe(m, [[0.03, 0.066, 0.07, fc], [-0.06, 0.072, 0.074, fc, 0.006], [-0.18, 0.058, 0.056, fc], [-0.27, 0.046, 0.04, cls === 'mage' ? fc : skinD]], S);
    if (cls === 'mage') { lathe(m, [[-0.12, 0.09, 0.09, shade(out, 0.92)], [-0.28, 0.13, 0.13, shade(out, 0.92)]], S); lathe(m, [[-0.27, 0.132, 0.132, acc], [-0.3, 0.134, 0.134, acc]], S); }
    if (cls === 'archer' || cls === 'beastmaster' || arm.body != null) { const bc = arm.body >= 2 ? metal(arm.body) : leather; m.mat(arm.body >= 2 ? 10 : 0); lathe(m, [[-0.06, 0.08, 0.082, shade(bc, 1.05)], [-0.12, 0.074, 0.075, bc], [-0.24, 0.058, 0.054, bc]], S); m.mat(0); }
    // hand: palm, four curled fingers and an opposed thumb (grips the weapon at y=-0.46)
    m.sphere(0, -0.33, 0.005, 0.048, 0.06, 0.03, 10, skin);
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.022 * -s, len = [0.05, 0.058, 0.055, 0.045][f];
      m.setM(M4.trs(fx, -0.375, 0.015, 0.55, 0, 0, 1, 1, 1)); m.cyl(0, -len, 0, 0.011, 0.012, len, 6, skinS); m.sphere(0, -len, 0, 0.011, 0.011, 0.011, 5, skinS);
      m.setM(M4.trs(fx, -0.375, 0.015, 0.55, 0, 0, 1, 1, 1)); m.setM(M4.mul(M4.trs(fx, -0.375, 0.015, 0.55, 0, 0, 1, 1, 1), M4.trs(0, -len, 0, 0.9, 0, 0, 1, 1, 1))); m.cyl(0, -len * 0.8, 0, 0.0095, 0.011, len * 0.8, 6, skinS);
    }
    m.setM(M4.trs(-s * 0.045, -0.33, 0.02, 0.5, 0, -s * 0.5, 1, 1, 1)); m.cyl(0, -0.06, 0, 0.012, 0.015, 0.06, 6, skinS); m.sphere(0, -0.06, 0, 0.012, 0.012, 0.012, 5, skinS); m.setM(null);
    swap(fore, m);
  }
}

// ---------------- sculpted head, real eyes, flowing hair ----------------
function rebuildHead(root, opt) {
  const head = root.parts.head; if (!head || head.children.length < 4) return;
  const faceNode = head.children[0], hairNode = head.children[3];
  const fem = !!opt.fem, skin = hexRGB(opt.skin ?? 0xf0c8a0), hair = hexRGB(opt.hair ?? 0x4a2e1a), eye = hexRGB(opt.eye ?? 0x3a6ad0);
  const hairD = shade(hair, 0.72), hairL = hair.map(v => Math.min(1, v * 1.25 + 0.05)), skinD = shade(skin, 0.9);
  const out = hexRGB(opt.outfit ?? 0x3a5a8a), acc = hexRGB(opt.accent ?? 0xd8b04a), leather = hexRGB(0x6a4428), arm = opt.armor || {};
  const metal = t => hexRGB(TIERS[clamp(t, 0, MAX_TIER)].col).map(v => v * 0.8);
  const tierGlow = t => TIERS[clamp(t, 0, MAX_TIER)].glow ? hexRGB(TIERS[clamp(t, 0, MAX_TIER)].glow) : (t >= 5 ? hexRGB(0xff9030) : hexRGB(0x60e0ff));
  const HR = 0.7, HLO = 1 - HR;
  const faceZ = (x, y) => { const u = x / 0.25, v = (y - 0.25) / 0.25, du = u - clamp(u, -HLO, HLO), dv = v - clamp(v, -HLO, HLO); return (HLO + Math.sqrt(Math.max(0, HR * HR - du * du - dv * dv))) * 0.23; };
  const swap = (node, mb) => { if (node.mesh) freeMesh(node.mesh); node.mesh = mb.build(); };
  const jaw = fem ? 0.165 : 0.19;
  // skull: chin → jaw → cheekbones → brow → crown (front surface matches the old face so lids/mouth still line up)
  const skull = [[-0.075, 0.05, 0.045, skinD, 0.14], [-0.045, 0.11, 0.1, skinD, 0.095], [0.03, jaw, 0.17, skin, 0.035], [0.12, 0.212, 0.205, skin, 0.008], [0.22, 0.232, 0.222, skin, 0.004], [0.32, 0.238, 0.232, skin, -0.006], [0.42, 0.224, 0.226, skin, -0.016], [0.5, 0.17, 0.185, skin, -0.028], [0.56, 0.05, 0.07, skin, -0.03]];
  let m = new MB();
  lathe(m, skull, 20, true, true);
  for (const s of [-1, 1]) {
    m.sphere(s * 0.1, 0.3, faceZ(s * 0.1, 0.3) - 0.03, 0.065, 0.026, 0.035, 9, skin);                    // brow ridge
    // eyeball, iris, pupil and catch-light sitting in the socket
    const ex = s * 0.103, ey = 0.228, ez = faceZ(ex, ey) - 0.02;
    m.sphere(ex, ey, ez, 0.034, 0.022, 0.024, 12, [0.95, 0.94, 0.92]);                                    // white (almond)
    m.sphere(ex, ey - 0.001, ez + 0.017, 0.017, 0.019, 0.01, 10, eye);                                    // iris
    m.sphere(ex, ey - 0.001, ez + 0.023, 0.008, 0.009, 0.005, 8, [0.03, 0.02, 0.02]);                     // pupil
    m.sphere(ex + 0.006, ey + 0.008, ez + 0.026, 0.004, 0.004, 0.003, 5, [1, 1, 1]);                      // catch-light
    m.sphere(ex, ey + 0.019, ez + 0.012, 0.036, 0.006, 0.018, 9, hairD.map(v => v * 0.4));               // upper lash line
    if (fem) for (let k = 0; k < 3; k++) segm(m, [ex + s * (0.022 + k * 0.007), ey + 0.03, ez + 0.022], [ex + s * (0.036 + k * 0.01), ey + 0.045, ez + 0.022], 0.003, 0.001, [0.08, 0.06, 0.06], 3, false); // lashes
    // brows: a soft arched strip
    for (let k = 0; k < 4; k++) { const bx = ex + s * (k - 1.3) * 0.024, by = 0.316 + 0.008 * Math.cos((k - 1.3) * 0.9) - (k - 1.3) * s * 0.0; m.sphere(bx, by, faceZ(bx, by) + 0.004, 0.017, fem ? 0.006 : 0.009, 0.008, 6, hairD.map(v => v * 0.8)); }
    if (fem) m.sphere(s * 0.145, 0.13, faceZ(s * 0.145, 0.13) - 0.005, 0.035, 0.018, 0.01, 7, mixRGB(skin, [1, 0.55, 0.55], 0.3)); // blush
  }
  // nose: bridge, rounded tip, nostril wings
  const nz = faceZ(0, 0.17);
  segm(m, [0, 0.27, nz - 0.03], [0, 0.15, nz + 0.012], 0.022, 0.026, shade(skin, 0.97), 10, false);
  m.sphere(0, 0.14, nz + 0.018, 0.03, 0.026, 0.026, 10, shade(skin, 0.98));
  for (const s of [-1, 1]) { m.sphere(s * 0.026, 0.132, nz + 0.004, 0.018, 0.016, 0.016, 8, shade(skin, 0.95)); m.sphere(s * 0.014, 0.122, nz + 0.01, 0.008, 0.005, 0.006, 5, shade(skin, 0.6)); }
  // philtrum + chin dimple shading
  m.sphere(0, 0.105, faceZ(0, 0.105) - 0.003, 0.012, 0.016, 0.006, 6, shade(skin, 0.95));
  if (!fem) m.sphere(0, -0.03, faceZ(0, -0.03) - 0.02, 0.03, 0.02, 0.012, 6, shade(skin, 0.94));
  swap(faceNode, m);

  // ---- hair, beast-kin ears and headgear ----
  m = new MB();
  const st = opt.hairStyle ?? 0, r = RACES[opt.race || 'human'], inner = [0.98, 0.7, 0.75];
  const helmet = arm.head != null;
  if (!helmet) {
    // cap following the skull, sitting behind the forehead so a natural hairline shows
    lathe(m, [[0.2, 0.25, 0.235, hairD, -0.05], [0.3, 0.256, 0.246, hair, -0.034], [0.42, 0.244, 0.244, hair, -0.022], [0.5, 0.195, 0.205, hair, -0.03], [0.585, 0.06, 0.08, hairL, -0.035]], 20, true);
    // nape / back
    lathe(m, [[0.26, 0.25, 0.21, hair, -0.07], [0.12, 0.235, 0.19, hair, -0.075], [-0.02, 0.2, 0.15, hairD, -0.09]], 18, false, true);
    // bangs: tapered strands sweeping over the forehead
    for (let k = 0; k < 9; k++) { // light fringe that stops above the brows
      const x0 = -0.2 + k * 0.05, sweep = st === 3 ? 0 : 0.035, len = 0.04 + ((k * 5) % 3) * 0.02, z0 = faceZ(x0, 0.46) + 0.008;
      segm(m, [x0, 0.5, z0 - 0.02], [x0 + sweep, 0.46 - len, faceZ(x0 + sweep, 0.46 - len) + 0.01], 0.028, 0.005, k % 3 ? hair : hairL, 6, false);
    }
    // side locks in front of the ears
    for (const s of [-1, 1]) segm(m, [s * 0.235, 0.33, 0.07], [s * 0.225, fem || st === 1 ? 0.02 : 0.14, 0.11], 0.05, 0.012, hair, 8, false);
    m.sphere(0.06, 0.53, 0.06, 0.09, 0.025, 0.06, 8, hairL);   // sheen
    if (st === 1) { // long hair flowing down the back
      lathe(m, [[0.12, 0.23, 0.12, hair, -0.13], [-0.25, 0.22, 0.1, hair, -0.17], [-0.6, 0.19, 0.07, hairD, -0.19], [-0.72, 0.1, 0.04, hairD, -0.2]], 16, false, true);
      for (const s of [-1, 1]) segm(m, [s * 0.21, 0.15, 0.02], [s * 0.2, -0.42, -0.02], 0.06, 0.02, hair, 8, false);
    }
    if (st === 3) for (let k = 0; k < 11; k++) { const a = k / 11 * 3.4 - 1.7; segm(m, [Math.sin(a) * 0.16, 0.42, -0.04 + Math.cos(a) * 0.08], [Math.sin(a) * 0.3, 0.72 - Math.abs(a) * 0.06, -0.14 + Math.cos(a) * 0.12], 0.075, 0.004, k % 2 ? hair : hairL, 6, false); }
  }
  if (r.ears === 'cat' || r.ears === 'fox' || r.ears === 'wolf') {
    const sz = r.ears === 'fox' ? 1.3 : r.ears === 'wolf' ? 1.15 : 1;
    for (const s of [-1, 1]) { m.setM(M4.trs(s * 0.17, 0.44, -0.01, 0, 0, s * -0.2, sz, sz, sz * 0.55)); m.cyl(0, 0, 0, 0.11, 0, 0.26, 10, hair, true); m.cyl(0, 0.01, 0.05, 0.065, 0, 0.18, 8, r.ears === 'fox' ? [1, 1, 1] : inner); m.setM(null); }
  }
  if (r.ears === 'rabbit') for (const s of [-1, 1]) { m.setM(M4.trs(s * 0.11, 0.46, -0.02, -0.18, 0, s * -0.15, 1, 1, 1)); m.sphere(0, 0.3, 0, 0.065, 0.32, 0.035, 12, hair); m.sphere(0, 0.3, 0.02, 0.035, 0.25, 0.012, 10, inner); m.setM(null); }
  if (r.ears === null && !opt.noEars) for (const s of [-1, 1]) { m.sphere(s * 0.24, 0.17, -0.01, 0.028, 0.065, 0.045, 10, skin); m.sphere(s * 0.252, 0.17, -0.005, 0.01, 0.04, 0.025, 6, shade(skin, 0.78)); }
  if (helmet) { const t = arm.head, hc = t >= 2 ? metal(t) : leather; m.mat(t >= 2 ? 10 : 0);
    lathe(m, [[0.18, 0.27, 0.262, shade(hc, 0.9), -0.02], [0.3, 0.272, 0.265, hc, -0.02], [0.44, 0.252, 0.255, hc, -0.025], [0.56, 0.17, 0.18, shade(hc, 1.1), -0.03], [0.63, 0.04, 0.05, shade(hc, 1.15), -0.03]], 20, true);
    lathe(m, [[0.24, 0.28, 0.272, shade(hc, 0.8), -0.02], [0.3, 0.28, 0.272, shade(hc, 0.8), -0.02]], 20); // brow band
    for (const s of [-1, 1]) m.rbox(s * 0.27, -0.12, -0.02, 0.05, 0.36, 0.34, hc, 0.7);              // cheek guards
    m.rbox(0, -0.04, -0.2, 0.42, 0.3, 0.06, shade(hc, 0.9), 0.6);                                    // neck guard
    if (t >= 3) { m.rbox(0, 0.58, -0.05, 0.06, 0.18, 0.46, shade(hc, 1.1), 0.6); if (t >= 4) m.glow(0.6).sphere(0, 0.3, 0.29, 0.035, 0.035, 0.02, 7, tierGlow(t)).glow(0); if (t >= 6) { for (const s of [-1, 1]) { m.setM(M4.trs(s * 0.28, 0.36, -0.05, 0, 0, s * -0.6, 1, 1, 1)); m.cyl(0, 0, 0, 0.06, 0, 0.4, 8, hc); } m.setM(null); } }
    m.mat(0); }
  else if (opt.hat === 'wizard') { m.cyl(0, 0.42, 0, 0.47, 0.47, 0.04, 24, shade(out, 0.85), true); lathe(m, [[0.45, 0.27, 0.27, out], [0.7, 0.19, 0.19, out, -0.02], [0.88, 0.1, 0.1, out, -0.08], [1.0, 0.04, 0.04, shade(out, 0.9), -0.2]], 16, true); m.cyl(0, 0.45, 0, 0.275, 0.275, 0.07, 18, acc); m.glow(0.5).sphere(0, 0.49, 0.27, 0.04, 0.04, 0.02, 8, [0.6, 0.85, 1]).glow(0); }
  else if (opt.hat === 'hood') { // open at the front so the face shows
    lathe(m, [[-0.05, 0.3, 0.2, shade(out, 0.85), -0.12], [0.2, 0.31, 0.24, shade(out, 0.9), -0.1], [0.45, 0.28, 0.25, shade(out, 0.9), -0.06], [0.6, 0.14, 0.15, shade(out, 0.9), -0.05]], 18, true);
    m.cyl(0, 0.42, -0.3, 0.12, 0.02, 0.26, 8, shade(out, 0.88)); lathe(m, [[0.38, 0.29, 0.24, shade(out, 0.7), -0.04], [0.44, 0.285, 0.24, shade(out, 0.7), -0.04]], 18); }
  else if (opt.hat === 'bandana') { lathe(m, [[0.3, 0.262, 0.25, hexRGB(0xb03030), -0.03], [0.41, 0.25, 0.25, hexRGB(0xb03030), -0.025]], 18); m.tri([0, 0.36, -0.27], [0.12, 0.22, -0.36], [-0.05, 0.12, -0.34], hexRGB(0xb03030)); }
  swap(hairNode, m);
}
