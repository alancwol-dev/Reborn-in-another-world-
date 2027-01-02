// ============================================================================
//  CLASS SUMMONS — clockwork turret, golem and colossus (Alchemist) and the
//  shadow clone (Shadowblade, Assassin): stats, models and animation.
// ============================================================================
Object.assign(MONSTERS, {
  clock_turret: Object.assign({}, MONSTERS.golem, { name: 'Clockwork Turret', hp: 90, atk: 9, def: 8, spd: 0, size: 0.9, range: 13, petRange: 13, cd: 0.85, ranged: true, model: 'clock_turret', emis: null, adorn: null }),
  clock_golem: Object.assign({}, MONSTERS.golem, { name: 'Clockwork Golem', spd: 3.4, size: 1.3, cd: 1.5, model: 'clock_golem', emis: null, adorn: null }),
  clock_colossus: Object.assign({}, MONSTERS.golem, { name: 'Brass Colossus', spd: 3.0, size: 2.5, range: 3.4, cd: 1.7, model: 'clock_golem', emis: null, adorn: null }),
  shadow_clone: Object.assign({}, MONSTERS.bandit, { name: 'Shadow Clone', spd: 6, size: 1, cd: 0.8, humanoid: true, cls: 'shadowblade', weapon: 'katana', skin: 0x3a3048, hair: 0x0c0814, outfit: 0x181020, outfit2: 0x0c0814, hat: null, armorTier: 1, emis: [0.05, 0.01, 0.1], tint: [0.06, 0.02, 0.13, 0.72], shield: false }),
});
for (const k of ['clock_turret', 'clock_golem', 'clock_colossus', 'shadow_clone']) Object.assign(MONSTERS[k], { base: k, spirit: true, noContract: true, passive: false, beastSkills: false, drops: [], noElement: true });
if (typeof AURA_H !== 'undefined') Object.assign(AURA_H, { clock_turret: 1.4, clock_golem: 2.1 });
{
  const BR = [0.72, 0.5, 0.2], BRD = [0.45, 0.3, 0.12], CU = [0.66, 0.34, 0.2], IR = [0.3, 0.3, 0.33], GL = [0.45, 1, 0.55];
  const gear = (m, x, y, z, r, t, col, n = 10) => { // a toothed wheel facing +z
    m.setM(M4.trs(x, y, z, Math.PI / 2, 0, 0, 1, 1, 1)); m.cyl(0, 0, 0, r, r, t, 18, col); m.cyl(0, t, 0, r * 0.35, r * 0.3, t * 0.6, 10, BRD); m.setM(null);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283; m.setM(M4.trs(x + Math.cos(a) * r, y + Math.sin(a) * r, z + t * -0.5, 0, 0, a, 1, 1, 1)); m.box(0, -r * 0.13, t * 0.5, r * 0.3, r * 0.26, t, col); m.setM(null); }
  };
  const node = (parent, m, pos) => { const n = parent.add(new Node(m.build())); n.pos = pos; return n; };
  function buildClock(kind) {
    const root = new Node(), body = root.add(new Node()); root.parts = { body, legs: [] };
    let m = new MB(); m.mat(10);
    if (kind === 'clock_turret') {
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5, x = Math.sin(a) * 0.48, z = Math.cos(a) * 0.48; HD.tube(m, [[0, 0.62, 0], [x * 0.55, 0.4, z * 0.55], [x, 0.06, z]], [0.06, 0.05, 0.045], BRD, 7); m.cyl(x, 0, z, 0.1, 0.08, 0.06, 10, IR); }
      m.cyl(0, 0.5, 0, 0.16, 0.2, 0.16, 16, BR); m.cyl(0, 0.66, 0, 0.22, 0.22, 0.05, 18, CU); node(body, m, [0, 0, 0]);
      m = new MB(); m.mat(10); m.sphere(0, 0.2, 0, 0.26, 0.23, 0.28, 18, BR); m.cyl(0, 0.4, 0, 0.1, 0.05, 0.08, 12, CU);
      for (const s of [-1, 1]) { m.setM(M4.trs(s * 0.09, 0.2, 0.18, Math.PI / 2, 0, 0, 1, 1, 1)); m.cyl(0, 0, 0, 0.055, 0.05, 0.5, 12, IR); m.cyl(0, 0.44, 0, 0.07, 0.07, 0.08, 12, BR); m.setM(null); m.mat(0); m.box(s * 0.09, 0.16, 0.7, 0.05, 0.05, 0.01, [0.03, 0.03, 0.03]); m.mat(10); }
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; m.sphere(Math.cos(a) * 0.25, 0.2, Math.sin(a) * 0.26, 0.022, 0.022, 0.022, 6, BRD); }
      m.mat(0); m.glow(1.1).sphere(0, 0.3, 0.24, 0.055, 0.055, 0.03, 10, GL).glow(0); root.parts.head = node(body, m, [0, 0.72, 0]);
      for (const s of [-1, 1]) { m = new MB(); m.mat(10); gear(m, 0, 0, 0, 0.13, 0.04, CU); const g = node(root.parts.head, m, [s * 0.27, 0.2, 0]); g.rot = [0, s * 1.57, 0]; root.parts[s < 0 ? 'gearL' : 'gearR'] = g; }
      return root;
    }
    // ---- golem ----
    const torso = [[0.95, 0.24, 0.2, 0.19], [1.05, 0.3, 0.25, 0.23], [1.3, 0.42, 0.33, 0.3], [1.52, 0.44, 0.32, 0.3], [1.68, 0.3, 0.24, 0.23], [1.74, 0.16, 0.15, 0.14]];
    HD.part(m, torso, { nu: 30, nv: 20, capA: true, capB: true, paint: hdPaint(BR, { noise: 0.1, fn: (pt, u, v, c) => (Math.abs((pt.y * 6) % 1 - 0.5) < 0.06) ? BRD : Math.abs(HD.angd(pt.th, 0)) < 0.55 && pt.y > 1.2 && pt.y < 1.56 ? IR : c }) });
    m.cyl(0, 0.84, 0, 0.22, 0.24, 0.13, 18, CU); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; m.sphere(Math.sin(a) * 0.43, 1.42, Math.cos(a) * 0.31, 0.025, 0.025, 0.025, 6, BRD); }
    for (const s of [-1, 1]) { m.setM(M4.trs(s * 0.16, 1.5, -0.24, 0.35, 0, 0, 1, 1, 1)); m.cyl(0, 0, 0, 0.065, 0.055, 0.5, 12, IR); m.cyl(0, 0.46, 0, 0.08, 0.08, 0.05, 12, CU); m.setM(null); }
    m.mat(0); m.glow(0.9).sphere(0, 1.38, 0.3, 0.1, 0.1, 0.04, 14, GL).glow(0); node(body, m, [0, 0, 0]);
    m = new MB(); m.mat(10); gear(m, 0, 0, 0, 0.17, 0.045, CU, 12); root.parts.gearC = node(body, m, [0, 1.38, 0.3]);
    m = new MB(); m.mat(10); HD.tube(m, [[0, 0, 0], [0, 0, -0.22]], 0.03, IR, 8); for (const s of [-1, 1]) m.sphere(s * 0.1, 0, -0.26, 0.1, 0.07, 0.025, 12, BR); root.parts.key = node(body, m, [0, 1.3, -0.3]);
    m = new MB(); m.mat(10); HD.part(m, [[0, 0.14, 0.14, 0.14], [0.1, 0.19, 0.19, 0.18], [0.24, 0.18, 0.18, 0.18], [0.33, 0.08, 0.08, 0.08]], { nu: 22, nv: 10, capB: true, paint: hdPaint(BR, { noise: 0.08 }) }); m.box(0, 0.06, 0.17, 0.22, 0.05, 0.05, IR); for (let k = 0; k < 5; k++) m.box(-0.08 + k * 0.04, 0.065, 0.198, 0.012, 0.04, 0.005, [0.05, 0.05, 0.05]);
    m.mat(0); for (const s of [-1, 1]) m.glow(1.2).sphere(s * 0.075, 0.19, 0.17, 0.04, 0.04, 0.025, 10, GL).glow(0); root.parts.head = node(body, m, [0, 1.73, 0.03]);
    for (const s of [-1, 1]) {
      m = new MB(); m.mat(10); m.sphere(0, 0, 0, 0.17, 0.16, 0.17, 14, CU); HD.tube(m, [[0, 0, 0], [s * 0.05, -0.38, 0]], [0.09, 0.075], IR, 10); m.sphere(s * 0.05, -0.4, 0, 0.1, 0.1, 0.1, 12, BR);
      HD.part(m, [[-0.42, 0.09, 0.09, 0.09, s * 0.05], [-0.56, 0.15, 0.15, 0.14, s * 0.05], [-0.74, 0.17, 0.17, 0.15, s * 0.05], [-0.8, 0.13, 0.13, 0.12, s * 0.05]], { nu: 20, nv: 8, capB: true, paint: hdPaint(BR, { noise: 0.1 }) });
      for (let f = 0; f < 3; f++) HD.tube(m, [[s * 0.05 + (f - 1) * 0.08, -0.78, 0.03], [s * 0.05 + (f - 1) * 0.1, -0.92, 0.08], [s * 0.05 + (f - 1) * 0.08, -1.0, 0.14]], [0.04, 0.038, 0.025], IR, 7);
      root.parts[s < 0 ? 'armL' : 'armR'] = node(body, m, [s * 0.5, 1.52, 0]);
      m = new MB(); m.mat(10); m.sphere(0, 0, 0, 0.14, 0.13, 0.14, 12, CU); HD.tube(m, [[0, 0, 0], [0, -0.4, 0.04]], [0.085, 0.07], IR, 10); m.sphere(0, -0.42, 0.04, 0.1, 0.09, 0.1, 12, BR);
      HD.part(m, [[-0.45, 0.1, 0.1, 0.1], [-0.62, 0.14, 0.14, 0.14], [-0.76, 0.15, 0.18, 0.14, 0, 0.02]], { nu: 18, nv: 8, paint: hdPaint(BR, { noise: 0.1 }) }); m.rbox(0, -0.88, 0.05, 0.3, 0.14, 0.42, IR, 0.4);
      const L = node(body, m, [s * 0.2, 0.88, 0]); root.parts.legs.push(L);
    }
    return root;
  }
  const _raw = buildMonsterRaw;
  buildMonsterRaw = function (type, element, evolved) {
    const M = MONSTERS[type]; if (!M || !/^clock_/.test(M.model || '')) return _raw(type, element, evolved);
    const inner = buildClock(M.model), k = M.size / (M.model === 'clock_turret' ? 0.9 : 1.15); inner.scl = [k, k, k];
    const outer = new Node(); outer.add(inner); outer.parts = inner.parts; outer.inner = inner; return outer;
  };
  const _anim = animMonster;
  animMonster = function (m, type, walk, phase, attackT) {
    const M = MONSTERS[type]; if (!M || !/^clock_/.test(M.model || '')) return _anim(m, type, walk, phase, attackT);
    const p = m.parts, t = R.time, a = attackT > 0 ? 1 - attackT : -1, hit = a >= 0 ? Math.sin(a * Math.PI) : 0;
    if (M.model === 'clock_turret') { p.head.pos[2] = -hit * 0.12; p.head.rot[0] = -hit * 0.12 + Math.sin(t * 1.3) * 0.02; p.gearL.rot[2] = t * 2 + phase; p.gearR.rot[2] = -t * 2; p.body.pos[1] = 0; return; }
    const tick = Math.round(Math.sin(phase * 0.9) * 5) / 5, s = lerp(Math.sin(phase * 0.9), tick, 0.35) * walk; // slightly stepped, like an escapement
    p.legs[0].rot[0] = s * 0.6; p.legs[1].rot[0] = -s * 0.6; p.body.pos[1] = Math.abs(s) * 0.05; p.body.rot[2] = s * 0.05;
    const sw = a < 0 ? 0 : a < 0.35 ? -2.4 * (a / 0.35) : lerp(-2.4, 0.5, Math.min(1, (a - 0.35) / 0.2)) * (1 - Math.max(0, a - 0.7) / 0.3);
    p.armR.rot = [sw - s * 0.4, 0, 0.12]; p.armL.rot = [sw * 0.6 + s * 0.4, 0, -0.12]; p.body.rot[0] = hit * 0.15;
    p.gearC.rot[2] = t * 1.4; p.key.rot[2] = -t * 2.2; p.head.rot[1] = Math.sin(t * 0.8 + phase * 0.1) * 0.25 * (1 - walk);
  };
}
