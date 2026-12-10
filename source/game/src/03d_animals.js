// ============================================================================
//  REALISTIC ANIMALS — wolves, bears, boars, deer and rabbits rebuilt from
//  organic parts: shaped torsos (chest, waist tuck, haunches, lighter belly),
//  anatomical legs (elbows forward, hocks backward), paws / hooves / claws and
//  detailed heads. Joint layout matches the old models so animation is unchanged.
// ============================================================================
// torso along z with a lighter underside: rings [z, rx, ry, cy]
function furTorso(mb, rings, top, belly, seg = 22) {
  rings = subdivRings(rings, 3);
  const col = a => { const s = Math.sin(a); return s < -0.15 ? mixRGB(top, belly, clamp((-s - 0.15) * 1.8, 0, 1)) : s > 0.6 ? shade(top, 0.9) : top; };
  const pt = (r, a) => [Math.cos(a) * r[1], r[3] + Math.sin(a) * r[2], r[0]];
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1];
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * 6.2832, a1 = (k + 1) / seg * 6.2832;
      mb.triC(pt(A, a0), pt(B, a1), pt(B, a0), col(a0), col(a1), col(a0));
      mb.triC(pt(A, a0), pt(A, a1), pt(B, a1), col(a0), col(a1), col(a1));
    }
  }
  for (const [r, f] of [[rings[0], -1], [rings[rings.length - 1], 1]]) { const c = [0, r[3], r[0] + f * 0.01]; for (let k = 0; k < seg; k++) { const a0 = k / seg * 6.2832, a1 = (k + 1) / seg * 6.2832; mb.tri(c, pt(r, f > 0 ? a1 : a0), pt(r, f > 0 ? a0 : a1), col(a0)); } }
}
// shaggy tufts: thin downward-pointing cards along a line
function tufts(mb, from, to, n, len, col, spread = 0.06) {
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1), x = from[0] + (to[0] - from[0]) * t, y = from[1] + (to[1] - from[1]) * t, z = from[2] + (to[2] - from[2]) * t, j = (i % 3 - 1) * spread;
    mb.tri([x - 0.035 + j, y, z], [x + 0.035 + j, y, z], [x + j * 1.5, y - len * (0.8 + (i % 2) * 0.3), z - len * 0.4], col);
    mb.tri([x + j, y, z - 0.035], [x + j, y, z + 0.035], [x + j * 1.5, y - len * (0.8 + (i % 2) * 0.3), z - len * 0.4], shade(col, 0.92));
  }
}
// anatomical leg in leg space (pivot at the top, ground at y = -lh)
function animalLeg(mb, front, lh, w, col, lower, foot) {
  if (front) {
    const sh = [0, lh * 0.4, 0.01], el = [0, -lh * 0.4, -0.05 * lh], wr = [0, -lh * 0.84, -0.01], pa = [0, -lh * 0.95, 0.04 * lh];
    // contoured upper leg: enters the body, swells with muscle, tapers to the elbow
    lathe(mb, [[lh * 0.42, w * 0.95, w * 1.05, col], [lh * 0.08, w * 1.0, w * 1.12, col], [-lh * 0.14, w * 0.86, w * 0.95, col, -0.015 * lh], [-lh * 0.4, w * 0.62, w * 0.66, col, -0.05 * lh]], 12);
    mb.sphere(el[0], el[1], el[2], w * 0.62, w * 0.62, w * 0.66, 8, col);
    segm(mb, el, wr, w * 0.6, w * 0.42, lower, 10);
    segm(mb, wr, pa, w * 0.42, w * 0.4, lower, 8);
  } else {
    const hip = [0, lh * 0.45, -0.02 * lh], st = [0, -lh * 0.36, 0.09 * lh], hk = [0, -lh * 0.7, -0.12 * lh], pa = [0, -lh * 0.95, -0.03 * lh];
    // contoured thigh: broad at the haunch, muscular, tapering to the stifle
    lathe(mb, [[lh * 0.45, w * 1.1, w * 1.3, col, -0.02 * lh], [lh * 0.06, w * 1.18, w * 1.38, col, 0.03 * lh], [-lh * 0.2, w * 0.9, w * 1.0, col, 0.07 * lh], [-lh * 0.36, w * 0.64, w * 0.66, col, 0.09 * lh]], 12);
    mb.sphere(st[0], st[1], st[2], w * 0.64, w * 0.64, w * 0.66, 8, col);
    segm(mb, st, hk, w * 0.62, w * 0.38, lower, 10);
    segm(mb, hk, pa, w * 0.38, w * 0.38, lower, 8);
  }
  foot(mb, front ? 0.04 * lh : -0.03 * lh, -lh * 0.95);
}
const pawFoot = (padCol, w, claw = null) => (mb, z, y) => {
  mb.sphere(0, y + 0.015, z + w * 0.35, w * 0.62, w * 0.36, w * 0.85, 10, padCol);
  for (let k = -1.5; k <= 1.5; k++) { mb.sphere(k * w * 0.32, y + 0.01, z + w * 1.0, w * 0.2, w * 0.2, w * 0.26, 6, padCol); if (claw) segm(mb, [k * w * 0.32, y + 0.02, z + w * 1.15], [k * w * 0.36, y - 0.005, z + w * 1.55], w * 0.08, 0.002, claw, 4, false); }
};
const hoofFoot = (hoofCol, w, cleft = true) => (mb, z, y) => {
  mb.cyl(0, y - 0.02, z, w * 0.62, w * 0.5, w * 0.9, 10, hoofCol, true);
  if (cleft) mb.box(0, y - 0.025, z + w * 0.3, 0.012, w * 0.7, w * 0.6, shade(hoofCol, 0.4));
};
function eyeReal(mb, x, y, z, r, ec, dir = 1) {
  mb.sphere(x, y, z, r * 1.15, r, r * 0.7, 8, [0.08, 0.05, 0.04]);                // lids / socket
  mb.glow(0.35).sphere(x + dir * r * 0.05, y, z + r * 0.25, r * 0.85, r * 0.8, r * 0.55, 8, mixRGB([0.75, 0.55, 0.2], ec, 0.5)).glow(0); // iris
  mb.sphere(x + dir * r * 0.08, y, z + r * 0.5, r * 0.42, r * 0.5, r * 0.3, 6, [0.02, 0.02, 0.02]); // pupil
  mb.sphere(x + dir * r * 0.3, y + r * 0.35, z + r * 0.62, r * 0.18, r * 0.18, r * 0.1, 4, [1, 1, 1]); // catch-light
}
function buildAnimal(type, element, evolved) {
  const root = new Node(), body = root.add(new Node()); root.parts = { body, legs: [] };
  const st = evoStage(evolved), c = monsterColor(type, element, evolved), ec = element ? EL[element].col : [1, 1, 1];
  const dark = shade(c, 0.6), light = c.map(v => Math.min(1, v * 1.25 + 0.06));
  const mb = new MB(), hm = new MB(), tl = new MB();
  const finish = (hp, tp, lh, bl, bw, legW, top, lower, foot) => {
    body.add(new Node(mb.build()));
    hm.shift(-hp[0], -hp[1], -hp[2]); const hd = body.add(new Node(hm.build())); hd.pos = hp.slice(); root.parts.head = hd;
    if (tp) { tl.shift(-tp[0], -tp[1], -tp[2]); const tn = body.add(new Node(tl.build())); tn.pos = tp.slice(); root.parts.tail = tn; }
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const lm = new MB(); animalLeg(lm, sz > 0, lh, legW, top, lower, foot);
      const leg = body.add(new Node(lm.build())); leg.pos = [sx * bw * 0.33, lh, sz * bl * 0.34]; root.parts.legs.push(leg);
    }
  };
  const evoSpikes = (y, z0, z1, n, h) => { if (!st) return; mb.glow(0.6); for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * i / (n - 1); segm(mb, [0, y - 0.05, z], [0, y + h * (0.7 + 0.3 * Math.sin(i)), z - 0.08], 0.06, 0, ec, 5, false); } mb.glow(0); };

  if (type === 'wolf') {
    const y0 = 0.58, belly = mixRGB(c, [0.92, 0.88, 0.8], 0.55);
    furTorso(mb, [[-0.62, 0.1, 0.1, y0 + 0.3], [-0.52, 0.2, 0.22, y0 + 0.27], [-0.34, 0.215, 0.23, y0 + 0.28], [-0.1, 0.18, 0.18, y0 + 0.31], [0.12, 0.215, 0.26, y0 + 0.27], [0.34, 0.22, 0.27, y0 + 0.3], [0.5, 0.17, 0.2, y0 + 0.38]], c, belly);
    furTorso(mb, [[0.3, 0.19, 0.24, y0 + 0.32], [0.44, 0.16, 0.19, y0 + 0.4], [0.56, 0.135, 0.15, y0 + 0.47], [0.64, 0.12, 0.13, y0 + 0.5]], c, belly); // neck
    tufts(mb, [-0.13, y0 + 0.42, 0.52], [0.13, y0 + 0.42, 0.52], 7, 0.18, light, 0.02);  // chest ruff
    tufts(mb, [0, y0 + 0.5, 0.4], [0, y0 + 0.48, -0.4], 9, 0.08, dark, 0.03);           // dark saddle line
    evoSpikes(y0 + 0.5, 0.35, -0.45, 6, 0.32);
    // head: cranium, tapering muzzle, jaw, ears, eyes, nose, fangs
    // one smooth skull-to-nose profile: broad cheeks, a clear stop, long tapering muzzle
    furTorso(hm, [[0.56, 0.09, 0.09, y0 + 0.5], [0.62, 0.145, 0.14, y0 + 0.51], [0.71, 0.165, 0.15, y0 + 0.5], [0.79, 0.125, 0.115, y0 + 0.475], [0.88, 0.085, 0.085, y0 + 0.455], [0.97, 0.065, 0.07, y0 + 0.445], [1.025, 0.038, 0.045, y0 + 0.443]], c, light);
    furTorso(hm, [[0.74, 0.08, 0.04, y0 + 0.4], [0.86, 0.062, 0.032, y0 + 0.392], [0.97, 0.035, 0.022, y0 + 0.39]], light, light); // lower jaw
    tufts(hm, [-0.15, y0 + 0.46, 0.66], [0.15, y0 + 0.46, 0.66], 6, 0.09, light, 0.02);           // cheek ruff
    hm.sphere(0, y0 + 0.455, 1.025, 0.038, 0.03, 0.03, 8, [0.06, 0.05, 0.05]);           // nose
    hm.box(0, y0 + 0.405, 0.99, 0.07, 0.008, 0.04, [0.15, 0.05, 0.06]);                   // mouth line
    for (const s of [-1, 1]) {
      segm(hm, [s * 0.025, y0 + 0.41, 0.96], [s * 0.025, y0 + 0.37, 0.97], 0.009, 0.001, [0.96, 0.94, 0.88], 4, false); // fangs
      eyeReal(hm, s * 0.085, y0 + 0.54, 0.83, 0.03, ec, s);
      hm.sphere(s * 0.07, y0 + 0.585, 0.8, 0.05, 0.018, 0.04, 6, dark);                    // brow
      // tall pointed ears with pink insides
      hm.setM(M4.trs(s * 0.09, y0 + 0.6, 0.66, -0.15, 0, s * -0.22, 1, 1, 0.5)); hm.cyl(0, 0, 0, 0.07, 0.004, 0.2, 8, c, true); hm.cyl(0, 0.01, 0.035, 0.045, 0.003, 0.16, 6, [0.85, 0.62, 0.62]); hm.setM(null); // flattened ears
    }
    // bushy tail hanging behind
    tl.setM(M4.trs(0, y0 + 0.36, -0.58, -2.3, 0, 0, 1, 1, 1));
    lathe(tl, [[0.0, 0.05, 0.05, c], [0.12, 0.08, 0.085, c], [0.3, 0.115, 0.12, c], [0.48, 0.11, 0.115, c], [0.62, 0.08, 0.085, light], [0.74, 0.02, 0.02, light]], 12, true, true);
    tl.setM(null);
    finish([0, 1.0, 0.5], [0, 0.96, -0.5], 0.58, 1.3, 0.5, 0.085, c, shade(c, 0.85), pawFoot(dark, 0.065, [0.85, 0.82, 0.75]));
  } else if (type === 'bear') {
    const y0 = 0.62, belly = shade(c, 0.78), muz = mixRGB(c, [0.75, 0.6, 0.45], 0.5);
    furTorso(mb, [[-0.78, 0.2, 0.2, y0 + 0.45], [-0.66, 0.44, 0.46, y0 + 0.45], [-0.36, 0.52, 0.52, y0 + 0.45], [-0.02, 0.5, 0.5, y0 + 0.45], [0.3, 0.5, 0.56, y0 + 0.5], [0.5, 0.42, 0.48, y0 + 0.55], [0.66, 0.28, 0.3, y0 + 0.55]], c, belly, 20);
    mb.sphere(0, y0 + 0.86, 0.22, 0.36, 0.22, 0.34, 12, c);                                  // shoulder hump
    tufts(mb, [-0.4, y0 + 0.2, 0.3], [0.4, y0 + 0.2, 0.3], 9, 0.14, shade(c, 0.85), 0.02);  // shaggy belly fringe
    tufts(mb, [-0.4, y0 + 0.22, -0.3], [0.4, y0 + 0.22, -0.3], 9, 0.12, shade(c, 0.85), 0.02);
    evoSpikes(y0 + 1.0, 0.45, -0.55, 7, 0.42);
    furTorso(mb, [[0.5, 0.42, 0.46, y0 + 0.55], [0.66, 0.34, 0.36, y0 + 0.58], [0.8, 0.27, 0.28, y0 + 0.6]], c, belly); // thick neck
    furTorso(hm, [[0.66, 0.18, 0.18, y0 + 0.62], [0.76, 0.29, 0.27, y0 + 0.62], [0.9, 0.3, 0.27, y0 + 0.6], [1.02, 0.2, 0.18, y0 + 0.55], [1.12, 0.14, 0.12, y0 + 0.5], [1.21, 0.1, 0.085, y0 + 0.5]], c, muz); // round skull into a short broad muzzle
    hm.sphere(0, y0 + 0.52, 1.22, 0.075, 0.055, 0.05, 9, [0.06, 0.05, 0.05]);              // nose
    segm(hm, [0, y0 + 0.4, 1.0], [0, y0 + 0.4, 1.14], 0.09, 0.07, shade(muz, 0.85), 10, false); // jaw
    for (const s of [-1, 1]) {
      hm.sphere(s * 0.22, y0 + 0.82, 0.8, 0.1, 0.1, 0.06, 10, c); hm.sphere(s * 0.22, y0 + 0.82, 0.83, 0.055, 0.055, 0.03, 8, shade(c, 0.55)); // round ears
      eyeReal(hm, s * 0.12, y0 + 0.66, 1.08, 0.035, ec, s);
      segm(hm, [s * 0.05, y0 + 0.4, 1.12], [s * 0.05, y0 + 0.35, 1.13], 0.014, 0.002, [0.95, 0.93, 0.85], 4, false);
    }
    tl.sphere(0, y0 + 0.55, -0.82, 0.09, 0.09, 0.08, 8, c);
    finish([0, 1.17, 0.55], [0, y0 + 0.55, -0.8], 0.62, 1.5, 0.95, 0.2, c, shade(c, 0.85), pawFoot(shade(c, 0.5), 0.12, [0.9, 0.88, 0.8]));
  } else if (type === 'boar') {
    const y0 = 0.42, belly = shade(c, 0.85), snout = hexRGB(0xc89080);
    furTorso(mb, [[-0.66, 0.16, 0.16, y0 + 0.36], [-0.56, 0.36, 0.36, y0 + 0.36], [-0.25, 0.42, 0.42, y0 + 0.37], [0.1, 0.42, 0.45, y0 + 0.4], [0.38, 0.38, 0.44, y0 + 0.42], [0.56, 0.26, 0.3, y0 + 0.4]], c, belly, 18);
    for (let i = 0; i < 16; i++) { const z = 0.48 - i * 0.07; segm(mb, [0, y0 + 0.8 - Math.max(0, -z) * 0.12, z], [0, y0 + 0.97 - Math.max(0, -z) * 0.2 + (i % 2) * 0.04, z - 0.05], 0.035, 0, dark, 4, false); } // bristle crest
    evoSpikes(y0 + 0.82, 0.45, -0.4, 6, 0.4);
    furTorso(hm, [[0.4, 0.22, 0.26, y0 + 0.42], [0.55, 0.25, 0.26, y0 + 0.4], [0.7, 0.19, 0.19, y0 + 0.35], [0.84, 0.14, 0.13, y0 + 0.31], [0.92, 0.125, 0.12, y0 + 0.3]], c, belly); // wedge-shaped head and snout
    hm.cyl(0, y0 + 0.3, 0.92, 0.12, 0.12, 0.02, 12, snout, true); hm.setM(M4.trs(0, y0 + 0.3, 0.93, Math.PI / 2, 0, 0, 1, 1, 1)); hm.cyl(0, 0, 0, 0.12, 0.12, 0.025, 12, snout, true); hm.setM(null); // snout disc
    for (const s of [-1, 1]) {
      hm.sphere(s * 0.04, y0 + 0.3, 0.95, 0.022, 0.03, 0.01, 6, [0.25, 0.12, 0.12]);        // nostrils
      segm(hm, [s * 0.1, y0 + 0.24, 0.86], [s * 0.19, y0 + 0.42, 0.98], 0.03, 0.004, [0.96, 0.93, 0.84], 6, false); // tusks
      eyeReal(hm, s * 0.15, y0 + 0.48, 0.78, 0.028, ec, s);
      segm(hm, [s * 0.15, y0 + 0.56, 0.52], [s * 0.24, y0 + 0.72, 0.42], 0.07, 0.01, dark, 6, false); // ears
    }
    tl.setM(M4.trs(0, y0 + 0.45, -0.66, -0.5, 0, 0, 1, 1, 1)); tl.cyl(0, 0, 0, 0.025, 0.015, 0.3, 5, dark); tufts(tl, [0, 0.3, 0], [0, 0.3, 0], 1, 0.08, dark); tl.setM(null);
    finish([0, 0.8, 0.3], [0, y0 + 0.45, -0.64], 0.42, 1.2, 0.7, 0.12, c, dark, hoofFoot([0.15, 0.12, 0.1], 0.07));
  } else if (type === 'deer') {
    const y0 = 0.88, belly = [0.95, 0.92, 0.85], ant = hexRGB(0xd8c8a8);
    furTorso(mb, [[-0.6, 0.12, 0.12, y0 + 0.22], [-0.5, 0.2, 0.22, y0 + 0.2], [-0.25, 0.21, 0.23, y0 + 0.2], [0.05, 0.19, 0.2, y0 + 0.22], [0.3, 0.21, 0.26, y0 + 0.2], [0.48, 0.17, 0.21, y0 + 0.25]], c, belly, 16);
    for (let k = 0; k < 8; k++) mb.sphere(((k % 2) - 0.5) * 0.22, y0 + 0.4, -0.3 + k * 0.08, 0.025, 0.01, 0.025, 5, [0.96, 0.94, 0.88]); // fawn spots
    furTorso(mb, [[0.34, 0.17, 0.2, y0 + 0.24], [0.46, 0.13, 0.16, y0 + 0.36], [0.56, 0.11, 0.12, y0 + 0.5], [0.63, 0.1, 0.1, y0 + 0.62]], c, belly); // long neck (lower)
    mb.sphere(0, y0 + 0.3, -0.58, 0.07, 0.1, 0.05, 8, [1, 1, 1]);                             // white tail
    evoSpikes(y0 + 0.42, 0.3, -0.4, 5, 0.3);
    segm(hm, [0, y0 + 0.55, 0.62], [0, y0 + 0.74, 0.76], 0.1, 0.09, c, 12, false);             // upper neck moves with the head
    furTorso(hm, [[0.72, 0.08, 0.09, y0 + 0.8], [0.78, 0.115, 0.115, y0 + 0.81], [0.86, 0.11, 0.1, y0 + 0.79], [0.96, 0.075, 0.075, y0 + 0.75], [1.06, 0.055, 0.058, y0 + 0.715], [1.11, 0.035, 0.04, y0 + 0.705]], c, belly); // slender skull and muzzle
    hm.sphere(0, y0 + 0.705, 1.1, 0.045, 0.035, 0.03, 8, [0.08, 0.06, 0.06]);
    segm(hm, [0, y0 + 0.66, 0.92], [0, y0 + 0.655, 1.06], 0.045, 0.03, belly, 8, false);       // chin
    for (const s of [-1, 1]) {
      eyeReal(hm, s * 0.09, y0 + 0.84, 0.9, 0.03, ec, s);
      hm.setM(M4.trs(s * 0.12, y0 + 0.9, 0.78, 0.2, 0, s * -1.1, 1, 1, 1)); hm.sphere(0, 0.08, 0, 0.055, 0.11, 0.02, 8, c); hm.sphere(0, 0.08, 0.012, 0.035, 0.08, 0.012, 6, [0.85, 0.7, 0.68]); hm.setM(null); // big ears
      // branching antlers
      const a0 = [s * 0.06, y0 + 0.9, 0.8], a1 = [s * 0.13, y0 + 1.15, 0.74], a2 = [s * 0.18, y0 + 1.38, 0.66], a3 = [s * 0.16, y0 + 1.58, 0.6];
      segm(hm, a0, a1, 0.024, 0.02, ant, 6); segm(hm, a1, a2, 0.02, 0.016, ant, 6); segm(hm, a2, a3, 0.016, 0.006, ant, 5, false);
      segm(hm, a1, [s * 0.1, y0 + 1.3, 0.88], 0.014, 0.004, ant, 5, false); segm(hm, a2, [s * 0.28, y0 + 1.52, 0.76], 0.013, 0.004, ant, 5, false);
      if (st) { hm.glow(0.6); segm(hm, a3, [s * 0.2, y0 + 1.72, 0.55], 0.01, 0, ec, 4, false); hm.glow(0); }
    }
    finish([0, 1.55, 0.72], null, 0.88, 1.1, 0.42, 0.06, c, shade(c, 0.85), hoofFoot([0.12, 0.1, 0.08], 0.05));
  } else if (type === 'rabbit') {
    const belly = [0.96, 0.94, 0.9];
    furTorso(mb, [[-0.32, 0.08, 0.08, 0.3], [-0.24, 0.22, 0.22, 0.3], [0.0, 0.21, 0.2, 0.3], [0.18, 0.15, 0.16, 0.36], [0.26, 0.08, 0.09, 0.42]], c, belly, 14);
    mb.sphere(0, 0.47, 0.3, 0.15, 0.14, 0.16, 12, c); mb.sphere(0, 0.42, 0.42, 0.08, 0.07, 0.07, 10, belly); // head + muzzle
    mb.sphere(0, 0.45, 0.47, 0.022, 0.018, 0.012, 6, [0.95, 0.6, 0.65]);
    for (const s of [-1, 1]) {
      eyeReal(mb, s * 0.085, 0.51, 0.39, 0.03, [0.3, 0.2, 0.1], s);
      mb.setM(M4.trs(s * 0.06, 0.58, 0.26, -0.3, 0, s * -0.18, 1, 1, 1)); mb.sphere(0, 0.18, 0, 0.045, 0.2, 0.025, 10, c); mb.sphere(0, 0.18, 0.012, 0.028, 0.16, 0.012, 8, [1, 0.72, 0.76]); mb.setM(null);
      mb.sphere(s * 0.13, 0.12, -0.12, 0.08, 0.12, 0.16, 10, c); mb.sphere(s * 0.12, 0.02, -0.02, 0.05, 0.03, 0.14, 8, belly); // haunches + big feet
      mb.sphere(s * 0.08, 0.06, 0.2, 0.035, 0.08, 0.04, 8, c);                                   // fore paws
    }
    mb.sphere(0, 0.36, -0.34, 0.08, 0.08, 0.08, 10, [1, 1, 1]);                                    // cotton tail
    body.add(new Node(mb.build()));
  }
  return root;
}
