// ============================================================================
//  Models for the Arsenal II weapons. Same convention as 03g: grip at the
//  origin, the business end along +y.
// ============================================================================
{
  const _wm = weaponMesh;
  const W2 = {
    rapier: (mb, mc, wood, gold, gem) => {
      mb.cyl(0, -0.22, 0, 0.026, 0.026, 0.26, 7, hexRGB(0x3a2a1e)); mb.mat(10);
      for (let i = 0; i < 10; i++) { const a0 = i / 10 * 3.14, a1 = (i + 1) / 10 * 3.14; segm(mb, [Math.cos(a0) * 0.1, 0.06 + Math.sin(a0) * 0.06 - 0.03, 0.03], [Math.cos(a1) * 0.1, 0.06 + Math.sin(a1) * 0.06 - 0.03, 0.03], 0.008, 0.008, gold, 4, false); }
      mb.cyl(0, 0.03, 0, 0.07, 0.07, 0.02, 10, gold); mb.cyl(0, 0.05, 0, 0.012, 0.004, 1.05, 4, mc);
      mb.sphere(0, -0.25, 0, 0.035, 0.035, 0.035, 7, gold); if (gem) mb.mat(0).glow(1).sphere(0, 0.06, 0.045, 0.02, 0.02, 0.02, 6, gem).glow(0);
    },
    twinblades: (mb, mc, wood, gold, gem) => {
      for (const s of [-1, 1]) { mb.setM(M4.trs(s * 0.08, 0, 0, 0, 0, s * 0.12, 1, 1, 1)); mb.cyl(0, -0.15, 0, 0.025, 0.025, 0.2, 6, hexRGB(0x2a2228)); mb.mat(10).box(0, 0.05, 0, 0.12, 0.025, 0.04, gold);
        mb.quad([-0.03, 0.07, 0], [0.03, 0.07, 0.008], [0.015, 0.62, 0], [-0.03, 0.55, 0], mc); mb.quad([0.03, 0.07, -0.008], [-0.03, 0.07, 0], [-0.03, 0.55, 0], [0.015, 0.62, 0], mc); mb.mat(0); }
      mb.setM(null); if (gem) mb.glow(1).sphere(0, 0, 0, 0.025, 0.025, 0.025, 6, gem).glow(0);
    },
    chakram: (mb, mc, wood, gold, gem) => {
      mb.mat(10); const R0 = 0.24;
      for (let i = 0; i < 16; i++) { const a0 = i / 16 * 6.283, a1 = (i + 1) / 16 * 6.283; segm(mb, [Math.cos(a0) * R0, 0.2 + Math.sin(a0) * R0, 0], [Math.cos(a1) * R0, 0.2 + Math.sin(a1) * R0, 0], 0.03, 0.03, mc, 5, false); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; mb.tri([Math.cos(a - 0.15) * R0, 0.2 + Math.sin(a - 0.15) * R0, 0], [Math.cos(a) * (R0 + 0.09), 0.2 + Math.sin(a) * (R0 + 0.09), 0], [Math.cos(a + 0.15) * R0, 0.2 + Math.sin(a + 0.15) * R0, 0], mc); }
      mb.mat(0); mb.box(0, -0.05, 0, 0.18, 0.05, 0.03, hexRGB(0x5a3a22)); if (gem) mb.glow(1).sphere(0, 0.2, 0, 0.04, 0.04, 0.02, 6, gem).glow(0);
    },
    blowgun: (mb, mc, wood, gold, gem) => {
      mb.cyl(0, -0.3, 0, 0.03, 0.026, 1.25, 8, hexRGB(0x7a8a4a)); for (let i = 0; i < 4; i++) mb.cyl(0, -0.2 + i * 0.3, 0, 0.034, 0.034, 0.03, 8, hexRGB(0x4a5a2a));
      mb.mat(10).cyl(0, 0.92, 0, 0.034, 0.03, 0.05, 8, mc); mb.mat(0); mb.cyl(0, 0.97, 0, 0.012, 0.012, 0.01, 6, [0, 0, 0]);
      mb.swayW(0.5); for (const s of [-1, 1]) mb.box(s * 0.04, 0.2, 0, 0.012, 0.18, 0.012, [0.8, 0.3, 0.25]); mb.swayW(0);
    },
    lantern: (mb, mc, wood, gold, gem) => {
      mb.cyl(0, -0.4, 0, 0.025, 0.03, 1.05, 7, wood); mb.mat(10); segm(mb, [0, 0.62, 0], [0.22, 0.7, 0], 0.018, 0.018, gold, 5, false); segm(mb, [0.22, 0.7, 0], [0.22, 0.6, 0], 0.012, 0.012, gold, 4, false);
      mb.cyl(0.22, 0.52, 0, 0.09, 0.08, 0.03, 8, gold); mb.cyl(0.22, 0.32, 0, 0.1, 0.09, 0.03, 8, gold);
      for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283; mb.cyl(0.22 + Math.cos(a) * 0.085, 0.33, Math.sin(a) * 0.085, 0.01, 0.01, 0.2, 4, gold); }
      mb.mat(0); mb.glow(1.6).sphere(0.22, 0.43, 0, 0.065, 0.08, 0.065, 8, gem || [1, 0.6, 0.2]).glow(0);
    },
    runeblade: (mb, mc, wood, gold, gem) => {
      mb.cyl(0, -0.25, 0, 0.03, 0.03, 0.3, 7, hexRGB(0x2a2a3a)); mb.mat(10).rbox(0, 0.06, 0, 0.32, 0.05, 0.07, gold, 0.4);
      mb.quad([-0.045, 0.09, 0], [0.045, 0.09, 0.01], [0.03, 0.95, 0], [-0.045, 0.85, 0], mc); mb.quad([0.045, 0.09, -0.01], [-0.045, 0.09, 0], [-0.045, 0.85, 0], [0.03, 0.95, 0], mc);
      mb.mat(0); mb.glow(1.3); for (let i = 0; i < 5; i++) { mb.box(0, 0.2 + i * 0.14, 0.009, 0.03, 0.05, 0.004, gem || [0.5, 0.8, 1]); mb.box(0, 0.2 + i * 0.14, -0.009, 0.03, 0.05, 0.004, gem || [0.5, 0.8, 1]); } mb.glow(0);
    },
    harpoon: (mb, mc, wood, gold, gem) => {
      mb.cyl(0, -0.8, 0, 0.032, 0.036, 2.2, 7, wood); mb.mat(10); mb.cyl(0, 1.38, 0, 0.05, 0, 0.4, 6, mc);
      for (const s of [-1, 1]) mb.quad([0, 1.42, 0], [s * 0.12, 1.32, 0], [s * 0.1, 1.48, 0], [0, 1.52, 0], mc);
      for (let i = 0; i < 3; i++) mb.cyl(0, 1.0 + i * 0.12, 0, 0.042, 0.042, 0.03, 7, hexRGB(0x8a7a5a)); mb.mat(0);
      if (gem) mb.glow(1).sphere(0, 1.25, 0, 0.035, 0.035, 0.035, 6, gem).glow(0);
    },
    bolas: (mb, mc, wood, gold, gem) => {
      mb.mat(10); const ends = [[0.22, 0.32, 0], [-0.2, 0.36, 0.05], [0, 0.5, -0.05]];
      for (const e of ends) { segm(mb, [0, 0.02, 0], e, 0.012, 0.012, hexRGB(0x8a6a4a), 4, false); mb.sphere(e[0], e[1], e[2], 0.07, 0.07, 0.07, 8, mc); }
      mb.mat(0); mb.sphere(0, 0, 0, 0.03, 0.03, 0.03, 6, hexRGB(0x6a4a2e));
    },
    censer: (mb, mc, wood, gold, gem) => {
      mb.mat(10); mb.cyl(0, -0.25, 0, 0.025, 0.025, 0.4, 7, gold); mb.swayW(0.4);
      for (let i = 0; i < 6; i++) mb.sphere(0, 0.18 + i * 0.05, 0, 0.012, 0.018, 0.012, 4, gold); mb.swayW(0);
      mb.cyl(0, 0.48, 0, 0.12, 0.13, 0.12, 10, mc); mb.cyl(0, 0.6, 0, 0.13, 0.05, 0.1, 10, mc); mb.sphere(0, 0.72, 0, 0.03, 0.03, 0.03, 6, gold);
      mb.mat(0); mb.glow(1.2); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; mb.box(Math.cos(a) * 0.125, 0.54, Math.sin(a) * 0.125, 0.03, 0.04, 0.03, gem || [0.6, 0.3, 1]); } mb.glow(0);
    },
    idol: (mb, mc, wood, gold, gem) => {
      mb.mat(9); mb.box(0, -0.05, 0, 0.2, 0.42, 0.16, mc.map(v => v * 0.7 + 0.15)); mb.box(0, 0.37, 0, 0.24, 0.08, 0.18, mc.map(v => v * 0.6 + 0.1));
      mb.mat(0); mb.box(0, 0.12, 0.081, 0.12, 0.03, 0.01, [0.1, 0.08, 0.06]); mb.glow(1.4); for (const s of [-1, 1]) mb.box(s * 0.05, 0.24, 0.083, 0.035, 0.035, 0.01, gem || [1, 0.85, 0.4]); mb.glow(0);
      mb.mat(10); mb.box(0, 0.45, 0, 0.08, 0.08, 0.08, gold); mb.mat(0);
    },
  };
  weaponMesh = function (type, tier) {
    if (!W2[type]) return _wm(type, tier);
    const _ps = MB.autoSmooth; MB.autoSmooth = true;
    try {
      const T = TIERS[clamp(tier, 0, MAX_TIER)], mc = hexRGB(T.col), wood = hexRGB(0x6b4a2e), gold = hexRGB(0xd8b04a), mb = new MB();
      const gem = T.glow ? hexRGB(T.glow) : tier >= 5 ? hexRGB(0xff9030) : tier >= 4 ? hexRGB(0x60e0ff) : tier >= 3 ? hexRGB(0xe04050) : null;
      W2[type](mb, mc, wood, gold, gem); mb.setM(null);
      return mb.build();
    } finally { MB.autoSmooth = _ps; }
  };
}
