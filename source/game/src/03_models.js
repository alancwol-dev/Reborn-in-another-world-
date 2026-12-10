// ============================================================================
//  MODELS — detailed low-poly characters, monsters, furniture, build pieces
// ============================================================================
function boxMesh(sx, sy, sz, col, yoff = 0) { return new MB().box(0, yoff, 0, sx, sy, sz, col).build(); }
function freeNode(n) { if (!n) return; if (n.mesh && !n.mesh.shared) freeMesh(n.mesh); for (const c of n.children) freeNode(c); }

// ---- humanoid ----
// opt: skin, hair, hairStyle(0 short,1 long,2 ponytail,3 spiky), eye, outfit, outfit2, accent, race, fem,
//      cls (fighter|archer|mage|beastmaster), role (npc shop role), armor {head,body,feet} tiers, weapon, weaponTier, hat, cape
// Rig: root → body(hips) → legs(thigh → shin) ; body → chest → head(lids, mouth, pony) / arms(upper → fore → weapon) / cape
function buildHumanoid(opt) {
  const _ps = MB.autoSmooth; MB.autoSmooth = true; try {
  const skin = hexRGB(opt.skin ?? 0xf0c8a0), hair = hexRGB(opt.hair ?? 0x4a2e1a), out = hexRGB(opt.outfit ?? 0x3a5a8a);
  const out2 = hexRGB(opt.outfit2 ?? 0x2a2a35), acc = hexRGB(opt.accent ?? 0xd8b04a), eye = hexRGB(opt.eye ?? 0x3a6ad0);
  const hairD = hair.map(v => v * 0.78), hairL = hair.map(v => Math.min(1, v * 1.25 + 0.05)), skinD = skin.map(v => v * 0.9);
  const arm = opt.armor || {}, cls = opt.cls, role = opt.role;
  const metal = t => hexRGB(TIERS[clamp(t, 0, MAX_TIER)].col).map(v => v * 0.8);
  const tierGlow = t => TIERS[clamp(t, 0, MAX_TIER)].glow ? hexRGB(TIERS[clamp(t, 0, MAX_TIER)].glow) : (t >= 5 ? hexRGB(0xff9030) : hexRGB(0x60e0ff));
  const leather = hexRGB(0x6a4428), boot = arm.feet != null ? (arm.feet >= 2 ? metal(arm.feet) : leather.map(v => v * 0.85)) : hexRGB(0x3a2a1e);
  const stitch = out.map(v => Math.min(1, v * 1.35 + 0.08));
  const root = new Node(), body = root.add(new Node());
  root.parts = {}; root.seed = Math.random() * 100;
  root.style = opt.weapon === 'bow' ? 'bow' : opt.weapon === 'staff' ? 'staff' : opt.weapon === 'whip' ? 'whip' : opt.weapon ? 'melee' : 'none';
  const tw = opt.fem ? 0.44 : 0.54;

  // ---------- legs: thigh (hip pivot) → shin (knee pivot) ----------
  for (const s of [-1, 1]) {
    const tm = new MB();
    tm.rbox(0, -0.5, 0, 0.24, 0.54, 0.26, out2, 0.75);
    tm.box(s * 0.118, -0.46, 0, 0.012, 0.42, 0.05, out2.map(v => v * 0.8));          // outer seam
    const thigh = body.add(new Node(tm.build())); thigh.pos = [s * 0.13, 0.92, 0];
    const sm = new MB();
    sm.rbox(0, -0.42, 0, 0.21, 0.44, 0.23, out2.map(v => v * 0.92), 0.75);
    sm.mat(arm.feet >= 2 ? 10 : 0);
    sm.rbox(0, -0.46, 0.02, 0.26, 0.3, 0.28, boot, 0.6);                               // boot shaft
    sm.rbox(0, -0.46, 0.1, 0.25, 0.13, 0.27, boot.map(v => v * 0.95), 0.75);              // toe cap
    sm.mat(0);
    sm.box(0, -0.47, 0.07, 0.27, 0.05, 0.38, boot.map(v => v * 0.55));                  // sole
    sm.box(0, -0.18, 0, 0.28, 0.06, 0.29, boot.map(v => Math.min(1, v * 1.15)));         // cuff
    sm.box(0, -0.37, 0.145, 0.16, 0.025, 0.01, boot.map(v => v * 0.6));                 // laces
    sm.box(0, -0.31, 0.145, 0.14, 0.025, 0.01, boot.map(v => v * 0.6));
    if (arm.feet >= 2) { sm.mat(10).rbox(0, -0.12, 0.12, 0.17, 0.17, 0.07, metal(arm.feet).map(v => v * 1.1), 0.75).mat(0); if (arm.feet >= 4) sm.glow(0.6).box(0, -0.05, 0.16, 0.05, 0.05, 0.01, tierGlow(arm.feet)).glow(0); }
    const shin = thigh.add(new Node(sm.build())); shin.pos = [0, -0.46, 0];
    root.parts[s < 0 ? 'legL' : 'legR'] = thigh; root.parts[s < 0 ? 'shinL' : 'shinR'] = shin;
  }

  // ---------- hips (body node) ----------
  let mb = new MB();
  mb.rbox(0, 0.76, 0, tw * 0.94, 0.3, 0.28, out2, 0.7);                              // pelvis
  mb.rbox(0, 0.86, 0, tw * 0.97, 0.1, 0.3, leather.map(v => v * 0.8), 0.55);           // belt
  mb.mat(10).bbox(0, 0.865, 0.15, 0.1, 0.09, 0.03, acc, 0.02).mat(0);                   // buckle
  mb.box(0, 0.88, 0.166, 0.04, 0.05, 0.01, acc.map(v => v * 0.5));
  mb.rbox(tw * 0.4, 0.74, 0.08, 0.13, 0.15, 0.1, leather, 0.65);                        // pouch
  mb.box(tw * 0.4, 0.86, 0.135, 0.13, 0.035, 0.02, leather.map(v => v * 0.75));
  if (opt.fem) { for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28 + 0.2, b = a + 0.3927, r0 = 0.24, r1 = 0.36 + (k % 2) * 0.012; mb.quad([Math.cos(a) * r0, 0.92, Math.sin(a) * r0 * 0.62], [Math.cos(b) * r0, 0.92, Math.sin(b) * r0 * 0.62], [Math.cos(b) * r1, 0.5, Math.sin(b) * r1 * 0.78], [Math.cos(a) * r1, 0.5, Math.sin(a) * r1 * 0.78], (k % 4 < 2 ? out : out.map(v => v * 0.9))); }
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28, b = (k + 1) / 16 * 6.28, r1 = 0.376; mb.quad([Math.cos(a) * r1, 0.5, Math.sin(a) * r1 * 0.78], [Math.cos(b) * r1, 0.5, Math.sin(b) * r1 * 0.78], [Math.cos(b) * r1, 0.54, Math.sin(b) * r1 * 0.78], [Math.cos(a) * r1, 0.54, Math.sin(a) * r1 * 0.78], acc); } }
  else { mb.rbox(0, 0.6, 0, tw * 1.04, 0.32, 0.31, out.map(v => v * 0.9), 0.6); mb.box(0, 0.6, 0, tw * 1.05, 0.03, 0.315, stitch); }
  if (cls === 'mage') { for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28, b = a + 0.628, r0 = 0.3, r1 = 0.47; mb.quad([Math.cos(a) * r0, 0.95, Math.sin(a) * r0 * 0.7], [Math.cos(b) * r0, 0.95, Math.sin(b) * r0 * 0.7], [Math.cos(b) * r1, -0.08, Math.sin(b) * r1 * 0.8], [Math.cos(a) * r1, -0.08, Math.sin(a) * r1 * 0.8], k % 2 ? out : out.map(v => v * 0.85));
      mb.quad([Math.cos(a) * r1, -0.08, Math.sin(a) * r1 * 0.8], [Math.cos(b) * r1, -0.08, Math.sin(b) * r1 * 0.8], [Math.cos(b) * r1, -0.01, Math.sin(b) * r1 * 0.8], [Math.cos(a) * r1, 0.17, Math.sin(a) * r1 * 0.8], acc); }
    mb.box(0, 0.12, 0.35, 0.12, 0.8, 0.02, acc); mb.rbox(0.24, 0.6, 0.22, 0.2, 0.26, 0.08, hexRGB(0x7a2a2a), 0.55); mb.box(0.24, 0.66, 0.265, 0.12, 0.16, 0.01, acc); }
  if (cls === 'fighter' || arm.body >= 2) { const pc = arm.body >= 2 ? metal(arm.body) : leather; mb.mat(arm.body >= 2 ? 10 : 0); for (const s of [-1, 0, 1]) mb.rbox(s * 0.16, 0.6, 0.12, 0.17, 0.26, 0.05, pc.map(v => v * (s ? 0.9 : 1)), 0.3); mb.mat(0); } // tassets
  if (role === 'weapon' || role === 'armor' || role === 'carpenter') { mb.rbox(0, 0.5, 0.16, 0.44, 0.48, 0.04, leather.map(v => v * 0.9), 0.2); }
  if (role === 'potion' || role === 'inn' || role === 'general') { mb.box(0, 0.48, 0.165, 0.42, 0.44, 0.02, [0.95, 0.94, 0.9]); mb.box(0, 0.86, 0.168, 0.44, 0.04, 0.02, acc); }
  body.mesh = mb.build();

  // ---------- chest (twists & breathes) ----------
  const CY = 0.95, chest = body.add(new Node()); chest.pos = [0, CY, 0];
  mb = new MB();
  mb.rbox(0, 0.92, 0, tw * 0.9, 0.3, 0.26, out, 0.7);                                // waist
  mb.rbox(0, 1.12, 0, tw, 0.38, 0.3, out, 0.65);                                         // rib cage
  if (opt.fem) { for (const s of [-1, 1]) mb.sphere(s * 0.09, 1.28, 0.11, 0.11, 0.1, 0.08, 7, out.map(v => v * 1.03)); }
  mb.box(0, 1.15, 0.151, 0.02, 0.3, 0.01, stitch);                                     // placket
  for (let k = 0; k < 3; k++) mb.box(0, 1.2 + k * 0.08, 0.158, 0.035, 0.035, 0.01, acc);
  mb.rbox(0, 1.4, 0, 0.17, 0.16, 0.17, skinD, 0.75);                                     // neck
  mb.rbox(0, 1.43, 0, tw * 0.78, 0.07, 0.29, out.map(v => v * 0.8), 0.65);              // collar
  if (arm.body != null || cls === 'fighter') {
    const t = arm.body ?? 1, pc = t >= 2 ? metal(t) : leather;
    mb.mat(t >= 2 ? 10 : 0).rbox(0, 1.06, 0.02, tw + 0.07, 0.43, 0.35, pc, 0.55);
    mb.box(0, 1.08, 0.185, tw + 0.08, 0.05, 0.02, pc.map(v => v * 0.75)); mb.box(0, 1.24, 0.19, 0.05, 0.22, 0.02, pc.map(v => Math.min(1, v * 1.15)));
    for (const s of [-1, 1]) mb.box(s * (tw / 2 - 0.04), 1.3, 0.186, 0.12, 0.03, 0.02, pc.map(v => v * 0.8));
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) mb.box(s * (tw / 2 + 0.03), 1.0 + k * 0.12, 0.0, 0.02, 0.03, 0.05, acc.map(v => v * 0.7)); // rivets
    mb.mat(0); if (t >= 4) { mb.glow(0.6).bbox(0, 1.3, 0.2, 0.12, 0.12, 0.02, tierGlow(t), 0.02).glow(0); if (t >= 6) { mb.glow(0.5); for (const s of [-1, 1]) mb.box(s * (tw / 2 + 0.04), 0.95, 0.05, 0.02, 0.5, 0.2, tierGlow(t)); mb.box(0, 1.47, 0.19, tw * 0.8, 0.03, 0.02, tierGlow(t)); mb.glow(0); } }
  }
  if (cls === 'archer') { mb.setM(M4.trs(0, 1.18, 0.17, 0, 0, 0.75, 1, 1, 1)); mb.box(0, -0.38, 0, 0.07, 0.78, 0.02, leather); mb.setM(null); mb.rbox(0, 1.04, 0.0, tw + 0.04, 0.36, 0.32, hexRGB(0x5a4a2a), 0.55);
    for (let k = 0; k < 4; k++) mb.box(-0.12 + k * 0.08, 1.05, 0.163, 0.012, 0.34, 0.01, hexRGB(0x3a2a1a));
    mb.setM(M4.trs(0.08, 1.0, -0.23, 0, 0, -0.35, 1, 1, 1)); mb.cyl(0, 0, 0, 0.11, 0.12, 0.6, 8, leather.map(v => v * 0.9)); mb.cyl(0, 0.6, 0, 0.125, 0.125, 0.04, 8, acc); mb.cyl(0, 0.05, 0, 0.125, 0.125, 0.04, 8, acc);
    for (let k = 0; k < 5; k++) { const ax = (k - 2) * 0.04; mb.box(ax, 0.6, (k % 2) * 0.04 - 0.02, 0.015, 0.3, 0.015, hexRGB(0x8a6a3e)); mb.tri([ax - 0.035, 0.82, (k % 2) * 0.04 - 0.02], [ax + 0.035, 0.82, (k % 2) * 0.04 - 0.02], [ax, 0.95, (k % 2) * 0.04 - 0.02], [0.95, 0.95, 0.95]); mb.tri([ax, 0.82, (k % 2) * 0.04 - 0.055], [ax, 0.82, (k % 2) * 0.04 + 0.015], [ax, 0.95, (k % 2) * 0.04 - 0.02], [0.85, 0.3, 0.3]); } mb.setM(null); }
  if (cls === 'mage') { mb.sphere(0, 1.42, 0, 0.36, 0.1, 0.25, 10, out.map(v => v * 0.75)); mb.glow(0.5).sphere(0, 1.36, 0.23, 0.045, 0.045, 0.03, 6, [0.6, 0.85, 1]).glow(0); for (const s of [-1, 1]) mb.box(s * 0.12, 1.1, 0.155, 0.03, 0.4, 0.01, acc); }
  if (cls === 'beastmaster') { const fur = hexRGB(0x9a7a5a); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.28; mb.sphere(Math.cos(a) * 0.29, 1.42, Math.sin(a) * 0.19, 0.13, 0.1, 0.13, 6, fur.map(v => v * (0.85 + (k % 3) * 0.1))); }
    for (let k = 0; k < 5; k++) { const a = -0.8 + k * 0.4; mb.cyl(Math.sin(a) * 0.16, 1.24 - Math.cos(a) * 0.05, 0.17, 0.025, 0, 0.1, 4, [0.95, 0.92, 0.85]); }
    mb.setM(M4.trs(0, 1.18, 0.16, 0, 0, -0.7, 1, 1, 1)); mb.box(0, -0.36, 0, 0.06, 0.74, 0.02, leather); mb.setM(null); }
  if (role === 'guild') { mb.box(0, 0.94, 0.16, 0.05, 0.5, 0.02, acc); mb.bbox(0, 1.3, 0.16, 0.14, 0.14, 0.02, hexRGB(0xd8b04a), 0.02); }
  if (role === 'weapon' || role === 'armor' || role === 'carpenter') { mb.rbox(0, 0.96, 0.16, 0.42, 0.44, 0.04, leather.map(v => v * 0.9), 0.2); for (const s of [-1, 1]) mb.box(s * 0.15, 1.38, 0.08, 0.04, 0.04, 0.2, leather.map(v => v * 0.7)); }
  if (role === 'potion' || role === 'inn' || role === 'general') { mb.box(0, 1.0, 0.165, 0.36, 0.3, 0.02, [0.95, 0.94, 0.9]); }
  mb.shift(0, -CY, 0); chest.mesh = mb.build();

  // cape (sways)
  if (opt.cape) { const cm = new MB(); const cc = hexRGB(opt.cape);
    for (let k = 0; k < 4; k++) { const y0 = -k * 0.24, y1 = y0 - 0.24, w0 = 0.3 + k * 0.016, w1 = w0 + 0.016, z0 = -k * 0.03, z1 = z0 - 0.03; cm.quad([-w0, y0, z0], [w0, y0, z0], [w1, y1, z1], [-w1, y1, z1], cc.map(v => v * (1 - k * 0.04))); cm.quad([-w0, y0, z0 + 0.012], [-w1, y1, z1 + 0.012], [w1, y1, z1 + 0.012], [w0, y0, z0 + 0.012], cc.map(v => v * 0.65)); }
    cm.box(0, -0.99, -0.13, 0.74, 0.06, 0.03, acc); cm.mat(10).sphere(0, 0.0, 0.04, 0.06, 0.06, 0.03, 6, acc).mat(0);
    const cape = chest.add(new Node(cm.build())); cape.pos = [0, 1.42 - CY, -0.17]; root.parts.cape = cape; }

  // ---------- head ----------
  const head = chest.add(new Node()); head.pos = [0, 1.52 - CY, 0]; root.parts.head = head;
  mb = new MB();
  // a well-rounded head; face details are laid onto its curved front
  const HR = 0.7, HLO = 1 - HR;
  const faceZ = (x, y) => { const u = x / 0.25, v = (y - 0.25) / 0.25, du = u - clamp(u, -HLO, HLO), dv = v - clamp(v, -HLO, HLO); return (HLO + Math.sqrt(Math.max(0, HR * HR - du * du - dv * dv))) * 0.23; };
  const decal = (m, x, y, w, hh, dz, col, n = 4, yo = 0) => { for (let c = 0; c < n; c++) { const cx = x - w / 2 + (c + 0.5) * w / n; m.box(cx, y, faceZ(cx, y + yo + hh / 2) + dz, w / n + 0.003, hh, 0.008, col); } };
  mb.rbox(0, 0, 0, 0.5, 0.5, 0.46, skin, HR, 6);
  // jaw & chin taper the head into an egg shape
  mb.rbox(0, -0.05, -0.01, 0.36, 0.2, 0.38, skin, 0.85, 4);
  for (const s of [-1, 1]) mb.sphere(s * 0.13, 0.16, 0.13, 0.07, 0.05, 0.06, 7, skin);   // cheekbones
  // human eyes: white, iris, pupil, catch-light, upper lid crease, lower lash, brows
  for (const s of [-1, 1]) {
    decal(mb, s * 0.105, 0.222, 0.1, 0.056, 0.002, [0.95, 0.94, 0.92]);
    decal(mb, s * 0.105, 0.222, 0.052, 0.054, 0.005, eye, 2);
    decal(mb, s * 0.105, 0.222, 0.052, 0.022, 0.006, eye.map(v => Math.min(1, v * 1.3 + 0.08)), 2);
    decal(mb, s * 0.105, 0.236, 0.024, 0.026, 0.008, [0.04, 0.03, 0.03], 1);
    decal(mb, s * 0.105 + 0.012, 0.252, 0.012, 0.012, 0.01, [1, 1, 1], 1);
    decal(mb, s * 0.105, 0.274, 0.112, 0.013, 0.006, hairD.map(v => v * 0.45));          // upper lash line
    decal(mb, s * 0.105, 0.29, 0.1, 0.01, 0.004, skin.map(v => v * 0.86));               // lid crease
    decal(mb, s * 0.105, 0.216, 0.08, 0.007, 0.004, skin.map(v => v * 0.82));            // lower lid
    for (let c = 0; c < 4; c++) { const cx = s * 0.105 + (c - 1.5) * 0.03, arch = 0.008 * Math.cos((c - 1.5) * 0.9); decal(mb, cx, 0.318 + arch - (c - 1.5) * s * 0.004, 0.032, opt.fem ? 0.014 : 0.022, 0.005, hairD.map(v => v * 0.8), 1); }
    if (opt.fem) decal(mb, s * 0.15, 0.13, 0.07, 0.03, 0.003, mixRGB(skin, [1, 0.55, 0.55], 0.35));
  }
  // nose: bridge, tip, wings and nostrils
  const nz = faceZ(0, 0.17);
  mb.rbox(0, 0.13, nz - 0.03, 0.05, 0.13, 0.06, skin.map(v => v * 0.97), 0.8);
  mb.sphere(0, 0.135, nz + 0.025, 0.03, 0.025, 0.025, 7, skin.map(v => v * 0.98));
  for (const s of [-1, 1]) { mb.sphere(s * 0.025, 0.128, nz + 0.012, 0.018, 0.016, 0.016, 6, skin.map(v => v * 0.95)); mb.box(s * 0.016, 0.118, nz + 0.012, 0.01, 0.006, 0.01, skin.map(v => v * 0.75)); }
  // ears on humans sit level with eyes and nose
  head.add(new Node(mb.build()));
  // blink lids + lips as tiny animated parts
  const lm = new MB(); for (const s of [-1, 1]) decal(lm, s * 0.105, -0.058, 0.104, 0.058, 0.012, skin.map(v => v * 0.94), 4, 0.28);
  const lids = head.add(new Node(lm.build())); lids.pos = [0, 0.28, 0]; lids.visible = false; root.parts.lids = lids;
  const lipC = mixRGB(skin, [0.75, 0.32, 0.32], opt.fem ? 0.5 : 0.28), mz = faceZ(0, 0.085);
  const mm = new MB(); mm.rbox(0, 0.0, -0.006, 0.075, 0.015, 0.018, lipC, 0.8); mm.rbox(0, -0.022, -0.008, 0.065, 0.02, 0.02, lipC.map(v => Math.min(1, v * 1.08)), 0.8); mm.box(0, -0.002, 0.003, 0.07, 0.004, 0.01, lipC.map(v => v * 0.6));
  const mouth = head.add(new Node(mm.build())); mouth.pos = [0, 0.085, mz]; root.parts.mouth = mouth;
  // hair
  mb = new MB();
  mb.rbox(0, 0.27, -0.045, 0.6, 0.33, 0.57, hair, 0.9, 6);                              // crown, clear of the forehead
  mb.rbox(0, -0.1, -0.15, 0.56, 0.5, 0.24, hair, 0.85, 5);                              // back
  for (const s of [-1, 1]) { mb.sphere(s * 0.262, 0.2, 0.0, 0.06, 0.24, 0.2, 9, hair); mb.sphere(s * 0.235, 0.12, 0.13, 0.04, 0.2, 0.06, 7, hairD); } // side locks framing the face
  for (let k = 0; k < 7; k++) { const x = -0.24 + k * 0.08, len = 0.03 + ((k * 7) % 3) * 0.018, fz = faceZ(x, 0.42) + 0.02; mb.tri([x - 0.055, 0.44, fz], [x + 0.055, 0.44, fz], [x + 0.01, 0.42 - len, fz + 0.005], k % 2 ? hair : hairL); }
  mb.rbox(0, 0.36, 0.18, 0.56, 0.1, 0.12, hair, 0.75);
  for (const s of [-1, 1]) { mb.tri([s * 0.272, 0.28, 0.21], [s * 0.272, 0.28, 0.07], [s * 0.25, -0.14, 0.17], hair); mb.tri([s * 0.268, 0.3, 0.12], [s * 0.268, 0.3, -0.05], [s * 0.26, -0.18, 0.04], hairD); }
  mb.box(0, 0.4, 0.12, 0.3, 0.02, 0.02, hairL);                                         // shine streak
  mb.setM(M4.trs(0.04, 0.48, 0.04, 0.3, 0, -0.3, 1, 1, 1)); mb.cyl(0, 0, 0, 0.03, 0, 0.18, 3, hair); mb.setM(null); // ahoge
  if (opt.hairStyle === 1) { mb.rbox(0, -0.6, -0.22, 0.54, 0.66, 0.13, hair, 0.65); for (const s of [-1, 1]) mb.rbox(s * 0.25, -0.46, 0.06, 0.09, 0.48, 0.13, hair, 0.75); for (let k = 0; k < 5; k++) mb.tri([-0.24 + k * 0.12, -0.58, -0.22], [-0.12 + k * 0.12, -0.58, -0.22], [-0.18 + k * 0.12, -0.74, -0.24], hairD); }
  if (opt.hairStyle === 3) for (let k = 0; k < 9; k++) { const a = k / 9 * 3.2 - 1.6; mb.setM(M4.trs(Math.sin(a) * 0.19, 0.42, -0.05 + Math.cos(a) * 0.09, -0.5 + Math.cos(a) * 0.3, 0, -a * 0.6, 1, 1, 1)); mb.cyl(0, 0, 0, 0.08, 0, 0.28, 5, k % 2 ? hair : hairL); }
  mb.setM(null);
  // ears
  const r = RACES[opt.race || 'human'], inner = [0.98, 0.7, 0.75];
  if (r.ears === 'cat' || r.ears === 'fox' || r.ears === 'wolf') {
    const sz = r.ears === 'fox' ? 1.3 : r.ears === 'wolf' ? 1.15 : 1;
    for (const s of [-1, 1]) { mb.setM(M4.trs(s * 0.17, 0.42, 0, 0, 0, s * -0.2, sz, sz, sz)); mb.cyl(0, 0, 0, 0.11, 0, 0.26, 5, hair); mb.cyl(0, 0.01, 0.04, 0.065, 0, 0.18, 4, r.ears === 'fox' ? [1, 1, 1] : inner); mb.cyl(0, 0.2, 0, 0.03, 0, 0.07, 3, hairD); mb.setM(null); }
  }
  if (r.ears === 'rabbit') for (const s of [-1, 1]) { mb.setM(M4.trs(s * 0.11, 0.44, -0.02, -0.18, 0, s * -0.15, 1, 1, 1)); mb.rbox(0, 0, 0, 0.12, 0.6, 0.07, hair, 0.75); mb.box(0, 0.08, 0.036, 0.06, 0.42, 0.01, inner); mb.setM(null); }
  if (r.ears === null && !opt.noEars) for (const s of [-1, 1]) { mb.rbox(s * 0.255, 0.14, 0.0, 0.05, 0.15, 0.1, skin, 0.85); mb.box(s * 0.275, 0.17, 0.0, 0.01, 0.07, 0.04, skin.map(v => v * 0.8)); }
  // headgear
  if (arm.head != null) { const hc = arm.head >= 2 ? metal(arm.head) : leather; mb.mat(arm.head >= 2 ? 10 : 0); mb.rbox(0, 0.2, -0.02, 0.62, 0.38, 0.58, hc, 0.75); mb.box(0, 0.24, 0.28, 0.6, 0.07, 0.04, hc.map(v => v * 0.8)); for (const s of [-1, 1]) mb.rbox(s * 0.29, -0.14, 0.02, 0.06, 0.38, 0.42, hc, 0.65);
    if (arm.head >= 3) { mb.rbox(0, 0.55, -0.05, 0.08, 0.22, 0.48, hc.map(v => v * 1.1), 0.65); if (arm.head >= 4) mb.glow(0.6).bbox(0, 0.3, 0.3, 0.08, 0.08, 0.02, tierGlow(arm.head), 0.02).glow(0); if (arm.head >= 6) { mb.mat(10); for (const s of [-1, 1]) { mb.setM(M4.trs(s * 0.3, 0.35, -0.05, 0, 0, s * -0.6, 1, 1, 1)); mb.cyl(0, 0, 0, 0.06, 0, 0.4, 6, hc); } mb.setM(null); } } mb.mat(0); }
  else if (opt.hat === 'wizard') { mb.cyl(0, 0.42, 0, 0.47, 0.47, 0.05, 14, out.map(v => v * 0.85)); mb.cyl(0, 0.46, 0, 0.27, 0.16, 0.36, 12, out); mb.setM(M4.trs(0, 0.81, -0.02, -0.45, 0, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.16, 0.06, 0.24, 10, out); mb.setM(M4.trs(0, 0.95, -0.12, -1.0, 0, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.07, 0, 0.22, 8, out); mb.setM(null); mb.box(0, 0.47, 0, 0.56, 0.07, 0.56, acc); mb.glow(0.5).sphere(0.18, 0.54, 0.2, 0.05, 0.05, 0.05, 6, [1, 0.95, 0.5]).glow(0); }
  else if (opt.hat === 'hood') { mb.rbox(0, 0.1, -0.05, 0.64, 0.54, 0.58, out.map(v => v * 0.9), 0.8); mb.cyl(0, 0.3, -0.31, 0.13, 0.02, 0.28, 5, out.map(v => v * 0.9)); mb.box(0, 0.34, 0.28, 0.5, 0.05, 0.03, out.map(v => v * 0.7)); }
  else if (opt.hat === 'bandana') { mb.rbox(0, 0.3, -0.01, 0.6, 0.11, 0.56, hexRGB(0xb03030), 0.65); for (let k = 0; k < 4; k++) mb.box(-0.21 + k * 0.14, 0.35, 0.28, 0.04, 0.04, 0.01, [0.95, 0.9, 0.8]); mb.tri([0, 0.32, -0.28], [0.12, 0.2, -0.36], [-0.05, 0.1, -0.34], hexRGB(0xb03030)); }
  head.add(new Node(mb.build()));
  // ponytail (sways)
  if (opt.hairStyle === 2) { const pm = new MB(); pm.rbox(0, -0.04, 0, 0.15, 0.1, 0.11, acc, 0.65); pm.sphere(0, -0.28, -0.05, 0.13, 0.3, 0.11, 8, hair); pm.sphere(0, -0.5, -0.07, 0.1, 0.16, 0.08, 6, hairL); pm.cyl(0, -0.72, -0.08, 0.075, 0.0, 0.24, 6, hairD);
    const pt = head.add(new Node(pm.build())); pt.pos = [0, 0.32, -0.31]; root.parts.pony = pt; }
  // tail (on the hips)
  if (r.tail) {
    const tm = new MB();
    if (r.tail === 'cat') { for (let k = 0; k < 6; k++) tm.sphere(0, k * 0.11, -k * 0.02, 0.055, 0.07, 0.055, 6, k === 5 ? hairL : hair); }
    if (r.tail === 'fox') { tm.sphere(0, 0.28, 0, 0.17, 0.36, 0.17, 8, hair); tm.sphere(0, 0.62, 0, 0.12, 0.14, 0.12, 7, [1, 1, 1]); }
    if (r.tail === 'wolf') { tm.sphere(0, 0.26, 0, 0.13, 0.32, 0.13, 8, hair); tm.sphere(0, 0.52, 0, 0.09, 0.1, 0.09, 6, hairD); }
    if (r.tail === 'puff') tm.sphere(0, 0, 0, 0.13, 0.13, 0.13, 8, [1, 1, 1]);
    const tail = body.add(new Node(tm.build())); tail.pos = [0, 0.82, -0.17]; tail.rot = [r.tail === 'puff' ? 0 : -1.0, 0, 0]; root.parts.tail = tail;
  }

  // ---------- arms: upper (shoulder pivot) → forearm (elbow pivot) ----------
  for (const s of [-1, 1]) {
    const um = new MB();
    um.rbox(0, -0.4, 0, 0.17, 0.44, 0.19, out, 0.75); um.sphere(-s * 0.02, -0.03, 0, 0.1, 0.09, 0.1, 9, out); // deltoid
    um.box(0, -0.12, 0, 0.18, 0.025, 0.2, stitch);
    if (cls === 'fighter' || arm.body >= 2) { const pc = metal(arm.body ?? 2); um.mat(10).sphere(s * 0.02, -0.02, 0, 0.14, 0.11, 0.15, 10, pc); um.rbox(s * 0.02, -0.12, 0, 0.24, 0.045, 0.25, pc.map(v => v * 0.75), 0.65); um.mat(0); if ((arm.body ?? 0) >= 4) um.glow(0.6).box(s * 0.12, 0.04, 0.05, 0.04, 0.04, 0.04, tierGlow(arm.body)).glow(0); }
    if (cls === 'beastmaster') um.rbox(0, -0.3, 0, 0.19, 0.06, 0.21, hexRGB(0x9a7a5a), 0.75);
    const upper = chest.add(new Node(um.build())); upper.pos = [s * (tw / 2 + 0.08), 1.42 - CY, 0];
    const fm = new MB();
    fm.rbox(0, -0.3, 0, 0.15, 0.34, 0.17, cls === 'mage' ? out.map(v => v * 0.9) : skin, 0.75);
    if (cls === 'mage') { fm.cyl(0, -0.26, 0, 0.13, 0.18, 0.3, 8, out.map(v => v * 0.92)); fm.cyl(0, -0.27, 0, 0.18, 0.185, 0.03, 8, acc); }
    if (cls === 'archer' || cls === 'beastmaster' || arm.body != null) { const bc = arm.body >= 2 ? metal(arm.body) : leather; fm.mat(arm.body >= 2 ? 10 : 0).rbox(0, -0.3, 0, 0.18, 0.2, 0.2, bc, 0.65).mat(0); fm.box(0, -0.2, 0, 0.19, 0.02, 0.21, bc.map(v => v * 0.7)); }
    fm.rbox(0, -0.46, 0.01, 0.14, 0.16, 0.15, skin, 0.75);                                // hand
    fm.rbox(-s * 0.075, -0.4, 0.05, 0.05, 0.1, 0.06, skin.map(v => v * 0.95), 0.75);       // thumb
    fm.box(0, -0.47, 0.075, 0.12, 0.05, 0.03, skin.map(v => v * 0.9));                   // knuckles
    const fore = upper.add(new Node(fm.build())); fore.pos = [0, -0.38, 0];
    root.parts[s < 0 ? 'armL' : 'armR'] = upper; root.parts[s < 0 ? 'foreL' : 'foreR'] = fore;
  }
  root.parts.body = body; root.parts.chest = chest;
  // human proportions: ~7 heads tall
  head.scl = [0.6, 0.66, 0.64]; head.pos[1] += 0.01;
  for (const k of ['legL', 'legR']) root.parts[k].scl = [0.94, 1.17, 0.96];
  for (const k of ['armL', 'armR']) root.parts[k].scl = [0.9, 1.02, 0.92];
  root.hipLift = 0.156; body.pos[1] = root.hipLift;
  if (opt.weapon) setWeapon(root, opt.weapon, opt.weaponTier || 1);
  if (opt.shield != null) setShield(root, opt.shield);
  return root;
  } finally { MB.autoSmooth = _ps; }
}
function weaponMesh(type, tier) {
  const _ps = MB.autoSmooth; MB.autoSmooth = true; try {
  const mc = hexRGB(TIERS[clamp(tier, 0, MAX_TIER)].col), wood = hexRGB(0x6b4a2e), gold = hexRGB(0xd8b04a), mb = new MB();
  const gem = TIERS[clamp(tier, 0, MAX_TIER)].glow ? hexRGB(TIERS[clamp(tier, 0, MAX_TIER)].glow) : tier >= 5 ? hexRGB(0xff9030) : tier >= 4 ? hexRGB(0x60e0ff) : tier >= 3 ? hexRGB(0xe04050) : null;
  if (type === 'sword') {
    mb.cyl(0, -0.15, 0, 0.035, 0.035, 0.26, 7, hexRGB(0x3a2a1e)); for (let k = 0; k < 4; k++) mb.cyl(0, -0.13 + k * 0.06, 0, 0.04, 0.04, 0.015, 7, hexRGB(0x5a4a3a));
    mb.mat(10).sphere(0, -0.17, 0, 0.05, 0.05, 0.05, 7, gold);
    mb.rbox(0, 0.08, 0, 0.36, 0.06, 0.08, gold, 0.4); for (const s of [-1, 1]) mb.sphere(s * 0.18, 0.11, 0, 0.035, 0.035, 0.035, 5, gold); mb.mat(0); if (gem) mb.glow(0.7).box(0, 0.09, 0.045, 0.05, 0.05, 0.02, gem).glow(0);
    mb.mat(10); const L = 0.95;
    // diamond-section blade: two bevelled halves with a fuller groove
    for (const z of [-1, 1]) { mb.quad([-0.05, 0.14, 0], [0, 0.14, z * 0.016], [0, 0.14 + L, z * 0.016], [-0.05, 0.14 + L, 0], mc.map(v => v * (z > 0 ? 1 : 0.85))); mb.quad([0, 0.14, z * 0.016], [0.05, 0.14, 0], [0.05, 0.14 + L, 0], [0, 0.14 + L, z * 0.016], mc.map(v => Math.min(1, v * (z > 0 ? 1.12 : 0.95)))); mb.tri([-0.05, 0.14 + L, 0], [0, 0.14 + L, z * 0.016], [0, 0.32 + L, 0], mc); mb.tri([0, 0.14 + L, z * 0.016], [0.05, 0.14 + L, 0], [0, 0.32 + L, 0], mc.map(v => Math.min(1, v * 1.1))); }
    mb.box(0, 0.16, 0, 0.012, L * 0.7, 0.036, mc.map(v => v * 0.6)); mb.mat(0);
    if (tier >= 4) mb.glow(0.35).box(0, 0.25, 0.018, 0.02, 0.8, 0.004, gem).glow(0);
  }
  if (type === 'bow') { mb.setM(M4.trs(0, 0.4, 0, 0, Math.PI / 2, 0, 1, 1, 1)); for (let i = 0; i < 10; i++) { const a0 = -1 + (i + 0.5) / 10 * 2; mb.rbox(Math.cos(a0 * 0.9) * 0.18 - 0.18, a0 * 0.64 - 0.07, 0, 0.055, 0.15, 0.055, i === 4 || i === 5 ? hexRGB(0x3a2a1e) : mixRGB(wood, mc, 0.45), 0.4); }
    mb.mat(10); for (const s of [-1, 1]) mb.cyl(Math.cos(0.9) * 0.18 - 0.18, s * 0.64 - (s > 0 ? 0 : 0.06), 0, 0.03, 0.01, 0.06, 5, gold); mb.mat(0);
    if (gem) mb.glow(0.7).sphere(0, 0, 0.0, 0.05, 0.05, 0.05, 6, gem).glow(0); mb.box(0.02, -0.64, 0, 0.008, 1.28, 0.008, [0.95, 0.95, 0.95]); mb.setM(null); }
  if (type === 'staff') { mb.cyl(0, -0.55, 0, 0.035, 0.045, 1.7, 7, wood); for (let k = 0; k < 6; k++) mb.cyl(0, -0.45 + k * 0.08, 0, 0.042, 0.042, 0.02, 7, wood.map(v => v * 0.7)); mb.mat(10); for (let k = 0; k < 3; k++) mb.cyl(0, -0.2 + k * 0.35, 0, 0.05, 0.05, 0.05, 7, gold); for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28; mb.setM(M4.trs(Math.cos(a) * 0.06, 1.05, Math.sin(a) * 0.06, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4, 1, 1, 1)); mb.cyl(0, 0, 0, 0.025, 0.01, 0.3, 5, gold); } mb.setM(null); mb.mat(0);
    mb.glow(0.9).sphere(0, 1.25, 0, 0.12, 0.12, 0.12, 9, gem || mc).glow(0); mb.glow(0.4).sphere(0, 1.25, 0, 0.17, 0.17, 0.17, 7, (gem || mc).map(v => v * 0.6)).glow(0); }
  if (type === 'whip') { mb.cyl(0, -0.15, 0, 0.04, 0.04, 0.3, 7, wood); mb.mat(10).cyl(0, 0.15, 0, 0.05, 0.03, 0.05, 7, gold).mat(0); for (let i = 0; i < 12; i++) mb.rbox(0, 0.2 + i * 0.11, Math.sin(i * 0.6) * 0.12, 0.035 - i * 0.0018, 0.13, 0.035 - i * 0.0018, mixRGB(hexRGB(0x5a3a22), mc, 0.35), 0.5); if (gem) mb.glow(0.7).sphere(0, -0.32, 0, 0.05, 0.05, 0.05, 6, gem).glow(0); }
  return mb.build();
  } finally { MB.autoSmooth = _ps; }
}
function setWeapon(model, type, tier) {
  const p = model.parts;
  if (p.weapon) { for (const f of [p.foreL, p.foreR]) f.children = f.children.filter(c => c !== p.weapon); freeNode(p.weapon); }
  const w = new Node(weaponMesh(type, tier)); w.pos = [0, -0.46, 0.06]; w.rot = [Math.PI / 2, 0, 0];
  let hand = p.foreR;
  if (type === 'bow') { w.rot = [0, 0, 0]; w.pos = [0, -0.44, 0.1]; hand = p.foreL; }
  hand.add(w); p.weapon = w;
  model.style = type === 'bow' ? 'bow' : type === 'staff' ? 'staff' : type === 'whip' ? 'whip' : 'melee';
}

// ---- animation ----
const easeO = x => 1 - (1 - x) * (1 - x), easeI = x => x * x, sm01 = x => x * x * (3 - 2 * x);
const aSeg = (a, a0, a1) => clamp((a - a0) / (a1 - a0), 0, 1);
function animHumanoid(m, walk, phase, attackT) {
  const p = m.parts, t = R.time, sd = m.seed || 0;
  if (!p.chest) return;
  const s = Math.sin(phase), c = Math.cos(phase), idle = 1 - walk, run = clamp((walk - 0.5) * 2, 0, 1);
  // ---- legs: swing with knee bend on the recovery stroke ----
  const amp = 0.55 + 0.25 * run;
  const legA = s * amp * walk, legB = -legA;
  p.legL.rot[0] = legA; p.legR.rot[0] = legB;
  p.shinL.rot[0] = walk * (0.1 + (0.75 + 0.5 * run) * Math.max(0, -c)) + idle * 0.03;
  p.shinR.rot[0] = walk * (0.1 + (0.75 + 0.5 * run) * Math.max(0, c)) + idle * 0.03;
  p.legL.rot[2] = -0.02; p.legR.rot[2] = 0.02;
  // ---- hips & spine ----
  const breathe = Math.sin(t * 2.1 + sd), shift = Math.sin(t * 0.37 + sd * 2);
  p.body.pos[1] = (m.hipLift || 0) + Math.abs(s) * (0.05 + 0.04 * run) * walk - walk * 0.03 + breathe * 0.006 * idle;
  p.body.pos[0] = shift * 0.02 * idle;
  p.body.rot[1] = s * 0.1 * walk; p.body.rot[2] = -c * 0.035 * walk + shift * 0.025 * idle;
  const ch = p.chest;
  ch.rot = [0.06 * walk + 0.1 * run, -s * 0.16 * walk, c * 0.03 * walk - shift * 0.02 * idle];
  ch.scl = [1 + breathe * 0.012 * idle, 1 + breathe * 0.01 * idle, 1 + breathe * 0.02 * idle];
  // ---- arms swing opposite the legs, elbows soften ----
  p.armL.rot = [-legA * 0.85, 0, -0.1 - 0.03 * breathe * idle]; p.armR.rot = [-legB * 0.85, 0, 0.1 + 0.03 * breathe * idle];
  p.foreL.rot = [-0.18 - 0.35 * walk - 0.4 * run - Math.max(0, legA) * 0.5, 0, 0]; p.foreR.rot = [-0.18 - 0.35 * walk - 0.4 * run - Math.max(0, legB) * 0.5, 0, 0];
  if (m.sprint && walk > 0.5) { ch.rot[0] += 0.16; p.armL.rot[0] *= 1.35; p.armR.rot[0] *= 1.35; p.foreL.rot[0] -= 0.5; p.foreR.rot[0] -= 0.5; p.legL.rot[0] *= 1.15; p.legR.rot[0] *= 1.15; }
  // ---- head: stabilise against the spine, idle glances ----
  const glance = Math.sin(t * 0.31 + sd) * Math.sin(t * 0.13 + sd * 3);
  p.head.rot = [Math.sin(t * 0.9 + sd) * 0.04 * idle - 0.04 * run, s * 0.12 * walk + glance * 0.45 * idle, -ch.rot[2] * 0.5];
  // blink every few seconds; half-close when hurt
  const bt = (t + sd * 7) % 3.9;
  p.lids.visible = bt < 0.13 || (bt > 0.3 && bt < 0.4 && (sd | 0) % 3 === 0);
  p.lids.scl = [1, 1, 1];
  p.mouth.scl = [1, 1, 1];
  // ---- secondary motion ----
  if (p.tail) { p.tail.rot[1] = Math.sin(phase * 0.5 + t * 2) * 0.45; p.tail.rot[0] = -1.0 + Math.sin(t * 1.3 + sd) * 0.12 - run * 0.3; }
  if (p.cape) { p.cape.rot[0] = 0.14 + walk * 0.4 + run * 0.35 + Math.sin(t * 3 + phase) * 0.05 + Math.sin(t * 7.3) * 0.02 * walk; p.cape.rot[2] = Math.sin(t * 1.7 + sd) * 0.04 - ch.rot[1] * 0.4; }
  if (p.pony) { p.pony.rot[0] = 0.15 + walk * 0.25 + Math.abs(s) * 0.15 * walk; p.pony.rot[2] = Math.sin(phase) * 0.18 * walk + Math.sin(t * 1.1 + sd) * 0.05; }
  // ---- attacks, one style per weapon ----
  if (attackT > 0) {
    const a = 1 - attackT, st = m.style;
    p.mouth.scl = [1.1, 2.2, 1];
    if (st === 'melee') {
      const wind = easeO(aSeg(a, 0, 0.22)), cut = sm01(aSeg(a, 0.22, 0.6)), rec = aSeg(a, 0.6, 1);
      p.armR.rot = [lerp(lerp(-legB * 0.85, -2.7, wind), 0.35, cut) * (1 - rec * 0.6), lerp(0, -0.4, cut), lerp(lerp(0.1, 0.75, wind), -0.55, cut) * (1 - rec)];
      p.foreR.rot = [lerp(-1.2 * wind, -0.15, cut), 0, 0];
      ch.rot[1] += lerp(0.5 * wind, -0.65, cut) * (1 - rec); ch.rot[0] += 0.18 * cut * (1 - rec);
      p.armL.rot = [-0.6 * wind - 0.3 * cut, 0, -0.5 * (wind + cut) * (1 - rec)];
      p.body.rot[1] += -0.2 * cut * (1 - rec);
      p.legL.rot[0] -= 0.35 * cut * (1 - rec); p.legR.rot[0] += 0.25 * cut * (1 - rec); p.shinR.rot[0] += 0.3 * cut * (1 - rec);
    } else if (st === 'bow') {
      const draw = easeO(aSeg(a, 0, 0.45)), rel = aSeg(a, 0.5, 0.62), rec = aSeg(a, 0.62, 1), k = (1 - rec);
      ch.rot[1] += 0.55 * k; p.head.rot[1] -= 0.45 * k;
      p.armL.rot = [-1.55 * k, -0.15, -0.15 * k];
      p.foreL.rot = [-0.05, 0, 0];
      p.armR.rot = [-1.45 * k, 0, lerp(0.2, -0.9, draw) * (1 - rel) * k + 0.1];
      p.foreR.rot = [lerp(-0.2, -2.3, draw) * (1 - rel * 0.85) * k, 0, 0];
      p.legL.rot[0] -= 0.25 * k; p.legR.rot[0] += 0.2 * k;
    } else if (st === 'staff') {
      const raise = easeO(aSeg(a, 0, 0.35)), thrust = sm01(aSeg(a, 0.35, 0.6)), rec = aSeg(a, 0.6, 1), k = 1 - rec;
      p.armR.rot = [lerp(-0.6 * raise - 1.6 * raise, -1.4, thrust) * k, 0, 0.2 * k];
      p.foreR.rot = [lerp(-0.9 * raise, -0.15, thrust) * k, 0, 0];
      p.armL.rot = [lerp(-0.5, -1.7, thrust) * k, 0, lerp(-0.3, -0.35, thrust) * k];
      p.foreL.rot = [-0.5 * k, 0, 0];
      ch.rot[0] += lerp(-0.12 * raise, 0.18, thrust) * k; p.head.rot[0] -= 0.1 * raise * k;
      p.legR.rot[0] += 0.25 * thrust * k; p.legL.rot[0] -= 0.3 * thrust * k;
    } else if (st === 'whip') {
      const up = easeO(aSeg(a, 0, 0.3)), crack = sm01(aSeg(a, 0.3, 0.55)), rec = aSeg(a, 0.55, 1), k = 1 - rec;
      p.armR.rot = [lerp(-3.0 * up, 0.2, crack) * k, 0, lerp(0.3 * up, -0.2, crack) * k];
      p.foreR.rot = [lerp(-1.5 * up, 0.0, crack) * k, 0, 0];
      ch.rot[0] += lerp(-0.15 * up, 0.25, crack) * k; ch.rot[1] += lerp(0.3 * up, -0.4, crack) * k;
      p.armL.rot = [-0.5 * k, 0, -0.4 * k];
    } else {
      p.armR.rot[0] = -2.2 + a * 2.6;
    }
  }
  // ---- shield: carried forward, raised to block ----
  if (p.shield && m.style !== 'bow') {
    const bk = m.blockAt != null ? t - m.blockAt : 9;
    if (!(attackT > 0 && m.style === 'melee' && false)) { p.armL.rot[0] = Math.min(p.armL.rot[0], -0.25 - walk * 0.1); p.armL.rot[2] = -0.18; p.foreL.rot[0] = -1.05; }
    if (bk < 0.4) { const f = Math.sin(bk / 0.4 * Math.PI); p.armL.rot = [-1.2 * f - 0.3, 0.35 * f, -0.2]; p.foreL.rot = [-1.3, 0, 0]; ch.rot[1] += 0.25 * f; }
  }
  // ---- flinch when struck ----
  const hk = m.hitAt != null ? (t - m.hitAt) : 9;
  if (hk < 0.3) { const f = Math.sin(hk / 0.3 * Math.PI); ch.rot[0] -= 0.28 * f; p.head.rot[0] -= 0.25 * f; p.armL.rot[2] -= 0.35 * f; p.armR.rot[2] += 0.35 * f; p.lids.visible = true; p.lids.scl = [1, 0.6, 1]; p.mouth.scl = [1.3, 1.8, 1]; }
}

// ---- monsters ----
function monsterColor(type, element, evolved) {
  const base = hexRGB(MONSTERS[type].col);
  if (!element || element === 'none') return base;
  return mixRGB(base, EL[element].col, type === 'slime' || type === 'wisp' ? 0.85 : evolved ? 0.45 : 0.3);
}
const monMeshCache = {};
function buildMonster(type, element, evolved = false) {
  const pre = type + '|' + element + '|' + evolved + '|'; let ci = 0; const orig = MB.prototype.build;
  MB.prototype.build = function () { const k = pre + (ci++); if (!monMeshCache[k]) { monMeshCache[k] = orig.call(this); monMeshCache[k].shared = true; } return monMeshCache[k]; };
  const _ps = MB.autoSmooth; MB.autoSmooth = type !== 'golem';
  try { const m = buildMonsterRaw(type, element, evolved); m.spec = type === 'slime' ? 1.2 : type === 'golem' ? 0.15 : 0.05; return m; } finally { MB.prototype.build = orig; MB.autoSmooth = _ps; }
}
function buildMonsterRaw(type, element, evolved) {
  const root = new Node(), body = root.add(new Node()); root.parts = { body, legs: [] };
  const c = monsterColor(type, element, evolved), dark = c.map(v => v * 0.6), light = c.map(v => Math.min(1, v * 1.25 + 0.06)), ec = element ? EL[element].col : [1, 1, 1];
  const eyeGlow = (mb, x, y, z, w, hh) => { mb.box(x, y, z, w * 1.3, hh * 1.3, 0.02, [0.06, 0.04, 0.04]); mb.glow(0.9).box(x, y + hh * 0.1, z + 0.01, w, hh, 0.02, ec).glow(0); mb.box(x + w * 0.2, y + hh * 0.5, z + 0.02, w * 0.3, hh * 0.3, 0.01, [1, 1, 1]); };
  let mb = new MB(), hm = new MB(), tl = new MB();
  const quad = (bl, bh, bw, lh, extra, legCol = dark, paw = null, hp = null, tp = null) => {
    extra(); body.add(new Node(mb.build()));
    if (hp) { hm.shift(-hp[0], -hp[1], -hp[2]); const hd = body.add(new Node(hm.build())); hd.pos = hp.slice(); root.parts.head = hd; }
    if (tp) { tl.shift(-tp[0], -tp[1], -tp[2]); const tn = body.add(new Node(tl.build())); tn.pos = tp.slice(); root.parts.tail = tn; }
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const lm = new MB(), up = legCol.map(v => v * 1.05), kz = sz > 0 ? 0.03 : -0.04;
      // one continuous limb: haunch buried in the body → tapered thigh → knee → shin → paw
      lm.sphere(0, 0.04, 0, bw * 0.19, lh * 0.34, bw * 0.21, 10, up);
      lm.cyl(0, -lh * 0.52, kz * 0.5, bw * 0.12, bw * 0.17, lh * 0.52 + 0.06, 10, up, false);
      lm.sphere(0, -lh * 0.52, kz, bw * 0.12, bw * 0.12, bw * 0.13, 9, up);
      lm.cyl(0, -lh * 0.95, kz * 0.6, bw * 0.095, bw * 0.12, lh * 0.45, 10, legCol, false);
      lm.sphere(0, -lh * 0.93, bw * 0.05, bw * 0.12, lh * 0.08, bw * 0.15, 9, paw || legCol);
      const leg = body.add(new Node(lm.build())); leg.pos = [sx * bw * 0.33, lh, sz * bl * 0.34]; root.parts.legs.push(leg);
    }
  };
  if (type === 'slime') {
    mb.sphere(0, 0.46, 0, 0.62, 0.5, 0.62, 18, c);
    mb.sphere(0, 0.56, 0.05, 0.42, 0.33, 0.42, 14, light);
    mb.glow(0.5).sphere(0.05, 0.42, 0.0, 0.16, 0.16, 0.16, 7, ec.map(v => Math.min(1, v * 1.2))).glow(0);
    for (const s of [-1, 1]) { mb.rbx(s * 0.19, 0.5, 0.54, 0.13, 0.2, 0.05, [0.06, 0.05, 0.08]); mb.box(s * 0.17, 0.64, 0.585, 0.06, 0.06, 0.01, [1, 1, 1]); mb.box(s * 0.21, 0.56, 0.585, 0.03, 0.03, 0.01, [1, 1, 1]); mb.box(s * 0.3, 0.42, 0.53, 0.1, 0.04, 0.02, [1, 0.6, 0.7]); }
    mb.tri([-0.06, 0.4, 0.6], [0.06, 0.4, 0.6], [0, 0.35, 0.6], [0.2, 0.08, 0.1]);
    mb.sphere(0.3, 0.85, 0.2, 0.07, 0.05, 0.07, 6, [1, 1, 1]);
    if (evolved) { mb.glow(0.4); mb.cyl(0, 0.9, 0, 0.32, 0.32, 0.12, 10, hexRGB(0xf0c030)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; mb.cyl(Math.cos(a) * 0.26, 1.0, Math.sin(a) * 0.26, 0.07, 0, 0.3, 4, hexRGB(0xf0c030)); mb.sphere(Math.cos(a) * 0.26, 1.32, Math.sin(a) * 0.26, 0.04, 0.04, 0.04, 4, ec); } mb.glow(0); }
    body.add(new Node(mb.build()));
  } else if (type === 'wolf') {
    quad(1.3, 0.55, 0.5, 0.58, () => {
      const y0 = 0.58;
      mb.sphere(0, y0 + 0.27, -0.08, 0.27, 0.27, 0.58, 14, c); mb.sphere(0, y0 + 0.22, -0.4, 0.24, 0.24, 0.3, 12, c); // lean ribcage & haunches mb.sphere(0, y0 + 0.3, 0.38, 0.34, 0.36, 0.34, 11, light, 0.05); // body + chest ruff
      hm.rbox(0, y0 + 0.28, 0.72, 0.42, 0.4, 0.42, c, 0.4); hm.sphere(0, y0 + 0.3, 0.6, 0.24, 0.2, 0.16, 7, light); // head + cheek ruff
      hm.rbox(0, y0 + 0.3, 1.0, 0.22, 0.18, 0.32, c.map(v => v * 1.05), 0.4); hm.rbox(0, y0 + 0.23, 0.98, 0.18, 0.08, 0.27, dark, 0.4);
      hm.rbox(0, y0 + 0.42, 1.15, 0.1, 0.08, 0.05, [0.08, 0.06, 0.06], 0.5);
      for (const s of [-1, 1]) { hm.cyl(s * 0.035, y0 + 0.24, 1.08, 0.015, 0, -0.06, 3, [1, 1, 1]); hm.cyl(s * 0.06, y0 + 0.24, 1.0, 0.012, 0, -0.04, 3, [1, 1, 1]); eyeGlow(hm, s * 0.11, y0 + 0.5, 0.935, 0.07, 0.05);
        hm.setM(M4.trs(s * 0.13, y0 + 0.66, 0.68, 0, 0, s * -0.2, 1, 1, 1)); hm.cyl(0, 0, 0, 0.09, 0, 0.24, 5, dark); hm.cyl(0, 0.01, 0.03, 0.05, 0, 0.16, 3, [0.95, 0.7, 0.75]); hm.setM(null); }
      for (let k = 0; k < 6; k++) mb.tri([-0.12, y0 + 0.5, 0.35 - k * 0.15], [0.12, y0 + 0.5, 0.35 - k * 0.15], [0, y0 + 0.62 + (k % 2) * 0.05, 0.28 - k * 0.15], dark);
      tl.setM(M4.trs(0, y0 + 0.38, -0.6, -2.1, 0, 0, 1, 1, 1)); tl.sphere(0, 0.28, 0, 0.1, 0.3, 0.1, 10, c); tl.sphere(0, 0.5, 0, 0.13, 0.22, 0.13, 10, c); tl.sphere(0, 0.72, 0, 0.09, 0.12, 0.09, 8, light);
      tl.setM(null);
      if (evolved) { mb.glow(0.6); for (let i = 0; i < 5; i++) mb.cyl(0, y0 + 0.5, 0.45 - i * 0.24, 0.07, 0, 0.36, 4, ec); mb.glow(0); mb.rbx(0, y0 + 0.4, -0.1, 0.6, 0.22, 0.85, c.map(v => v * 0.8)); }
    }, dark, dark.map(v => v * 0.8), [0, 1.0, 0.5], [0, 0.96, -0.5]);
  } else if (type === 'boar') {
    quad(1.2, 0.7, 0.7, 0.42, () => {
      const y0 = 0.42;
      mb.sphere(0, y0 + 0.35, -0.05, 0.42, 0.4, 0.66, 13, c, 0.04);
      hm.sphere(0, y0 + 0.38, 0.55, 0.3, 0.3, 0.3, 9, c);
      hm.cyl(0, y0 + 0.3, 0.78, 0.13, 0.13, 0.12, 9, hexRGB(0xc08a7a)); hm.setM(M4.trs(0, y0 + 0.3, 0.9, Math.PI / 2, 0, 0, 1, 1, 1)); hm.cyl(0, 0, 0, 0.13, 0.13, 0.02, 9, hexRGB(0xd09a8a)); hm.setM(null);
      hm.box(-0.04, y0 + 0.31, 0.915, 0.03, 0.05, 0.01, [0.2, 0.1, 0.1]); hm.box(0.04, y0 + 0.31, 0.915, 0.03, 0.05, 0.01, [0.2, 0.1, 0.1]);
      for (const s of [-1, 1]) { hm.setM(M4.trs(s * 0.16, y0 + 0.22, 0.78, -0.6, 0, s * 0.35, 1, 1, 1)); hm.cyl(0, 0, 0, 0.04, 0, 0.3, 6, [0.96, 0.93, 0.85]); hm.setM(null); eyeGlow(hm, s * 0.14, y0 + 0.5, 0.8, 0.06, 0.05); hm.cyl(s * 0.17, y0 + 0.6, 0.5, 0.07, 0, 0.18, 5, dark); }
      for (let i = 0; i < 9; i++) mb.tri([-0.06, y0 + 0.72, 0.4 - i * 0.13], [0.06, y0 + 0.72, 0.4 - i * 0.13], [0, y0 + 0.88 + (i % 2) * 0.05, 0.36 - i * 0.13], dark.map(v => v * 0.8));
      mb.setM(M4.trs(0, y0 + 0.45, -0.68, -0.5, 0, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.03, 0.02, 0.3, 4, dark); mb.setM(null);
      if (evolved) { mb.rbx(0, y0 + 0.38, -0.05, 0.92, 0.42, 1.05, hexRGB(0x707a85)); mb.glow(0.6); for (const s of [-1, 1]) { mb.setM(M4.trs(s * 0.3, y0 + 0.7, 0.55, -0.4, 0, s * 0.3, 1, 1, 1)); mb.cyl(0, 0, 0, 0.08, 0, 0.45, 5, ec); } mb.setM(null); mb.glow(0); }
    }, dark, [0.15, 0.12, 0.1], [0, 0.8, 0.3]);
  } else if (type === 'bear') {
    quad(1.5, 0.95, 0.95, 0.62, () => {
      const y0 = 0.62;
      mb.sphere(0, y0 + 0.45, -0.05, 0.55, 0.52, 0.82, 14, c, 0.04); mb.sphere(0, y0 + 0.78, 0.0, 0.48, 0.3, 0.5, 8, c);
      mb.sphere(0, y0 + 0.3, 0.2, 0.42, 0.32, 0.5, 8, light.map(v => v * 0.9));
      hm.sphere(0, y0 + 0.55, 0.85, 0.38, 0.36, 0.36, 10, c);
      hm.rbox(0, y0 + 0.4, 1.15, 0.28, 0.22, 0.24, light, 0.45); hm.rbox(0, y0 + 0.55, 1.26, 0.13, 0.09, 0.05, [0.08, 0.06, 0.06], 0.5);
      hm.rbox(0, y0 + 0.38, 1.17, 0.2, 0.06, 0.2, dark, 0.4);
      for (const s of [-1, 1]) { hm.sphere(s * 0.26, y0 + 0.86, 0.78, 0.11, 0.11, 0.06, 7, dark); hm.sphere(s * 0.26, y0 + 0.86, 0.81, 0.06, 0.06, 0.03, 6, light); eyeGlow(hm, s * 0.15, y0 + 0.66, 1.17, 0.07, 0.05); }
      if (evolved) { mb.glow(0.6); for (let i = 0; i < 8; i++) mb.setM(M4.trs(((i % 2) - 0.5) * 0.45, y0 + 0.95, 0.5 - (i >> 1) * 0.3, ((i % 2) - 0.5) * 0.6, 0, 0, 1, 1, 1)).cyl(0, 0, 0, 0.1, 0, 0.42, 5, ec); mb.setM(null); mb.glow(0); }
    }, dark, dark.map(v => v * 0.7), [0, 1.17, 0.55]);
    for (const leg of root.parts.legs) { const cm = new MB(); for (let k = 0; k < 3; k++) cm.cyl(-0.08 + k * 0.08, -0.62, 0.17, 0.025, 0, 0.1, 3, [0.92, 0.9, 0.85]); leg.add(new Node(cm.build())).rot = [Math.PI / 2 - 0.3, 0, 0]; }
  } else if (type === 'golem') {
    const rnd = mulberry(17);
    const moss = hexRGB(0x4a7a34);
    mb.mat(4); mb.sphere(0, 1.55, 0, 0.75, 0.62, 0.5, 8, c, 0.35, rnd); mb.sphere(0, 1.05, 0.05, 0.6, 0.45, 0.45, 7, c.map(v => v * 0.92), 0.35, rnd);
    mb.mat(0).sphere(0.25, 2.0, -0.2, 0.4, 0.2, 0.35, 6, moss, 0.3, rnd); mb.sphere(-0.35, 1.9, 0.1, 0.25, 0.14, 0.25, 6, moss, 0.3, rnd);
    mb.glow(1.0); mb.box(0, 1.5, 0.48, 0.08, 0.5, 0.04, ec); mb.box(-0.15, 1.6, 0.47, 0.3, 0.06, 0.04, ec); mb.box(0.18, 1.35, 0.47, 0.3, 0.06, 0.04, ec);
    for (let k = 0; k < 3; k++) mb.setM(M4.trs(-0.2 + k * 0.2, 2.0, -0.4, -0.4 + k * 0.1, 0, (k - 1) * 0.4, 1, 1, 1)).cyl(0, 0, 0, 0.12, 0.05, 0.5, 5, ec);
    mb.setM(null); mb.glow(0);
    mb.mat(4).sphere(0, 2.28, 0.15, 0.33, 0.28, 0.3, 7, c, 0.3, rnd); mb.mat(0);
    for (const s of [-1, 1]) { mb.box(s * 0.12, 2.3, 0.42, 0.14, 0.06, 0.04, [0.05, 0.05, 0.05]); mb.glow(1.0).box(s * 0.12, 2.3, 0.44, 0.1, 0.045, 0.02, ec).glow(0); }
    if (evolved) { mb.rbx(0, 1.9, 0, 1.7, 0.3, 0.95, c.map(v => v * 0.82)); mb.glow(0.8); for (const s of [-1, 1]) mb.cyl(s * 0.75, 2.2, 0, 0.2, 0, 0.75, 5, ec); mb.glow(0); }
    body.add(new Node(mb.build()));
    for (const s of [-1, 1]) {
      const am = new MB(); am.mat(4).sphere(0, -0.2, 0, 0.3, 0.28, 0.3, 7, c.map(v => v * 0.95), 0.3, rnd); am.sphere(0, -0.75, 0, 0.24, 0.35, 0.24, 7, c.map(v => v * 0.88), 0.3, rnd); am.sphere(0, -1.25, 0.05, 0.32, 0.26, 0.32, 7, c, 0.35, rnd); am.glow(0.9).box(0, -0.75, 0.22, 0.05, 0.3, 0.03, ec).glow(0);
      const a = body.add(new Node(am.build())); a.pos = [s * 0.95, 1.85, 0]; root.parts[s < 0 ? 'armL' : 'armR'] = a;
      const lm = new MB(); lm.mat(4).sphere(0, -0.45, 0, 0.27, 0.45, 0.3, 7, c.map(v => v * 0.82), 0.3, rnd); lm.rbx(0, -1.0, 0.05, 0.5, 0.22, 0.6, c.map(v => v * 0.7));
      const leg = body.add(new Node(lm.build())); leg.pos = [s * 0.35, 1.0, 0]; root.parts.legs.push(leg);
    }
  } else if (type === 'wisp') {
    mb.glow(0.8).sphere(0, 0, 0, 0.3, 0.3, 0.3, 10, light).glow(0);
    mb.glow(0.4); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; mb.setM(M4.trs(Math.cos(a) * 0.1, 0.05, Math.sin(a) * 0.1, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35, 1, 1, 1)); mb.cyl(0, 0, 0, 0.14, 0, 0.55 + (k % 3) * 0.12, 5, c); } mb.setM(null);
    for (let i = 0; i < 4; i++) mb.cyl(0, -0.2 - i * 0.13, -0.05 - i * 0.1, 0.22 - i * 0.05, 0.12 - i * 0.03, 0.15, 7, c); mb.glow(0);
    for (const s of [-1, 1]) { mb.rbx(s * 0.11, 0.0, 0.27, 0.09, 0.13, 0.04, [0.05, 0.03, 0.08]); mb.box(s * 0.1, 0.07, 0.3, 0.03, 0.03, 0.01, [1, 1, 1]); }
    if (evolved) { mb.setM(M4.trs(0, 0.1, -0.2, 0, 0, 0, 1, 1, 1)); mb.glow(0.5); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) mb.quad([0, 0, 0], [s * (0.9 - k * 0.15), 0.6 - k * 0.35, -0.3], [s * (1.0 - k * 0.15), 0.1 - k * 0.35, -0.3], [s * 0.3, -0.25, 0], c.map(v => Math.min(1, v * (1.25 - k * 0.1)))); mb.glow(0); mb.setM(null); }
    const n = body.add(new Node(mb.build())); n.pos = [0, 1.3, 0];
    root.parts.glow = n;
  } else if (type === 'deer') {
    quad(1.1, 0.5, 0.42, 0.88, () => {
      const y0 = 0.88;
      mb.rbx(0, y0, 0, 0.42, 0.48, 1.1, c); mb.rbx(0, y0 + 0.02, 0.1, 0.36, 0.2, 0.9, light);
      for (let k = 0; k < 6; k++) mb.box(((k % 2) - 0.5) * 0.3, y0 + 0.4, -0.3 + k * 0.12, 0.06, 0.02, 0.06, [0.95, 0.92, 0.85]);
      mb.setM(M4.trs(0, y0 + 0.25, 0.45, 0.5, 0, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.13, 0.1, 0.62, 10, c); mb.setM(null);
      hm.setM(M4.trs(0, y0 + 0.55, 0.62, 0.5, 0, 0, 1, 1, 1)); hm.cyl(0, 0, 0, 0.11, 0.1, 0.32, 10, c); hm.setM(null); // upper neck moves with the head
      hm.rbox(0, y0 + 0.73, 0.82, 0.25, 0.26, 0.38, c, 0.4); hm.rbox(0, y0 + 0.71, 1.02, 0.15, 0.15, 0.18, light, 0.45); hm.rbox(0, y0 + 0.78, 1.1, 0.07, 0.05, 0.03, [0.08, 0.06, 0.06], 0.5);
      for (const s of [-1, 1]) { eyeGlow(hm, s * 0.12, y0 + 0.86, 0.94, 0.05, 0.05); hm.setM(M4.trs(s * 0.15, y0 + 0.96, 0.75, 0, 0, s * -1.0, 1, 1, 1)); hm.rbox(0, 0, 0, 0.08, 0.2, 0.05, c, 0.4); hm.setM(null);
        const ant = hexRGB(0xd8c8a8); hm.setM(M4.trs(s * 0.08, y0 + 0.98, 0.8, -0.2, 0, s * -0.35, 1, 1, 1)); hm.cyl(0, 0, 0, 0.03, 0.02, 0.5, 5, ant); hm.setM(M4.trs(s * 0.17, y0 + 1.25, 0.72, 0.4, 0, s * -0.9, 1, 1, 1)); hm.cyl(0, 0, 0, 0.02, 0.01, 0.28, 4, ant); hm.setM(M4.trs(s * 0.22, y0 + 1.42, 0.66, -0.3, 0, s * -0.2, 1, 1, 1)); hm.cyl(0, 0, 0, 0.02, 0.01, 0.25, 4, ant); hm.setM(null); }
      mb.sphere(0, y0 + 0.4, -0.58, 0.09, 0.1, 0.06, 5, [1, 1, 1]);
    }, dark, [0.18, 0.12, 0.08], [0, 1.55, 0.72]);
  } else if (type === 'rabbit') {
    mb.sphere(0, 0.3, 0, 0.26, 0.23, 0.33, 8, c); mb.sphere(0, 0.25, 0.1, 0.2, 0.16, 0.2, 7, light);
    mb.sphere(0, 0.47, 0.28, 0.18, 0.17, 0.18, 8, c);
    for (const s of [-1, 1]) { mb.setM(M4.trs(s * 0.07, 0.6, 0.25, -0.25, 0, s * -0.15, 1, 1, 1)); mb.rbx(0, 0, 0, 0.08, 0.36, 0.04, c); mb.box(0, 0.05, 0.021, 0.04, 0.26, 0.01, [1, 0.7, 0.75]); mb.setM(null);
      mb.box(s * 0.08, 0.52, 0.44, 0.045, 0.06, 0.01, [0.06, 0.04, 0.04]); mb.box(s * 0.075, 0.54, 0.445, 0.015, 0.015, 0.005, [1, 1, 1]); }
    mb.box(0, 0.47, 0.46, 0.04, 0.03, 0.01, [0.95, 0.6, 0.65]);
    mb.sphere(0, 0.33, -0.33, 0.09, 0.09, 0.09, 6, [1, 1, 1]);
    for (const s of [-1, 1]) mb.rbx(s * 0.13, 0.0, -0.05, 0.1, 0.08, 0.26, c);
    body.add(new Node(mb.build()));
  }
  return root;
}
function animMonster(m, type, walk, phase, attackT) {
  const p = m.parts, t = R.time, sd = m.seed ?? (m.seed = Math.random() * 50);
  const hk = m.hitAt != null ? t - m.hitAt : 9, hit = hk < 0.28 ? Math.sin(hk / 0.28 * Math.PI) : 0;
  if (type === 'slime') { const s = 1 + Math.sin(phase * 1.3 + t * (1 - walk) * 2) * (0.06 + 0.1 * walk); p.body.scl = [1 + (1 - s) * 0.6 + hit * 0.25, s - hit * 0.25, 1 + (1 - s) * 0.6 + hit * 0.25]; p.body.pos[1] = Math.max(0, Math.sin(phase * 1.3)) * 0.28 * walk; if (attackT > 0) { const a = 1 - attackT; p.body.scl = a < 0.3 ? [1.25, 0.7, 1.25] : [0.8, 1.4, 0.8]; p.body.pos[1] = a < 0.3 ? 0 : Math.sin((a - 0.3) / 0.7 * Math.PI) * 0.6; } return; }
  if (type === 'wisp') { p.body.pos[1] = Math.sin(t * 3 + phase) * 0.2; p.body.rot[1] = Math.sin(t * 1.7) * 0.4; p.body.rot[2] = hit * 0.4; if (p.glow) { const g = 1 + Math.sin(t * 6) * 0.06 + (attackT > 0 ? attackT * 0.4 : 0); p.glow.scl = [g, g, g]; } return; }
  if (type === 'golem') { const sw = Math.sin(phase) * 0.5 * walk; p.legs[0].rot[0] = sw; p.legs[1].rot[0] = -sw; p.armL.rot[0] = -sw * 0.6; p.body.rot[2] = Math.sin(phase) * 0.05 * walk; p.body.pos[1] = -Math.abs(Math.sin(phase)) * 0.06 * walk;
    if (attackT > 0) { const a = 1 - attackT, up = easeO(aSeg(a, 0, 0.4)), sl = sm01(aSeg(a, 0.4, 0.65)); p.armR.rot[0] = lerp(-2.8 * up, 0.3, sl); p.armL.rot[0] = lerp(-2.6 * up, 0.3, sl); p.body.rot[0] = lerp(-0.15 * up, 0.25, sl); } else { p.armR.rot[0] = sw * 0.6; p.body.rot[0] = -hit * 0.2; } return; }
  if (type === 'rabbit') { p.body.pos[1] = Math.abs(Math.sin(phase * 1.5)) * 0.3 * walk; p.body.rot[0] = -Math.abs(Math.sin(phase * 1.5)) * 0.2 * walk - hit * 0.3; p.body.rot[1] = Math.sin(t * 0.7 + sd) * 0.15 * (1 - walk); return; }
  // quadrupeds: trot that turns into a bounding gallop, head bob, idle sniffing, bite lunge
  const run = clamp((walk - 0.6) * 2.5, 0, 1), s = Math.sin(phase), idle = 1 - walk;
  const A = 0.55 * walk + 0.2 * run;
  if (p.legs.length === 4) {
    const gal = Math.sin(phase + 0.6);
    p.legs[0].rot[0] = lerp(s, s, run) * A; p.legs[3].rot[0] = lerp(s, -gal, run) * A;
    p.legs[1].rot[0] = lerp(-s, s * 0.85, run) * A; p.legs[2].rot[0] = lerp(-s, -gal * 0.85, run) * A;
  }
  const breathe = Math.sin(t * 2 + sd);
  p.body.rot[0] = Math.sin(phase * (run > 0.5 ? 1 : 2)) * (0.03 + 0.07 * run) * walk + breathe * 0.01 * idle - hit * 0.12;
  p.body.rot[2] = hit * 0.08 * Math.sin(hk * 40);
  p.body.pos[1] = Math.abs(s) * (0.05 + 0.08 * run) * walk + breathe * 0.012 * idle;
  p.body.pos[2] = 0;
  p.body.scl = [1 + breathe * 0.01 * idle, 1 + breathe * 0.012 * idle, 1];
  if (p.head) {
    const sniff = Math.max(0, Math.sin(t * 0.5 + sd)) * idle;
    p.head.rot = [-Math.sin(phase * 2) * 0.06 * walk + sniff * 0.35 + Math.sin(t * 9) * 0.02 * sniff, Math.sin(t * 0.4 + sd) * 0.4 * idle, Math.sin(t * 0.23 + sd) * 0.12 * idle];
  }
  if (p.tail) { p.tail.rot = [-0.25 * run + 0.15 * idle, Math.sin(t * (idle > 0.5 ? 3 : 8) + sd) * (0.25 + 0.2 * idle), 0]; }
  if (attackT > 0) {
    const a = 1 - attackT, wind = easeO(aSeg(a, 0, 0.3)), lunge = sm01(aSeg(a, 0.3, 0.55)), rec = aSeg(a, 0.55, 1), k = 1 - rec;
    p.body.rot[0] += lerp(-0.18 * wind, 0.22, lunge) * k; p.body.pos[2] = lerp(-0.15 * wind, 0.35, lunge) * k;
    if (p.head) p.head.rot[0] = lerp(-0.45 * wind, 0.5, lunge) * k;
    if (p.legs.length === 4) { p.legs[0].rot[0] -= 0.6 * lunge * k; p.legs[1].rot[0] -= 0.6 * lunge * k; p.legs[2].rot[0] += 0.4 * lunge * k; p.legs[3].rot[0] += 0.4 * lunge * k; }
  }
}

// ---- furniture & build pieces (shared mesh cache) ----
const furnMeshCache = {};
function furnitureMesh(id) {
  if (furnMeshCache[id]) return furnMeshCache[id];
  if (id === 'anvil' || id === 'alchemy_table' || id === 'farm_plot') {
    const mb = new MB(), wood = hexRGB(0x8a5a33), dw = hexRGB(0x5a3a22), iron = hexRGB(0x3a3a40), stone = hexRGB(0x7a7470);
    if (id === 'anvil') {
      mb.mat(9).bbox(-0.45, 0, 0, 0.9, 1.0, 0.9, stone, 0.06); mb.mat(0).glow(2.2).box(-0.45, 0.3, 0.46, 0.5, 0.35, 0.02, hexRGB(0xff7a30)).glow(0); mb.mat(9).cyl(-0.45, 1.0, 0, 0.18, 0.12, 0.9, 8, stone.map(v => v * 0.8));
      mb.mat(8).cyl(0.55, 0, 0, 0.3, 0.26, 0.5, 10, dw); mb.mat(10).box(0.55, 0.5, 0, 0.32, 0.22, 0.24, iron); mb.box(0.55, 0.72, 0, 0.7, 0.16, 0.28, iron); mb.cyl(0.92, 0.72, 0, 0.12, 0.0, 0.14, 6, iron);
      mb.box(0.4, 0.88, 0.05, 0.06, 0.06, 0.36, wood); mb.box(0.4, 0.88, 0.22, 0.14, 0.12, 0.1, iron);
    } else if (id === 'alchemy_table') {
      mb.mat(8).box(0, 0.8, 0, 1.9, 0.1, 0.9, wood); for (const sx of [-0.85, 0.85]) for (const sz of [-0.35, 0.35]) mb.box(sx, 0, sz, 0.1, 0.8, 0.1, dw);
      mb.mat(0); const cs = [0x60d070, 0x6a8aff, 0xff6a8a, 0xffd060];
      for (let k = 0; k < 4; k++) { mb.glow(0.7).sphere(-0.6 + k * 0.35, 1.02, -0.15, 0.1, 0.12, 0.1, 8, hexRGB(cs[k])).glow(0); mb.cyl(-0.6 + k * 0.35, 1.1, -0.15, 0.03, 0.03, 0.12, 6, [0.85, 0.9, 0.95]); }
      mb.mat(10).cyl(0.55, 0.9, 0.15, 0.2, 0.16, 0.22, 10, iron); mb.mat(0).glow(1.2).cyl(0.55, 1.1, 0.15, 0.16, 0.16, 0.02, 10, hexRGB(0x90ff90)).glow(0);
      mb.box(-0.1, 0.9, 0.2, 0.4, 0.05, 0.3, hexRGB(0xd8c8a0));
    } else {
      mb.mat(8); for (const sx of [-1, 1]) mb.box(sx * 0.95, 0, 0, 0.1, 0.22, 2, dw); for (const sz of [-1, 1]) mb.box(0, 0, sz * 0.95, 2, 0.22, 0.1, dw);
      mb.mat(5).box(0, 0, 0, 1.8, 0.14, 1.8, hexRGB(0x4a3424)); for (let k = 0; k < 3; k++) mb.box(0, 0.12, -0.6 + k * 0.6, 1.7, 0.05, 0.25, hexRGB(0x5a4030)); mb.mat(0);
    }
    return furnMeshCache[id] = mb.build();
  }
  const mb = new MB(), wood = hexRGB(0x8a5a33), dw = hexRGB(0x5a3a22), cloth = hexRGB(0xc04848);
  switch (id) {
    case 'bed': mb.box(0, 0, 0, 1.8, 0.45, 2.8, wood); mb.box(0, 0.45, 0.1, 1.7, 0.25, 2.5, [0.95, 0.95, 0.92]); mb.box(0, 0.62, -0.25, 1.72, 0.12, 1.8, cloth); mb.box(0, 0.7, 1.0, 1.2, 0.18, 0.5, [1, 1, 1]); mb.box(0, 0, 1.38, 1.8, 1.2, 0.12, dw); break;
    case 'table': mb.mat(8).box(0, 0.75, 0, 1.8, 0.1, 1.8, wood); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box(sx * 0.75, 0, sz * 0.75, 0.12, 0.75, 0.12, dw); mb.cyl(0.3, 0.85, 0.2, 0.12, 0.1, 0.18, 6, [0.9, 0.9, 0.95]); break;
    case 'chair': mb.mat(8).box(0, 0.45, 0, 0.6, 0.08, 0.6, wood); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box(sx * 0.25, 0, sz * 0.25, 0.07, 0.45, 0.07, dw); mb.box(0, 0.5, -0.27, 0.6, 0.6, 0.07, wood); break;
    case 'bookshelf': mb.box(0, 0, 0, 1.8, 2.2, 0.5, dw); for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) mb.box(-0.7 + i * 0.23, 0.12 + r * 0.52, 0.06, 0.16, 0.38, 0.36, [hexRGB(0xa03030), hexRGB(0x305090), hexRGB(0x3a7a3a), hexRGB(0xc09030)][(i + r) % 4]); break;
    case 'chest': mb.mat(8).box(0, 0, 0, 0.9, 0.55, 0.6, wood); mb.mat(0); mb.box(0, 0.55, 0, 0.92, 0.2, 0.62, dw); mb.box(0, 0.45, 0.31, 0.15, 0.18, 0.04, hexRGB(0xd8b04a)); break;
    case 'rug': mb.box(0, 0, 0, 2.8, 0.04, 1.8, cloth); mb.box(0, 0.005, 0, 2.3, 0.04, 1.3, hexRGB(0xe0b050)); mb.box(0, 0.01, 0, 1.8, 0.04, 0.8, cloth.map(v => v * 0.8)); break;
    case 'plant': mb.cyl(0, 0, 0, 0.25, 0.3, 0.45, 7, hexRGB(0xb0603a)); mb.sphere(0, 0.85, 0, 0.4, 0.45, 0.4, 6, hexRGB(0x3a8a3a), 0.3); break;
    case 'lamp': mb.cyl(0, 0, 0, 0.2, 0.2, 0.06, 6, dw); mb.cyl(0, 0, 0, 0.04, 0.04, 1.4, 4, dw); mb.cyl(0, 1.3, 0, 0.3, 0.15, 0.35, 6, hexRGB(0xffe0a0)); break;
    case 'fireplace': mb.mat(9).box(0, 0, 0, 2.6, 2, 0.8, hexRGB(0x8a7a6a)); mb.mat(0); mb.glow(1.2).cyl(0, 0.2, 0.32, 0.5, 0.1, 0.8, 6, hexRGB(0xff7020)).glow(0); mb.box(0, 0.2, 0.3, 1.4, 1.0, 0.3, [0.1, 0.08, 0.06]); mb.box(0, 2, 0, 2.8, 0.15, 0.9, dw); mb.cyl(0, 0.25, 0.3, 0.35, 0, 0.6, 5, hexRGB(0xff8030)); break;
    case 'wardrobe': mb.mat(8).box(0, 0, 0, 1.6, 2.2, 0.7, wood); mb.mat(0); mb.box(0, 0.1, 0.36, 0.04, 2.0, 0.02, dw); mb.box(-0.15, 1.1, 0.37, 0.06, 0.2, 0.04, hexRGB(0xd8b04a)); mb.box(0.15, 1.1, 0.37, 0.06, 0.2, 0.04, hexRGB(0xd8b04a)); break;
    case 'painting': mb.box(0, 1.2, 0, 1.6, 1.1, 0.08, hexRGB(0xd8b04a)); mb.box(0, 1.28, 0.03, 1.4, 0.9, 0.04, hexRGB(0x6ab0e0)); mb.box(0, 1.28, 0.05, 1.4, 0.35, 0.04, hexRGB(0x4a8a3a)); mb.sphere(0.4, 1.55, 0.06, 0.12, 0.12, 0.02, 5, [1, 0.9, 0.4]); break;
    case 'trophy': mb.box(0, 1.1, 0, 0.8, 0.9, 0.1, dw); mb.sphere(0, 1.6, 0.25, 0.4, 0.35, 0.35, 6, hexRGB(0x5a3a24)); mb.sphere(-0.28, 1.9, 0.2, 0.1, 0.1, 0.06, 5, hexRGB(0x3a2414)); mb.sphere(0.28, 1.9, 0.2, 0.1, 0.1, 0.06, 5, hexRGB(0x3a2414)); mb.box(0, 1.5, 0.6, 0.25, 0.2, 0.2, hexRGB(0x7a5a44)); break;
    case 'bench': mb.mat(8).box(0, 0.42, 0, 1.8, 0.1, 0.5, wood); mb.box(-0.75, 0, 0, 0.1, 0.42, 0.45, dw); mb.box(0.75, 0, 0, 0.1, 0.42, 0.45, dw); break;
    case 'flowers': mb.cyl(0, 0, 0, 0.15, 0.2, 0.4, 6, hexRGB(0x6a9ad0)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; mb.cyl(Math.cos(a) * 0.08, 0.4, Math.sin(a) * 0.08, 0.015, 0.015, 0.35, 3, hexRGB(0x3a8a3a)); mb.sphere(Math.cos(a) * 0.12, 0.78, Math.sin(a) * 0.12, 0.08, 0.06, 0.08, 5, [hexRGB(0xff6080), hexRGB(0xffd040), hexRGB(0xffffff)][i % 3]); } break;
    case 'pet_bed': mb.cyl(0, 0, 0, 0.9, 0.95, 0.3, 10, hexRGB(0xc09060)); mb.cyl(0, 0.05, 0, 0.75, 0.75, 0.3, 10, hexRGB(0xe0d0b0)); break;
    // build pieces (2x2 cell)
    case 'floor_wood': mb.mat(8); for (let i = 0; i < 4; i++) mb.box(-0.75 + i * 0.5, 0, 0, 0.48, 0.12, 2, wood.map(v => v * (0.9 + (i % 2) * 0.12))); break;
    case 'floor_stone': mb.mat(9); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) mb.box(-0.5 + i, 0, -0.5 + j, 0.96, 0.14, 0.96, hexRGB(0x9a948c).map(v => v * (0.92 + ((i + j) % 2) * 0.1))); break;
    case 'path': mb.box(-0.4, 0, -0.3, 0.7, 0.08, 0.6, hexRGB(0xc0b090)); mb.box(0.45, 0, 0.4, 0.6, 0.08, 0.7, hexRGB(0xb0a080)); mb.box(-0.3, 0, 0.6, 0.5, 0.08, 0.5, hexRGB(0xc8b898)); break;
    case 'pond': mb.box(0, 0, 0, 2, 0.15, 2, hexRGB(0x8a847c)); mb.box(0, 0.02, 0, 1.6, 0.15, 1.6, hexRGB(0x3a8ad0)); mb.box(0.3, 0.18, 0.2, 0.25, 0.04, 0.1, hexRGB(0xff8030)); break;
    case 'wall_wood': mb.mat(8).box(0, 0, -0.9, 2, 3, 0.2, wood); mb.box(0, 0, -0.9, 0.2, 3, 0.24, dw); mb.box(0, 2.85, -0.9, 2, 0.15, 0.25, dw); break;
    case 'wall_stone': mb.mat(9); for (let r = 0; r < 5; r++) for (let i = 0; i < 2; i++) mb.box(-0.5 + i + (r % 2) * 0.25 - 0.12, r * 0.6, -0.9, 0.95, 0.58, 0.3, hexRGB(0x9a948c).map(v => v * (0.9 + ((r + i) % 2) * 0.1))); break;
    case 'wall_window': mb.box(0, 0, -0.9, 2, 1, 0.2, wood); mb.box(0, 2.2, -0.9, 2, 0.8, 0.2, wood); mb.box(-0.85, 1, -0.9, 0.3, 1.2, 0.2, wood); mb.box(0.85, 1, -0.9, 0.3, 1.2, 0.2, wood); mb.box(0, 1, -0.9, 1.4, 1.2, 0.05, hexRGB(0xa0d0ff)); mb.box(0, 1, -0.88, 0.06, 1.2, 0.08, dw); break;
    case 'door': mb.mat(8).box(-0.8, 0, -0.9, 0.4, 3, 0.22, wood); mb.box(0.8, 0, -0.9, 0.4, 3, 0.22, wood); mb.box(0, 2.3, -0.9, 2, 0.7, 0.22, wood); mb.box(0.55, 0, -0.75, 0.1, 2.3, 1.1, dw); break;
    case 'fence': mb.mat(8).box(-0.9, 0, -0.9, 0.15, 1.1, 0.15, wood); mb.box(0.9, 0, -0.9, 0.15, 1.1, 0.15, wood); mb.box(0, 0.35, -0.9, 2, 0.1, 0.08, wood); mb.box(0, 0.8, -0.9, 2, 0.1, 0.08, wood); break;
    case 'pillar': mb.mat(9).box(0, 0, 0, 0.7, 0.2, 0.7, hexRGB(0xb0aaa0)); mb.cyl(0, 0.2, 0, 0.25, 0.25, 2.6, 8, hexRGB(0xd0cac0)); mb.box(0, 2.8, 0, 0.7, 0.2, 0.7, hexRGB(0xb0aaa0)); break;
    case 'roof_wood': mb.box(0, 3, 0, 2.05, 0.2, 2.05, hexRGB(0xa04a3a)); mb.box(0, 3.2, 0, 1.4, 0.15, 1.4, hexRGB(0x8a3a2e)); break;
    case 'tree': mb.cyl(0, 0, 0, 0.2, 0.15, 1.8, 6, hexRGB(0x6b4a2e)); mb.sphere(0, 2.4, 0, 1.0, 0.9, 1.0, 7, hexRGB(0x4a9a3a), 0.25); mb.sphere(0.4, 2.1, 0.3, 0.6, 0.5, 0.6, 6, hexRGB(0xf0a0c0), 0.2); break;
    case 'flowerbed': mb.box(0, 0, 0, 1.8, 0.25, 1.8, hexRGB(0x6a4a2e)); for (let i = 0; i < 12; i++) { const x = -0.7 + (i % 4) * 0.46, z = -0.6 + Math.floor(i / 4) * 0.6; mb.cyl(x, 0.25, z, 0.02, 0.02, 0.3, 3, hexRGB(0x3a8a3a)); mb.sphere(x, 0.58, z, 0.1, 0.08, 0.1, 5, [hexRGB(0xff5070), hexRGB(0xffd040), hexRGB(0xc070ff), hexRGB(0xffffff)][i % 4]); } break;
    case 'lantern': mb.box(0, 0, 0, 0.4, 0.2, 0.4, hexRGB(0x7a7a7a)); mb.box(0, 0.2, 0, 0.15, 1.0, 0.15, hexRGB(0x7a7a7a)); mb.box(0, 1.2, 0, 0.45, 0.5, 0.45, hexRGB(0xffd27a)); mb.cyl(0, 1.7, 0, 0.35, 0, 0.3, 4, hexRGB(0x5a5a5a)); break;
    // ---- late-game build pieces ----
    case 'floor_marble': mb.mat(9); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) mb.box(-0.5 + i, 0, -0.5 + j, 0.98, 0.14, 0.98, ((i + j) % 2 ? hexRGB(0xe8e4de) : hexRGB(0xc8c0b8))); break;
    case 'wall_marble': mb.mat(9).box(0, 0, -0.9, 2, 3, 0.26, hexRGB(0xe8e4de)); mb.mat(10).box(0, 2.82, -0.9, 2.04, 0.18, 0.32, hexRGB(0xd8b04a)); mb.box(0, 0, -0.9, 2.04, 0.16, 0.32, hexRGB(0xd8b04a)); break;
    case 'wall_obsidian': mb.mat(10).box(0, 0, -0.9, 2, 3, 0.26, hexRGB(0x1e1a24)); mb.glow(0.6).box(0, 1.5, -0.76, 0.06, 2.6, 0.02, hexRGB(0xb060ff)).glow(0); break;
    case 'wall_stained': mb.mat(9).box(0, 0, -0.9, 2, 0.8, 0.24, hexRGB(0xd8d0c4)); mb.box(0, 2.4, -0.9, 2, 0.6, 0.24, hexRGB(0xd8d0c4)); mb.box(-0.85, 0.8, -0.9, 0.3, 1.6, 0.24, hexRGB(0xd8d0c4)); mb.box(0.85, 0.8, -0.9, 0.3, 1.6, 0.24, hexRGB(0xd8d0c4)); mb.mat(0);
      mb.glow(0.55); { const cs = [0xe04050, 0x40a0e0, 0xf0c040, 0x50c070, 0xa060e0, 0xff8040]; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) mb.box(-0.47 + c * 0.47, 0.82 + r * 0.39, -0.9, 0.44, 0.36, 0.06, hexRGB(cs[(r * 3 + c) % 6])); } mb.glow(0); break;
    case 'pillar_gold': mb.mat(9).box(0, 0, 0, 0.8, 0.25, 0.8, hexRGB(0xe8e4de)); mb.cyl(0, 0.25, 0, 0.27, 0.27, 2.5, 10, hexRGB(0xeae6e0)); mb.mat(10).cyl(0, 0.25, 0, 0.3, 0.3, 0.12, 10, hexRGB(0xd8b04a)); mb.cyl(0, 2.7, 0, 0.3, 0.38, 0.15, 10, hexRGB(0xd8b04a)); mb.box(0, 2.85, 0, 0.85, 0.18, 0.85, hexRGB(0xd8b04a)); break;
    case 'roof_slate': mb.box(0, 3, 0, 2.05, 0.2, 2.05, hexRGB(0x3a4250)); mb.box(0, 3.2, 0, 1.4, 0.15, 1.4, hexRGB(0x2e3440)); break;
    case 'hedge': mb.sphere(0, 0.55, -0.9, 1.05, 0.6, 0.38, 8, hexRGB(0x2f6a2a), 0.2, Math.random, 0.3); mb.sphere(-0.5, 0.7, -0.9, 0.5, 0.45, 0.35, 6, hexRGB(0x3a7a30), 0.2, Math.random, 0.3); mb.sphere(0.5, 0.7, -0.9, 0.5, 0.45, 0.35, 6, hexRGB(0x3a7a30), 0.2, Math.random, 0.3); break;
    case 'statue': mb.mat(9).bbox(0, 0, 0, 1.3, 0.6, 1.3, hexRGB(0xc8c0b8), 0.06); mb.mat(9); mb.bbox(0, 0.6, 0, 0.5, 0.9, 0.3, hexRGB(0xe0dcd4), 0.05); mb.bbox(0, 1.5, 0, 0.65, 0.65, 0.35, hexRGB(0xe0dcd4), 0.05); mb.bbox(0, 2.15, 0, 0.42, 0.42, 0.4, hexRGB(0xe0dcd4), 0.08);
      mb.setM(M4.trs(0.42, 2.0, 0, 0, 0, -0.5, 1, 1, 1)); mb.box(0, 0, 0, 0.15, 0.7, 0.15, hexRGB(0xe0dcd4)); mb.mat(10).box(0, 0.6, 0, 0.06, 1.0, 0.04, hexRGB(0xd8b04a)); mb.setM(null); mb.mat(0); break;
    case 'fountain_big': mb.mat(9); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; mb.setM(M4.trs(Math.cos(a + 0.39) * 0.85, 0, Math.sin(a + 0.39) * 0.85, 0, -a - 0.39 + Math.PI / 2, 0, 1, 1, 1)); mb.bbox(0, 0, 0, 0.72, 0.55, 0.22, hexRGB(0xd8d2ca), 0.04); } mb.setM(null);
      mb.cyl(0, 0, 0, 0.82, 0.82, 0.2, 12, hexRGB(0x4a8ad0)); mb.cyl(0, 0, 0, 0.18, 0.14, 1.4, 8, hexRGB(0xd8d2ca)); mb.cyl(0, 1.3, 0, 0.55, 0.2, 0.25, 10, hexRGB(0xd8d2ca)); mb.mat(0); mb.glow(0.4).sphere(0, 1.65, 0, 0.12, 0.12, 0.12, 6, hexRGB(0x9adfff)).glow(0); break;
    case 'arch': mb.mat(8); for (const s of [-1, 1]) mb.box(s * 0.85, 0, 0, 0.14, 2.4, 0.14, hexRGB(0xd8d0e0)); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; mb.box(Math.cos(a) * 0.85, 2.4 + Math.sin(a) * 0.5, 0, 0.16, 0.16, 0.16, hexRGB(0xd8d0e0)); } mb.mat(0);
      for (let i = 0; i < 18; i++) { const a = i / 17 * Math.PI, side = i % 2 ? 1 : -1; const x = i < 6 ? side * 0.85 : Math.cos(a) * 0.85, y = i < 6 ? 0.4 + i * 0.35 : 2.4 + Math.sin(a) * 0.5; mb.sphere(x, y, 0.08, 0.14, 0.12, 0.12, 5, i % 3 ? hexRGB(0xe04060) : hexRGB(0x3a8a3a), 0, Math.random, 0.2); } break;
    case 'crystal_lamp': mb.mat(10).cyl(0, 0, 0, 0.25, 0.2, 0.2, 8, hexRGB(0xd8b04a)); mb.cyl(0, 0.2, 0, 0.06, 0.05, 1.7, 6, hexRGB(0xd8b04a)); mb.mat(0); mb.glow(1.0); mb.cyl(0, 1.9, 0, 0.16, 0.0001, 0.45, 6, hexRGB(0x9adfff)); mb.cyl(0, 1.9, 0, 0.16, 0, -0.3, 6, hexRGB(0x9adfff)); mb.glow(0); break;
    // ---- late-game furniture ----
    case 'canopy_bed': mb.mat(8); mb.box(0, 0, 0, 2.6, 0.5, 2.8, hexRGB(0x4a3020)); for (const sx of [-1.2, 1.2]) for (const sz of [-1.3, 1.3]) mb.cyl(sx, 0, sz, 0.08, 0.08, 2.6, 6, hexRGB(0xd8b04a)); mb.mat(0);
      mb.box(0, 0.5, 0.1, 2.4, 0.28, 2.5, [0.96, 0.95, 0.92]); mb.box(0, 0.7, -0.2, 2.42, 0.12, 1.9, hexRGB(0x6a2a8a)); mb.box(0, 0.76, 1.0, 2.0, 0.2, 0.5, [1, 1, 1]);
      mb.box(0, 2.6, 0, 2.6, 0.1, 2.8, hexRGB(0x6a2a8a)); for (const sx of [-1.25, 1.25]) mb.box(sx, 1.4, 0, 0.04, 1.2, 2.7, hexRGB(0x8a4aaa)); break;
    case 'throne': mb.mat(10); mb.bbox(0, 0, 0, 1.6, 0.25, 1.6, hexRGB(0xd8b04a), 0.06); mb.bbox(0, 0.25, 0, 1.1, 0.5, 1.0, hexRGB(0xd8b04a), 0.05); mb.bbox(0, 0.25, -0.45, 1.1, 2.1, 0.2, hexRGB(0xd8b04a), 0.06); for (let i = 0; i < 3; i++) mb.cyl(-0.35 + i * 0.35, 2.35, -0.45, 0.08, 0, 0.35, 4, hexRGB(0xd8b04a)); mb.mat(0);
      mb.box(0, 0.75, 0.05, 0.95, 0.12, 0.85, hexRGB(0xa02a3a)); mb.box(0, 0.6, -0.33, 0.85, 1.5, 0.05, hexRGB(0xa02a3a)); mb.glow(0.6).sphere(0, 2.0, -0.33, 0.1, 0.1, 0.05, 6, hexRGB(0xe04050)).glow(0); break;
    case 'chandelier': mb.mat(10).cyl(0, 0, 0, 0.3, 0.25, 0.1, 8, hexRGB(0xd8b04a)); mb.cyl(0, 0.1, 0, 0.04, 0.04, 2.2, 5, hexRGB(0xd8b04a)); mb.cyl(0, 2.0, 0, 0.9, 0.6, 0.12, 10, hexRGB(0xd8b04a)); mb.mat(0); mb.glow(1.0); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; mb.cyl(Math.cos(a) * 0.75, 2.1, Math.sin(a) * 0.75, 0.05, 0.05, 0.2, 5, [1, 0.95, 0.85]); mb.sphere(Math.cos(a) * 0.75, 2.38, Math.sin(a) * 0.75, 0.06, 0.1, 0.06, 5, [1, 0.8, 0.4]); mb.cyl(Math.cos(a) * 0.65, 1.7, Math.sin(a) * 0.65, 0.05, 0, -0.25, 4, hexRGB(0x9adfff)); } mb.glow(0); break;
    case 'grand_shelf': mb.mat(8).box(0, 0, 0, 2.8, 2.6, 0.55, hexRGB(0x3a2414)); mb.mat(0); for (let r = 0; r < 5; r++) for (let i = 0; i < 11; i++) mb.box(-1.25 + i * 0.25, 0.12 + r * 0.5, 0.06, 0.18, 0.36 + (i % 3) * 0.04, 0.4, [hexRGB(0xa03030), hexRGB(0x305090), hexRGB(0x3a7a3a), hexRGB(0xc09030), hexRGB(0x6a3a8a)][(i + r * 2) % 5]); mb.mat(10).box(0, 2.6, 0.05, 2.9, 0.12, 0.62, hexRGB(0xd8b04a)); mb.mat(0); break;
    case 'aquarium': mb.mat(8).box(0, 0, 0, 1.9, 0.7, 0.8, hexRGB(0x3a2414)); mb.mat(0); mb.glow(0.25).box(0, 0.7, 0, 1.8, 1.0, 0.7, hexRGB(0x3a9ad8)).glow(0); mb.box(0, 0.7, 0, 1.7, 0.12, 0.6, hexRGB(0xd8c48a)); for (let i = 0; i < 5; i++) mb.box(-0.6 + i * 0.3, 1.0 + (i % 2) * 0.3, 0.1 - (i % 3) * 0.1, 0.14, 0.08, 0.05, [hexRGB(0xff8030), hexRGB(0xffd040), hexRGB(0x40d0ff)][i % 3]); for (let i = 0; i < 4; i++) mb.cyl(-0.7 + i * 0.45, 0.82, -0.15, 0.03, 0.01, 0.5, 3, hexRGB(0x3aa04a)); break;
    case 'armor_stand': mb.mat(8).cyl(0, 0, 0, 0.35, 0.35, 0.1, 8, hexRGB(0x5a3a22)); mb.cyl(0, 0.1, 0, 0.05, 0.05, 1.3, 5, hexRGB(0x5a3a22)); mb.mat(10); mb.bbox(0, 1.0, 0, 0.6, 0.6, 0.35, hexRGB(0xa8adb5), 0.08); mb.sphere(-0.38, 1.55, 0, 0.18, 0.12, 0.18, 6, hexRGB(0xa8adb5)); mb.sphere(0.38, 1.55, 0, 0.18, 0.12, 0.18, 6, hexRGB(0xa8adb5)); mb.bbox(0, 1.65, 0, 0.42, 0.42, 0.42, hexRGB(0xa8adb5), 0.1); mb.mat(0); break;
    case 'crystal_orb': mb.mat(10).cyl(0, 0, 0, 0.3, 0.2, 0.5, 8, hexRGB(0xd8b04a)); mb.mat(0); mb.glow(0.9).sphere(0, 0.85, 0, 0.32, 0.32, 0.32, 10, hexRGB(0xb08aff)).glow(0); break;
    case 'gold_statue': mb.mat(9).bbox(0, 0, 0, 1.7, 0.5, 1.7, hexRGB(0xd8d2ca), 0.06); mb.mat(10); mb.bbox(0, 0.5, -0.1, 0.6, 0.6, 1.1, hexRGB(0xe0b040), 0.1); mb.bbox(0, 0.9, 0.45, 0.45, 0.4, 0.45, hexRGB(0xe0b040), 0.08); mb.bbox(0, 0.85, 0.75, 0.22, 0.18, 0.3, hexRGB(0xe0b040), 0.04); for (const s of [-1, 1]) mb.cyl(s * 0.14, 1.3, 0.42, 0.08, 0, 0.22, 4, hexRGB(0xe0b040)); for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) mb.box(sx * 0.2, 0.5, sz * 0.4 - 0.1, 0.14, 0.3, 0.14, hexRGB(0xe0b040)); mb.mat(0); mb.glow(0.8).box(-0.1, 1.0, 0.68, 0.05, 0.04, 0.02, hexRGB(0x60e0ff)).box(0.1, 1.0, 0.68, 0.05, 0.04, 0.02, hexRGB(0x60e0ff)).glow(0); break;
    case 'grand_rug': mb.box(0, 0, 0, 3.8, 0.04, 2.8, hexRGB(0x5a2a6a)); mb.box(0, 0.005, 0, 3.4, 0.04, 2.4, hexRGB(0xd8b04a)); mb.box(0, 0.01, 0, 3.1, 0.04, 2.1, hexRGB(0x6a2a8a)); for (let i = 0; i < 5; i++) mb.box(-1.2 + i * 0.6, 0.015, 0, 0.25, 0.04, 0.25, hexRGB(0xd8b04a)); break;
    case 'banner': mb.mat(10).box(0, 2.5, 0, 0.9, 0.06, 0.08, hexRGB(0xd8b04a)); mb.mat(0); mb.quad([-0.4, 2.5, 0.05], [0.4, 2.5, 0.05], [0.4, 1.2, 0.05], [-0.4, 1.2, 0.05], hexRGB(0x2f5f8a)); mb.tri([-0.4, 1.2, 0.05], [0.4, 1.2, 0.05], [0, 0.95, 0.05], hexRGB(0x2f5f8a)); mb.box(0, 1.8, 0.06, 0.35, 0.35, 0.02, hexRGB(0xd8b04a)); break;
    case 'piano': mb.mat(10); mb.bbox(0, 0.6, 0, 2.6, 0.45, 1.6, hexRGB(0x141018), 0.08); for (const [x, z] of [[-1.1, 0.6], [1.1, 0.6], [0, -0.6]]) mb.cyl(x, 0, z, 0.08, 0.06, 0.6, 6, hexRGB(0x141018)); mb.setM(M4.trs(0, 1.05, -0.2, 0.6, 0, 0, 1, 1, 1)); mb.box(0, 0, 0, 2.5, 0.04, 1.3, hexRGB(0x141018)); mb.setM(null); mb.mat(0);
      for (let i = 0; i < 20; i++) mb.box(-1.0 + i * 0.105, 1.05, 0.72, 0.09, 0.05, 0.22, [0.97, 0.96, 0.94]); for (let i = 0; i < 20; i++) if (i % 7 !== 2 && i % 7 !== 6) mb.box(-0.95 + i * 0.105, 1.08, 0.66, 0.05, 0.05, 0.12, [0.05, 0.05, 0.05]); break;
    case 'weapon_rack': mb.mat(8).box(0, 0, 0, 1.8, 0.15, 0.5, hexRGB(0x5a3a22)); mb.box(0, 0.15, -0.15, 1.8, 1.6, 0.1, hexRGB(0x6a4a2e)); mb.mat(10); for (let i = 0; i < 3; i++) { mb.box(-0.6 + i * 0.6, 0.3, -0.05, 0.07, 1.35, 0.03, hexRGB(0xc0c6ce)); mb.box(-0.6 + i * 0.6, 0.55, -0.05, 0.28, 0.05, 0.06, hexRGB(0xd8b04a)); } mb.mat(0); break;
    default: mb.box(0, 0, 0, 0.8, 0.8, 0.8, [1, 0, 1]);
  }
  return (furnMeshCache[id] = mb.build());
}
// loot bag
let lootMesh, portalMesh, arrowMesh, boltMesh, markerMesh;
function buildMiscMeshes() {
  let mb = new MB(); mb.sphere(0, 0.3, 0, 0.32, 0.3, 0.32, 7, hexRGB(0xb08a5a)); mb.cyl(0, 0.55, 0, 0.12, 0.18, 0.15, 6, hexRGB(0x8a6a3a)); mb.box(0, 0.5, 0, 0.36, 0.06, 0.36, hexRGB(0xd8b04a)); lootMesh = mb.build();
  mb = new MB(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; mb.setM(M4.trs(Math.cos(a) * 1.3, 1.6 + Math.sin(a) * 1.3, 0, 0, 0, a, 1, 1, 1)); mb.box(0, -0.15, 0, 0.3, 0.3, 0.3, hexRGB(0x9a6aff)); } mb.setM(null); mb.box(0, 0, 0, 3.4, 0.2, 1.0, hexRGB(0x7a7480)); portalMesh = mb.build();
  mb = new MB(); mb.box(0, -0.02, -0.5, 0.04, 0.04, 1.0, hexRGB(0x8a6a3e)); mb.cyl(0, 0, 0.5, 0.06, 0, 0.0001, 4, [0.8, 0.8, 0.8]); mb.setM(M4.trs(0, 0, 0.45, Math.PI / 2, 0, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.08, 0, 0.2, 4, [0.85, 0.85, 0.9]); mb.setM(null); mb.box(0, 0, -0.48, 0.16, 0.02, 0.15, [0.9, 0.9, 0.9]); arrowMesh = mb.build();
  mb = new MB(); mb.sphere(0, 0, 0, 0.25, 0.25, 0.25, 6, [1, 1, 1]); boltMesh = mb.build();
  mb = new MB(); mb.cyl(0, 0, 0, 0.18, 0, 0.35, 4, [1, 0.9, 0.3]); mb.setM(M4.trs(0, 0, 0, Math.PI, 0, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.18, 0, 0.2, 4, [1, 0.9, 0.3]); markerMesh = mb.build();
}
