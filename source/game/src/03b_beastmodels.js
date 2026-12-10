// ============================================================================
//  MODELS for the newer beasts (spider, scorpion, serpent, hawk, yeti, drake)
//  plus evolution-stage auras (stage 2+ halo, stage 3+ orbiting shards).
// ============================================================================
function segm(mb, a, b, r0, r1, col, seg = 7, joint = true) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]); if (L < 1e-5) return;
  const Y = d.map(v => v / L), up = Math.abs(Y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let X = [Y[1] * up[2] - Y[2] * up[1], Y[2] * up[0] - Y[0] * up[2], Y[0] * up[1] - Y[1] * up[0]]; const xl = Math.hypot(...X); X = X.map(v => v / xl);
  const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
  const m = new Float32Array([X[0], X[1], X[2], 0, Y[0], Y[1], Y[2], 0, Z[0], Z[1], Z[2], 0, a[0], a[1], a[2], 1]);
  const pm = mb.m; mb.setM(m); mb.cyl(0, 0, 0, r0, r1, L, seg, col, false); mb.setM(pm);
  if (joint) mb.sphere(b[0], b[1], b[2], r1 * 1.05, r1 * 1.05, r1 * 1.05, 6, col);
}
const AURA_H = { slime: 1.25, wolf: 1.7, boar: 1.55, bear: 2.3, golem: 2.95, wisp: 2.0, deer: 2.7, rabbit: 0.95, spider: 1.45, scorpion: 1.9, serpent: 1.7, hawk: 1.25, yeti: 2.85, drake: 2.3 };
{
  const _raw = buildMonsterRaw;
  buildMonsterRaw = function (type, element, evolved) {
    const NEW = { spider: 1, scorpion: 1, serpent: 1, hawk: 1, yeti: 1, drake: 1 };
    const ANIM = { wolf: 1, bear: 1, boar: 1, deer: 1, rabbit: 1 };
    const root = NEW[type] ? buildNewBeast(type, element, evolved) : ANIM[type] ? buildAnimal(type, element, evolved) : _raw(type, element, evolved);
    const st = typeof evoStage === 'function' ? evoStage(evolved) : (evolved ? 1 : 0);
    if (st >= 2 && element) {
      const ec = EL[element].col, h = AURA_H[type] || 1.6, am = new MB();
      am.glow(0.9);
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; am.sphere(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32, 0.05, 0.05, 0.05, 5, ec); }
      if (st >= 4) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.26; am.cyl(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3, 0.04, 0, 0.22, 4, [1, 0.85, 0.35]); }
      am.glow(0);
      const halo = root.add(new Node(am.build())); halo.pos = [0, h, 0]; root.parts.halo = halo;
      if (st >= 3) {
        const om = new MB(); om.glow(1.0);
        for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28; om.setM(M4.trs(Math.cos(a) * h * 0.55, 0, Math.sin(a) * h * 0.55, 0.5, a, 0.4, 1, 1, 1)); om.cyl(0, -0.12, 0, 0.07, 0, 0.24, 4, ec); om.cyl(0, -0.12, 0, 0.07, 0, -0.14, 4, ec); }
        om.setM(null).glow(0);
        const orb = root.add(new Node(om.build())); orb.pos = [0, h * 0.55, 0]; root.parts.orbit = orb;
      }
    }
    return root;
  };
}
function buildNewBeast(type, element, evolved) {
  const root = new Node(), body = root.add(new Node()); root.parts = { body, legs: [] };
  const st = evoStage(evolved);
  const c = monsterColor(type, element, evolved), dark = c.map(v => v * 0.55), light = c.map(v => Math.min(1, v * 1.25 + 0.08)), ec = element ? EL[element].col : [1, 1, 1];
  const eye = (mb, x, y, z, r) => { mb.sphere(x, y, z, r * 1.3, r * 1.3, r * 0.8, 6, [0.05, 0.04, 0.05]); mb.glow(0.9).sphere(x, y, z + r * 0.4, r, r, r * 0.6, 6, ec).glow(0); };
  const mb = new MB(), hm = new MB();
  const headNode = (hp) => { hm.shift(-hp[0], -hp[1], -hp[2]); const hd = body.add(new Node(hm.build())); hd.pos = hp.slice(); root.parts.head = hd; return hd; };
  const legNode = (lm, pos, arr = root.parts.legs) => { const n = body.add(new Node(lm.build())); n.pos = pos; arr.push(n); return n; };

  if (type === 'spider') {
    mb.sphere(0, 0.55, 0.16, 0.3, 0.22, 0.34, 12, c);            // cephalothorax
    mb.sphere(0, 0.58, -0.1, 0.13, 0.12, 0.14, 8, dark);          // waist
    mb.sphere(0, 0.74, -0.48, 0.46, 0.4, 0.56, 14, c);           // abdomen
    mb.sphere(0, 0.78, -0.5, 0.4, 0.36, 0.5, 10, light.map(v => v * 0.8)); // sheen
    const mark = st ? ec : [0.85, 0.12, 0.1];
    mb.glow(st ? 0.8 : 0.15); mb.sphere(0, 1.08, -0.38, 0.12, 0.06, 0.16, 7, mark); mb.sphere(0, 1.04, -0.68, 0.09, 0.06, 0.11, 7, mark); mb.glow(0);
    for (let i = 0; i < 14; i++) { const a = i * 2.39, r = 0.38; segm(mb, [Math.cos(a) * r * 0.9, 0.78 + Math.sin(i) * 0.25, -0.48 + Math.sin(a) * r], [Math.cos(a) * r * 1.15, 0.84 + Math.sin(i) * 0.3, -0.48 + Math.sin(a) * r * 1.2], 0.015, 0.002, dark, 3, false); }
    if (st) { mb.glow(0.7); for (let i = 0; i < 5 + st * 2; i++) { const a = -1.2 + i / (4 + st * 2) * 2.4; segm(mb, [Math.sin(a) * 0.3, 1.0, -0.48 + Math.cos(a) * 0.1 - 0.1], [Math.sin(a) * 0.5, 1.35 + st * 0.05, -0.55], 0.05, 0, ec, 5, false); } mb.glow(0); }
    body.add(new Node(mb.build()));
    const hp = [0, 0.58, 0.42];
    eye(hm, -0.07, 0.68, 0.47, 0.045); eye(hm, 0.07, 0.68, 0.47, 0.045);
    eye(hm, -0.15, 0.66, 0.43, 0.03); eye(hm, 0.15, 0.66, 0.43, 0.03);
    for (const s of [-1, 1]) { eye(hm, s * 0.05, 0.76, 0.43, 0.022); eye(hm, s * 0.12, 0.74, 0.4, 0.02); }
    for (const s of [-1, 1]) { hm.sphere(s * 0.07, 0.5, 0.47, 0.07, 0.1, 0.07, 7, dark); segm(hm, [s * 0.07, 0.43, 0.52], [s * 0.035, 0.3, 0.58], 0.028, 0.006, [0.1, 0.08, 0.08], 5, false); }
    headNode(hp);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const lm = new MB(), fw = (1.5 - i) * 0.24, knee = [s * 0.55, 0.36, fw * 1.1], foot = [s * 0.98, -0.56, fw * 1.9];
      segm(lm, [0, 0, 0], knee, 0.06, 0.045, dark, 7); lm.sphere(knee[0], knee[1], knee[2], 0.05, 0.05, 0.05, 6, light.map(v => v * 0.7));
      segm(lm, knee, foot, 0.045, 0.014, dark.map(v => v * 0.85), 7, false);
      legNode(lm, [s * 0.2, 0.56, 0.26 - i * 0.12]);
    }
  } else if (type === 'scorpion') {
    for (let k = 0; k < 5; k++) mb.rbx(0, 0.34, 0.42 - k * 0.2, 0.68 - k * 0.06, 0.26, 0.26, k % 2 ? c : c.map(v => v * 0.88));
    mb.rbx(0, 0.36, 0.6, 0.5, 0.22, 0.24, c.map(v => v * 1.05));
    if (st) { mb.glow(0.7); for (let k = 0; k < 4; k++) { mb.cyl(-0.18, 0.58, 0.4 - k * 0.2, 0.05, 0, 0.16 + st * 0.04, 4, ec); mb.cyl(0.18, 0.58, 0.4 - k * 0.2, 0.05, 0, 0.16 + st * 0.04, 4, ec); } mb.glow(0); }
    body.add(new Node(mb.build()));
    const hp = [0, 0.46, 0.68];
    for (const s of [-1, 1]) { eye(hm, s * 0.07, 0.56, 0.72, 0.035); eye(hm, s * 0.15, 0.54, 0.69, 0.022); hm.rbx(s * 0.06, 0.36, 0.76, 0.08, 0.08, 0.1, dark); }
    headNode(hp);
    // pincers
    for (const s of [-1, 1]) {
      const am = new MB(), el = [s * 0.32, -0.05, 0.3], wr = [s * 0.28, -0.02, 0.62];
      segm(am, [0, 0, 0], el, 0.07, 0.06, c, 7); segm(am, el, wr, 0.06, 0.08, c, 7);
      am.sphere(wr[0], wr[1], wr[2] + 0.12, 0.13, 0.1, 0.2, 9, light.map(v => v * 0.9));
      const tip = st ? ec : dark; if (st) am.glow(0.4);
      segm(am, [wr[0] - s * 0.04, wr[1], wr[2] + 0.26], [wr[0] - s * 0.1, wr[1], wr[2] + 0.48], 0.06, 0.01, tip, 6, false);
      am.glow(0);
      const a = body.add(new Node(am.build())); a.pos = [s * 0.28, 0.42, 0.66]; root.parts[s < 0 ? 'armL' : 'armR'] = a;
      const jm = new MB(); segm(jm, [0, 0, 0], [s * 0.05, 0, 0.24], 0.05, 0.01, dark, 6, false);
      const jaw = a.add(new Node(jm.build())); jaw.pos = [wr[0] + s * 0.07, wr[1], wr[2] + 0.24]; root.parts[s < 0 ? 'jawL' : 'jawR'] = jaw;
    }
    // tail
    const tm = new MB(), pts = [[0, 0, 0], [0, 0.32, -0.22], [0, 0.68, -0.22], [0, 0.98, -0.06], [0, 1.12, 0.18], [0, 1.1, 0.38]];
    for (let i = 0; i < pts.length - 1; i++) { const r = 0.13 - i * 0.015; tm.sphere(pts[i][0], pts[i][1], pts[i][2], r * 1.15, r * 1.15, r * 1.15, 8, i % 2 ? c : c.map(v => v * 0.9)); segm(tm, pts[i], pts[i + 1], r, r - 0.015, c, 8, false); }
    tm.sphere(0, 1.08, 0.44, 0.1, 0.1, 0.13, 8, light);
    tm.glow(st ? 0.9 : 0.3); segm(tm, [0, 1.05, 0.5], [0, 0.88, 0.64], 0.05, 0, st ? ec : [0.7, 0.85, 0.3], 6, false); tm.glow(0);
    const tn = body.add(new Node(tm.build())); tn.pos = [0, 0.48, -0.42]; root.parts.tail = tn;
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
      const lm = new MB(), fw = (1 - i) * 0.2, knee = [s * 0.42, 0.22, fw], foot = [s * 0.78, -0.42, fw * 1.6];
      segm(lm, [0, 0, 0], knee, 0.05, 0.04, c.map(v => v * 0.85), 7); segm(lm, knee, foot, 0.04, 0.012, dark, 7, false);
      legNode(lm, [s * 0.28, 0.42, 0.25 - i * 0.24]);
    }
  } else if (type === 'serpent') {
    const segs = []; const N = 10;
    for (let i = 0; i < N; i++) {
      const sm = new MB(), r = 0.23 - i * 0.015;
      sm.sphere(0, r, 0, r, r * 0.95, 0.24, 10, i % 2 ? c : c.map(v => v * 0.9));
      sm.sphere(0, r * 0.55, 0, r * 0.85, r * 0.5, 0.22, 8, light.map(v => v * 0.95));
      if (i % 2 === 0) sm.sphere(0, r * 1.9, 0, r * 0.35, r * 0.12, 0.08, 6, dark);
      if (st && i % 2 === 0 && i < 8) { sm.glow(0.7); sm.cyl(0, r * 1.8, 0, r * 0.25, 0, 0.1 + st * 0.05, 4, ec); sm.glow(0); }
      const n = body.add(new Node(sm.build())); n.pos = [0, 0, 0.2 - i * 0.3]; segs.push(n);
    }
    root.parts.segs = segs;
    const nm = new MB(); segm(nm, [0, 0.2, 0.2], [0, 0.62, 0.48], 0.21, 0.16, c, 10); segm(nm, [0, 0.16, 0.25], [0, 0.56, 0.52], 0.17, 0.13, light, 8, false);
    body.add(new Node(nm.build()));
    const hp = [0, 0.68, 0.52];
    hm.sphere(0, 0.72, 0.66, 0.17, 0.12, 0.26, 10, c); hm.sphere(0, 0.66, 0.72, 0.13, 0.06, 0.22, 8, light);
    for (const s of [-1, 1]) { eye(hm, s * 0.1, 0.79, 0.74, 0.035); segm(hm, [s * 0.03, 0.64, 0.86], [s * 0.03, 0.56, 0.86], 0.018, 0.003, [1, 1, 1], 4, false); }
    segm(hm, [0, 0.68, 0.9], [0, 0.66, 1.06], 0.012, 0.004, [0.8, 0.15, 0.2], 4, false);
    if (st) { // naga hood
      const hood = st >= 3 ? 0.42 : 0.32;
      for (const s of [-1, 1]) { hm.sphere(s * hood * 0.6, 0.72, 0.5, hood * 0.55, 0.28, 0.05, 8, c); hm.glow(0.6).sphere(s * hood * 0.6, 0.74, 0.53, hood * 0.25, 0.12, 0.02, 6, ec).glow(0); }
    }
    headNode(hp);
  } else if (type === 'hawk') {
    mb.sphere(0, 0.5, 0, 0.22, 0.22, 0.44, 12, c); mb.sphere(0, 0.45, 0.14, 0.19, 0.18, 0.25, 10, light);
    for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.22; mb.setM(M4.trs(Math.sin(a) * 0.05, 0.52, -0.4, -0.1, a, 0, 1, 1, 1)); mb.rbx(0, -0.02, -0.18, 0.1, 0.03, 0.42, k % 2 ? dark : c); }
    mb.setM(null);
    if (st) { mb.glow(0.7); for (let k = 0; k < 3; k++) segm(mb, [0, 0.62, -0.1 - k * 0.12], [0, 0.85 + st * 0.06, -0.3 - k * 0.12], 0.03, 0, ec, 4, false); mb.glow(0); }
    body.add(new Node(mb.build()));
    const hp = [0, 0.62, 0.36];
    hm.sphere(0, 0.72, 0.46, 0.15, 0.15, 0.16, 10, c); hm.sphere(0, 0.68, 0.52, 0.12, 0.1, 0.1, 8, light);
    hm.sphere(0, 0.71, 0.62, 0.05, 0.05, 0.06, 6, hexRGB(0xe8b030)); segm(hm, [0, 0.72, 0.63], [0, 0.64, 0.72], 0.04, 0.005, hexRGB(0xe8b030), 6, false);
    for (const s of [-1, 1]) eye(hm, s * 0.1, 0.76, 0.54, 0.03);
    headNode(hp);
    for (const s of [-1, 1]) {
      const wm = new MB(), wc = c.map(v => v * 0.95), tip = st ? ec : dark;
      wm.rbx(s * 0.3, -0.03, -0.02, 0.6, 0.06, 0.4, wc);
      wm.rbx(s * 0.78, -0.02, -0.08, 0.5, 0.04, 0.32, c.map(v => v * 0.85));
      if (st) wm.glow(0.5);
      for (let k = 0; k < 5; k++) wm.rbx(s * (1.0 + k * 0.03), -0.02, -0.1 - k * 0.07 + 0.12, 0.34, 0.025, 0.08, tip);
      wm.glow(0);
      const w = body.add(new Node(wm.build())); w.pos = [s * 0.14, 0.6, 0.02]; root.parts[s < 0 ? 'armL' : 'armR'] = w;
    }
    for (const s of [-1, 1]) { const lm = new MB(); segm(lm, [0, 0, 0], [0, -0.22, 0.04], 0.035, 0.025, hexRGB(0xd8a030), 5); for (let k = -1; k <= 1; k++) segm(lm, [0, -0.22, 0.04], [k * 0.05, -0.27, 0.12], 0.015, 0.004, [0.15, 0.12, 0.1], 4, false); legNode(lm, [s * 0.09, 0.38, 0.05]); }
  } else if (type === 'yeti') {
    const rnd = mulberry(23), skin = hexRGB(0x6a7a92), fur = c, furD = c.map(v => v * 0.86);
    mb.sphere(0, 1.45, 0, 0.66, 0.62, 0.5, 12, fur, 0.06, rnd); mb.sphere(0, 1.0, 0.02, 0.55, 0.42, 0.44, 10, furD, 0.05, rnd);
    mb.sphere(0, 1.4, 0.32, 0.38, 0.4, 0.2, 9, skin.map(v => v * 1.2));
    for (let i = 0; i < 18; i++) { const a = i * 2.4, y = 0.9 + (i % 6) * 0.16; segm(mb, [Math.sin(a) * 0.5, y, Math.cos(a) * 0.38], [Math.sin(a) * 0.62, y - 0.18, Math.cos(a) * 0.46], 0.06, 0, fur, 4, false); }
    if (st) { mb.glow(0.7); for (const s of [-1, 1]) for (let k = 0; k < 2 + st; k++) segm(mb, [s * (0.3 + k * 0.1), 1.95 - k * 0.12, -0.15], [s * (0.5 + k * 0.14), 2.3 - k * 0.12, -0.3], 0.08, 0, ec, 5, false); mb.glow(0); }
    body.add(new Node(mb.build()));
    const hp = [0, 2.0, 0.12];
    hm.sphere(0, 2.18, 0.12, 0.34, 0.32, 0.32, 11, fur, 0.05, rnd); hm.sphere(0, 2.1, 0.32, 0.24, 0.2, 0.14, 9, skin);
    for (const s of [-1, 1]) { eye(hm, s * 0.1, 2.2, 0.43, 0.04); hm.rbx(s * 0.11, 2.27, 0.4, 0.14, 0.05, 0.06, furD); segm(hm, [s * 0.08, 1.97, 0.43], [s * 0.08, 1.88, 0.45], 0.03, 0.005, [0.95, 0.95, 0.9], 4, false); }
    hm.rbx(0, 1.98, 0.42, 0.18, 0.05, 0.04, [0.15, 0.1, 0.12]);
    if (st >= 2) { hm.glow(0.6); for (const s of [-1, 1]) segm(hm, [s * 0.2, 2.38, 0.05], [s * 0.42, 2.62, -0.05], 0.07, 0, [0.92, 0.95, 1], 5, false); hm.glow(0); }
    headNode(hp);
    for (const s of [-1, 1]) {
      const am = new MB(); am.sphere(0, -0.15, 0, 0.26, 0.26, 0.26, 9, fur, 0.05, rnd); am.sphere(0, -0.7, 0.02, 0.21, 0.4, 0.21, 9, furD, 0.05, rnd); am.sphere(0, -1.2, 0.08, 0.2, 0.2, 0.22, 8, skin);
      for (let k = -1; k <= 1; k++) segm(am, [k * 0.08, -1.32, 0.15], [k * 0.09, -1.42, 0.24], 0.035, 0.005, [0.9, 0.9, 0.85], 4, false);
      const a = body.add(new Node(am.build())); a.pos = [s * 0.72, 1.82, 0]; root.parts[s < 0 ? 'armL' : 'armR'] = a;
      const lm = new MB(); lm.sphere(0, -0.38, 0, 0.26, 0.42, 0.28, 9, furD, 0.05, rnd); lm.rbx(0, -0.95, 0.08, 0.36, 0.18, 0.56, skin);
      legNode(lm, [s * 0.3, 0.95, 0]);
    }
  } else if (type === 'drake') {
    const y0 = 0.62, belly = hexRGB(0xd8b080).map((v, i) => v * 0.6 + light[i] * 0.4);
    mb.sphere(0, y0 + 0.4, 0, 0.42, 0.4, 0.78, 14, c); mb.sphere(0, y0 + 0.25, 0.05, 0.34, 0.24, 0.66, 10, belly);
    segm(mb, [0, y0 + 0.55, 0.5], [0, y0 + 0.88, 0.88], 0.22, 0.15, c, 10); segm(mb, [0, y0 + 0.42, 0.52], [0, y0 + 0.78, 0.9], 0.16, 0.12, belly, 8, false);
    const spike = st ? ec : dark; if (st) mb.glow(0.6);
    for (let k = 0; k < 7; k++) segm(mb, [0, y0 + 0.78 - Math.max(0, k - 3) * 0.04, 0.55 - k * 0.2], [0, y0 + 0.98 + (st ? 0.08 : 0) - Math.max(0, k - 3) * 0.05, 0.5 - k * 0.2], 0.06, 0, spike, 4, false);
    mb.glow(0);
    body.add(new Node(mb.build()));
    const hp = [0, y0 + 0.92, 0.9];
    hm.rbox(0, y0 + 0.82, 1.0, 0.34, 0.28, 0.38, c, 0.45); hm.rbox(0, y0 + 0.8, 1.28, 0.24, 0.18, 0.34, c.map(v => v * 1.05), 0.45); hm.rbox(0, y0 + 0.74, 1.26, 0.22, 0.08, 0.32, belly, 0.4);
    for (const s of [-1, 1]) { eye(hm, s * 0.14, y0 + 1.0, 1.12, 0.035); segm(hm, [s * 0.1, y0 + 1.08, 0.92], [s * 0.2, y0 + 1.25 + st * 0.06, 0.7], 0.05, 0.005, [0.9, 0.85, 0.75], 6, false); segm(hm, [s * 0.05, y0 + 0.78, 1.36], [s * 0.05, y0 + 0.7, 1.38], 0.015, 0.003, [1, 1, 1], 4, false); }
    hm.glow(0.8).sphere(0, y0 + 0.9, 1.44, 0.04, 0.025, 0.02, 5, ec).glow(0);
    headNode(hp);
    const tl = new MB(), tp = [0, y0 + 0.42, -0.72];
    let prev = [0, 0, 0]; for (let k = 1; k <= 5; k++) { const p = [0, -0.06 * k, -0.28 * k]; segm(tl, prev, p, 0.2 - (k - 1) * 0.035, 0.2 - k * 0.035, c, 8); prev = p; }
    tl.glow(st ? 0.8 : 0); segm(tl, prev, [0, prev[1], prev[2] - 0.22], 0.08, 0, st ? ec : dark, 4, false); tl.glow(0);
    const tn = body.add(new Node(tl.build())); tn.pos = tp; root.parts.tail = tn;
    for (const s of [-1, 1]) { // folded wings
      const wm = new MB(), mem = st ? c.map((v, i) => v * 0.5 + ec[i] * 0.35) : dark.map(v => v * 1.2), ws = 1 + st * 0.15;
      segm(wm, [0, 0, 0], [s * 0.35 * ws, 0.42 * ws, -0.1], 0.05, 0.04, dark, 6); segm(wm, [s * 0.35 * ws, 0.42 * ws, -0.1], [s * 0.7 * ws, 0.2 * ws, -0.6 * ws], 0.04, 0.015, dark, 6);
      wm.rbx(s * 0.32 * ws, 0.08, -0.35 * ws, 0.5 * ws, 0.03, 0.6 * ws, mem);
      const w = body.add(new Node(wm.build())); w.pos = [s * 0.32, y0 + 0.7, 0.25]; root.parts[s < 0 ? 'wingL' : 'wingR'] = w;
    }
    const bw = 0.8, bl = 1.6, lh = 0.62;
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const lm = new MB();
      lm.sphere(0, 0.04, 0, bw * 0.2, lh * 0.36, bw * 0.22, 9, c);
      segm(lm, [0, 0, 0], [0, -lh * 0.5, sz > 0 ? 0.05 : -0.08], bw * 0.16, bw * 0.12, c, 9);
      segm(lm, [0, -lh * 0.5, sz > 0 ? 0.05 : -0.08], [0, -lh * 0.92, 0.02], bw * 0.12, bw * 0.09, dark, 9, false);
      lm.sphere(0, -lh * 0.93, 0.06, bw * 0.12, lh * 0.08, bw * 0.16, 8, dark);
      for (let k = -1; k <= 1; k++) segm(lm, [k * 0.05, -lh * 0.95, 0.15], [k * 0.06, -lh * 0.99, 0.22], 0.02, 0.003, [0.9, 0.88, 0.8], 4, false);
      legNode(lm, [sx * bw * 0.36, lh, sz * bl * 0.3]);
    }
  }
  return root;
}
{
  const _anim = animMonster;
  animMonster = function (m, type, walk, phase, attackT) {
    const p = m.parts, t = R.time;
    if (type === 'yeti') _anim(m, 'golem', walk, phase, attackT);
    else _anim(m, type, walk, phase, attackT);
    if (p.halo) { p.halo.rot[1] = t * 0.8; p.halo.pos[1] = (AURA_H[type] || 1.6) + Math.sin(t * 2) * 0.05; }
    if (p.orbit) p.orbit.rot[1] = -t * 1.6;
    const a = attackT > 0 ? 1 - attackT : -1;
    if (type === 'spider' || type === 'scorpion') {
      const n = p.legs.length / 2, A = 0.45 * walk + 0.05;
      p.legs.forEach((L, i) => { const side = i % 2, grp = (Math.floor(i / 2) + side) % 2, ph = phase * 1.6 + grp * Math.PI; L.rot[1] = Math.sin(ph) * A * (side ? 1 : -1); L.rot[2] = Math.max(0, Math.cos(ph)) * A * 0.6 * (side ? 1 : -1); L.rot[0] = 0; });
      if (type === 'spider' && a >= 0) { const up = easeO(aSeg(a, 0, 0.35)), st = sm01(aSeg(a, 0.35, 0.6)), k = 1 - aSeg(a, 0.6, 1); p.body.rot[0] = lerp(-0.45 * up, 0.2, st) * k; p.legs[0].rot[0] = p.legs[1].rot[0] = lerp(-0.9 * up, 0.2, st) * k; }
      if (type === 'scorpion') {
        const idle = Math.sin(t * 1.5 + phase * 0.2);
        if (p.tail) p.tail.rot = [Math.sin(t * 2) * 0.08 + (a >= 0 ? lerp(-0.35 * easeO(aSeg(a, 0, 0.35)), 0.85, sm01(aSeg(a, 0.35, 0.55))) * (1 - aSeg(a, 0.55, 1)) : 0), Math.sin(t * 1.3) * 0.12, 0];
        const snap = a >= 0 ? Math.sin(a * Math.PI * 3) * 0.5 : Math.max(0, idle) * 0.25;
        if (p.jawL) p.jawL.rot[1] = -snap; if (p.jawR) p.jawR.rot[1] = snap;
        if (p.armL) p.armL.rot = [Math.sin(phase) * 0.1 * walk - (a >= 0 ? 0.3 * Math.sin(a * Math.PI) : 0), 0.1 + idle * 0.06, 0];
        if (p.armR) p.armR.rot = [-Math.sin(phase) * 0.1 * walk - (a >= 0 ? 0.3 * Math.sin(a * Math.PI) : 0), -0.1 - idle * 0.06, 0];
      }
    } else if (type === 'serpent' && p.segs) {
      const amp = 0.12 + 0.18 * walk;
      p.segs.forEach((s, i) => { const w = Math.sin(phase * 1.4 + t * (1 - walk) * 1.2 - i * 0.65) * amp * Math.min(1, (i + 1) / 3); s.pos[0] = w; s.rot[1] = Math.cos(phase * 1.4 - i * 0.65) * 0.35 * amp * 3; });
      p.body.pos[1] = 0;
      if (p.head) { p.head.rot[1] = Math.sin(t * 0.9) * 0.3 * (1 - walk); if (a >= 0) { const back = easeO(aSeg(a, 0, 0.35)), strike = sm01(aSeg(a, 0.35, 0.55)), k = 1 - aSeg(a, 0.55, 1); p.head.rot[0] = lerp(-0.6 * back, 0.6, strike) * k; p.head.pos[2] = 0.52 + lerp(-0.15 * back, 0.45, strike) * k; } else p.head.pos[2] = 0.52; }
    } else if (type === 'hawk') {
      const flap = Math.sin(t * (6 + 6 * walk) + phase) * (0.55 + 0.25 * walk), glide = walk > 0.6 ? 0.3 : 0;
      if (p.armL) p.armL.rot = [0, 0, -flap * (1 - glide) - 0.1]; if (p.armR) p.armR.rot = [0, 0, flap * (1 - glide) + 0.1];
      p.body.pos[1] = Math.sin(t * 3 + phase) * 0.12; p.body.rot[0] = 0.12 * walk + (a >= 0 ? Math.sin(a * Math.PI) * 0.6 : 0);
      p.body.pos[2] = a >= 0 ? Math.sin(a * Math.PI) * 0.5 : 0;
      p.legs.forEach(L => { L.rot[0] = a >= 0 ? -1.2 * Math.sin(a * Math.PI) : 0.6; });
    } else if (type === 'drake') {
      const fl = a >= 0 ? Math.sin(a * Math.PI) * 0.9 : Math.sin(t * 1.4) * 0.06;
      if (p.wingL) p.wingL.rot = [0, 0, -fl]; if (p.wingR) p.wingR.rot = [0, 0, fl];
    }
  };
}
