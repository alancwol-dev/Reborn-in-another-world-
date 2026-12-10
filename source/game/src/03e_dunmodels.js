// ============================================================================
//  Dungeon creature models: built on their base body plan, recoloured and
//  rescaled, then dressed with adornments so each one reads differently.
// ============================================================================
{
  const _raw = buildMonsterRaw;
  buildMonsterRaw = function (type, element, evolved) {
    const M = MONSTERS[type]; if (!M || !M.base) return _raw(type, element, evolved);
    const B = MONSTERS[M.base], oc = B.col; B.col = M.col;
    let inner; try { inner = _raw(M.base, element, evolved); } finally { B.col = oc; }
    const k = M.size / (B.size || 1); inner.scl = [k, k, k];
    if (M.adorn) adornBeast(inner, M, element);
    const outer = new Node(); outer.add(inner); outer.parts = inner.parts; outer.inner = inner;
    return outer;
  };
  // mythic beasts: a slowly turning crown of light and great luminous wings of energy
  const _raw2 = buildMonsterRaw;
  buildMonsterRaw = function (type, element, evolved) {
    const root = _raw2(type, element, evolved), C = typeof EVO_CHAIN !== 'undefined' && EVO_CHAIN[type];
    if (C && C[C.length - 1].mythic && evoStage(evolved) >= C.length) {
      const H = AURA_H[type] || 1.6, ec = element && EL[element] ? EL[element].col : [1, 0.9, 0.6], mb = new MB(); mb.glow(1.6);
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; mb.setM(M4.trs(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45, 0, -a, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.05, 0, 0.3 + (i % 2) * 0.2, 4, [1, 0.85, 0.4]); }
      mb.setM(null); mb.glow(0);
      const crown = root.add(new Node(mb.build())); crown.pos = [0, H + 0.35, 0]; root.parts.mcrown = crown;
      const wm = new MB(); wm.glow(1.1); wm.swayW(0.6);
      for (const s of [-1, 1]) for (let f = 0; f < 3; f++) { const ang = 0.35 + f * 0.32, len = H * (1.1 - f * 0.18); { const A = [s * 0.2, H * 0.7, -0.1], B = [s * (0.2 + Math.cos(ang) * len), H * 0.7 + Math.sin(ang) * len, -0.4 - f * 0.1], Cc = [s * (0.2 + Math.cos(ang + 0.22) * len * 0.75), H * 0.7 + Math.sin(ang + 0.22) * len * 0.75, -0.3], wc = ec.map(v => Math.min(1, v * 0.9 + 0.1)); wm.tri(A, B, Cc, wc); wm.tri(A, Cc, B, wc); } }
      wm.swayW(0); wm.glow(0);
      root.add(new Node(wm.build()));
    }
    return root;
  };
  const _anim = animMonster;
  animMonster = function (m, type, walk, phase, attackT) { const M = MONSTERS[type]; if (m.parts && m.parts.mcrown) m.parts.mcrown.rot[1] = R.time * 0.8; return _anim(m.inner || m, M && M.base ? M.base : type, walk, phase, attackT); };
}
function adornBeast(root, M, element) {
  const base = M.base, H = AURA_H[base] || 1.6, rnd = mulberry([...M.name].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7));
  const L = { slime: 0.5, wisp: 0.4, golem: 0.7, yeti: 0.6, bear: 1.1, boar: 0.9, wolf: 0.9, spider: 0.8, scorpion: 0.9, serpent: 1.3, drake: 1.1, hawk: 0.5, rabbit: 0.35 }[base] || 0.8; // body half-length
  const back = H * ({ golem: 0.78, yeti: 0.8, bear: 0.64, slime: 0.85, wisp: 0.6, serpent: 0.4, spider: 0.62, scorpion: 0.55, wolf: 0.58, boar: 0.62, drake: 0.6 }[base] || 0.66);
  const ec = element && EL[element] ? EL[element].col : [0.8, 0.9, 1], col = hexRGB(M.col);
  const mb = new MB();
  for (const a of M.adorn) {
    if (a === 'bones') { mb.mat(0); for (let i = 0; i < 5; i++) { const z = -L * 0.6 + i * L * 0.3; for (const s of [-1, 1]) { mb.setM(M4.trs(s * 0.12, back - 0.05, z, 0, 0, s * 0.9, 1, 1, 1)); mb.cyl(0, 0, 0, 0.045, 0.02, 0.38, 5, [0.9, 0.87, 0.78]); } } mb.setM(null); }
    else if (a === 'spikes') { mb.mat(0); for (let i = 0; i < 6; i++) { const z = -L * 0.7 + i * L * 0.28; mb.setM(M4.trs(0, back - 0.06, z, -0.35, 0, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.08, 0, 0.32 + rnd() * 0.18, 5, col.map(v => v * 0.45)); } mb.setM(null); }
    else if (a === 'crystals') { mb.mat(0).glow(0.9); for (let i = 0; i < 5; i++) { mb.setM(M4.trs((rnd() - 0.5) * 0.4, back - 0.08, -L * 0.5 + rnd() * L, (rnd() - 0.5) * 0.8, rnd() * 6, (rnd() - 0.5) * 0.8, 1, 1, 1)); mb.cyl(0, 0, 0, 0.09, 0, 0.35 + rnd() * 0.35, 5, ec); } mb.setM(null).glow(0); }
    else if (a === 'rocks') { mb.mat(4); for (let i = 0; i < 6; i++) mb.sphere((rnd() - 0.5) * 0.5, back - 0.02, -L * 0.5 + rnd() * L, 0.14 + rnd() * 0.08, 0.1, 0.15, 6, [0.45, 0.4, 0.36]); mb.mat(0); }
    else if (a === 'runes') { mb.mat(0).glow(1.2); for (let i = 0; i < 10; i++) { const t = i / 10 * 6.28; mb.box(Math.cos(t) * 0.55 * (H / 2), H * 0.5, Math.sin(t) * 0.55 * (H / 2), 0.08, 0.14, 0.08, ec); } mb.glow(0); }
    else if (a === 'flame') { mb.mat(0).glow(2); for (let i = 0; i < 5; i++) mb.sphere((rnd() - 0.5) * 0.25, back + 0.08 + rnd() * 0.2, -L * 0.5 + i * L * 0.25, 0.08, 0.16, 0.08, 6, [1, 0.5 + rnd() * 0.3, 0.1]); mb.glow(0); }
    else if (a === 'horns') { mb.mat(0); const hz = L * 0.85, hy = back + 0.05; for (const s of [-1, 1]) { mb.setM(M4.trs(s * 0.14, hy, hz, -0.5, 0, s * 0.6, 1, 1, 1)); mb.cyl(0, 0, 0, 0.06, 0.01, 0.42, 6, [0.85, 0.8, 0.68]); } mb.setM(null); }
    else if (a === 'gold') { mb.mat(10); mb.box(0, back - 0.05, -L * 0.1, 0.36, 0.05, L * 0.55, [0.85, 0.65, 0.2]); mb.cyl(0, back * 0.82, L * 0.62, 0.2, 0.2, 0.08, 10, [0.9, 0.7, 0.25]); mb.mat(0); }
    else if (a === 'shrooms') { mb.mat(0); for (let i = 0; i < 5; i++) { const x = (rnd() - 0.5) * 0.4, z = -L * 0.5 + rnd() * L, h = 0.1 + rnd() * 0.15; mb.cyl(x, back - 0.04, z, 0.03, 0.04, h, 5, [0.9, 0.88, 0.8]); mb.glow(0.6).sphere(x, back - 0.04 + h, z, 0.11, 0.05, 0.11, 7, i % 2 ? [0.9, 0.4, 0.6] : [0.5, 0.9, 1]).glow(0); } }
    else if (a === 'plates') { mb.mat(10); for (let i = 0; i < 4; i++) { const z = -L * 0.55 + i * L * 0.36; mb.setM(M4.trs(0, back - 0.02, z, -0.25, 0, 0, 1, 1, 1)); mb.box(0, 0, 0, 0.55, 0.06, L * 0.34, col.map(v => Math.min(1, v * 0.7 + 0.15))); } mb.setM(null); mb.mat(0); }
    else if (a === 'antlers') { mb.mat(0); const hy = H * 0.95, hz = L * 0.75; for (const s of [-1, 1]) { const tip = [s * 0.55, hy + 0.7, hz - 0.1]; segm(mb, [s * 0.1, hy, hz], tip, 0.05, 0.025, [0.85, 0.8, 0.68], 5, false); for (let t = 0; t < 3; t++) { const p = [s * (0.15 + t * 0.13), hy + 0.2 + t * 0.17, hz - 0.03 * t]; segm(mb, p, [p[0] + s * 0.08, p[1] + 0.26, p[2] + 0.12], 0.025, 0.01, [0.85, 0.8, 0.68], 4, false); } } }
    else if (a === 'eyes') { mb.mat(0).glow(2); for (let i = 0; i < 3; i++) { const s = i - 1; mb.sphere(s * 0.12, back * 0.85, L * 0.95, 0.04, 0.04, 0.04, 5, [1, 0.15, 0.1]); } mb.glow(0); }
    else if (a === 'shroud') { mb.mat(0); mb.swayW(1); for (let i = 0; i < 7; i++) { const t = i / 7 * 6.28, r0 = 0.22, x = Math.cos(t), z = Math.sin(t), w = 0.05; mb.quad([x * r0 - z * w, H * 0.55, z * r0 + x * w], [x * r0 + z * w, H * 0.55, z * r0 - x * w], [x * r0 * 1.5 + z * w, H * 0.22, z * r0 * 1.5 - x * w], [x * r0 * 1.5 - z * w, H * 0.22, z * r0 * 1.5 + x * w], col.map(v => v * 0.6)); } mb.swayW(0); }
  }
  root.add(new Node(mb.build()));
}
