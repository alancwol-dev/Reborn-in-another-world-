// ============================================================================
//  HIGH-DETAIL CHARACTERS — sculpted anatomy (muscles, faces), layered outfits,
//  fur / hair / beard strands, baked cavity shading. Rebuilds the meshes of the
//  player classes on the same skeleton, so animation, gear and emotes still work.
//  Settings → Character detail: High / Medium / Classic.
// ============================================================================
function hdQ() { const q = (typeof SETTINGS !== 'undefined' && SETTINGS.charDetail) || 'high'; return q === 'classic' ? 0 : q === 'medium' ? 1 : 2; }
const HD = {
  vn(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); },
  mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; },
  sh(c, k) { return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)]; },
  angd(a, b) { let d = (a - b) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; return d; },
  cr(a, b, c, d, t) { const t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); },
  // ring = [y, rx, zFront, zBack, cx, cz]; rings must be monotonic in y (either direction)
  ringAt(R, y) {
    const n = R.length, up = R[n - 1][0] > R[0][0];
    let i = 0; while (i < n - 2 && (up ? y > R[i + 1][0] : y < R[i + 1][0])) i++;
    const A = R[Math.max(0, i - 1)], B = R[i], C = R[i + 1], D = R[Math.min(n - 1, i + 2)], t = clamp((y - B[0]) / ((C[0] - B[0]) || 1e-6), 0, 1), o = [y];
    for (let k = 1; k < 6; k++) o[k] = HD.cr(A[k] || 0, B[k] || 0, C[k] || 0, D[k] || 0, t);
    for (let k = 1; k < 4; k++) o[k] = Math.max(0.001, o[k]);
    return o;
  },
  env(B, y) { const t = (y - B.y0) / (B.y1 - B.y0); if (t <= 0 || t >= 1) return 0; const pk = B.pk ?? 0.5; return t < pk ? Math.sin(1.5708 * t / pk) : Math.cos(1.5708 * (t - pk) / (1 - pk)); },
  // surface evaluator: th = 0 faces +z (front), th = +pi/2 faces +x
  evalr(R, o = {}) {
    const bumps = o.bumps || [], rip = o.ripple, off = o.off || 0;
    return (th, y) => {
      const r = HD.ringAt(R, y); let k = 1, b = 0;
      for (const B of bumps) { const e = HD.env(B, y); if (!e) continue; for (const a of (B.sym ? [B.a, -B.a] : [B.a])) { const d = HD.angd(th, a), g = Math.exp(-(d / B.w) * (d / B.w)) * e * B.amt; k += g; b += g; } }
      if (rip) for (const RP of (Array.isArray(rip) ? rip : [rip])) if (y >= Math.min(RP.y0, RP.y1) && y <= Math.max(RP.y0, RP.y1)) { const f = Math.pow((y - RP.y0) / (RP.y1 - RP.y0), RP.pow ?? 1); const g = Math.sin(th * RP.n + (RP.ph || 0) + Math.sin(th * 3.7 + y * 9) * (RP.wob || 0)) * RP.amp * (RP.top ? 1 - f : f); k += g; b += g * 0.5; }
      const s = Math.sin(th), c = Math.cos(th), rz = c >= 0 ? r[2] : r[3];
      return { p: [r[4] + s * (r[1] * k + off), y, r[5] + c * (rz * k + off)], b, th, y };
    };
  },
  // grid surface: E(th, y) → {p, b}; paint(pt, u, v) → colour
  surf(mb, E, o) {
    const nu = o.nu, nv = o.nv, th0 = o.th0 ?? 0, th1 = o.th1 ?? 6.2832, y0 = o.y0, y1 = o.y1, G = [];
    const yf = o.yf || ((u, v) => y0 + (y1 - y0) * v);
    for (let j = 0; j <= nv; j++) { const row = []; for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, th = th0 + (th1 - th0) * u; const pt = E(th, yf(u, v)); if (o.dy) pt.p[1] += o.dy(u, v, th); row.push([pt.p, o.paint ? o.paint(pt, u, v) : o.col]); } G.push(row); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = G[j][i], b = G[j][i + 1], c = G[j + 1][i + 1], d = G[j + 1][i]; mb.triC(a[0], b[0], c[0], a[1], b[1], c[1]); mb.triC(a[0], c[0], d[0], a[1], c[1], d[1]); }
    const cap = (row, col) => { const c = [0, 0, 0]; for (const q of row) { c[0] += q[0][0]; c[1] += q[0][1]; c[2] += q[0][2]; } c[0] /= row.length; c[1] /= row.length; c[2] /= row.length; for (let i = 0; i < row.length - 1; i++) mb.triC(c, row[i][0], row[i + 1][0], col || row[i][1], row[i][1], row[i + 1][1]); };
    if (o.capA) cap(G[0], o.capCol); if (o.capB) cap(G[nv], o.capCol);
    return G;
  },
  // sculpted part from rings: shorthand
  part(mb, R, o) { const E = HD.evalr(R, o); const y0 = o.y0 ?? R[0][0], y1 = o.y1 ?? R[R.length - 1][0]; HD.surf(mb, E, { ...o, y0, y1, nv: o.nv || Math.max(4, Math.round(Math.abs(y1 - y0) * (o.dens || 60))) }); return E; },
  // tube through points with radii & colours (hair locks, fingers, ropes, teeth, straps)
  tube(mb, pts, rad, cols, sides = 5, flat = 1, cap = true) {
    const n = pts.length, ring = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const tl = Math.hypot(...t) || 1; t = t.map(v => v / tl);
      let up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const ul = Math.hypot(...u) || 1; u = u.map(v => v / ul);
      const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      const r = typeof rad === 'function' ? rad(i / (n - 1)) : Array.isArray(rad) ? rad[i] : rad, col = typeof cols === 'function' ? cols(i / (n - 1)) : Array.isArray(cols[0]) ? cols[i] : cols, row = [];
      for (let k = 0; k < sides; k++) { const an = k / sides * 6.2832, cu = Math.cos(an) * r, cw = Math.sin(an) * r * flat; row.push([pts[i][0] + u[0] * cu + w[0] * cw, pts[i][1] + u[1] * cu + w[1] * cw, pts[i][2] + u[2] * cu + w[2] * cw]); }
      ring.push([row, col]);
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const A = ring[i], B = ring[i + 1], k1 = (k + 1) % sides; mb.triC(A[0][k], B[0][k], B[0][k1], A[1], B[1], B[1]); mb.triC(A[0][k], B[0][k1], A[0][k1], A[1], B[1], A[1]); }
    if (cap) for (const [row, col] of [ring[0], ring[n - 1]]) for (let k = 1; k < sides - 1; k++) mb.triC(row[0], row[k], row[k + 1], col, col, col);
  },
  // a curved path: start, direction, length, gravity droop, sideways curl
  path(p0, dir, len, n = 4, droop = 0, curl = null) {
    const pts = []; let d = dir.slice(); const dl = Math.hypot(...d) || 1; d = d.map(v => v / dl);
    for (let i = 0; i < n; i++) { const t = i / (n - 1); pts.push([p0[0] + d[0] * len * t + (curl ? curl[0] * Math.sin(t * 3.14) * len : 0), p0[1] + d[1] * len * t - droop * len * t * t, p0[2] + d[2] * len * t + (curl ? curl[2] * Math.sin(t * 3.14) * len : 0)]); }
    return pts;
  },
  // a spray of fine fur strands over a surface region (dark roots, light tips)
  fur(mb, E, o) {
    const rnd = mulberry(o.seed || 7), n = Math.round(o.n * 1.8), cols = o.cols, tip = o.tip || [0.92, 0.88, 0.8];
    for (let i = 0; i < n; i++) {
      const th = o.th0 + (o.th1 - o.th0) * rnd(), y = o.y0 + (o.y1 - o.y0) * rnd(), pt = E(th, y).p;
      const nrm = [Math.sin(th), 0, Math.cos(th)], len = o.len * 0.85 * (0.55 + rnd() * 0.8), base = cols[(rnd() * cols.length) | 0];
      const dir = [nrm[0] * (o.out ?? 1) + (rnd() - 0.5) * 0.6, (o.up ?? -0.4) + (rnd() - 0.5) * 0.5, nrm[2] * (o.out ?? 1) + (rnd() - 0.5) * 0.6];
      const pts = HD.path([pt[0] - nrm[0] * 0.004, pt[1], pt[2] - nrm[2] * 0.004], dir, len, 3, o.droop ?? 0.5);
      const b2 = HD.sh(base, 0.8 + rnd() * 0.35);
      HD.tube(mb, pts, t => o.w * 0.55 * (1 - t * 0.95), t => HD.mix(HD.sh(b2, 0.55), HD.mix(b2, tip, 0.3), Math.min(1, t * 1.3)), 3, 1, false);
    }
  },
};
// cavity shading + subtle per-vertex variation (fabric/skin "texture")
function hdPaint(col, o = {}) {
  return (pt, u, v) => {
    const n = HD.vn(pt.p[0] * 40, pt.p[1] * 40, pt.p[2] * 40);
    const k = 1 + (n - 0.5) * (o.noise ?? 0.06) + clamp(pt.b * (pt.b > 0 ? (o.hi ?? 0.9) : (o.lo ?? 2.6)), -0.3, 0.2);
    let c = col;
    if (o.fn) c = o.fn(pt, u, v, c) || c;
    return HD.sh(c, k);
  };
}

// ----------------------------------------------------------------------------
function hdRebuild(root, opt, q) {
  const P_ = root.parts, fem = !!opt.fem, cls = opt.rcls || opt.cls, arm = opt.armor || {};
  const skin = hexRGB(opt.skin ?? 0xf0c8a0), hair = hexRGB(opt.hair ?? 0x4a2e1a), eyeC = hexRGB(opt.eye ?? 0x3a6ad0);
  const out = hexRGB(opt.outfit ?? 0x3a5a8a), out2 = hexRGB(opt.outfit2 ?? 0x2a2a35), acc = hexRGB(opt.accent ?? 0xd8b04a);
  const leather = [0.42, 0.27, 0.16], leatherD = [0.28, 0.17, 0.1], bone = [0.9, 0.86, 0.74], rope = [0.55, 0.42, 0.28];
  const metalT = t => HD.sh(hexRGB(TIERS[clamp(t, 0, MAX_TIER)].col), 0.85);
  const glowT = t => TIERS[clamp(t, 0, MAX_TIER)].glow ? hexRGB(TIERS[clamp(t, 0, MAX_TIER)].glow) : (t >= 5 ? hexRGB(0xff9030) : hexRGB(0x60e0ff));
  const NU = q >= 2 ? 36 : q >= 1 ? 22 : 14, DENS = q >= 2 ? 70 : q >= 1 ? 40 : 22, FUR = q >= 2 ? 1 : 0.45;
  const swap = (node, mb) => { if (node.mesh && !node.mesh.shared) freeMesh(node.mesh); node.mesh = mb.build(); };
  const bareChest = cls === 'beastmaster', robe = cls === 'mage' || cls === 'summoner' || cls === 'chronomancer', KIT = !opt.town && typeof CLASS_KIT !== 'undefined' ? CLASS_KIT[cls] : null;
  const fur = [[0.55, 0.47, 0.38], [0.42, 0.34, 0.26], [0.66, 0.6, 0.52], [0.34, 0.27, 0.2], [0.6, 0.55, 0.5]];
  const CY = 0.95;
  const robeC = cls === 'summoner' ? [0.16, 0.1, 0.24] : out;
  const skinP = (extra) => hdPaint(skin, { hi: 0.7, lo: 2.2, noise: 0.035, fn: extra });
  const warpaint = (pt, u, v, c) => { // beastmaster: red & white stripes winding round the arms
    if (cls !== 'beastmaster') return c;
    const w = ((pt.y * 9 + pt.th * 0.5) % 1 + 1) % 1;
    if (w < 0.16) return HD.mix(c, [0.62, 0.16, 0.1], 0.85); if (w < 0.22) return HD.mix(c, [0.92, 0.9, 0.84], 0.75); return c;
  };

  // ================= LEGS =================
  for (const s of [-1, 1]) {
    const thigh = P_[s < 0 ? 'legL' : 'legR'], shin = P_[s < 0 ? 'shinL' : 'shinR'];
    let m = new MB();
    const TR = [[0.1, 0.12, 0.13, 0.13], [0.0, 0.135, 0.145, 0.145, 0, 0.004], [-0.14, 0.128, 0.14, 0.135, 0, 0.01], [-0.3, 0.106, 0.117, 0.112, 0, 0.008], [-0.42, 0.09, 0.098, 0.094], [-0.53, 0.087, 0.094, 0.09]];
    const thighB = [{ a: 0, w: 0.55, y0: -0.42, y1: -0.04, amt: 0.07 }, { a: -s * 0.65, w: 0.35, y0: -0.45, y1: -0.28, pk: 0.4, amt: 0.07 }, { a: 3.14, w: 0.6, y0: -0.4, y1: -0.05, amt: 0.05 }, { a: 0, w: 0.3, y0: -0.53, y1: -0.43, amt: 0.09 }];
    const bareThigh = cls === 'beastmaster';
    if (bareThigh) HD.part(m, TR, { nu: NU, dens: DENS, bumps: thighB, paint: skinP() });
    else HD.part(m, TR, { nu: NU, dens: DENS, off: 0.006, bumps: thighB.map(b => ({ ...b, amt: b.amt * 0.5 })), ripple: [{ n: 7, amp: 0.025, y0: -0.53, y1: -0.36, wob: 1.2, top: true }], paint: hdPaint(out2, { fn: (pt, u, v, c) => Math.abs(HD.angd(pt.th, s * 1.57)) < 0.06 ? HD.sh(c, 0.7) : c }) });
    swap(thigh, m);
    // ---- shin + boot ----
    m = new MB();
    const SR = [[0.05, 0.088, 0.094, 0.09], [-0.05, 0.085, 0.088, 0.1, 0, -0.006], [-0.14, 0.082, 0.08, 0.112, 0, -0.014], [-0.25, 0.07, 0.07, 0.088, 0, -0.008], [-0.35, 0.06, 0.062, 0.064], [-0.41, 0.058, 0.06, 0.06]];
    const shinB = [{ a: 3.14, w: 0.75, y0: -0.3, y1: 0.0, pk: 0.4, amt: 0.1 }, { a: 0, w: 0.2, y0: -0.38, y1: -0.02, amt: 0.03 }];
    const bootTop = cls === 'beastmaster' ? -0.12 : cls === 'archer' ? -0.02 : robe ? -0.18 : -0.06;
    const metalBoot = arm.feet >= 2, bootC = metalBoot ? metalT(arm.feet) : cls === 'beastmaster' ? [0.3, 0.2, 0.13] : cls === 'archer' ? [0.36, 0.24, 0.14] : leatherD;
    HD.part(m, SR, { nu: NU, dens: DENS, y0: 0.05, y1: bootTop - 0.02, bumps: shinB, off: bareThigh ? 0 : 0.006, paint: bareThigh ? skinP() : hdPaint(out2) });
    m.mat(metalBoot ? 10 : 0);
    HD.part(m, SR, { nu: NU, dens: DENS, y0: bootTop, y1: -0.41, off: 0.014, bumps: shinB.map(b => ({ ...b, amt: b.amt * 0.6 })), ripple: { n: 9, amp: 0.03, y0: -0.41, y1: -0.3, wob: 1.5 },
      paint: hdPaint(bootC, { noise: 0.08, fn: (pt, u, v, c) => { if (pt.y - bootTop > -0.03) return HD.sh(c, 1.15); if (cls === 'archer' && Math.abs(HD.angd(pt.th, s * 1.4)) < 0.1) return HD.sh(c, 0.75); return c; } }) });
    const footR = [[-0.37, 0.062, 0.07, 0.065, 0, 0.0], [-0.42, 0.072, 0.1, 0.07, 0, 0.02], [-0.47, 0.072, 0.17, 0.075, 0, 0.03]];
    HD.part(m, footR, { nu: NU, dens: DENS * 1.5, off: 0.014, capB: true, bumps: [{ a: 0, w: 0.7, y0: -0.48, y1: -0.4, amt: 0.25 }], paint: hdPaint(bootC, { noise: 0.08 }) });
    m.mat(0);
    m.rbox(0, -0.492, 0.055, 0.17, 0.03, 0.34, HD.sh(bootC, 0.45), 0.5, q >= 2 ? 4 : 2);
    m.rbox(0, -0.492, -0.06, 0.14, 0.045, 0.1, HD.sh(bootC, 0.4), 0.5, 2);
    if (cls === 'beastmaster') {
      const cuff = HD.evalr(SR, { off: 0.02 });
      HD.fur(m, cuff, { n: Math.round(140 * FUR), th0: 0, th1: 6.28, y0: bootTop - 0.01, y1: bootTop + 0.035, len: 0.07, w: 0.009, cols: fur, up: 0.3, droop: 1.3, seed: 11 + s });
      const sh = HD.evalr(SR, { off: 0.022 });
      for (let k = 0; k < 5; k++) { const yy = bootTop - 0.05 - k * 0.055; const pts = []; for (let i = 0; i <= 14; i++) { const th = i / 14 * 6.2832; pts.push(sh(th, yy + Math.sin(th + k) * 0.022).p); } HD.tube(m, pts, 0.008, HD.sh(rope, 0.85 + (k % 2) * 0.2), 4, 1, false); }
      m.mat(9); for (let k = 0; k < 2; k++) { const p = sh(s * 1.4 + k * 0.4 - 0.2, bootTop - 0.06).p; HD.tube(m, [p, [p[0] + s * 0.012, p[1] - 0.04, p[2] + 0.01], [p[0] + s * 0.02, p[1] - 0.075, p[2] + 0.015]], [0.012, 0.009, 0.0], bone, 5); } m.mat(0);
    } else if (cls === 'archer') {
      const cf = HD.evalr(SR, { off: 0.024 });
      HD.surf(m, cf, { nu: NU, nv: 3, y0: bootTop + 0.02, y1: bootTop - 0.05, paint: hdPaint(HD.sh(bootC, 1.2)) });
      for (const yy of [-0.2, -0.32]) { const st = HD.evalr(SR, { off: 0.02 }); HD.surf(m, st, { nu: NU, nv: 1, y0: yy, y1: yy - 0.018, col: HD.sh(leatherD, 0.8) }); const p = st(s * 1.35, yy - 0.009).p; m.mat(10).rbox(p[0], p[1] - 0.012, p[2], 0.026, 0.024, 0.026, acc, 0.4, 2).mat(0); }
    } else {
      const sh = HD.evalr(SR, { off: 0.016 });
      for (let k = 0; k < 5; k++) { const yy = -0.34 + k * 0.045; if (yy > bootTop - 0.02) break; const a = sh(-0.18, yy).p, b = sh(0.18, yy + 0.02).p; HD.tube(m, [a, b], 0.004, [0.2, 0.15, 0.1], 3); }
    }
    if (metalBoot) { m.mat(10); const kp = HD.evalr(SR, { off: 0.03 }); HD.surf(m, kp, { nu: 14, nv: 6, th0: -0.9, th1: 0.9, y0: 0.06, y1: -0.06, col: HD.sh(metalT(arm.feet), 1.1) }); m.mat(0); if (arm.feet >= 4) m.glow(0.6).sphere(0, 0.0, 0.13, 0.02, 0.02, 0.012, 6, glowT(arm.feet)).glow(0); }
    swap(shin, m);
  }

  // ================= HIPS (body node) =================
  let m = new MB();
  const hipW = fem ? 0.27 : 0.245;
  const HR = [[0.7, 0.17, 0.12, 0.13], [0.78, hipW * 0.96, 0.15, 0.16], [0.9, hipW, 0.155, 0.165, 0, 0.0], [1.0, hipW * 0.92, 0.145, 0.14], [1.08, hipW * 0.86, 0.14, 0.13]];
  const hipB = [{ a: 2.7, sym: true, w: 0.5, y0: 0.7, y1: 0.92, amt: 0.08 }];
  HD.part(m, HR, { nu: NU, dens: DENS, bumps: hipB, capA: true, off: 0.004, paint: hdPaint(out2) });
  const beltW = cls === 'beastmaster' ? 0.13 : 0.075, beltE = HD.evalr(HR, { off: 0.016, bumps: hipB });
  HD.surf(m, beltE, { nu: NU, nv: 3, y0: 0.88, y1: 0.88 + beltW, paint: hdPaint(leatherD, { noise: 0.1, fn: (pt, u, v, c) => (v < 0.12 || v > 0.88) ? HD.sh(c, 1.3) : c }) });
  if (cls === 'beastmaster') {
    m.mat(9); m.sphere(0, 0.955, 0.2, 0.06, 0.055, 0.045, 12, bone); HD.tube(m, [[0, 0.93, 0.21], [0, 0.88, 0.235], [0, 0.85, 0.24]], [0.032, 0.025, 0.018], bone, 7);
    m.mat(0); for (const s of [-1, 1]) m.sphere(s * 0.025, 0.965, 0.235, 0.014, 0.012, 0.01, 6, [0.08, 0.05, 0.04]);
    m.mat(9); for (const s of [-1, 1]) HD.tube(m, [[s * 0.05, 0.99, 0.19], [s * 0.09, 1.04, 0.17], [s * 0.1, 1.08, 0.12]], [0.014, 0.01, 0.003], bone, 5); m.mat(0);
    for (let k = 0; k < 6; k++) { const th = -0.8 + k * 0.32, p = beltE(th, 0.875).p, L = 0.04 + (k % 3) * 0.03; HD.tube(m, [p, [p[0], p[1] - L, p[2] + 0.01]], 0.0035, rope, 3); m.mat(9); HD.tube(m, [[p[0], p[1] - L, p[2] + 0.01], [p[0], p[1] - L - 0.035, p[2] + 0.018], [p[0], p[1] - L - 0.06, p[2] + 0.02]], [0.011, 0.008, 0], bone, 5); m.mat(0); }
  } else {
    m.mat(10).rbox(0, 0.88, 0.165, 0.085, beltW + 0.01, 0.03, acc, 0.35, 2).mat(0);
    m.rbox(hipW * 0.82, 0.74, 0.08, 0.11, 0.14, 0.08, leather, 0.6, 3); m.rbox(hipW * 0.82, 0.86, 0.11, 0.115, 0.035, 0.035, leatherD, 0.6, 2);
  }
  const skirt = (yT, yB, rT, rB, col, o = {}) => {
    const R = [[yT, rT, rT * 0.62, rT * 0.66], [(yT + yB) / 2, (rT + rB) / 2, (rT + rB) / 2 * 0.7, (rT + rB) / 2 * 0.74], [yB, rB, rB * 0.78, rB * 0.8]];
    const E = HD.evalr(R, { ripple: [{ n: o.folds || 9, amp: o.amp ?? 0.06, y0: yT, y1: yB, pow: 1.4, wob: 0.9 }] });
    HD.surf(m, E, { nu: o.nu || NU * 2, nv: o.nv || Math.round((yT - yB) * DENS * 0.8) + 3, y0: yT, y1: yB, th0: o.th0, th1: o.th1, dy: o.jag, paint: o.paint || hdPaint(col, { fn: o.trim }) });
    return E;
  };
  if (cls === 'beastmaster') {
    const jag = (u) => -0.06 * Math.abs(Math.sin(u * 37)) - 0.05 * HD.vn((u * 41) | 0, 3, 7);
    skirt(0.9, 0.46, 0.27, 0.36, [0.32, 0.22, 0.14], { folds: 11, amp: 0.07, jag: (u, v) => v > 0.6 ? jag(u) * (v - 0.6) / 0.4 : 0, paint: hdPaint([0.32, 0.22, 0.14], { noise: 0.14, fn: (pt, u, v, c) => v > 0.85 ? HD.sh(c, 0.7) : HD.vn(u * 9 | 0, 1, 2) > 0.6 ? HD.mix(c, [0.46, 0.36, 0.26], 0.6) : c }) });
    const fE = HD.evalr([[0.9, 0.29, 0.2, 0.21], [0.5, 0.39, 0.3, 0.31]], {});
    HD.fur(m, fE, { n: Math.round(260 * FUR), th0: 0, th1: 6.28, y0: 0.66, y1: 0.88, len: 0.13, w: 0.011, cols: fur, up: -1.2, out: 0.25, droop: 0.2, seed: 21 });
  } else if (robe) {
    skirt(0.98, -0.06, 0.28, 0.48, robeC, { folds: 13, amp: 0.05, nu: NU * 3, trim: (pt, u, v, c) => { if (v > 0.93) return acc; if (v > 0.87) return HD.sh(robeC, 0.7); if (cls === 'mage' && v > 0.8 && ((u * 48) | 0) % 3 === 0) return HD.mix(c, acc, 0.7); return c; } });
    const pc = cls === 'summoner' ? [0.32, 0.12, 0.42] : HD.sh(acc, 0.5);
    HD.surf(m, HD.evalr([[0.96, 0.3, 0.2, 0.2], [-0.05, 0.5, 0.39, 0.39]], { off: 0.006 }), { nu: 6, nv: 10, th0: -0.22, th1: 0.22, y0: 0.94, y1: -0.04, paint: hdPaint(pc, { fn: (pt, u, v, c) => (u < 0.12 || u > 0.88) ? acc : c }) });
    if (cls === 'summoner') { m.glow(0.9); for (let k = 0; k < 5; k++) { const yy = 0.1 + k * 0.17; m.box(0, yy, 0.37 - k * 0.025, 0.012, 0.09, 0.012, [0.7, 0.35, 1]); m.box(0, yy + 0.045, 0.37 - k * 0.025, 0.06, 0.012, 0.012, [0.7, 0.35, 1]); } m.glow(0); }
    for (const s of [-1, 1]) HD.tube(m, HD.path([s * 0.08, 0.88, 0.19], [s * 0.02, -1, 0.06], 0.42, 5, 0, [0, 0, 0.1]), t => 0.028 * (1 - t * 0.3), t => HD.sh(acc, 1 - t * 0.2), 4, 0.25);
    if (KIT && KIT.robeExtras) KIT.robeExtras(m, { HR, out, acc, root, q });
  } else if (KIT && KIT.hips) {
    KIT.hips(m, { HR, out, acc, root, q, fem });
  } else if (cls === 'fighter') {
    skirt(0.92, 0.52, 0.27, 0.33, out, { folds: 10, amp: 0.035, th0: 0.12, th1: 6.16, trim: (pt, u, v, c) => (v > 0.9 ? HD.sh(c, 0.7) : (((pt.y * 45) | 0) % 2 ? HD.sh(c, 0.88) : c)) });
    const pc = arm.body >= 2 ? metalT(arm.body) : leather; m.mat(arm.body >= 2 ? 10 : 0);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const E = HD.evalr([[0.9 - k * 0.09, 0.27 + k * 0.016, 0.19 + k * 0.012, 0.19], [0.8 - k * 0.09, 0.29 + k * 0.018, 0.21 + k * 0.012, 0.2]], { off: 0.02 + k * 0.004 });
      HD.surf(m, E, { nu: 10, nv: 2, th0: s > 0 ? 0.28 : -1.25, th1: s > 0 ? 1.25 : -0.28, y0: 0.9 - k * 0.09, y1: 0.79 - k * 0.09, paint: hdPaint(pc, { noise: 0.04, fn: (pt, u, v, c) => v > 0.75 ? HD.sh(c, 0.72) : v < 0.2 ? HD.sh(c, 1.15) : c }) });
    }
    m.mat(0);
  } else if (cls === 'archer') {
    skirt(0.96, 0.56, 0.27, 0.32, out, { folds: 9, amp: 0.04, th0: 0.1, th1: 6.18, trim: (pt, u, v, c) => (v > 0.88 ? HD.sh(c, 0.72) : Math.abs(HD.angd(pt.th, 1.57)) < 0.08 || Math.abs(HD.angd(pt.th, -1.57)) < 0.08 ? HD.sh(c, 0.75) : c) });
    m.rbox(-hipW * 0.85, 0.72, 0.06, 0.1, 0.13, 0.075, leather, 0.6, 3);
  } else skirt(0.98, 0.62, 0.26, 0.3, HD.sh(out, 0.92), { folds: 9, amp: 0.03 });
  if (opt.town && typeof townHips === 'function') townHips(m, opt, HR, { NU, DENS, out, acc, fem, skirt });
  swap(P_.body, m);

  // ================= TORSO (chest node) =================
  m = new MB();
  const TRS = fem
    ? [[0.88, 0.2, 0.125, 0.12], [0.98, 0.185, 0.12, 0.115], [1.08, 0.2, 0.13, 0.12], [1.2, 0.215, 0.145, 0.13], [1.3, 0.225, 0.14, 0.13], [1.38, 0.235, 0.12, 0.125, 0, -0.005], [1.44, 0.17, 0.095, 0.1, 0, -0.01], [1.49, 0.085, 0.07, 0.07]]
    : [[0.88, 0.205, 0.13, 0.122], [0.98, 0.208, 0.135, 0.122], [1.08, 0.222, 0.143, 0.128], [1.18, 0.245, 0.155, 0.137], [1.27, 0.265, 0.16, 0.145], [1.35, 0.28, 0.145, 0.145, 0, -0.004], [1.41, 0.26, 0.12, 0.125, 0, -0.01], [1.46, 0.17, 0.095, 0.1, 0, -0.012], [1.5, 0.09, 0.075, 0.075]];
  const torsoB = fem
    ? [{ a: 0.42, sym: true, w: 0.34, y0: 1.13, y1: 1.34, pk: 0.45, amt: 0.17 }, { a: 2.6, sym: true, w: 0.45, y0: 1.24, y1: 1.4, amt: 0.03 }, { a: 3.14, w: 0.1, y0: 0.92, y1: 1.4, amt: -0.03 }, { a: 1.4, sym: true, w: 0.5, y0: 1.38, y1: 1.5, amt: 0.15 }]
    : [{ a: 0.45, sym: true, w: 0.42, y0: 1.16, y1: 1.37, pk: 0.4, amt: 0.11 }, { a: 0, w: 0.09, y0: 1.14, y1: 1.37, amt: -0.035 },
       { a: 0.17, sym: true, w: 0.13, y0: 0.97, y1: 1.04, amt: 0.045 }, { a: 0.17, sym: true, w: 0.13, y0: 1.04, y1: 1.1, amt: 0.05 }, { a: 0.17, sym: true, w: 0.13, y0: 1.1, y1: 1.16, amt: 0.05 },
       { a: 0, w: 0.06, y0: 0.92, y1: 1.16, amt: -0.035 }, { a: 0.95, sym: true, w: 0.3, y0: 0.88, y1: 1.08, amt: 0.035 }, { a: 1.2, sym: true, w: 0.16, y0: 1.08, y1: 1.24, amt: 0.025 },
       { a: 1.95, sym: true, w: 0.45, y0: 1.06, y1: 1.36, amt: 0.065 }, { a: 3.14, w: 0.12, y0: 0.9, y1: 1.42, amt: -0.045 }, { a: 2.6, sym: true, w: 0.4, y0: 1.24, y1: 1.4, amt: 0.045 },
       { a: 1.35, sym: true, w: 0.55, y0: 1.4, y1: 1.5, pk: 0.3, amt: 0.22 }];
  const tE = HD.evalr(TRS, { bumps: torsoB });
  if (bareChest && !fem) {
    HD.surf(m, tE, { nu: NU + 8, nv: Math.round(0.62 * DENS * 1.2), y0: 0.88, y1: 1.5, paint: skinP((pt, u, v, c) => {
      if (Math.abs(HD.angd(pt.th, 0)) < 0.5 && pt.y > 1.22 && pt.y < 1.34 && HD.vn(pt.p[0] * 90, pt.y * 90, 1) > 0.55) return HD.mix(c, HD.sh(hair, 0.7), 0.35);
      if (pt.y > 1.1 && pt.y < 1.16 && Math.abs(HD.angd(pt.th, 0.9)) < 0.25) return HD.mix(c, [0.62, 0.16, 0.1], 0.7);
      return c; }) });
  } else if (bareChest && fem) {
    HD.surf(m, tE, { nu: NU + 8, nv: Math.round(0.62 * DENS), y0: 0.88, y1: 1.5, paint: skinP() });
    const topE = HD.evalr(TRS, { bumps: torsoB, off: 0.01 });
    HD.surf(m, topE, { nu: NU + 8, nv: 8, y0: 1.12, y1: 1.33, paint: hdPaint([0.36, 0.24, 0.15], { noise: 0.12 }) });
    HD.fur(m, topE, { n: Math.round(120 * FUR), th0: 0, th1: 6.28, y0: 1.11, y1: 1.14, len: 0.05, w: 0.009, cols: fur, up: -0.8, droop: 0.4, seed: 31 });
  } else {
    HD.surf(m, HD.evalr(TRS, { bumps: torsoB.map(b => ({ ...b, amt: b.amt * (fem ? 0.9 : 0.45) })), off: 0.008, ripple: { n: 8, amp: 0.012, y0: 0.88, y1: 1.06, top: true, wob: 1 } }), { nu: NU + 8, nv: Math.round(0.62 * DENS), y0: 0.88, y1: 1.5,
      paint: hdPaint(robe ? robeC : out, { fn: (pt, u, v, c) => { if (cls === 'fighter' && ((pt.y * 40) | 0) % 2) return HD.sh(c, 0.88); if (Math.abs(HD.angd(pt.th, 1.57)) < 0.05 || Math.abs(HD.angd(pt.th, -1.57)) < 0.05) return HD.sh(c, 0.75); return c; } }) });
  }
  HD.part(m, [[1.38, 0.074, 0.08, 0.078], [1.48, 0.068, 0.072, 0.074, 0, -0.004], [1.6, 0.066, 0.07, 0.07, 0, 0.004]], { nu: 20, dens: DENS, bumps: [{ a: 0.55, sym: true, w: 0.3, y0: 1.38, y1: 1.6, amt: 0.1 }, { a: 0, w: 0.2, y0: 1.45, y1: 1.52, amt: 0.08 }], paint: skinP() });
  const plate = (t, y0, y1) => { const pc = t >= 2 ? metalT(t) : leather; m.mat(t >= 2 ? 10 : 0);
    const pE = HD.evalr(TRS, { bumps: [...torsoB.filter(b => b.amt > 0.06).map(b => ({ ...b, amt: b.amt * 0.7 })), { a: 0, w: 0.1, y0: 0.95, y1: 1.4, amt: 0.05 }], off: 0.03 });
    HD.surf(m, pE, { nu: NU + 8, nv: Math.round((y1 - y0) * DENS), y0, y1, paint: hdPaint(pc, { noise: 0.03, hi: 1.6, lo: 1.5, fn: (pt, u, v, c) => (v < 0.06 || v > 0.94) ? HD.sh(c, 0.7) : Math.abs(HD.angd(pt.th, 0)) < 0.05 ? HD.sh(c, 1.2) : (Math.abs(Math.abs(HD.angd(pt.th, 0)) - 1.0) < 0.03 ? HD.sh(c, 0.8) : c) }) });
    HD.surf(m, HD.evalr(TRS, { off: 0.042 }), { nu: NU + 8, nv: 1, y0: y0, y1: y0 + 0.025, col: HD.sh(pc, 1.15) });
    HD.surf(m, HD.evalr(TRS, { off: 0.036 }), { nu: NU + 8, nv: 1, y0: y1 - 0.02, y1: y1, col: HD.sh(pc, 1.15) });
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const p = pE(s * 1.15, y0 + 0.05 + k * (y1 - y0 - 0.1) / 3).p; m.sphere(p[0], p[1], p[2], 0.011, 0.011, 0.008, 6, HD.sh(pc, 1.3)); }
    if (t >= 4) m.glow(0.7).sphere(0, 1.28, pE(0, 1.28).p[2] + 0.005, 0.03, 0.03, 0.012, 10, glowT(t)).glow(0);
    if (t >= 6) { m.glow(0.6); for (const s of [-1, 1]) HD.tube(m, [pE(s * 0.6, 1.0).p, pE(s * 0.45, 1.2).p, pE(s * 0.6, 1.36).p].map(p => [p[0], p[1], p[2] + 0.004]), 0.008, glowT(t), 4); m.glow(0); }
    m.mat(0); return pE; };
  if (cls === 'fighter' || (arm.body >= 2 && !robe && !KIT)) {
    plate(arm.body ?? 1, 0.94, 1.43);
    m.mat((arm.body ?? 1) >= 2 ? 10 : 0); HD.part(m, [[1.42, 0.12, 0.11, 0.11], [1.5, 0.09, 0.085, 0.09]], { nu: 24, dens: 80, off: 0.01, paint: hdPaint(HD.sh((arm.body ?? 1) >= 2 ? metalT(arm.body) : leather, 0.9)) }); m.mat(0);
    if (cls === 'fighter') {
      const tb = HD.evalr(TRS, { bumps: torsoB.map(b => ({ ...b, amt: b.amt * 0.7 })), off: 0.045 });
      HD.surf(m, tb, { nu: 4, nv: 10, th0: -0.24, th1: 0.24, y0: 0.94, y1: 1.2, paint: hdPaint(out, { fn: (pt, u, v, c) => (u < 0.15 || u > 0.85) ? acc : c }) });
      m.mat(10).sphere(0, 1.08, tb(0, 1.08).p[2] + 0.006, 0.035, 0.04, 0.01, 10, acc).mat(0);
    }
  }
  if (cls === 'archer') {
    const jE = HD.evalr(TRS, { bumps: torsoB.map(b => ({ ...b, amt: b.amt * 0.5 })), off: 0.022 });
    HD.surf(m, jE, { nu: NU + 8, nv: 18, y0: 0.94, y1: 1.4, th0: 0.09, th1: 6.19, paint: hdPaint(leather, { noise: 0.1, fn: (pt, u, v, c) => (u < 0.02 || u > 0.98) ? HD.sh(c, 0.7) : (Math.abs(HD.angd(pt.th, 0.75)) < 0.03 || Math.abs(HD.angd(pt.th, -0.75)) < 0.03) ? HD.mix(c, [0.85, 0.75, 0.55], 0.4) : c }) });
    for (let k = 0; k < 6; k++) { const yy = 0.98 + k * 0.07, a = jE(0.1, yy).p, b = jE(-0.1, yy + 0.035).p; HD.tube(m, [a, [0, (a[1] + b[1]) / 2, Math.max(a[2], b[2]) + 0.004], b], 0.004, [0.85, 0.78, 0.6], 3); }
    const cE = HD.evalr([[1.52, 0.13, 0.11, 0.11], [1.47, 0.3, 0.16, 0.17], [1.4, 0.43, 0.2, 0.22], [1.3, 0.46, 0.23, 0.25]], { ripple: { n: 10, amp: 0.05, y0: 1.3, y1: 1.45, top: true, wob: 1 } });
    HD.surf(m, cE, { nu: NU * 2, nv: 7, y0: 1.52, y1: 1.3, dy: (u, v) => v > 0.6 ? -Math.abs(Math.sin(u * 22)) * 0.04 * (v - 0.6) / 0.4 : 0, paint: hdPaint(HD.sh(out, 0.85), { fn: (pt, u, v, c) => v > 0.9 ? HD.sh(c, 0.75) : c }) });
    m.mat(10).sphere(0, 1.47, cE(0, 1.47).p[2] + 0.01, 0.028, 0.028, 0.012, 10, acc).mat(0);
    const qs = HD.evalr(TRS, { bumps: torsoB, off: 0.04 }); const sp = []; for (let i = 0; i <= 10; i++) { const t = i / 10; sp.push(qs(-0.55 + t * 1.25, 1.4 - t * 0.42).p); } HD.tube(m, sp, 0.012, leatherD, 4, 0.3);
  }
  if (robe) {
    const rc = cls === 'summoner' ? [0.13, 0.08, 0.2] : HD.sh(out, 0.82);
    const mE = HD.evalr([[1.54, 0.12, 0.1, 0.1], [1.49, 0.3, 0.16, 0.17], [1.42, 0.43, 0.2, 0.21], [1.3, 0.47, 0.24, 0.25]], { ripple: { n: 12, amp: 0.05, y0: 1.3, y1: 1.46, top: true, wob: 1 } });
    HD.surf(m, mE, { nu: NU * 2, nv: 9, y0: 1.54, y1: 1.3, paint: hdPaint(rc, { fn: (pt, u, v, c) => v > 0.85 ? acc : (cls === 'mage' && v > 0.75 && ((u * 40) | 0) % 4 === 0) ? HD.mix(c, acc, 0.6) : c }) });
    HD.part(m, [[1.44, 0.14, 0.12, 0.12], [1.62, 0.13, 0.12, 0.13, 0, -0.02]], { nu: 24, dens: 60, th0: 0.55, th1: 5.73, off: 0.01, paint: hdPaint(rc, { fn: (pt, u, v, c) => v > 0.85 ? acc : c }) });
    const gz = mE(0, 1.4).p[2];
    if (cls === 'mage') { m.glow(0.8).sphere(0, 1.4, gz + 0.012, 0.035, 0.04, 0.018, 10, [0.6, 0.85, 1]).glow(0); m.mat(10); for (const s of [-1, 1]) m.sphere(s * 0.05, 1.4, gz + 0.006, 0.018, 0.018, 0.01, 8, acc); m.mat(0); }
    if (cls === 'summoner') {
      const chE = HD.evalr(TRS, { bumps: torsoB, off: 0.035 }); m.mat(10);
      for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const t = i / 11, p = chE(s * (0.95 - t * 0.9), 1.28 - t * 0.24 - Math.sin(t * 3.14) * 0.04).p; m.sphere(p[0], p[1], p[2], 0.013, 0.009, 0.009, 6, [0.55, 0.55, 0.6]); }
      m.mat(0); m.glow(1.0).sphere(0, 1.04, chE(0, 1.04).p[2] + 0.01, 0.04, 0.04, 0.012, 12, [0.7, 0.35, 1]).glow(0);
    }
  }
  if (cls === 'beastmaster') {
    const mantle = HD.evalr([[1.52, 0.13, 0.1, 0.11], [1.44, 0.33, 0.17, 0.2], [1.33, 0.38, 0.2, 0.24], [1.24, 0.38, 0.17, 0.26]], {});
    HD.surf(m, mantle, { nu: NU * 2, nv: 8, y0: 1.52, y1: 1.26, th0: 0.62, th1: 5.66, paint: hdPaint([0.45, 0.37, 0.29], { noise: 0.2 }) });
    HD.fur(m, mantle, { n: Math.round(900 * FUR), th0: 0.55, th1: 5.73, y0: 1.25, y1: 1.52, len: 0.1, w: 0.012, cols: fur, up: -0.3, out: 0.9, droop: 0.9, seed: 41 });
    const nE = HD.evalr(TRS, { bumps: torsoB, off: 0.012 }); const cord = []; for (let i = 0; i <= 16; i++) { const t = i / 16, th = -1.2 + t * 2.4; cord.push(nE(th, 1.4 - Math.sin(t * 3.14) * 0.11).p); }
    HD.tube(m, cord, 0.005, [0.25, 0.18, 0.12], 4); m.mat(9);
    for (let i = 2; i <= 14; i++) { const p = cord[i], L = 0.05 + (i % 3 === 0 ? 0.03 : 0) - Math.abs(i - 8) * 0.002; HD.tube(m, [[p[0], p[1], p[2] + 0.006], [p[0], p[1] - L * 0.6, p[2] + 0.014], [p[0], p[1] - L, p[2] + 0.016]], [0.012, 0.009, 0.0], (t) => HD.mix(bone, [0.75, 0.68, 0.55], t), 5); if (i % 2) m.sphere(p[0], p[1] + 0.006, p[2] + 0.006, 0.009, 0.009, 0.009, 6, [0.55, 0.3, 0.2]); }
    m.mat(0);
    const sE = HD.evalr(TRS, { bumps: torsoB, off: 0.016 }), sp = []; for (let i = 0; i <= 12; i++) { const t = i / 12; sp.push(sE(0.85 - t * 1.6, 1.42 - t * 0.45).p); } HD.tube(m, sp, 0.016, leatherD, 4, 0.35);
    const sk = mantle(-1.15, 1.44).p; m.mat(9); m.sphere(sk[0], sk[1] + 0.02, sk[2], 0.06, 0.055, 0.065, 12, bone); HD.tube(m, [[sk[0], sk[1], sk[2] + 0.04], [sk[0] - 0.01, sk[1] - 0.03, sk[2] + 0.1], [sk[0] - 0.015, sk[1] - 0.05, sk[2] + 0.13]], [0.035, 0.028, 0.016], bone, 7); m.mat(0);
    for (const s of [-1, 1]) m.sphere(sk[0] + s * 0.025, sk[1] + 0.02, sk[2] + 0.052, 0.015, 0.014, 0.01, 6, [0.06, 0.04, 0.03]);
  }
  if (opt.town && typeof townTorso === 'function') townTorso(m, opt, TRS, { NU, DENS, out, acc, fem, torsoB });
  if (KIT && KIT.torso) {
    KIT.torso(m, { TRS, torsoB, out, acc, root, q, fem, arm });
    if (arm.body >= 2) { // metal shows as a fitted breastplate over the outfit
      const pc = metalT(arm.body), E = HD.evalr(TRS, { bumps: torsoB.map(b => ({ ...b, amt: b.amt * 0.8 })), off: 0.034 }), w = y => 0.5 + 0.42 * Math.sin(clamp((y - 1.0) / 0.36, 0, 1) * 2.2);
      m.mat(10); HD.surf(m, (th, y) => E(th * w(y), y), { nu: 24, nv: 16, y0: 1.0, y1: robe ? 1.2 : 1.36, th0: -1, th1: 1, paint: hdPaint(pc, { noise: 0.04, hi: 1.6, fn: (pt, u, v, c) => u < 0.05 || u > 0.95 || v < 0.06 || v > 0.94 ? HD.sh(c, 1.25) : Math.abs(u - 0.5) < 0.03 ? HD.sh(c, 1.2) : c }) }); m.mat(0);
      if (arm.body >= 4) m.glow(0.7).sphere(0, 1.14, E(0, 1.14).p[2] + 0.006, 0.026, 0.03, 0.012, 10, glowT(arm.body)).glow(0);
    }
  }
  m.shift(0, -CY, 0);
  if (cls === 'archer') {
    m.setM(M4.trs(0.08, 1.0 - CY, -0.24, 0, 0, -0.35, 1, 1, 1));
    HD.part(m, [[0, 0.1, 0.11, 0.1], [0.6, 0.12, 0.12, 0.12]], { nu: 20, dens: 30, capA: true, paint: hdPaint(leather, { noise: 0.12, fn: (pt, u, v, c) => (v < 0.08 || v > 0.92) ? acc : Math.abs(HD.angd(pt.th, 0)) < 0.08 ? HD.sh(c, 0.7) : c }) });
    for (let k = 0; k < 7; k++) { const ax = Math.cos(k * 2.3) * 0.05, az = Math.sin(k * 2.3) * 0.05; HD.tube(m, [[ax, 0.3, az], [ax, 0.82, az]], 0.007, [0.6, 0.45, 0.28], 4); for (let f = 0; f < 3; f++) { const an = f * 2.094 + k; m.tri([ax, 0.74, az], [ax + Math.cos(an) * 0.03, 0.76, az + Math.sin(an) * 0.03], [ax, 0.84, az], f ? [0.92, 0.9, 0.86] : [0.75, 0.2, 0.18]); } }
    m.setM(null);
  }
  swap(P_.chest, m);

  // ================= ARMS =================
  for (const s of [-1, 1]) {
    const upper = P_[s < 0 ? 'armL' : 'armR'], fore = P_[s < 0 ? 'foreL' : 'foreR'];
    m = new MB();
    const UR = [[0.05, 0.05, 0.055, 0.055], [0.0, 0.094, 0.097, 0.097], [-0.06, 0.098, 0.098, 0.098], [-0.16, 0.084, 0.088, 0.088], [-0.28, 0.072, 0.076, 0.075], [-0.4, 0.064, 0.066, 0.066], [-0.45, 0.062, 0.064, 0.064]];
    if (opt.town) for (const r of UR) for (const k of [1, 2, 3]) r[k] *= fem ? 0.76 : 0.84;   // everyday arms, not a hero's
    const upB = [{ a: s * 1.57, w: 1.0, y0: -0.2, y1: 0.05, pk: 0.55, amt: 0.14 }, { a: 0, w: 0.6, y0: -0.38, y1: -0.1, pk: 0.55, amt: fem ? 0.05 : 0.13 }, { a: 3.14, w: 0.65, y0: -0.38, y1: -0.06, amt: fem ? 0.04 : 0.09 }];
    if (cls === 'beastmaster') HD.part(m, UR, { nu: NU, dens: DENS, bumps: upB, capA: true, paint: skinP(warpaint) });
    else HD.part(m, UR, { nu: NU, dens: DENS, bumps: upB.map(b => ({ ...b, amt: b.amt * 0.5 })), capA: true, off: 0.008, ripple: { n: 7, amp: 0.02, y0: -0.45, y1: -0.3, wob: 1 },
      paint: hdPaint(robe ? robeC : out, { fn: (pt, u, v, c) => (cls === 'fighter' && ((pt.y * 50) | 0) % 2) ? HD.sh(c, 0.86) : c }) });
    if (cls === 'fighter' || (arm.body >= 2 && !robe && !KIT)) {
      const pc = (arm.body ?? 1) >= 2 ? metalT(arm.body ?? 2) : leather; m.mat((arm.body ?? 1) >= 2 ? 10 : 0);
      for (let k = 0; k < 3; k++) { const E = HD.evalr([[0.1 - k * 0.055, 0.05 + k * 0.035, 0.06 + k * 0.03, 0.06 + k * 0.03], [0.02 - k * 0.055, 0.13 + k * 0.006, 0.125, 0.125], [-0.06 - k * 0.055, 0.15 + k * 0.008, 0.135, 0.135]], { off: 0.012 });
        HD.surf(m, E, { nu: NU, nv: 6, th0: s > 0 ? -0.3 : 2.84, th1: s > 0 ? 3.44 : 6.58, y0: 0.1 - k * 0.055, y1: -0.06 - k * 0.055, capA: k === 0, paint: hdPaint(pc, { noise: 0.03, fn: (pt, u, v, c) => v > 0.82 ? HD.sh(c, 1.2) : v > 0.7 ? HD.sh(c, 0.7) : c }) }); }
      m.mat(0); if ((arm.body ?? 0) >= 4) m.glow(0.6).sphere(s * 0.1, 0.06, 0.0, 0.025, 0.025, 0.025, 8, glowT(arm.body)).glow(0);
    }
    if (cls === 'beastmaster' && s < 0) { const E = HD.evalr(UR, { off: 0.012, bumps: upB }); for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i <= 14; i++) pts.push(E(i / 14 * 6.28, -0.26 - k * 0.03).p); HD.tube(m, pts, 0.008, k ? rope : leatherD, 4, 1, false); } }
    if (KIT && KIT.upper) KIT.upper(m, { out, acc, q, root }, s);
    swap(upper, m);
    m = new MB();
    const FR = [[0.05, 0.066, 0.068, 0.07], [-0.03, 0.072, 0.072, 0.075], [-0.1, 0.072, 0.066, 0.07], [-0.2, 0.056, 0.05, 0.052], [-0.29, 0.045, 0.036, 0.038], [-0.32, 0.044, 0.034, 0.036]];
    const foB = [{ a: s * 0.9, w: 0.55, y0: -0.2, y1: 0.03, amt: fem ? 0.05 : 0.12 }, { a: -s * 0.8, w: 0.5, y0: -0.16, y1: 0.02, amt: 0.05 }];
    if (robe) {
      HD.part(m, FR, { nu: NU, dens: DENS, bumps: foB, off: 0.008, paint: hdPaint(robeC) });
      const sl = cls === 'summoner' ? [0.13, 0.08, 0.2] : HD.sh(out, 0.92);
      const sE = HD.evalr([[0.0, 0.085, 0.085, 0.085], [-0.15, 0.11, 0.11, 0.11], [-0.3, 0.15, 0.15, 0.15]], { ripple: { n: 8, amp: 0.08, y0: 0.0, y1: -0.3, pow: 1.5, wob: 1 } });
      HD.surf(m, sE, { nu: NU * 2, nv: 10, y0: 0.0, y1: -0.31, dy: cls === 'summoner' ? ((u, v) => v > 0.7 ? -Math.abs(Math.sin(u * 19)) * 0.05 * (v - 0.7) / 0.3 : 0) : null, paint: hdPaint(sl, { fn: (pt, u, v, c) => v > 0.88 ? acc : c }) });
    } else {
      const bare = cls === 'beastmaster' || cls === 'archer';
      HD.part(m, FR, { nu: NU, dens: DENS, bumps: foB, off: bare ? 0 : 0.008, paint: bare ? skinP() : hdPaint(out) });
      if (cls === 'fighter' || (arm.body >= 2 && !KIT)) {
        const pc = (arm.body ?? 1) >= 2 ? metalT(arm.body ?? 2) : leather; m.mat((arm.body ?? 1) >= 2 ? 10 : 0);
        HD.part(m, FR, { nu: NU, dens: DENS, y0: -0.04, y1: -0.28, bumps: foB.map(b => ({ ...b, amt: b.amt * 0.5 })), off: 0.018, paint: hdPaint(pc, { noise: 0.03, fn: (pt, u, v, c) => (v < 0.1 || v > 0.9) ? HD.sh(c, 1.25) : c }) }); m.mat(0);
      } else if (cls === 'archer') {
        const bE = HD.evalr(FR, { off: 0.014 });
        HD.surf(m, bE, { nu: NU, nv: 10, y0: -0.05, y1: -0.28, paint: hdPaint(leatherD, { noise: 0.12 }) });
        for (let k = 0; k < 5; k++) { const yy = -0.08 - k * 0.045, a = bE(s * 1.4 + 0.2, yy).p, b = bE(s * 1.4 - 0.2, yy - 0.02).p; HD.tube(m, [a, b], 0.004, [0.8, 0.72, 0.55], 3); }
      } else if (cls === 'beastmaster') {
        const bE = HD.evalr(FR, { off: 0.014 }), bb = HD.evalr(FR, { off: 0.022 });
        HD.surf(m, bE, { nu: NU, nv: 10, y0: -0.03, y1: -0.28, paint: hdPaint([0.3, 0.2, 0.13], { noise: 0.18 }) });
        for (let k = 0; k < 6; k++) { const pts = []; for (let i = 0; i <= 14; i++) { const th = i / 14 * 6.2832; pts.push(bb(th, -0.05 - k * 0.04 + Math.sin(th) * 0.018).p); } HD.tube(m, pts, 0.006, HD.sh(rope, 0.8 + (k % 2) * 0.25), 4, 1, false); }
        HD.fur(m, HD.evalr(FR, { off: 0.016 }), { n: Math.round(70 * FUR), th0: 0, th1: 6.28, y0: -0.035, y1: -0.01, len: 0.05, w: 0.008, cols: fur, up: 0.6, droop: 1.2, seed: 51 + s });
        m.mat(9); for (let k = 0; k < 3; k++) { const p = bb(s * 1.57 + (k - 1) * 0.35, -0.04).p; HD.tube(m, [p, [p[0] + s * 0.02, p[1] + 0.03, p[2]], [p[0] + s * 0.035, p[1] + 0.06, p[2]]], [0.012, 0.008, 0], bone, 5); } m.mat(0);
      }
    }
    if (KIT && KIT.fore) { KIT.fore(m, { FR, out, acc, q, root }, s); if (arm.body >= 2) { const pc = metalT(arm.body); m.mat(10); HD.surf(m, HD.evalr(FR, { off: robe ? 0.012 : 0.03 }), { nu: 14, nv: 8, th0: s * 1.57 - 1.1, th1: s * 1.57 + 1.1, y0: -0.07, y1: -0.25, paint: hdPaint(pc, { noise: 0.04, hi: 1.5, fn: (pt, u, v, c) => v < 0.1 || v > 0.9 || u < 0.08 || u > 0.92 ? HD.sh(c, 1.25) : c }) }); m.mat(0); } }
    const handC = cls === 'fighter' ? HD.sh(leatherD, 1.1) : KIT && KIT.handC || skin, nail = HD.mix(skin, [1, 0.85, 0.85], 0.4);
    HD.part(m, [[-0.3, 0.044, 0.03, 0.026], [-0.35, 0.052, 0.032, 0.026], [-0.4, 0.05, 0.03, 0.024, 0, 0.004]], { nu: 18, dens: 120, capB: true, paint: hdPaint(handC, { noise: 0.04 }) });
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.024 * -s, len = [0.034, 0.038, 0.036, 0.03][f], r = 0.0115 - f * 0.0008, p0 = [fx, -0.4, 0.012];
      const a1 = 0.7, a2 = 1.9, a3 = 2.9, p1 = [fx, p0[1] - Math.cos(a1) * len, p0[2] + Math.sin(a1) * len], p2 = [fx, p1[1] - Math.cos(a2) * len * 0.8, p1[2] + Math.sin(a2) * len * 0.8], p3 = [fx, p2[1] - Math.cos(a3) * len * 0.6, p2[2] + Math.sin(a3) * len * 0.6];
      HD.tube(m, [p0, p1, p2, p3], [r, r * 0.95, r * 0.88, r * 0.75], cls === 'fighter' ? [handC, handC, skin, skin] : handC, 6);
      m.sphere(p1[0], p1[1], p1[2], r * 1.05, r * 1.05, r * 1.05, 6, HD.sh(handC, 0.95));
      if (handC === skin) m.sphere(p3[0], p3[1] + 0.004, p3[2] - 0.003, r * 0.7, r * 0.5, r * 0.6, 5, nail);
    }
    HD.tube(m, [[-s * 0.04, -0.34, 0.02], [-s * 0.05, -0.38, 0.05], [-s * 0.035, -0.41, 0.07]], [0.014, 0.012, 0.01], handC, 6);
    if (cls === 'fighter') { m.mat(arm.body >= 2 ? 10 : 0); HD.part(m, [[-0.27, 0.06, 0.05, 0.05], [-0.33, 0.07, 0.06, 0.06]], { nu: 18, dens: 60, off: 0.006, paint: hdPaint(arm.body >= 2 ? metalT(arm.body) : leatherD) }); m.mat(0); }
    swap(fore, m);
  }

  // ================= CAPE =================
  if (P_.cape) {
    m = new MB();
    const cc = cls === 'beastmaster' ? [0.4, 0.31, 0.22] : cls === 'summoner' ? [0.16, 0.08, 0.24] : hexRGB(opt.cape || 0x7a1a1a);
    const cE = HD.evalr([[0, 0.24, 0.04, 0.04], [-0.5, 0.32, 0.06, 0.08], [-1.0, 0.38, 0.08, 0.12]], { ripple: { n: 6, amp: 0.15, y0: 0, y1: -1.0, pow: 1.3, wob: 0.8 } });
    const jag = cls === 'beastmaster' || cls === 'summoner';
    const capeE = (th, y) => { const r = cE(th, y); r.p[2] += 0.02; return r; };
    HD.surf(m, capeE, { nu: NU * 2, nv: 16, th0: 3.14 - 1.2, th1: 3.14 + 1.2, y0: 0, y1: -1.0, dy: jag ? ((u, v) => v > 0.7 ? -(Math.abs(Math.sin(u * 31)) * 0.1 + HD.vn((u * 37) | 0, 5, 1) * 0.04) * (v - 0.7) / 0.3 : 0) : null,
      paint: hdPaint(cc, { noise: cls === 'beastmaster' ? 0.25 : 0.05, fn: (pt, u, v, c) => !jag && v > 0.93 ? acc : c }) });
    if (cls === 'beastmaster') HD.fur(m, (th, y) => { const r = cE(th, y); r.p[2] += 0.012; return r; }, { n: Math.round(500 * FUR), th0: 3.14 - 1.2, th1: 3.14 + 1.2, y0: -0.05, y1: -0.85, len: 0.08, w: 0.012, cols: fur, up: -1.2, out: 0.5, droop: 0.2, seed: 61 });
    m.mat(10).sphere(0, 0.0, 0.04, 0.04, 0.04, 0.02, 10, acc).mat(0);
    swap(P_.cape, m);
  }

  hdHead(root, opt, q, { cls, fem, skin, hair, eyeC, out, acc, arm, metalT, glowT, bone });
}

// ================= HEAD: sculpted face, eyes, lips, hair, beard, headgear =================
function hdHead(root, opt, q, C) {
  const head = root.parts.head; if (!head || head.children.length < 4) return;
  const { cls, fem, skin, hair, eyeC, out, acc, arm } = C;
  const NU = q >= 2 ? 44 : q >= 1 ? 26 : 22, NV = q >= 2 ? 60 : q >= 1 ? 34 : 28;
  const swap = (node, mb) => { if (node.mesh && !node.mesh.shared) freeMesh(node.mesh); node.mesh = mb.build(); };
  const hairD = HD.sh(hair, 0.62), hairL = HD.mix(hair, [1, 0.95, 0.85], 0.18);
  const HRg = fem
    ? [[-0.085, 0.035, 0.03, 0.03, 0, 0.13], [-0.06, 0.09, 0.08, 0.07, 0, 0.1], [-0.02, 0.145, 0.13, 0.11, 0, 0.065], [0.05, 0.188, 0.18, 0.165, 0, 0.032], [0.13, 0.212, 0.205, 0.2, 0, 0.012], [0.23, 0.228, 0.218, 0.222, 0, 0.002], [0.33, 0.234, 0.215, 0.234, 0, -0.006], [0.43, 0.222, 0.195, 0.232, 0, -0.018], [0.51, 0.175, 0.145, 0.198, 0, -0.03], [0.57, 0.05, 0.04, 0.06, 0, -0.035]]
    : [[-0.09, 0.045, 0.035, 0.035, 0, 0.13], [-0.065, 0.11, 0.09, 0.08, 0, 0.098], [-0.02, 0.17, 0.14, 0.12, 0, 0.06], [0.05, 0.2, 0.185, 0.17, 0, 0.03], [0.13, 0.218, 0.208, 0.205, 0, 0.012], [0.23, 0.232, 0.22, 0.226, 0, 0.002], [0.33, 0.238, 0.218, 0.236, 0, -0.006], [0.43, 0.226, 0.198, 0.234, 0, -0.018], [0.51, 0.18, 0.148, 0.2, 0, -0.03], [0.57, 0.055, 0.045, 0.065, 0, -0.035]];
  const faceB = [
    { a: 0, w: 0.1, y0: 0.115, y1: 0.31, pk: 0.18, amt: fem ? 0.13 : 0.17 },
    { a: 0.15, sym: true, w: 0.08, y0: 0.115, y1: 0.165, amt: 0.05 },
    { a: 0, w: 0.3, y0: -0.09, y1: 0.0, pk: 0.45, amt: fem ? 0.06 : 0.1 },
    { a: 0.72, sym: true, w: 0.28, y0: 0.12, y1: 0.24, amt: fem ? 0.02 : 0.035 },
    { a: 0.43, sym: true, w: 0.17, y0: 0.195, y1: 0.28, amt: -0.04 },
    { a: 0.38, sym: true, w: 0.42, y0: 0.28, y1: 0.335, amt: fem ? 0.02 : 0.05 },
    { a: 1.25, sym: true, w: 0.3, y0: -0.03, y1: 0.08, amt: fem ? 0.02 : 0.07 },
    { a: 0, w: 0.22, y0: 0.04, y1: 0.11, amt: 0.04 },
    { a: 1.15, sym: true, w: 0.3, y0: 0.26, y1: 0.37, amt: -0.025 },
  ];
  const HE = HD.evalr(HRg, { bumps: faceB });
  const beard = !fem && (opt.beard || cls === 'beastmaster' || (opt.hairStyle === 3 && cls === 'fighter'));
  const paintFace = (pt) => {
    let c = skin; const th = pt.th, y = pt.y, a = Math.abs(HD.angd(th, 0));
    if (!fem && y < 0.11 && a < 1.5) c = HD.mix(c, HD.sh(hair, 0.55), beard ? 0.45 : 0.12);
    { const d = Math.pow((a - 0.62) / 0.2, 2) + Math.pow((y - 0.15) / 0.045, 2); if (d < 1) c = HD.mix(c, [0.95, 0.5, 0.5], (fem ? 0.22 : 0.1) * (1 - d)); }
    if (cls === 'beastmaster') {
      if (a < 1.05 && y > 0.205 && y < 0.27) c = HD.mix(c, [0.62, 0.15, 0.1], 0.82);
      else if (a < 1.0 && (Math.abs(y - 0.198) < 0.008 || Math.abs(y - 0.278) < 0.008)) c = HD.mix(c, [0.94, 0.92, 0.86], 0.75);
      if (Math.abs(a - 0.62) < 0.045 && y > 0.06 && y < 0.2) c = HD.mix(c, [0.94, 0.92, 0.86], 0.7);
    }
    const n = HD.vn(pt.p[0] * 60, y * 60, pt.p[2] * 60), k = 1 + (n - 0.5) * 0.02 + clamp(pt.b * (pt.b > 0 ? 0.25 : 0.9), -0.08, 0.05) - (y < 0.0 ? 0.06 : 0) + (y > 0.3 && a < 0.8 ? 0.03 : 0);
    return HD.sh(c, k);
  };
  let m = new MB();
  HD.surf(m, HE, { nu: NU, nv: NV, y0: -0.09, y1: 0.57, capB: true, paint: paintFace });
  const nt = HE(0, 0.14).p; m.sphere(0, 0.14, nt[2] - 0.014, 0.022, 0.02, 0.02, 12, skin);
  for (const s of [-1, 1]) m.sphere(s * 0.013, 0.124, nt[2] - 0.012, 0.008, 0.005, 0.007, 6, HD.sh(skin, 0.45));
  const eyes = [];
  for (const s of [-1, 1]) {
    const ep = HE(s * 0.45, 0.228).p, ex = s * 0.1, ez = ep[2] - 0.022, ey = 0.228; eyes.push([ex, ey, ez]);
    m.sphere(ex, ey, ez, 0.035, 0.029, 0.028, 16, [0.97, 0.96, 0.94]);
    m.sphere(ex, ey - 0.001, ez + 0.02, 0.019, 0.021, 0.011, 14, HD.sh(eyeC, 0.7));
    m.sphere(ex, ey + 0.001, ez + 0.023, 0.016, 0.017, 0.009, 14, HD.mix(eyeC, [1, 1, 1], 0.12));
    m.sphere(ex, ey - 0.001, ez + 0.028, 0.0085, 0.009, 0.005, 10, [0.02, 0.02, 0.02]);
    m.sphere(ex + 0.007, ey + 0.008, ez + 0.031, 0.0035, 0.0035, 0.002, 6, [1, 1, 1]);
    const lid = []; for (let i = 0; i <= 8; i++) { const t = i / 8, an = -1.2 + t * 2.4; lid.push([ex + Math.sin(an) * 0.037, ey + 0.013 + Math.cos(an) * 0.014, ez + 0.012 + Math.cos(an) * 0.016]); }
    HD.tube(m, lid, t => 0.0045 + Math.sin(t * 3.14) * 0.0035, HD.sh(hairD, 0.3), 5);
    const lo = []; for (let i = 0; i <= 6; i++) { const t = i / 6, an = -1.1 + t * 2.2; lo.push([ex + Math.sin(an) * 0.03, ey - 0.016 - Math.cos(an) * 0.006, ez + 0.014 + Math.cos(an) * 0.01]); }
    HD.tube(m, lo, 0.003, HD.sh(skin, 0.85), 4);
    if (fem) for (let k = 0; k < 4; k++) { const an = s * (0.4 + k * 0.25); HD.tube(m, [[ex + Math.sin(an) * 0.03, ey + 0.016 + Math.cos(an) * 0.008, ez + 0.022], [ex + Math.sin(an) * 0.042, ey + 0.03, ez + 0.026]], [0.002, 0.0005], [0.05, 0.04, 0.04], 3); }
    const bw = []; for (let i = 0; i <= 6; i++) { const t = i / 6, bx = s * (0.04 + t * 0.085), by = 0.297 + Math.sin(t * 3.0) * 0.016 - t * 0.008; bw.push([bx, by, HE(Math.atan2(bx, 0.2), by).p[2] + 0.006]); }
    HD.tube(m, bw, t => (fem ? 0.0065 : 0.01) * (1 - t * 0.6), HD.sh(hairD, 0.8), 4, 0.5);
  }
  if ((RACES[opt.race || 'human'] || {}).ears == null && !opt.noEars) for (const s of [-1, 1]) {
    const ep = HE(s * 1.57, 0.18).p;
    m.setM(M4.trs(ep[0] + s * 0.005, 0.18, ep[2] - 0.02, 0, s * 0.35, 0, 1, 1, 1));
    HD.part(m, [[-0.06, 0.012, 0.03, 0.03], [0.0, 0.022, 0.045, 0.045], [0.06, 0.016, 0.035, 0.04]], { nu: 14, dens: 120, capA: true, capB: true, paint: hdPaint(skin, { noise: 0.04 }) });
    m.sphere(s * 0.008, 0.0, 0.005, 0.008, 0.035, 0.022, 8, HD.sh(skin, 0.7));
    m.setM(null);
  }
  swap(head.children[0], m);
  m = new MB(); for (const e of eyes) m.sphere(e[0], e[1] - 0.28, e[2] + 0.004, 0.038, 0.032, 0.032, 12, HD.sh(skin, 0.95));
  swap(head.children[1], m); head.children[1].pos = [0, 0.28, 0];
  const mz = HE(0, 0.085).p[2];
  m = new MB(); const lipC = HD.mix(skin, [0.72, 0.3, 0.3], fem ? 0.55 : 0.32);
  const ul = [], ll = []; for (let i = 0; i <= 10; i++) { const t = i / 10, x = (t - 0.5) * 0.1, curve = -Math.pow(Math.abs(t - 0.5) * 2, 2) * 0.012; ul.push([x, 0.008 + curve * 0.4 + (Math.abs(t - 0.5) < 0.12 ? -0.003 : 0), -0.006 + curve]); ll.push([x * 0.9, -0.012 + curve * 0.3, -0.006 + curve]); }
  HD.tube(m, ul, t => 0.011 * Math.sin(0.2 + t * 2.74), lipC, 7, 0.7); HD.tube(m, ll, t => 0.014 * Math.sin(0.2 + t * 2.74), HD.sh(lipC, 1.08), 7, 0.75);
  HD.tube(m, ul.map(p => [p[0], p[1] - 0.008, p[2] + 0.002]), t => 0.002 * Math.sin(t * 3.14) + 0.0008, HD.sh(lipC, 0.35), 3);
  swap(head.children[2], m); head.children[2].pos = [0, 0.085, mz - 0.004];

  // ---- hair / headgear ----
  m = new MB();
  const st = opt.hairStyle ?? 0, rnd = mulberry(77 + st * 13 + (fem ? 5 : 0));
  const helmet = arm.head != null, hat = !helmet && opt.hat && !(cls === 'beastmaster' && opt.hat === 'bandana') ? opt.hat : null;
  const HS = HD.evalr(HRg, { bumps: faceB.filter(b => b.a > 0.9 || b.y0 > 0.3), off: 0.012 });
  const hl = th => { const a = Math.abs(HD.angd(th, 0)); return a < 0.9 ? 0.41 - a * 0.03 : a < 1.7 ? 0.38 - (a - 0.9) * 0.26 : 0.17 - (a - 1.7) * 0.1; };
  const lockCol = () => { const k = 0.82 + rnd() * 0.4; return t => HD.mix(HD.sh(hairD, k), HD.sh(hairL, k), Math.min(1, t * 1.2)); };
  const HSo = (th, y, e) => { const p = HS(th, y).p; return [p[0] + Math.sin(th) * e, p[1], p[2] + Math.cos(th) * e]; };
  // a lock that lies on the scalp, then falls straight once it passes the skull
  const scalpLock = (th, y, len, w, sweep, puff = 0.012, flat = 0.32, n = 7) => {
    const pts = [];
    for (let i = 0; i < n; i++) { const t = i / (n - 1), yy = y - len * t, tt = th + sweep * t, e = 0.004 + puff * Math.sin(t * 2.2);
      if (yy > 0.03) pts.push(HSo(tt, yy, e)); else { const pb = HSo(tt, 0.03, e); pts.push([pb[0] * (1 + (0.03 - yy) * 0.15), yy, pb[2] * (1 + (0.03 - yy) * 0.1)]); } }
    HD.tube(m, pts, t => w * (1 - t * 0.75), lockCol(), 4, flat);
  };
  if (!helmet) {
    HD.surf(m, HS, { nu: NU, nv: 14, yf: (u, v) => { const th = u * 6.2832; return hl(th) + (0.57 - hl(th)) * v; }, y0: 0, y1: 1, capB: true, paint: (pt) => HD.sh(hair, 0.75 + HD.vn(pt.p[0] * 80, pt.y * 80, pt.p[2] * 80) * 0.3) });
    const nLocks = q >= 2 ? 1 : q >= 1 ? 0.5 : 0.36;
    const longHair = st === 1 || (fem && st !== 2 && st !== 3) || (cls === 'beastmaster' && !fem && st !== 2);
    for (let i = 0; i < 95 * nLocks; i++) {   // crown & top layer radiating from the crown
      const th = rnd() * 6.2832, a = Math.abs(HD.angd(th, 0)), y0 = 0.5 + rnd() * 0.07;
      const stop = a < 0.85 ? 0.36 + rnd() * 0.04 : a < 1.7 ? (longHair ? 0.1 : 0.24) : (longHair ? -0.05 : 0.1);
      scalpLock(th, y0, Math.max(0.06, y0 - stop), 0.055, (rnd() - 0.5) * 0.25 + (a < 0.85 ? Math.sign(HD.angd(th, 0)) * 0.12 : 0), 0.014);
    }
    for (let i = 0; i < 9 * nLocks + 3; i++) { const th = -0.7 + rnd() * 1.4; scalpLock(th, 0.5 + rnd() * 0.04, 0.17 + rnd() * 0.05, 0.05, 0.35, 0.018); }   // swept fringe
    if (longHair) for (let i = 0; i < 70 * nLocks; i++) { const th = 3.14 + (rnd() - 0.5) * 3.4, y0 = 0.32 + rnd() * 0.2; scalpLock(th, y0, (fem ? 0.75 : 0.62) + rnd() * 0.3, 0.06, (rnd() - 0.5) * 0.2, 0.02, 0.3, 9); }
    if (st === 3) for (let i = 0; i < 30 * nLocks + 6; i++) {   // spikes
      const th = (rnd() - 0.5) * 4.4, y = 0.42 + rnd() * 0.14, o = [Math.sin(th), 0, Math.cos(th)];
      HD.tube(m, HD.path(HSo(th, y, 0.005), [o[0] * 0.5, 0.75, o[2] * 0.4 - 0.55], 0.14 + rnd() * 0.1, 5, -0.4), t => 0.045 * (1 - t * 0.95), lockCol(), 4, 0.5);
    }
    if (cls === 'beastmaster') { // two braids with bone beads + leather headband with feathers
      for (const s of [-1, 1]) { const p = HS(s * 1.35, 0.26).p, pts = HD.path(p, [s * 0.1, -1, 0.15], 0.42, 9, 0);
        for (let i = 0; i < pts.length - 1; i++) HD.tube(m, [pts[i], pts[i + 1]], [0.026, 0.014], HD.sh(hair, i % 2 ? 0.8 : 1), 5);
        m.mat(9); for (const i of [3, 6]) m.sphere(pts[i][0], pts[i][1], pts[i][2], 0.022, 0.02, 0.022, 8, C.bone); m.mat(0); }
      const hb = HD.evalr(HRg, { off: 0.03 });
      HD.surf(m, hb, { nu: NU, nv: 2, y0: 0.38, y1: 0.42, paint: hdPaint([0.3, 0.19, 0.12], { noise: 0.2 }) });
      for (let k = 0; k < 2; k++) { const p = hb(-1.4, 0.4).p; const fp = HD.path(p, [-0.3, 0.4 - k * 0.6, -0.5], 0.2, 6, 0.3); HD.tube(m, fp, t => 0.022 * Math.sin(0.2 + t * 2.9), t => HD.mix([0.95, 0.92, 0.86], [0.2, 0.15, 0.12], t), 4, 0.15); }
    }
  }
  if (beard) {
    const bE = HD.evalr(HRg, { bumps: faceB, off: 0.004 }), br = mulberry(91);
    for (let i = 0; i < (q >= 2 ? 330 : 140); i++) {
      const th = (br() - 0.5) * 2.9, y = -0.085 + br() * 0.2, a = Math.abs(th);
      if (y > 0.115 - a * 0.04 || (a < 0.42 && y > 0.04 && y < 0.105)) continue;
      const p = bE(th, y).p, o = [Math.sin(th), 0, Math.cos(th)], L = 0.03 + br() * 0.05 + (a < 0.6 && y < 0.02 ? 0.04 : 0);
      HD.tube(m, HD.path(p, [o[0] * 0.6, -0.8, o[2] * 0.6], L, 3, 0.2), t => 0.009 * (1 - t * 0.8), t => HD.mix(HD.sh(hairD, 0.9), hair, t), 3, 1, false);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const p = bE(s * (0.05 + i * 0.025), 0.112).p; HD.tube(m, HD.path(p, [s * 0.7, -0.7, 0.3], 0.04 + i * 0.002, 3, 0.4), t => 0.008 * (1 - t * 0.7), hairD, 3, 1, false); }
  }
  if (helmet) {
    const t = arm.head, hc = t >= 2 ? C.metalT(t) : [0.42, 0.27, 0.16]; m.mat(t >= 2 ? 10 : 0);
    const hE = HD.evalr(HRg, { off: 0.04, bumps: [{ a: 0, w: 0.12, y0: 0.15, y1: 0.55, amt: 0.05 }] });
    HD.surf(m, hE, { nu: NU, nv: 16, y0: 0.3, y1: 0.58, capB: true, paint: hdPaint(hc, { noise: 0.03, hi: 1.4, fn: (pt, u, v, c) => v < 0.08 ? HD.sh(c, 0.7) : c }) });
    HD.surf(m, hE, { nu: NU, nv: 10, th0: 0.75, th1: 5.53, y0: -0.05, y1: 0.3, paint: hdPaint(hc, { noise: 0.03, fn: (pt, u, v, c) => (u < 0.03 || u > 0.97) ? HD.sh(c, 0.7) : c }) });
    m.box(0, 0.12, hE(0, 0.2).p[2] + 0.005, 0.03, 0.2, 0.02, HD.sh(hc, 1.1));
    if (t >= 3) HD.tube(m, HD.path([0, 0.6, 0.08], [0, 0.3, -1], 0.42, 7, 0.4), t2 => 0.03 * (1 - t2 * 0.5), HD.sh(hc, 1.1), 5, 0.4);
    if (t >= 4) m.glow(0.7).sphere(0, 0.36, hE(0, 0.36).p[2] + 0.006, 0.025, 0.025, 0.012, 8, C.glowT(t)).glow(0);
    if (t >= 6) for (const s of [-1, 1]) HD.tube(m, HD.path(hE(s * 1.4, 0.42).p, [s * 0.6, 0.8, -0.2], 0.35, 7, -0.3), t2 => 0.05 * (1 - t2), HD.sh(hc, 1.05), 7);
    m.mat(0);
  } else if (hat === 'wizard') {
    const brim = (th, y) => { const r = 0.48 + Math.sin(th * 5) * 0.012; return { p: [Math.sin(th) * r * y, 0.43 - Math.pow(y, 3) * 0.06 + Math.sin(th * 3) * 0.015 * y, Math.cos(th) * r * y - 0.01], b: 0, th, y }; };
    HD.surf(m, brim, { nu: 48, nv: 6, y0: 0.45, y1: 1, paint: hdPaint(HD.sh(out, 0.82), { noise: 0.06 }) });
    HD.surf(m, brim, { nu: 48, nv: 1, y0: 1, y1: 0.97, col: HD.sh(out, 0.6) });
    const cone = []; for (let i = 0; i <= 10; i++) { const t = i / 10; cone.push([Math.sin(t * 2) * 0.05 * t, 0.44 + t * 0.55, -t * t * 0.2]); }
    HD.tube(m, cone, t => 0.27 * (1 - t) + 0.01, t => HD.sh(out, 1 - t * 0.15 + (t > 0.5 && t < 0.6 ? -0.15 : 0)), 22, 1);
    HD.tube(m, [[0, 0.44, -0.0], [0, 0.52, -0.002]], 0.276, acc, 22);
    m.mat(10).rbox(0, 0.455, 0.27, 0.05, 0.06, 0.02, HD.sh(acc, 1.1), 0.4, 2).mat(0);
    m.glow(0.8); for (let k = 0; k < 5; k++) { const t = 0.2 + k * 0.15, an = k * 1.9; const c = cone[Math.round(t * 10)]; m.sphere(c[0] + Math.sin(an) * 0.27 * (1 - t), c[1], c[2] + Math.cos(an) * 0.27 * (1 - t), 0.013, 0.013, 0.008, 5, [1, 0.95, 0.55]); } m.glow(0);
  } else if (hat === 'hood') {
    const hc = cls === 'summoner' ? [0.14, 0.08, 0.22] : HD.sh(out, 0.85);
    const hE = HD.evalr(HRg.map(r => [r[0], r[1] * 1.18, r[2] * 1.12, r[3] * 1.25, 0, r[5] - 0.02]), { ripple: { n: 7, amp: 0.025, y0: -0.1, y1: 0.4, top: true, wob: 1 } });
    HD.surf(m, hE, { nu: NU, nv: 22, th0: 0.68, th1: 5.6, y0: -0.12, y1: 0.6, capB: true, paint: hdPaint(hc, { fn: (pt, u, v, c) => (u < 0.04 || u > 0.96) ? HD.sh(c, 0.7) : c }) });
    HD.tube(m, HD.path([0, 0.48, -0.25], [0, -0.4, -1], 0.24, 5, 0.8), t => 0.07 * (1 - t), hc, 8);
  } else if (hat === 'bandana') {
    HD.surf(m, HD.evalr(HRg, { off: 0.02 }), { nu: NU, nv: 4, y0: 0.32, y1: 0.43, col: [0.69, 0.19, 0.19] });
  }
  { const r = RACES[opt.race || 'human'] || {}, inner = [0.98, 0.7, 0.75];
    if (r.ears === 'cat' || r.ears === 'fox' || r.ears === 'wolf') { const sz = r.ears === 'fox' ? 1.3 : r.ears === 'wolf' ? 1.15 : 1;
      for (const s of [-1, 1]) { m.setM(M4.trs(s * 0.17, 0.44, -0.01, 0, 0, s * -0.2, sz, sz, sz * 0.55)); m.cyl(0, 0, 0, 0.11, 0, 0.26, 12, hair, true); m.cyl(0, 0.01, 0.05, 0.065, 0, 0.18, 10, r.ears === 'fox' ? [1, 1, 1] : inner); m.setM(null);
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; HD.tube(m, HD.path([s * 0.17 + Math.cos(a) * 0.08 * sz, 0.46, -0.01 + Math.sin(a) * 0.04], [s * 0.1, 1, 0.05], 0.08 * sz, 3, 0.2), t => 0.012 * (1 - t), hair, 3, 1, false); } } }
    if (r.ears === 'rabbit') for (const s of [-1, 1]) { m.setM(M4.trs(s * 0.11, 0.46, -0.02, -0.18, 0, s * -0.15, 1, 1, 1)); m.sphere(0, 0.3, 0, 0.065, 0.32, 0.035, 14, hair); m.sphere(0, 0.3, 0.02, 0.035, 0.25, 0.012, 12, inner); m.setM(null); } }
  if (!opt.town && typeof CLASS_KIT !== 'undefined' && CLASS_KIT[cls] && CLASS_KIT[cls].head) CLASS_KIT[cls].head(m, { HRg, faceB, NU, helmet, out, acc, skin, hair });
  if (opt.town && typeof townHead === 'function') townHead(m, opt, HRg, eyes, { NU, hair, fem });
  swap(head.children[3], m);
  if (root.parts.pony && !helmet) {
    const pm = new MB(), pr = mulberry(33);
    pm.rbox(0, -0.04, 0, 0.12, 0.07, 0.1, acc, 0.6, 2);
    for (let i = 0; i < (q >= 2 ? 26 : 12); i++) { const p = [(pr() - 0.5) * 0.08, -0.04, (pr() - 0.5) * 0.06], k = 0.9 + pr() * 0.2; HD.tube(pm, HD.path(p, [(pr() - 0.5) * 0.3, -1, -0.25], 0.55 + pr() * 0.25, 6, 0.1, [Math.sin(i) * 0.06, 0, -0.04]), t => 0.035 * (1 - t * 0.8), t => HD.mix(HD.sh(hairD, k), hairL, t), 4, 0.6); }
    swap(root.parts.pony, pm);
  }
}

{
  const _bh = buildHumanoid;
  buildHumanoid = function (opt) {
    const root = _bh.apply(this, arguments);
    const q = opt && opt.hd && !opt.blocky ? (hdQ() && opt.hd === 'town' ? 0.5 : Math.min(hdQ(), opt.hd === 'lite' ? 1 : 2)) : 0;
    if (!q) return root;
    const _ps = MB.autoSmooth; MB.autoSmooth = true;
    try { hdRebuild(root, opt, q); } catch (e) { console.warn('hd body failed', e); }
    finally { MB.autoSmooth = _ps; }
    return root;
  };
}
