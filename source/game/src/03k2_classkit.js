// ============================================================================
//  CLASS OUTFITS II — the Alchemist's coat and boiler pack, the Shadowblade's
//  hakama, scarf and oni mask, the Assassin's cowl, straps and sash, and the
//  Chronomancer's gilded robe with its turning clock halo; plus their weapons.
//  Anything loose hangs on its own joint (parts.flaps) so it can move.
// ============================================================================
const CLASS_KIT = {};
{
  const BRASS = [0.78, 0.55, 0.22], BRASSD = [0.48, 0.32, 0.13], DARK = [0.09, 0.07, 0.11], IRON = [0.34, 0.35, 0.39], STEEL = [0.72, 0.75, 0.8];
  const CY = 0.95;
  // a loose piece on its own joint. pos is in the same space the mesh was drawn in
  const flap = (root, parent, pos, m, kind, s = 0, k = 1) => { m.shift(-pos[0], -pos[1], -pos[2]); const n = parent.add(new Node(m.build())); n.pos = pos.slice(); if (parent === root.parts.chest) n.pos[1] -= CY; (root.parts.flaps = root.parts.flaps || []).push({ n, kind, s, k }); return n; };
  const strip = (pts, w, col, tatter = 0) => { // a hanging ribbon
    const m = new MB(), n = pts.length;
    for (let i = 0; i < n - 1; i++) { const a = pts[i], b = pts[i + 1], wa = w * (1 + i * 0.05), wb = w * (1 + (i + 1) * 0.05) * (i === n - 2 && tatter ? 0.5 : 1), c0 = HD.sh(col, 1 - i / n * 0.25 + (i % 2) * 0.05), c1 = HD.sh(col, 1 - (i + 1) / n * 0.25);
      for (const z of [0.006, -0.006]) { const q = [[a[0] - wa, a[1], a[2] + z], [a[0], a[1], a[2] + z + 0.014], [a[0] + wa, a[1], a[2] + z], [b[0] - wb, b[1], b[2] + z], [b[0], b[1] - (i === n - 2 ? tatter : 0), b[2] + z + 0.014], [b[0] + wb, b[1], b[2] + z]];
        m.triC(q[0], q[3], q[4], c0, c1, c1); m.triC(q[0], q[4], q[1], c0, c1, c0); m.triC(q[1], q[4], q[5], c0, c1, c1); m.triC(q[1], q[5], q[2], c0, c1, c0); } }
    return m;
  };
  // half of a long open coat or split skirt, hanging from the waist
  const panel = (yT, yB, rT, rB, th0, th1, o) => {
    const m = new MB(), R = [[yT, rT, rT * 0.64, rT * 0.68], [(yT + yB) / 2, (rT + rB) / 2, (rT + rB) / 2 * 0.72, (rT + rB) / 2 * 0.76], [yB, rB, rB * 0.8, rB * 0.84]];
    const mk = off => HD.evalr(R, { off, ripple: { n: o.folds || 8, amp: o.amp ?? 0.05, y0: yT, y1: yB, pow: 1.3, wob: 0.8 } });
    HD.surf(m, mk(0), { nu: o.nu, nv: o.nv, y0: yT, y1: yB, th0, th1, dy: o.jag, paint: o.paint });
    HD.surf(m, mk(-0.012), { nu: Math.max(6, o.nu >> 1), nv: Math.max(4, o.nv >> 1), y0: yT, y1: yB + 0.01, th0, th1, dy: o.jag, paint: hdPaint(o.lining) });
    return m;
  };
  const vial = (m, x, y, z, col, r = 0.02, hh = 0.07) => { m.mat(0); m.glow(0.22).cyl(x, y, z, r, r, hh, 9, HD.sh(col, 0.75)).glow(0); m.mat(10).cyl(x, y + hh, z, r * 1.1, r * 1.1, 0.012, 9, BRASS).mat(0); m.cyl(x, y + hh + 0.012, z, r * 0.6, r * 0.5, 0.02, 7, [0.5, 0.36, 0.22]); };
  const ringOf = (m, E, y, r, col, n = 18, sides = 6) => { const p = []; for (let i = 0; i <= n; i++) p.push(E(i / n * 6.2832, y).p); HD.tube(m, p, r, col, sides, 1, false); };
  const quality = q => ({ NU: q >= 2 ? 36 : q >= 1 ? 22 : 14, D: q >= 2 ? 70 : q >= 1 ? 40 : 22 });

  // ======================== ALCHEMIST ========================
  CLASS_KIT.alchemist = {
    hips(m, C) { // apron in front, belts, tool pouches
      const { HR, out, root, q } = C, { NU } = quality(q), leather = [0.36, 0.22, 0.12];
      HD.surf(m, HD.evalr([[0.95, 0.27, 0.19, 0.2], [0.52, 0.33, 0.26, 0.26]], { off: 0.004 }), { nu: 14, nv: 12, th0: -0.62, th1: 0.62, y0: 0.94, y1: 0.5, paint: hdPaint([0.5, 0.38, 0.24], { noise: 0.16, fn: (pt, u, v, c) => (u < 0.07 || u > 0.93 || v > 0.94) ? HD.sh(c, 0.65) : HD.vn((u * 12) | 0, (v * 9) | 0, 4) > 0.86 ? HD.mix(c, [0.3, 0.42, 0.16], 0.5) : c }) });
      const bE = HD.evalr(HR, { off: 0.035 }), sl = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * 6.2832; sl.push(bE(a, 0.86 + Math.sin(a + 0.6) * 0.045).p); } HD.tube(m, sl, 0.02, leather, 5, 0.45, false);
      const V = [[0.45, 1, 0.5], [1, 0.55, 0.2], [0.45, 0.75, 1]]; for (let k = 0; k < 3; k++) { const p = bE(-0.95 - k * 0.24, 0.8).p; m.rbox(p[0], p[1] - 0.04, p[2], 0.055, 0.07, 0.05, leather, 0.5, 2); vial(m, p[0], p[1] + 0.01, p[2], V[k], 0.019, 0.06); }
      for (const s of [-1, 1]) for (let k = 0; k < (q >= 1 ? 2 : 1); k++) { const p = bE(s * (1.75 + k * 0.4), 0.83).p; m.rbox(p[0], p[1] - 0.09, p[2], 0.09, 0.12, 0.08, HD.sh(leather, 0.9 + k * 0.2), 0.55, 3); m.rbox(p[0], p[1] + 0.005, p[2], 0.095, 0.035, 0.085, HD.sh(leather, 0.7), 0.5, 2); m.mat(10).sphere(p[0] * 1.14, p[1] - 0.005, p[2] * 1.14, 0.012, 0.012, 0.012, 6, BRASS).mat(0); }
      for (const s of [-1, 1]) flap(root, root.parts.body, [0, 0.97, 0], panel(0.98, 0.2, 0.272, 0.43, s > 0 ? 0.5 : 3.18, s > 0 ? 3.1 : 5.78, { nu: NU, nv: q >= 1 ? 18 : 10, folds: 7, amp: 0.055, lining: [0.3, 0.13, 0.1], paint: hdPaint(out, { noise: 0.1, fn: (pt, u, v, c) => (v > 0.95 || (s > 0 ? u < 0.035 : u > 0.965)) ? HD.sh(c, 1.35) : v > 0.8 ? HD.sh(c, 0.82) : c }) }), 'panel', s);
    },
    torso(m, C) {
      const { TRS, torsoB, out, acc, q } = C, { NU } = quality(q), leather = [0.36, 0.22, 0.12];
      const jE = HD.evalr(TRS, { bumps: torsoB.map(b => ({ ...b, amt: b.amt * 0.5 })), off: 0.028 });
      HD.surf(m, jE, { nu: NU + 8, nv: 20, y0: 0.9, y1: 1.44, th0: 0.34, th1: 5.94, paint: hdPaint(out, { noise: 0.1, fn: (pt, u, v, c) => (u < 0.03 || u > 0.97) ? HD.sh(c, 1.35) : Math.abs(HD.angd(pt.th, 1.57)) < 0.05 || Math.abs(HD.angd(pt.th, -1.57)) < 0.05 ? HD.sh(c, 0.7) : c }) });
      HD.surf(m, HD.evalr(TRS, { bumps: torsoB, off: 0.014 }), { nu: 16, nv: 16, y0: 0.9, y1: 1.4, th0: -0.4, th1: 0.4, paint: hdPaint([0.62, 0.55, 0.42], { noise: 0.06, fn: (pt, u, v, c) => Math.abs(u - 0.5) < 0.03 ? HD.sh(c, 0.7) : c }) });
      for (let k = 0; k < 5; k++) { const p = jE(0.06, 0.96 + k * 0.085).p; m.mat(10).sphere(p[0], p[1], p[2] - 0.006, 0.013, 0.013, 0.008, 8, BRASS).mat(0); }
      HD.part(m, [[1.4, 0.17, 0.135, 0.14, 0, -0.01], [1.5, 0.15, 0.13, 0.15, 0, -0.015], [1.6, 0.17, 0.15, 0.175, 0, -0.03]], { nu: 24, nv: 7, th0: 0.55, th1: 5.73, paint: hdPaint(HD.sh(out, 1.1), { fn: (pt, u, v, c) => v > 0.86 || u < 0.05 || u > 0.95 ? HD.sh(c, 1.3) : c }) }); // high collar
      // bandolier of glowing vials
      const sE = HD.evalr(TRS, { bumps: torsoB, off: 0.045 }), at = t => sE(-0.95 + t * 1.75, 1.42 - t * 0.44).p, sp = []; for (let i = 0; i <= 14; i++) sp.push(at(i / 14)); HD.tube(m, sp, 0.032, leather, 6, 0.6);
      const cols = [[0.4, 1, 0.45], [1, 0.4, 0.3], [0.45, 0.7, 1], [1, 0.85, 0.3], [0.8, 0.4, 1], [0.35, 1, 0.9]];
      for (let k = 0; k < 6; k++) { const p = at(0.14 + k * 0.14); vial(m, p[0], p[1] - 0.045, p[2] + 0.022, cols[k], 0.019, 0.066); }
      // boiler pack with copper pipes
      const zB = -0.235; m.mat(10); HD.part(m, [[0.98, 0.1, 0.1, 0.1, 0, zB], [1.02, 0.13, 0.12, 0.12, 0, zB], [1.3, 0.13, 0.12, 0.12, 0, zB], [1.38, 0.07, 0.07, 0.07, 0, zB]], { nu: 20, nv: 14, capA: true, capB: true, paint: hdPaint(BRASS, { noise: 0.08, fn: (pt, u, v, c) => Math.abs(v - 0.3) < 0.05 || Math.abs(v - 0.72) < 0.05 ? BRASSD : c }) });
      for (const s of [-1, 1]) HD.tube(m, [[s * 0.07, 1.34, zB], [s * 0.15, 1.46, zB + 0.02], [s * 0.19, 1.42, -0.1], [s * 0.2, 1.3, 0.1], [s * 0.16, 1.2, 0.15]], 0.017, [0.7, 0.36, 0.2], 7);
      m.cyl(0, 1.37, zB, 0.03, 0.035, 0.1, 10, IRON); m.mat(0); m.glow(0.7).sphere(0, 1.16, zB - 0.115, 0.05, 0.06, 0.015, 12, [0.45, 1, 0.5]).glow(0);
    },
    upper(m, C, s) { // brass gear pauldron on the left
      const { q } = C; if (s > 0) return; m.mat(10); HD.part(m, [[0.09, 0.05, 0.06, 0.06], [0.03, 0.13, 0.13, 0.13], [-0.07, 0.145, 0.14, 0.14]], { nu: 22, nv: 8, capA: true, off: 0.008, paint: hdPaint(BRASS, { noise: 0.06, fn: (pt, u, v, c) => v > 0.85 ? BRASSD : c }) });
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; m.setM(M4.trs(-0.155, -0.02 + Math.sin(a) * 0.055, Math.cos(a) * 0.055, a, 0, 0, 1, 1, 1)); m.box(0, -0.01, 0, 0.02, 0.02, 0.03, [0.7, 0.36, 0.2]); m.setM(null); } m.sphere(-0.155, -0.02, 0, 0.018, 0.05, 0.05, 12, [0.7, 0.36, 0.2]); m.mat(0);
    },
    fore(m, C, s) { const { FR, q } = C, { NU } = quality(q), g = [0.3, 0.17, 0.1], E = HD.evalr(FR, { off: 0.016 });
      HD.surf(m, E, { nu: NU, nv: 12, y0: -0.06, y1: -0.33, paint: hdPaint(g, { noise: 0.14 }) }); HD.surf(m, HD.evalr([[-0.03, 0.095, 0.095, 0.095], [-0.1, 0.082, 0.08, 0.08]], {}), { nu: NU, nv: 3, y0: -0.03, y1: -0.1, paint: hdPaint(HD.sh(g, 1.3)) });
      if (s > 0) { m.mat(10); ringOf(m, E, -0.18, 0.012, BRASS); m.mat(0); const p = E(s * 1.3, -0.2).p; vial(m, p[0], p[1] - 0.03, p[2], [0.4, 1, 0.45], 0.016, 0.055); } },
    handC: [0.3, 0.17, 0.1],
    head(m, C) { if (C.helmet) return; const E = HD.evalr(C.HRg, { off: 0.03 }); // goggles pushed up on the brow
      HD.surf(m, E, { nu: C.NU, nv: 2, y0: 0.35, y1: 0.395, paint: hdPaint([0.25, 0.15, 0.09]) });
      for (const s of [-1, 1]) { const p = E(s * 0.42, 0.385).p; m.setM(M4.trs(p[0], p[1], p[2] + 0.005, Math.PI / 2 - 0.25, 0, 0, 1, 1, 1)); m.mat(10).cyl(0, 0, 0, 0.066, 0.062, 0.05, 16, BRASS, false); m.cyl(0, 0.05, 0, 0.07, 0.07, 0.012, 16, BRASSD); m.mat(0).glow(0.25).cyl(0, 0.055, 0, 0.05, 0.045, 0.012, 14, [0.25, 0.75, 0.4]).glow(0); m.setM(null); }
      const b = E(0, 0.385).p; m.mat(10).box(b[0], b[1] - 0.01, b[2] + 0.02, 0.06, 0.02, 0.02, BRASS).mat(0); },
  };
  // ======================== SHADOWBLADE ========================
  CLASS_KIT.shadowblade = {
    hips(m, C) {
      const { HR, out, acc, root, q } = C, { NU } = quality(q), bE = HD.evalr(HR, { off: 0.03 });
      HD.surf(m, bE, { nu: NU, nv: 4, y0: 0.86, y1: 0.985, paint: hdPaint(acc, { noise: 0.06, fn: (pt, u, v, c) => ((v * 4) | 0) % 2 ? HD.sh(c, 0.78) : c }) }); // sash
      const kn = bE(0.75, 0.92).p; m.sphere(kn[0], kn[1], kn[2] + 0.02, 0.045, 0.04, 0.035, 10, HD.sh(acc, 1.1));
      for (const s of [-1, 1]) flap(root, root.parts.body, [0, 0.95, 0], panel(0.95, -0.02, 0.265, 0.4, s > 0 ? 0.06 : 3.2, s > 0 ? 3.08 : 6.22, { nu: NU + 6, nv: q >= 1 ? 20 : 11, folds: 13, amp: 0.06, lining: HD.sh(DARK, 1.2), jag: (u, v) => v > 0.86 ? -Math.abs(Math.sin(u * 23)) * 0.05 * (v - 0.86) / 0.14 : 0, paint: hdPaint(out, { noise: 0.06, fn: (pt, u, v, c) => v > 0.94 ? HD.mix(c, acc, 0.5) : ((u * 9) % 1) < 0.1 ? HD.sh(c, 0.62) : c }) }), 'panel', s, 0.9);
      for (const k of [0, 1]) flap(root, root.parts.body, [kn[0], kn[1], kn[2] + 0.03], strip(Array.from({ length: 7 }, (_, i) => [kn[0] + k * 0.045 - 0.015 + i * 0.004, kn[1] - i * (0.06 + k * 0.012), kn[2] + 0.035 + i * 0.008]), 0.03, acc, 0.03), 'ribbon', 1, 0.8);
      // scabbard on the left hip
      m.setM(M4.trs(-0.27, 0.9, 0.06, 2.05, 0.12, 0.1, 1, 1, 1)); HD.part(m, [[-0.2, 0.026, 0.036, 0.036], [0.2, 0.027, 0.037, 0.037, 0, 0.02], [0.78, 0.024, 0.032, 0.032, 0, 0.11]], { nu: 12, nv: 12, capA: true, capB: true, paint: hdPaint([0.06, 0.04, 0.08], { noise: 0.05, hi: 1.6, fn: (pt, u, v, c) => v < 0.05 || v > 0.95 ? acc : c }) }); for (let k = 0; k < 4; k++) m.box(0, -0.06 + k * 0.035, 0.005, 0.062, 0.018, 0.085, acc); m.setM(null);
    },
    torso(m, C) {
      const { TRS, torsoB, out, acc, q, root, fem } = C, { NU } = quality(q);
      // crossed haori with a crimson edge
      const jE = HD.evalr(TRS, { bumps: torsoB.map(b => ({ ...b, amt: b.amt * 0.5 })), off: 0.024 });
      HD.surf(m, jE, { nu: NU + 10, nv: 22, y0: 0.9, y1: 1.45, paint: hdPaint(out, { noise: 0.07, fn: (pt, u, v, c) => Math.abs(HD.angd(pt.th, 1.57)) < 0.05 || Math.abs(HD.angd(pt.th, -1.57)) < 0.05 ? HD.sh(c, 0.7) : c }) });
      for (const [s, off] of [[-1, 0.03], [1, 0.042]]) { const lE = HD.evalr(TRS, { bumps: torsoB.map(b => ({ ...b, amt: b.amt * 0.5 })), off }); const p = []; for (let i = 0; i <= 16; i++) { const t = i / 16; p.push(lE(s * (0.95 - t * 1.25), 1.46 - t * 0.5).p); } HD.tube(m, p, 0.027, t => HD.sh(acc, 0.85 + 0.15 * Math.sin(t * 60)), 6, 0.45); HD.tube(m, p.map(q => [q[0], q[1] - 0.034, q[2] - 0.002]), 0.01, [0.72, 0.68, 0.72], 5, 0.5); }
      m.mat(0); const bk = jE(3.14, 1.26).p; { const q = []; for (let i = 0; i <= 12; i++) { const a = 0.5 + i / 12 * 5.2; q.push([bk[0] + Math.sin(a) * 0.06, bk[1] + Math.cos(a) * 0.06, bk[2] - 0.006]); } HD.tube(m, q, t => 0.006 + Math.sin(t * 3.14) * 0.016, acc, 5, 0.5); }
      // scarf wound round the neck with two long tails
      const nE = HD.evalr([[1.44, 0.17, 0.15, 0.15], [1.5, 0.155, 0.14, 0.145], [1.56, 0.13, 0.125, 0.13]], { ripple: { n: 5, amp: 0.05, y0: 1.44, y1: 1.56, pow: 0.3, wob: 1.5 } });
      for (let k = 0; k < 3; k++) { const p = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.283; p.push(nE(a, 1.465 + k * 0.035 + Math.sin(a * 2 + k) * 0.012).p); } HD.tube(m, p, 0.034, t => HD.sh(acc, 0.82 + k * 0.1 + Math.sin(t * 30) * 0.05), 7, 1, false); }
      for (const k of [0, 1]) flap(root, root.parts.chest, [-0.05 + k * 0.1, 1.49, -0.16], strip(Array.from({ length: q >= 1 ? 11 : 7 }, (_, i, n = q >= 1 ? 10 : 6) => [-0.05 + k * 0.1 + Math.sin(i * 0.8 + k) * 0.02, 1.49 - i / n * (0.72 + k * 0.14), -0.17 - i / n * 0.08]), 0.05, HD.sh(acc, 1 - k * 0.15), 0.06), 'scarf', k ? 1 : -1);
    },
    upper(m, C, s) { // lacquered sode plates on the sword arm
      const { acc } = C; if (s < 0) return; for (let k = 0; k < 5; k++) { const E = HD.evalr([[0.1, 0.1, 0.11, 0.11], [-0.35, 0.155, 0.15, 0.15]], { off: 0.01 + k * 0.004 }); m.mat(10); HD.surf(m, E, { nu: 14, nv: 2, th0: 0.15, th1: 3.0, y0: 0.07 - k * 0.062, y1: -0.005 - k * 0.062, paint: hdPaint([0.13, 0.1, 0.16], { noise: 0.05, hi: 1.8, fn: (pt, u, v, c) => v > 0.6 ? HD.sh(c, 1.5) : c }) }); m.mat(0); for (let j = 0; j < 5; j++) { const p = E(0.45 + j * 0.56, 0.0 - k * 0.062).p; m.box(p[0] * 1.01, p[1] - 0.005, p[2] * 1.01, 0.014, 0.03, 0.014, acc); } }
    },
    fore(m, C, s) { const { FR, q, acc } = C, { NU } = quality(q), E = HD.evalr(FR, { off: 0.014 }); HD.surf(m, E, { nu: NU, nv: 12, y0: -0.05, y1: -0.3, paint: hdPaint([0.12, 0.09, 0.15], { noise: 0.1, fn: (pt, u, v, c) => ((pt.y * 34 + pt.th * 0.5) % 1 + 1) % 1 < 0.16 ? HD.sh(acc, 0.7) : c }) });
      m.mat(10); HD.surf(m, HD.evalr(FR, { off: 0.026 }), { nu: 10, nv: 8, th0: s * 1.57 - 0.75, th1: s * 1.57 + 0.75, y0: -0.07, y1: -0.27, paint: hdPaint([0.2, 0.17, 0.25], { hi: 1.6 }) }); m.mat(0); m.glow(0.8); for (let k = 0; k < 3; k++) { const p = HD.evalr(FR, { off: 0.03 })(s * 1.57, -0.11 - k * 0.055).p; m.box(p[0], p[1], p[2], 0.01, 0.03, 0.02, [1, 0.2, 0.35]); } m.glow(0); },
    handC: [0.13, 0.1, 0.16],
    head(m, C) { // lower-face oni mask
      const E = HD.evalr(C.HRg, { bumps: C.faceB, off: 0.022 }), bone = [0.78, 0.72, 0.66], red = [0.5, 0.08, 0.12];
      HD.surf(m, E, { nu: 30, nv: 14, th0: -1.25, th1: 1.25, y0: -0.07, y1: 0.165, yf: (u, v) => -0.075 + v * (0.215 + 0.03 * Math.cos((u - 0.5) * 7)), paint: hdPaint(red, { noise: 0.06, hi: 1.8, fn: (pt, u, v, c) => { const a = Math.abs(HD.angd(pt.th, 0)); return pt.y > 0.045 && pt.y < 0.085 && a < 0.62 ? [0.05, 0.02, 0.03] : a > 0.62 && Math.abs(pt.y - 0.065 - (a - 0.62) * 0.1) < 0.008 ? [0.05, 0.02, 0.03] : v > 0.93 || u < 0.03 || u > 0.97 ? HD.sh(c, 0.6) : c; } }) });
      m.mat(9); for (let k = 0; k < 8; k++) { const a = -0.5 + k * 0.143, big = k === 1 || k === 6; for (const d of [-1, 1]) { const p = E(a, d > 0 ? 0.047 : 0.084).p; HD.tube(m, [[p[0], p[1], p[2] + 0.002], [p[0], p[1] + d * (big ? 0.04 : 0.018), p[2] + 0.014]], [0.011, 0.002], bone, 5); } }
      if (!C.helmet) for (const s of [-1, 1]) { const p = HD.evalr(C.HRg, { off: 0.01 })(s * 0.55, 0.42).p; HD.tube(m, [p, [p[0] + s * 0.03, p[1] + 0.07, p[2] + 0.05], [p[0] + s * 0.035, p[1] + 0.15, p[2] + 0.06], [p[0] + s * 0.015, p[1] + 0.22, p[2] + 0.03]], [0.03, 0.026, 0.017, 0.003], t => HD.mix(red, [0.1, 0.05, 0.07], t), 9); }
      m.mat(0); const tie = HD.evalr(C.HRg, { off: 0.018 }); HD.surf(m, tie, { nu: 20, nv: 1, th0: 1.2, th1: 5.08, y0: 0.1, y1: 0.125, col: [0.25, 0.04, 0.07] }); },
  };
  // ======================== ASSASSIN ========================
  CLASS_KIT.assassin = {
    hips(m, C) {
      const { HR, out, acc, root, q } = C, { NU } = quality(q), lea = [0.16, 0.15, 0.17], bE = HD.evalr(HR, { off: 0.032 });
      for (const [f, y] of [[0.5, 0.88], [-0.5, 0.9]]) { const p = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * 6.2832; p.push(bE(a, y + Math.sin(a) * 0.05 * f).p); } HD.tube(m, p, 0.018, lea, 5, 0.4, false); }
      // layered tassets, longer at the back
      for (const s of [-1, 1]) flap(root, root.parts.body, [0, 0.95, 0], panel(0.94, 0.5, 0.268, 0.35, s > 0 ? 0.55 : 3.22, s > 0 ? 3.06 : 5.73, { nu: NU, nv: 12, folds: 6, amp: 0.04, lining: HD.sh(out, 0.4), jag: (u, v) => { const b = s > 0 ? u : 1 - u; return v > 0.3 ? -b * b * 0.2 * (v - 0.3) / 0.7 : 0; }, paint: hdPaint(HD.sh(out, 0.85), { noise: 0.09, fn: (pt, u, v, c) => v > 0.93 ? acc : v > 0.88 ? HD.sh(c, 0.6) : c }) }), 'panel', s, 0.8);
      const z = bE(0, 0.9).p[2]; flap(root, root.parts.body, [0, 0.9, z + 0.01], strip(Array.from({ length: 9 }, (_, i) => [0, 0.9 - i * 0.065, z + 0.012 + i * 0.006]), 0.055, HD.sh(acc, 0.62), 0.05), 'ribbon', 0, 0.6);
      m.mat(10).sphere(0, 0.91, z + 0.02, 0.034, 0.034, 0.014, 12, STEEL).mat(0);
      // knives on both thighs' belts
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const p = bE(s * (1.05 + k * 0.26), 0.83).p; m.setM(M4.trs(p[0] * 1.06, p[1] - 0.1, p[2] * 1.06, 0, 0, s * 0.12, 1, 1, 1)); m.rbox(0, 0, 0, 0.034, 0.1, 0.022, lea, 0.4, 2); m.mat(10).cyl(0, 0.1, 0, 0.011, 0.011, 0.055, 6, STEEL); m.sphere(0, 0.165, 0, 0.014, 0.014, 0.014, 6, acc); m.mat(0); m.setM(null); }
    },
    torso(m, C) {
      const { TRS, torsoB, out, acc, q } = C, { NU } = quality(q), lea = [0.2, 0.19, 0.22], jE = HD.evalr(TRS, { bumps: torsoB.map(b => ({ ...b, amt: b.amt * 0.7 })), off: 0.02 });
      HD.surf(m, jE, { nu: NU + 10, nv: 22, y0: 0.9, y1: 1.43, paint: hdPaint(lea, { noise: 0.12, fn: (pt, u, v, c) => { const a = Math.abs(HD.angd(pt.th, 0)); return Math.abs(a - 0.62) < 0.025 || Math.abs(a - 1.9) < 0.025 ? HD.sh(c, 0.6) : a < 0.62 && ((pt.y * 13) % 1 + 1) % 1 < 0.09 ? HD.sh(c, 0.6) : a < 0.05 ? HD.sh(c, 1.35) : c; } }) });
      const sE = HD.evalr(TRS, { bumps: torsoB, off: 0.036 }); for (const d of [-1, 1]) { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push(sE(d * (-0.9 + t * 1.75), 1.42 - t * 0.44).p); } HD.tube(m, p, 0.02, [0.11, 0.1, 0.12], 5, 0.35); }
      m.mat(10); for (let k = 0; k < 4; k++) { const p = sE(-0.9 + (0.25 + k * 0.16) * 1.75, 1.42 - (0.25 + k * 0.16) * 0.44).p; m.setM(M4.trs(p[0], p[1] - 0.03, p[2] + 0.018, 0, 0, 0.75, 1, 1, 1)); m.quad([-0.011, 0, 0], [0.011, 0, 0], [0.004, 0.1, 0], [-0.004, 0.1, 0], STEEL); m.cyl(0, -0.045, 0, 0.007, 0.007, 0.045, 5, [0.1, 0.1, 0.12]); m.setM(null); } m.sphere(0, 1.2, sE(0, 1.2).p[2] + 0.01, 0.03, 0.03, 0.01, 10, acc); m.mat(0);
      // short cowl over the shoulders, longer on the left
      const cE = HD.evalr([[1.55, 0.13, 0.11, 0.12], [1.49, 0.29, 0.16, 0.18], [1.4, 0.42, 0.2, 0.23], [1.2, 0.46, 0.24, 0.27]], { ripple: { n: 9, amp: 0.06, y0: 1.2, y1: 1.46, top: true, wob: 1 } });
      HD.surf(m, cE, { nu: NU * 2, nv: 10, y0: 1.55, y1: 1.31, dy: (u, v) => { const th = u * 6.283, l = Math.max(0, -Math.sin(th)); return v > 0.35 ? -(l * 0.12 + Math.abs(Math.sin(u * 26)) * 0.03) * (v - 0.35) / 0.65 : 0; }, paint: hdPaint(out, { noise: 0.08, fn: (pt, u, v, c) => v > 0.92 ? acc : c }) });
    },
    upper() { },
    fore(m, C, s) { const { FR, q, acc } = C, { NU } = quality(q), E = HD.evalr(FR, { off: 0.014 }); HD.surf(m, E, { nu: NU, nv: 12, y0: -0.04, y1: -0.3, paint: hdPaint([0.17, 0.16, 0.19], { noise: 0.14 }) }); for (let k = 0; k < 4; k++) ringOf(m, HD.evalr(FR, { off: 0.02 }), -0.08 - k * 0.055, 0.006, [0.08, 0.08, 0.09], 14, 4);
      m.mat(10); const a = HD.evalr(FR, { off: 0.03 }), p0 = a(s * 1.57, -0.06).p, p1 = a(s * 1.57, -0.3).p; m.quad([p0[0], p0[1], p0[2] - 0.014], [p0[0], p0[1], p0[2] + 0.014], [p1[0] + s * 0.012, p1[1] - 0.09, p1[2] + 0.003], [p1[0] + s * 0.012, p1[1] - 0.09, p1[2] - 0.003], STEEL); m.quad([p0[0], p0[1], p0[2] + 0.014], [p0[0], p0[1], p0[2] - 0.014], [p1[0] + s * 0.012, p1[1] - 0.09, p1[2] - 0.003], [p1[0] + s * 0.012, p1[1] - 0.09, p1[2] + 0.003], HD.sh(STEEL, 0.8)); m.sphere(p0[0], p0[1], p0[2], 0.018, 0.018, 0.018, 8, acc); m.mat(0); },
    handC: [0.17, 0.16, 0.19],
    head(m, C) { const E = HD.evalr(C.HRg, { bumps: C.faceB, off: 0.016 });
      if (!C.helmet) { // deep pointed hood
        const H = HD.evalr(C.HRg.map(r => [r[0], r[1] * 1.3 + 0.01, r[2] * 1.2, r[3] * 1.36, 0, r[5] - 0.015]), { ripple: { n: 7, amp: 0.03, y0: -0.12, y1: 0.35, top: true, wob: 1 } });
        for (const [o, col] of [[1, C.out], [0.97, HD.sh(C.out, 0.35)]]) HD.surf(m, (th, y) => { const r = H(th, y), f = Math.max(0, Math.cos(th)); r.p = [r.p[0] * o, r.p[1] * o + f * f * 0.05 * (y > 0.3 ? 1 : 0), r.p[2] * o + f * 0.07 * clamp((y - 0.1) / 0.4, 0, 1)]; return r; }, { nu: C.NU + 6, nv: 26, th0: 0.62, th1: 5.663, y0: -0.13, y1: 0.52, paint: hdPaint(col, { noise: 0.07, fn: (pt, u, v, c) => (u < 0.03 || u > 0.97) ? HD.mix(c, C.acc, 0.6) : c }) });
        HD.surf(m, (th, y) => { const r = H(th, 0.5 + y * 0.16), k = y; r.p = [r.p[0] * (1 - k), 0.5 + 0.17 * Math.sin(k * 1.57), r.p[2] * (1 - k) + 0.09 * Math.max(0, Math.cos(th)) * (1 - k) - 0.02 * k]; return r; }, { nu: 30, nv: 6, y0: 0, y1: 0.98, paint: hdPaint(C.out, { noise: 0.07 }) });
        HD.tube(m, HD.path([0, 0.5, -0.27], [0, -0.45, -1], 0.26, 6, 0.8), t => 0.09 * (1 - t), C.out, 9);
      } // cloth mask to the bridge of the nose
      HD.surf(m, E, { nu: 30, nv: 14, th0: -1.7, th1: 1.7, y0: -0.09, y1: 0.17, yf: (u, v) => -0.088 + v * (0.235 + 0.035 * Math.cos((u - 0.5) * 6)), paint: hdPaint(HD.sh(C.out, 0.7), { noise: 0.06, fn: (pt, u, v, c) => v > 0.93 ? HD.mix(c, C.acc, 0.5) : Math.sin(pt.y * 90 + Math.cos(pt.th) * 4) > 0.75 ? HD.sh(c, 0.82) : c }) }); },
  };
  // ======================== CHRONOMANCER (uses the robe) ========================
  CLASS_KIT.chronomancer = {
    robeExtras(m, C) { // hourglass at the belt, chain and key
      const { HR, acc, root } = C, p = HD.evalr(HR, { off: 0.05 })(1.0, 0.86).p, g = new MB(); glass(g, p[0], p[1] - 0.2, p[2] + 0.02, 0.045, 0.15, acc); HD.tube(g, [[p[0], p[1], p[2]], [p[0], p[1] - 0.05, p[2] + 0.02]], 0.007, acc, 5); flap(root, root.parts.body, [p[0], p[1], p[2]], g, 'charm', 1);
      m.glow(0.7); for (let k = 0; k < 6; k++) { const yy = 0.1 + k * 0.14, z = 0.385 - k * 0.029; m.box(0, yy, z, k % 2 ? 0.05 : 0.1, 0.012, 0.012, acc); m.box(0, yy + 0.03, z, 0.014, 0.05, 0.012, acc); } m.glow(0);
    },
    torso(m, C) {
      const { TRS, torsoB, out, acc, root, q, fem } = C, n = q >= 2 ? 48 : 30;
      // gilded collar with a clock face
      const gE = HD.evalr([[1.52, 0.15, 0.13, 0.13], [1.46, 0.31, 0.17, 0.18], [1.4, 0.4, 0.2, 0.2]], { off: 0.022 }); m.mat(10); HD.surf(m, gE, { nu: n, nv: 4, y0: 1.51, y1: 1.425, paint: hdPaint(acc, { noise: 0.05, hi: 1.5, fn: (pt, u, v, c) => ((u * 24) % 1) < 0.16 ? HD.sh(c, 0.55) : v > 0.85 ? HD.sh(c, 1.25) : c }) });
      const z = HD.evalr(TRS, { bumps: torsoB, off: 0.05 })(0, 1.27).p[2] + 0.005; dial(m, 0, 1.27, z, 0.085, acc, n); m.mat(0);
      // the clock halo behind the shoulders: two rings that turn
      const h1 = new MB(); ring3(h1, 0, 0, 0, 0.5, 0.016, acc, n); h1.glow(0.75); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832, r = 0.5, L = k % 3 ? 0.05 : 0.1; h1.setM(M4.trs(Math.sin(a) * r, Math.cos(a) * r, 0, 0, 0, -a, 1, 1, 1)); h1.box(0, -L / 2, 0, k % 3 ? 0.014 : 0.024, L, 0.014, [1, 0.88, 0.5]); h1.setM(null); } h1.glow(0);
      const a = flap(root, root.parts.chest, [0, 0, 0], h1, 'halo', 1); a.pos = [0, 1.52 - CY, -0.32];
      const h2 = new MB(); ring3(h2, 0, 0, 0, 0.36, 0.011, HD.sh(acc, 0.85), n); for (let k = 0; k < 24; k++) { const b = k / 24 * 6.2832; h2.setM(M4.trs(Math.sin(b) * 0.375, Math.cos(b) * 0.375, 0, 0, 0, -b, 1, 1, 1)); h2.mat(10).box(0, -0.012, 0, 0.018, 0.03, 0.014, acc); h2.setM(null); } h2.mat(0);
      h2.glow(0.85); for (const [b, L] of [[0.9, 0.31], [4.0, 0.2]]) { h2.setM(M4.trs(0, 0, 0.006, 0, 0, -b, 1, 1, 1)); h2.quad([-0.014, -0.03, 0], [0.014, -0.03, 0], [0.004, L, 0], [-0.004, L, 0], [0.75, 0.9, 1]); h2.quad([0.014, -0.03, -0.004], [-0.014, -0.03, -0.004], [-0.004, L, -0.004], [0.004, L, -0.004], [0.75, 0.9, 1]); h2.setM(null); } h2.glow(0);
      const b = flap(root, root.parts.chest, [0, 0, 0], h2, 'halo', -1); b.pos = [0, 1.52 - CY, -0.3];
    },
    upper(m, C, s) { const { acc } = C; m.mat(10); HD.part(m, [[0.09, 0.05, 0.06, 0.06], [0.04, 0.12, 0.12, 0.12], [-0.04, 0.135, 0.13, 0.13]], { nu: 22, nv: 7, capA: true, off: 0.006, paint: hdPaint(acc, { noise: 0.05, hi: 1.5, fn: (pt, u, v, c) => ((u * 10) % 1) < 0.1 ? HD.sh(c, 0.6) : c }) }); m.mat(0); m.glow(0.7).sphere(s * 0.135, 0.0, 0, 0.018, 0.03, 0.03, 8, [0.6, 0.85, 1]).glow(0); },
    fore(m, C, s) { const E = HD.evalr(C.FR, { off: 0.02 }); m.mat(10); ringOf(m, E, -0.3, 0.014, C.acc); ringOf(m, E, -0.27, 0.009, C.acc); m.mat(0); },
    head(m, C) { if (C.helmet) return; const E = HD.evalr(C.HRg, { off: 0.05 }), p = []; for (let i = 0; i <= 16; i++) p.push(E(-1.2 + i / 16 * 2.4, 0.37 - Math.cos((i / 16 - 0.5) * 3) * 0.02).p); m.mat(10); HD.tube(m, p, 0.012, C.acc, 6); m.mat(0); const c = E(0, 0.35).p; m.glow(0.9).sphere(c[0], c[1], c[2] + 0.01, 0.02, 0.03, 0.012, 10, [0.6, 0.88, 1]).glow(0); },
  };
  const ring3 = (m, x, y, z, r, t, col, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); } m.mat(10); HD.tube(m, p, t, col, 7, 1, false); m.mat(0); };
  const dial = (m, x, y, z, r, acc, n) => { m.setM(M4.trs(x, y, z, Math.PI / 2, 0, 0, 1, 1, 1)); m.cyl(0, 0, 0, r, r * 0.96, 0.018, 28, acc); m.setM(null); m.mat(0); m.setM(M4.trs(x, y, z + 0.018, Math.PI / 2, 0, 0, 1, 1, 1)); m.cyl(0, 0, 0, r * 0.82, r * 0.82, 0.004, 28, [0.94, 0.92, 0.84]); m.setM(null);
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; m.box(x + Math.sin(a) * r * 0.68, y + Math.cos(a) * r * 0.68 - 0.004, z + 0.023, 0.007, 0.01, 0.004, [0.12, 0.1, 0.16]); } for (const [a, L] of [[0.5, 0.6], [-1.1, 0.42]]) { m.setM(M4.trs(x, y, z + 0.026, 0, 0, -a, 1, 1, 1)); m.box(0, 0, 0, 0.008, r * L, 0.004, [0.1, 0.08, 0.14]); m.setM(null); } };
  function glass(m, x, y, z, r, hh, acc, big = false) { // an hourglass full of lit sand
    const s = big ? 24 : 14; m.mat(10); m.cyl(x, y, z, r * 1.2, r * 1.2, hh * 0.08, s, acc); m.cyl(x, y + hh * 0.92, z, r * 1.2, r * 1.2, hh * 0.08, s, acc); for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; m.cyl(x + Math.sin(a) * r * 1.05, y, z + Math.cos(a) * r * 1.05, r * 0.09, r * 0.09, hh, 6, acc); }
    m.mat(0); const R = [[0.08, 0.9], [0.25, 0.85], [0.42, 0.35], [0.5, 0.12], [0.58, 0.35], [0.75, 0.85], [0.92, 0.9]].map(([t, k]) => [y + hh * t, r * k, r * k, r * k, x, z]);
    m.glow(0.28); HD.part(m, R, { nu: s, nv: big ? 20 : 10, paint: (pt, u, v) => v < 0.28 ? [1, 0.8, 0.35] : v > 0.55 && v < 0.78 ? [1, 0.82, 0.4] : [0.72, 0.86, 0.95] }); m.glow(0);
  }
  CLASS_KIT._glass = glass; CLASS_KIT._dial = dial;

  // ---- movement of loose pieces ----
  const _ah = animHumanoid;
  animHumanoid = function (m, walk, phase, attackT) {
    const r = _ah.apply(this, arguments), p = m.parts; if (!p) return r;
    if (m.dual && attackT > 0) { // the off hand follows through a beat later
      const a = clamp((1 - attackT - 0.25) / 0.75, 0, 1), up = easeO(aSeg(a, 0, 0.25)), cut = sm01(aSeg(a, 0.25, 0.6)), k = 1 - aSeg(a, 0.7, 1);
      p.armL.rot = [lerp(-2.4 * up, 0.2, cut) * k, lerp(0, 0.45, cut), lerp(-0.7 * up, 0.6, cut) * k - 0.1]; p.foreL.rot = [lerp(-1.1 * up, -0.1, cut) * k, 0, 0]; p.chest.rot[1] += 0.45 * cut * k;
    }
    if (!p.flaps) return r;
    const t = R.time, sd = m.seed || 0, run = clamp((walk - 0.5) * 2, 0, 1), wind = Math.sin(t * 1.7 + sd) * 0.5 + Math.sin(t * 2.9 + sd * 2) * 0.3;
    for (const f of p.flaps) {
      const n = f.n, s = f.s, k = f.k;
      if (f.kind === 'panel') { const L = s > 0 ? p.legR : p.legL, a = L ? L.rot[0] : 0; n.rot = [a * 0.42 * k + walk * 0.07 + run * 0.1 + wind * 0.012, 0, s * (0.02 + walk * 0.035 + Math.abs(a) * 0.05) + wind * 0.008]; }
      else if (f.kind === 'scarf') n.rot = [0.1 + walk * 0.55 + run * 0.5 + wind * 0.06 + Math.sin(t * 7 + s) * 0.05 * walk, 0, s * 0.07 + Math.sin(t * 2.3 + s * 1.5 + sd) * (0.05 + 0.06 * walk)];
      else if (f.kind === 'ribbon') { const a = Math.min(p.legL ? p.legL.rot[0] : 0, p.legR ? p.legR.rot[0] : 0); n.rot = [a * 0.75 * k - 0.02 + wind * 0.02, 0, Math.sin(phase + s) * 0.06 * walk + wind * 0.03]; }
      else if (f.kind === 'charm') n.rot = [-walk * 0.15 + Math.sin(phase * 2) * 0.16 * walk + wind * 0.03, 0, Math.sin(phase) * 0.14 * walk + wind * 0.03];
      else if (f.kind === 'halo') { const a = t * (s > 0 ? 0.25 : -0.5); n.rot = [-0.12, 0, s > 0 ? a : Math.floor(a * 4) / 4 + sm01(Math.max(0, (a * 4 % 1 + 1) % 1 * 4 - 3)) / 4]; n.pos[1] = 1.52 - 0.95 + Math.sin(t * 1.3 + sd) * 0.015; }
    }
    return r;
  };

  // ---------------- weapons ----------------
  const blade = (mb, x0, y0, w, L, curve, mc, tip = 0.35, t = 0.008) => { const n = 9; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, ca = a * a * curve, cb = b * b * curve, wa = w * (1 - Math.max(0, a - 1 + tip) / tip * 0.95), wb = w * (1 - Math.max(0, b - 1 + tip) / tip * 0.95); for (const z of [1, -1]) { const A = [x0 + ca - wa, y0 + a * L, 0], B = [x0 + ca, y0 + a * L, z * t], C = [x0 + ca + wa, y0 + a * L, 0], D = [x0 + cb - wb, y0 + b * L, 0], E = [x0 + cb, y0 + b * L, z * t], F = [x0 + cb + wb, y0 + b * L, 0]; mb.quad(A, B, E, D, HD.sh(mc, z > 0 ? 0.95 : 0.8)); mb.quad(B, C, F, E, HD.sh(mc, z > 0 ? 1.12 : 0.9)); } } };
  const grip = (mb, y, L, col, wrap) => { mb.cyl(0, y, 0, 0.028, 0.026, L, 9, col); for (let k = 0; k < L / 0.045; k++) mb.box(0, y + k * 0.045, 0, 0.06, 0.014, 0.06, wrap); };
  const W3 = {
    flask(mb, mc, wood, gold, gem) { const g = HD.sh(gem || [0.3, 0.85, 0.3], 0.7); mb.mat(0); mb.glow(0.2); HD.part(mb, [[-0.04, 0.05, 0.05, 0.05], [0.0, 0.1, 0.1, 0.1], [0.08, 0.115, 0.115, 0.115], [0.16, 0.08, 0.08, 0.08], [0.21, 0.035, 0.035, 0.035], [0.29, 0.032, 0.032, 0.032]], { nu: 18, nv: 14, capA: true, capB: true, paint: (pt, u, v) => v < 0.45 ? g : v < 0.5 ? HD.sh(g, 1.35) : [0.5, 0.6, 0.62] }); mb.glow(0);
      mb.mat(10).cyl(0, 0.19, 0, 0.042, 0.042, 0.025, 12, mc); mb.mat(0).cyl(0, 0.28, 0, 0.03, 0.026, 0.05, 9, [0.55, 0.4, 0.25]); HD.tube(mb, [[0, 0.33, 0], [0.02, 0.38, 0.01], [0.01, 0.42, 0]], 0.007, [0.85, 0.8, 0.65], 5); mb.glow(1.4).sphere(0.01, 0.43, 0, 0.014, 0.018, 0.014, 6, [1, 0.7, 0.25]).glow(0); },
    handcannon(mb, mc, wood, gold, gem) { mb.rbox(0, -0.22, -0.02, 0.07, 0.3, 0.11, wood, 0.6, 4); mb.mat(10); HD.part(mb, [[0.02, 0.075, 0.075, 0.075], [0.2, 0.07, 0.07, 0.07], [0.5, 0.058, 0.058, 0.058], [0.62, 0.08, 0.08, 0.08], [0.68, 0.085, 0.085, 0.085]], { nu: 18, nv: 12, capA: true, paint: hdPaint(mc, { hi: 1.5 }) }); for (const y of [0.1, 0.34, 0.5]) mb.cyl(0, y, 0, 0.082, 0.082, 0.03, 16, gold); mb.mat(0); mb.cyl(0, 0.675, 0, 0.055, 0.055, 0.008, 14, [0.02, 0.02, 0.02]); mb.mat(10).box(0, 0.06, 0.085, 0.03, 0.06, 0.05, gold).mat(0); if (gem) mb.glow(0.9).sphere(0, 0.25, 0.07, 0.024, 0.04, 0.02, 8, gem).glow(0); },
    injector(mb, mc, wood, gold, gem) { const g = gem || [0.5, 1, 0.4]; mb.cyl(0, -0.45, 0, 0.026, 0.03, 0.85, 9, wood); mb.mat(10); mb.cyl(0, 0.38, 0, 0.07, 0.07, 0.04, 14, gold); mb.cyl(0, 0.72, 0, 0.07, 0.05, 0.06, 14, gold); for (let k = 0; k < 3; k++) { const a = k * 2.094; mb.cyl(Math.sin(a) * 0.062, 0.4, Math.cos(a) * 0.062, 0.008, 0.008, 0.34, 5, gold); } mb.cyl(0, 0.78, 0, 0.018, 0.002, 0.5, 8, mc); mb.cyl(0, -0.5, 0, 0.055, 0.055, 0.03, 12, gold); mb.mat(0); mb.glow(0.6).cyl(0, 0.42, 0, 0.048, 0.048, 0.3, 14, g).glow(0); },
    wrench(mb, mc, wood, gold, gem) { mb.cyl(0, -0.28, 0, 0.034, 0.034, 0.34, 9, hexRGB(0x5a2a1e)); mb.mat(10); mb.rbox(0, 0.04, 0, 0.07, 0.62, 0.045, mc, 0.4, 3); mb.rbox(-0.06, 0.64, 0, 0.13, 0.13, 0.075, mc, 0.45, 3); mb.quad([-0.14, 0.72, 0.03], [-0.03, 0.72, 0.03], [-0.03, 0.94, 0.03], [-0.16, 0.9, 0.03], mc); mb.rbox(-0.095, 0.72, 0, 0.1, 0.2, 0.07, mc, 0.35, 3); mb.rbox(0.08, 0.6, 0, 0.1, 0.2, 0.07, HD.sh(mc, 0.85), 0.35, 3); mb.cyl(0.02, 0.58, -0.055, 0.045, 0.045, 0.001, 12, gold); for (let k = 0; k < 6; k++) mb.cyl(0.02, 0.5 + k * 0.022, 0, 0.05, 0.05, 0.011, 12, gold); mb.mat(0); if (gem) mb.glow(0.8).sphere(0, 0.3, 0.028, 0.025, 0.05, 0.012, 8, gem).glow(0); },
    nodachi(mb, mc, wood, gold, gem) { grip(mb, -0.45, 0.58, hexRGB(0x140c1c), hexRGB(0x8a1a34)); mb.mat(10).cyl(0, 0.13, 0, 0.1, 0.1, 0.022, 14, hexRGB(0x2a2030)); blade(mb, 0, 0.15, 0.045, 1.5, 0.2, HD.mix(mc, [0.16, 0.1, 0.22], 0.55), 0.25, 0.01); mb.mat(0); mb.glow(1.0); for (let k = 0; k < 7; k++) { const a = (k + 0.5) / 8; mb.box(a * a * 0.2, 0.15 + a * 1.5, 0.011, 0.01, 0.1, 0.003, gem || [1, 0.15, 0.3]); } mb.glow(0); HD.tube(mb, [[0, -0.44, 0], [0.05, -0.52, 0.01], [0.03, -0.64, 0.02]], [0.012, 0.014, 0.002], hexRGB(0xa02a4a), 5); },
    kusarigama(mb, mc, wood, gold, gem) { mb.cyl(0, -0.22, 0, 0.026, 0.028, 0.66, 9, hexRGB(0x1c1420)); for (let k = 0; k < 4; k++) mb.cyl(0, -0.15 + k * 0.08, 0, 0.033, 0.033, 0.02, 9, hexRGB(0x8a1a34)); mb.mat(10); const P2 = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * 1.9; P2.push([Math.sin(a) * 0.36, 0.44 + Math.cos(a) * 0.24 - 0.24 + 0.2, 0]); } for (let i = 0; i < 8; i++) { const a = P2[i], b = P2[i + 1], w0 = 0.06 * (1 - i / 8), w1 = 0.06 * (1 - (i + 1) / 8); for (const z of [0.008, -0.008]) mb.quad([a[0], a[1], z], [b[0], b[1], z], [b[0] * 0.94, b[1] - w1, 0], [a[0] * 0.94, a[1] - w0, 0], HD.sh(mc, z > 0 ? 1 : 0.85)); }
      for (let i = 0; i < 9; i++) mb.sphere(Math.sin(i * 0.9) * 0.05 - i * 0.012, -0.25 - i * 0.045, Math.cos(i * 1.1) * 0.03, 0.016, 0.024, 0.01, 6, IRON); mb.sphere(-0.1, -0.7, 0, 0.055, 0.055, 0.055, 10, mc); mb.mat(0); if (gem) mb.glow(0.9).sphere(0, 0.42, 0, 0.03, 0.03, 0.03, 8, gem).glow(0); },
    twindaggers(mb, mc, wood, gold, gem) { grip(mb, -0.14, 0.2, hexRGB(0x15181c), hexRGB(0x2f6a52)); mb.mat(10); mb.rbox(0, 0.06, 0, 0.16, 0.03, 0.05, hexRGB(0x3a3f48), 0.5, 3); for (const s of [-1, 1]) HD.tube(mb, [[s * 0.07, 0.075, 0], [s * 0.11, 0.1, 0], [s * 0.1, 0.15, 0]], [0.014, 0.011, 0.002], hexRGB(0x3a3f48), 6); blade(mb, 0, 0.085, 0.036, 0.5, 0.07, mc, 0.45); mb.sphere(0, -0.155, 0, 0.032, 0.032, 0.032, 8, gold); mb.mat(0); mb.glow(0.7).box(0.008, 0.16, 0.009, 0.008, 0.2, 0.003, gem || [0.3, 1, 0.65]).glow(0); },
    shuriken(mb, mc, wood, gold, gem) { mb.mat(10); for (const z of [0.012, -0.012]) for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.3, A = [Math.cos(a) * 0.2, 0.1 + Math.sin(a) * 0.2, 0], b = a + 0.62, c = a - 0.5; mb.tri([0, 0.1, z], A, [Math.cos(b) * 0.07, 0.1 + Math.sin(b) * 0.07, z * 0.5], HD.sh(mc, 1.05)); mb.tri([0, 0.1, z], [Math.cos(c) * 0.07, 0.1 + Math.sin(c) * 0.07, z * 0.5], A, HD.sh(mc, 0.8)); } mb.mat(0); mb.cyl(0, 0.1, -0.014, 0.001, 0.001, 0.001, 3, mc); mb.glow(gem ? 0.9 : 0).sphere(0, 0.1, 0, 0.026, 0.026, 0.02, 8, gem || [0.1, 0.1, 0.12]).glow(0); },
    hiddenblade(mb, mc, wood, gold, gem) { mb.mat(10); mb.rbox(0, -0.12, -0.02, 0.08, 0.16, 0.05, hexRGB(0x2a2c32), 0.5, 3); mb.box(0, 0.02, -0.02, 0.05, 0.05, 0.03, gold); blade(mb, 0, 0.05, 0.026, 0.46, 0, mc, 0.3, 0.012); mb.mat(0); if (gem) mb.glow(0.9).sphere(0, -0.03, 0.01, 0.018, 0.03, 0.012, 8, gem).glow(0); },
    hourglass(mb, mc, wood, gold, gem) { glass(mb, 0, -0.02, 0, 0.1, 0.36, HD.mix(mc, gold, 0.5), true); mb.cyl(0, -0.16, 0, 0.024, 0.024, 0.15, 9, hexRGB(0x1e2a48)); if (gem) for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; mb.glow(1).sphere(Math.sin(a) * 0.105, 0.36, Math.cos(a) * 0.105, 0.02, 0.02, 0.02, 7, gem).glow(0); } },
    pendulum(mb, mc, wood, gold, gem) { mb.cyl(0, -0.15, 0, 0.026, 0.026, 0.26, 9, hexRGB(0x1e2a48)); mb.mat(10); mb.cyl(0, 0.11, 0, 0.045, 0.045, 0.03, 12, gold); HD.tube(mb, [[0, 0.13, 0], [0, 0.72, 0]], 0.011, gold, 7); mb.setM(M4.trs(0, 0.84, -0.035, Math.PI / 2, 0, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.14, 0.14, 0.07, 26, HD.mix(mc, gold, 0.35)); mb.setM(null); mb.mat(0); dial(mb, 0, 0.84, 0.034, 0.1, gold, 20); mb.mat(10); HD.tube(mb, [[0, 0.97, 0], [0, 1.1, 0]], [0.03, 0.002], mc, 8); mb.mat(0); if (gem) mb.glow(1).sphere(0, 0.84, 0.064, 0.02, 0.02, 0.01, 8, gem).glow(0); },
    chronoblade(mb, mc, wood, gold, gem) { grip(mb, -0.24, 0.3, hexRGB(0x1e2a48), gold); mb.mat(10); const p = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.283; p.push([Math.cos(a) * 0.1, 0.16 + Math.sin(a) * 0.1, 0]); } HD.tube(mb, p, 0.018, gold, 7, 1, false); for (const a of [0.78, 2.36, 3.93, 5.5]) mb.sphere(Math.cos(a) * 0.12, 0.16 + Math.sin(a) * 0.12, 0, 0.018, 0.018, 0.018, 7, gold); blade(mb, 0, 0.26, 0.032, 0.5, 0, mc, 0.05, 0.012); mb.quad([-0.032, 0.74, 0], [0, 0.72, 0.012], [0, 1.16, 0], [-0.085, 0.86, 0], mc); mb.quad([0.032, 0.74, 0], [0.085, 0.86, 0], [0, 1.16, 0], [0, 0.72, 0.012], HD.sh(mc, 1.1)); mb.quad([0.032, 0.74, 0], [0, 0.72, -0.012], [0, 1.16, 0], [0.085, 0.86, 0], HD.sh(mc, 0.85)); mb.quad([-0.032, 0.74, 0], [-0.085, 0.86, 0], [0, 1.16, 0], [0, 0.72, -0.012], HD.sh(mc, 0.8)); mb.mat(0); mb.glow(0.9).sphere(0, 0.16, 0, 0.05, 0.05, 0.025, 12, gem || [0.6, 0.88, 1]).glow(0); },
  };
  const _wm = weaponMesh;
  weaponMesh = function (type, tier) {
    if (!W3[type]) return _wm(type, tier);
    const _ps = MB.autoSmooth; MB.autoSmooth = true;
    try { const T = TIERS[clamp(tier, 0, MAX_TIER)], mc = hexRGB(T.col), mb = new MB(); const gem = T.glow ? hexRGB(T.glow) : tier >= 5 ? hexRGB(0xff9030) : tier >= 4 ? hexRGB(0x60e0ff) : tier >= 3 ? hexRGB(0xe04050) : null; W3[type](mb, mc, hexRGB(0x6b4a2e), hexRGB(0xd8b04a), gem); mb.setM(null); return mb.build(); }
    finally { MB.autoSmooth = _ps; }
  };
  const DUAL = { twindaggers: 1, hiddenblade: 1 };
  const _sw = setWeapon;
  setWeapon = function (model, type, tier) {
    const p = model.parts; if (p.weapon2) { p.foreL.children = p.foreL.children.filter(c => c !== p.weapon2); freeNode(p.weapon2); p.weapon2 = null; }
    const r = _sw.apply(this, arguments); model.dual = !!DUAL[type];
    if (model.dual) { const w = new Node(weaponMesh(type, tier)); w.pos = p.weapon.pos.slice(); w.rot = p.weapon.rot.slice(); p.foreL.add(w); p.weapon2 = w; }
    return r;
  };
}
