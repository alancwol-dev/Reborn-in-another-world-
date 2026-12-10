// ============================================================================
//  CREATURE BODIES II — real body plans for monsters that used to borrow the
//  wrong one: bats, flying insects (hornet, mosquito, locust, moth), frogs,
//  beetles, crabs, mantises, tortoises, lizards & crocodiles, rats, big cats &
//  lions, mammoths, horses, camels, fawns, rams & goats, a kraken, jellyfish
//  and imps. A monster opts in with `model` (set in CREATURE_MODEL below);
//  stats, colours and drops are unchanged.
// ============================================================================
const CREATURE_MODEL = {
  // bats
  cave_bat: 'bat', skull_bat: 'bat', vampire_bat: 'bat', ember_bat: 'bat', glacier_bat: 'bat', mire_bat: 'bat',
  // flying insects
  giant_hornet: 'insect:hornet', giant_mosquito: 'insect:mosquito', locust_swarm: 'insect:swarm', pet_moonmoth: 'insect:moth',
  // frogs & toads
  bloat_toad: 'frog:toad', leech_toad: 'frog:toad', poison_frog: 'frog:dart',
  // beetles, crabs, mantises
  iron_beetle: 'beetle:iron', stag_beetle: 'beetle:stag', giant_beetle: 'beetle:stag', scarab: 'beetle:scarab', scarab_colossus: 'beetle:scarab',
  bog_crab: 'crab', mudshell_crab: 'crab', geode_crab: 'crab', pet_sand_crab: 'crab',
  thorn_mantis: 'mantis', giant_mantis: 'mantis',
  // reptiles
  ashback_tortoise: 'tortoise', bog_lurker: 'lizard:croc', marsh_croc: 'lizard:croc', salamander: 'lizard:salamander', gila_lizard: 'lizard:gila', dune_basilisk: 'lizard:basilisk',
  // mammals
  grave_rat: 'rat', tomb_rat: 'rat',
  jungle_panther: 'feline:panther', shadow_lynx: 'feline:lynx', gilded_lion: 'feline:lion', embalmed_lion: 'feline:mummy', pet_sand_cat: 'feline:cat',
  woolly_tusker: 'mammoth',
  horned_ram: 'hoofed:ram', mountain_goat: 'hoofed:goat', pet_fawn: 'hoofed:fawn',
  mount_brown_horse: 'hoofed:horse', mount_white_stallion: 'hoofed:horse', mount_war_horse: 'hoofed:horse', mount_spectral_steed: 'hoofed:horse', mount_nightmare_steed: 'hoofed:horse', mount_camel: 'hoofed:camel',
  // sea & spirits
  werewolf: 'werewolf', lesser_hydra: 'hydra', mount_sand_strider: 'strider',
  kraken_spawn: 'kraken', ghost_jelly: 'jelly', fire_imp: 'imp', pet_bell_imp: 'imp', spirit_imp: 'imp',
};
// smaller fixes that only need a different existing body
const CREATURE_BASE = { dust_mite: 'spider', tanuki: 'wolf' };
for (const k in CREATURE_MODEL) if (MONSTERS[k]) { const [m, v] = CREATURE_MODEL[k].split(':'); MONSTERS[k].model = m; MONSTERS[k].variant = v || ''; }
for (const k in CREATURE_BASE) if (MONSTERS[k]) MONSTERS[k].base = CREATURE_BASE[k];
if (MOUNTS.sand_strider) { MOUNTS.sand_strider.saddle = 0.44; MOUNTS.sand_strider.size = 1.7; if (MONSTERS.mount_sand_strider) MONSTERS.mount_sand_strider.size = 1.7; } // the runner lizard is lower than the old drake body
// real animals don't glow (their eyes still do)
for (const k of ['cave_bat', 'giant_hornet', 'poison_frog', 'grave_rat', 'giant_mosquito', 'locust_swarm']) if (MONSTERS[k]) MONSTERS[k].emis = null;
if (MONSTERS.vampire_bat) MONSTERS.vampire_bat.emis = [0.06, 0, 0.01];
Object.assign(AURA_H, { bat: 1.0, insect: 1.0, frog: 0.8, beetle: 1.0, crab: 0.9, mantis: 1.5, tortoise: 1.1, lizard: 0.8, rat: 0.6, feline: 1.3, mammoth: 3.0, hoofed: 1.9, kraken: 1.8, jelly: 1.8, imp: 1.3, werewolf: 2.6, hydra: 1.7, strider: 1.6 });
for (const k in CREATURE_MODEL) if (MONSTERS[k]) AURA_H[k] = AURA_H[MONSTERS[k].model];

function buildCreature(type, element, evolved) {
  const M = MONSTERS[type], kind = M.model, v = M.variant || '';
  const root = new Node(), body = root.add(new Node()); root.parts = { body, legs: [] };
  const st = evoStage(evolved), c = monsterColor(type, element, evolved), ec = element && EL[element] ? EL[element].col : [1, 0.9, 0.6];
  const dark = shade(c, 0.55), light = c.map(x => Math.min(1, x * 1.25 + 0.06)), belly = mixRGB(c, [0.92, 0.88, 0.8], 0.45), black = [0.06, 0.05, 0.05];
  const mb = new MB(), hm = new MB(), tl = new MB(), P = root.parts;
  const node = (m, pos, key) => { m.shift(-pos[0], -pos[1], -pos[2]); const n = body.add(new Node(m.build())); n.pos = pos.slice(); if (key) P[key] = n; return n; };
  const eyeG = (m, x, y, z, r) => { m.sphere(x, y, z, r * 1.15, r * 1.15, r * 0.8, 7, black); m.glow(0.8).sphere(x, y, z + r * 0.35, r * 0.8, r * 0.8, r * 0.5, 6, ec).glow(0); };
  const quadLegs = (lh, bw, fz, bz, legW, top, lower, foot) => { for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const lm = new MB(); animalLeg(lm, sz > 0, lh, legW, top, lower, foot); const L = body.add(new Node(lm.build())); L.pos = [sx * bw * 0.33, lh, sz > 0 ? fz : bz]; P.legs.push(L); } };
  const bugLegs = (pairs, y, len, col, spread = 1, zs = null, x0 = 0.08, ku = 0.35) => { // insect / crab legs, two segments, splayed sideways
    for (let i = 0; i < pairs; i++) for (const s of [-1, 1]) {
      const lm = new MB(), z = zs ? zs[i] : (i - (pairs - 1) / 2) * 0.16, ang = (i - (pairs - 1) / 2) * 0.45;
      const k = [s * len * 0.55 * spread, len * ku, Math.sin(ang) * len * 0.3], f = [s * len * 0.95 * spread, -y + 0.02, Math.sin(ang) * len * 0.55];
      segm(lm, [0, 0, 0], k, len * 0.06, len * 0.05, col, 5); segm(lm, k, f, len * 0.05, len * 0.015, col, 5, false);
      const L = body.add(new Node(lm.build())); L.pos = [s * x0, y, z]; P.legs.push(L);
    }
  };
  if (st) { mb.glow(0.6); }
  mb.glow(0);

  if (kind === 'bat') {
    const fur = c, mem = shade(c, 0.5);
    mb.sphere(0, 0.55, 0, 0.17, 0.2, 0.26, 10, fur); mb.sphere(0, 0.5, 0.05, 0.13, 0.15, 0.18, 8, shade(c, 1.15));
    body.add(new Node(mb.build()));
    hm.sphere(0, 0.66, 0.26, 0.13, 0.12, 0.13, 10, fur); hm.sphere(0, 0.63, 0.37, 0.06, 0.05, 0.06, 7, shade(c, 0.8)); hm.sphere(0, 0.64, 0.42, 0.03, 0.025, 0.02, 5, [0.35, 0.2, 0.2]);
    for (const s of [-1, 1]) { segm(hm, [s * 0.07, 0.74, 0.24], [s * 0.13, 0.95, 0.2], 0.05, 0.004, fur, 6, false); segm(hm, [s * 0.075, 0.76, 0.255], [s * 0.12, 0.9, 0.22], 0.028, 0.004, [0.75, 0.5, 0.5], 5, false); eyeG(hm, s * 0.06, 0.69, 0.36, 0.025); segm(hm, [s * 0.025, 0.6, 0.4], [s * 0.025, 0.56, 0.41], 0.01, 0.002, [0.95, 0.95, 0.9], 4, false); }
    node(hm, [0, 0.62, 0.22], 'head');
    for (const s of [-1, 1]) { // membrane wing: arm bones + fingers with skin between
      const wm = new MB(), sh = [0, 0, 0], el = [s * 0.32, 0.06, 0.04], wr = [s * 0.55, 0.02, -0.02];
      segm(wm, sh, el, 0.035, 0.028, dark, 5); segm(wm, el, wr, 0.028, 0.02, dark, 5);
      const tips = [[s * 1.0, 0.12, 0.02], [s * 1.02, -0.02, -0.18], [s * 0.85, -0.1, -0.36], [s * 0.55, -0.12, -0.42]], base = [s * 0.06, -0.05, -0.24];
      for (const t of tips) segm(wm, wr, t, 0.016, 0.006, dark, 4, false);
      const pts = [el, wr, ...tips, base, sh];
      for (let i = 1; i < pts.length - 2; i++) wm.tri(wr, pts[i + 1], pts[i + 2] || base, mem);
      wm.tri(sh, el, wr, mem); wm.tri(sh, wr, base, mem); wm.tri(wr, tips[3], base, mem); for (let i = 0; i < 3; i++) wm.tri(wr, tips[i], tips[i + 1], mem);
      const w = body.add(new Node(wm.build())); w.pos = [s * 0.12, 0.62, 0.04]; P[s < 0 ? 'armL' : 'armR'] = w;
    }
    for (const s of [-1, 1]) { const lm = new MB(); segm(lm, [0, 0, 0], [0, -0.14, -0.05], 0.025, 0.018, dark, 4); for (let k = -1; k <= 1; k++) segm(lm, [0, -0.14, -0.05], [k * 0.025, -0.18, -0.02], 0.008, 0.002, black, 3, false); const L = body.add(new Node(lm.build())); L.pos = [s * 0.07, 0.4, -0.12]; P.legs.push(L); }
  } else if (kind === 'insect') {
    const mk = (m, ox, oy, oz, s) => { // one insect body (used once, or six times for a swarm)
      const hornet = v === 'hornet', mosq = v === 'mosquito', moth = v === 'moth', loc = v === 'swarm';
      const bodyC = moth ? mixRGB(c, [0.85, 0.8, 0.7], 0.3) : loc ? mixRGB(c, [0.55, 0.6, 0.25], 0.5) : c, alt = hornet ? [0.08, 0.07, 0.05] : shade(bodyC, 0.7);
      const X = (x, y, z) => [ox + x * s, oy + y * s, oz + z * s];
      const sp = (x, y, z, rx, ry, rz, col, n = 8) => m.sphere(...X(x, y, z), rx * s, ry * s, rz * s, n, col);
      sp(0, 0.6, 0, 0.13, 0.13, 0.15, moth ? shade(bodyC, 1.1) : bodyC); // thorax
      if (mosq) { for (let k = 0; k < 5; k++) sp(0, 0.58 - k * 0.02, -0.17 - k * 0.09, 0.07 - k * 0.006, 0.07 - k * 0.006, 0.07, k % 2 ? alt : bodyC, 7); }
      else if (moth) { for (let k = 0; k < 4; k++) sp(0, 0.56 - k * 0.03, -0.16 - k * 0.08, 0.11 - k * 0.015, 0.11 - k * 0.015, 0.09, k % 2 ? shade(bodyC, 0.8) : bodyC, 8); }
      else { for (let k = 0; k < 4; k++) sp(0, 0.56 - k * 0.035, -0.17 - k * 0.1, 0.12 - k * 0.012, 0.12 - k * 0.012, 0.1, hornet ? (k % 2 ? alt : [0.95, 0.75, 0.1]) : k % 2 ? alt : bodyC, 8); if (hornet) segm(m, X(0, 0.45, -0.5), X(0, 0.42, -0.62), 0.025 * s, 0.002, black, 4, false); }
      sp(0, 0.64, 0.17, 0.09, 0.09, 0.08, bodyC); for (const q of [-1, 1]) { m.glow(0.4); sp(q * 0.07, 0.66, 0.2, 0.055, 0.07, 0.05, mosq ? [0.15, 0.3, 0.2] : moth ? [0.15, 0.12, 0.1] : ec.map(x => x * 0.6 + 0.1), 6); m.glow(0); }
      for (const q of [-1, 1]) { // antennae (feathery on moths)
        segm(m, X(q * 0.03, 0.72, 0.22), X(q * 0.13, 0.9, 0.34), 0.01 * s, 0.004 * s, black, 3, false);
        if (moth) for (let k = 1; k < 5; k++) { const p = X(q * (0.03 + k * 0.025), 0.72 + k * 0.045, 0.22 + k * 0.03); segm(m, p, [p[0] + q * 0.03 * s, p[1] + 0.02 * s, p[2] - 0.03 * s], 0.006 * s, 0.002, shade(bodyC, 0.8), 3, false); }
      }
      if (mosq) segm(m, X(0, 0.62, 0.24), X(0, 0.5, 0.48), 0.012 * s, 0.003 * s, black, 4, false); // proboscis
      if (hornet) for (const q of [-1, 1]) segm(m, X(q * 0.03, 0.6, 0.24), X(q * 0.01, 0.57, 0.28), 0.015 * s, 0.004, black, 4, false); // mandibles
      for (let i = 0; i < 3; i++) for (const q of [-1, 1]) { // six legs
        const len = (mosq ? 0.55 : loc && i === 2 ? 0.5 : 0.3), z0 = 0.06 - i * 0.07, k1 = X(q * len * 0.45, 0.62 - len * 0.05, z0 + (i - 1) * 0.08), f = X(q * len * 0.7, 0.62 - len * 0.9, z0 + (i - 1) * 0.18);
        segm(m, X(q * 0.05, 0.56, z0), k1, 0.014 * s, 0.01 * s, alt, 4); segm(m, k1, f, 0.01 * s, 0.004 * s, alt, 4, false);
      }
    };
    if (v === 'swarm') { const R = mulberry(7); for (let i = 0; i < 6; i++) mk(mb, (R() - 0.5) * 1.3, (R() - 0.3) * 0.5, (R() - 0.5) * 1.1, 0.45); }
    else mk(mb, 0, 0, 0, 1);
    body.add(new Node(mb.build()));
    if (v !== 'swarm') for (const s of [-1, 1]) for (const pair of [0, 1]) {
      const wm = new MB(), moth = v === 'moth';
      const wc = moth ? mixRGB(c, [0.9, 0.85, 0.75], 0.25) : v === 'hornet' ? [0.72, 0.68, 0.55] : [0.78, 0.82, 0.85];
      if (moth) { // broad, scalloped moth wings with an eye-spot
        const len = pair ? 0.6 : 0.85, wid = pair ? 0.45 : 0.55, z = pair ? -0.22 : 0.05;
        wm.sphere(s * len * 0.5, 0, z, len * 0.55, 0.012, wid * 0.5, 10, wc); wm.sphere(s * len * 0.52, 0.004, z - 0.03, len * 0.42, 0.013, wid * 0.36, 9, shade(wc, 0.85));
        wm.glow(0.6).sphere(s * len * 0.55, 0.016, z, 0.09, 0.01, 0.09, 8, ec).glow(0); wm.sphere(s * len * 0.55, 0.018, z, 0.045, 0.01, 0.045, 6, black);
      } else { const len = (v === 'mosquito' ? 0.55 : 0.6) * (pair ? 0.75 : 1); wm.glow(0.15).sphere(s * len * 0.5, 0, pair ? -0.1 : 0, len * 0.5, 0.008, 0.11, 8, wc).glow(0); segm(wm, [0, 0, pair ? -0.06 : 0.04], [s * len * 0.95, 0.005, pair ? -0.12 : 0], 0.006, 0.002, shade(wc, 0.5), 3, false); }
      const w = body.add(new Node(wm.build())); w.pos = [s * 0.08, 0.7, pair ? -0.05 : 0.05]; P[(s < 0 ? 'wingL' : 'wingR') + pair] = w;
    }
  } else if (kind === 'frog') {
    const toad = v === 'toad', dart = v === 'dart', skin = c, under = mixRGB(c, [0.95, 0.92, 0.75], 0.6);
    mb.sphere(0, 0.32, 0, 0.36, 0.24, 0.38, 14, skin); mb.sphere(0, 0.26, 0.04, 0.32, 0.18, 0.34, 12, under);
    if (toad) { const R = mulberry(3); for (let i = 0; i < 26; i++) { const a = R() * 6.28, b = R() * 1.2; mb.sphere(Math.cos(a) * 0.3 * Math.cos(b), 0.34 + Math.sin(b) * 0.2, Math.sin(a) * 0.32 * Math.cos(b), 0.035, 0.03, 0.035, 5, shade(skin, 0.8)); } }
    if (dart) for (let i = 0; i < 10; i++) { const a = i * 2.4, b = 0.3 + (i % 3) * 0.3; mb.sphere(Math.cos(a) * 0.3 * Math.cos(b), 0.34 + Math.sin(b) * 0.2, Math.sin(a) * 0.3 * Math.cos(b), 0.06, 0.03, 0.06, 6, black); }
    const th = new MB(); th.sphere(0, 0, 0, 0.16, 0.1, 0.12, 10, mixRGB(under, [1, 0.95, 0.8], 0.3)); const tn = body.add(new Node(th.build())); tn.pos = [0, 0.2, 0.28]; P.throat = tn;
    body.add(new Node(mb.build()));
    hm.sphere(0, 0.42, 0.28, 0.27, 0.16, 0.22, 12, skin); segm(hm, [-0.2, 0.37, 0.4], [0.2, 0.37, 0.4], 0.012, 0.012, black, 4, false); // wide mouth
    for (const s of [-1, 1]) { hm.sphere(s * 0.15, 0.55, 0.34, 0.09, 0.09, 0.09, 10, skin); hm.glow(0.4).sphere(s * 0.17, 0.57, 0.4, 0.06, 0.065, 0.04, 8, dart ? [0.05, 0.05, 0.05] : [0.85, 0.65, 0.15]).glow(0); hm.sphere(s * 0.175, 0.57, 0.425, 0.05, 0.02, 0.02, 4, black); hm.sphere(s * 0.05, 0.45, 0.48, 0.012, 0.01, 0.01, 4, black); }
    node(hm, [0, 0.4, 0.24], 'head');
    const tg = new MB(); segm(tg, [0, 0, 0], [0, 0, 0.6], 0.03, 0.03, [0.85, 0.35, 0.4], 6); tg.sphere(0, 0, 0.62, 0.06, 0.05, 0.06, 6, [0.85, 0.35, 0.4]); const tongue = body.add(new Node(tg.build())); tongue.pos = [0, 0.38, 0.45]; tongue.scl = [1, 1, 0.01]; P.tongue = tongue;
    for (const s of [-1, 1]) { // front legs
      const lm = new MB(); segm(lm, [0, 0, 0], [s * 0.06, -0.18, 0.06], 0.045, 0.035, skin, 6); for (let k = -1; k <= 1; k++) segm(lm, [s * 0.06, -0.18, 0.06], [s * 0.06 + k * 0.05, -0.2, 0.14], 0.015, 0.012, under, 4, false);
      const L = body.add(new Node(lm.build())); L.pos = [s * 0.2, 0.2, 0.22]; P.legs.push(L);
    }
    for (const s of [-1, 1]) { // big folded hind legs with webbed feet
      const lm = new MB(), hip = [0, 0, 0], kn = [s * 0.22, 0.08, 0.16], an = [s * 0.18, -0.16, -0.12], ft = [s * 0.24, -0.2, 0.12];
      lm.sphere(s * 0.1, 0.02, 0.06, 0.13, 0.11, 0.17, 9, skin); segm(lm, hip, kn, 0.09, 0.06, skin, 7); segm(lm, kn, an, 0.06, 0.04, skin, 6); segm(lm, an, ft, 0.04, 0.03, skin, 5);
      for (let k = -1; k <= 1; k++) { const toe = [ft[0] + k * 0.07, -0.21, ft[2] + 0.1]; segm(lm, ft, toe, 0.02, 0.012, under, 4, false); lm.tri(ft, toe, [ft[0] + (k + 1) * 0.07, -0.21, ft[2] + 0.1], shade(under, 0.9)); }
      const L = body.add(new Node(lm.build())); L.pos = [s * 0.18, 0.22, -0.22]; P.legs.push(L);
    }
  } else if (kind === 'beetle' || kind === 'crab' || kind === 'mantis') {
    const iron = v === 'iron', shell = iron ? mixRGB(c, [0.55, 0.58, 0.62], 0.5) : c, legC = shade(shell, 0.5);
    if (kind === 'beetle') {
      mb.mat(iron ? 10 : 0);
      for (const s of [-1, 1]) mb.sphere(s * 0.16, 0.42, -0.12, 0.2, 0.2, 0.42, 12, shell); // two wing cases
      mb.box(0, 0.4, -0.12, 0.012, 0.22, 0.8, shade(shell, 0.4));
      mb.sphere(0, 0.42, 0.28, 0.27, 0.16, 0.16, 10, shade(shell, 0.85)); mb.mat(0); // pronotum
      mb.glow(0.3).sphere(0, 0.5, -0.1, 0.16, 0.12, 0.3, 8, light).glow(0); // sheen
      body.add(new Node(mb.build()));
      hm.sphere(0, 0.36, 0.44, 0.13, 0.1, 0.1, 9, shade(shell, 0.7)); for (const s of [-1, 1]) { eyeG(hm, s * 0.1, 0.4, 0.48, 0.03); segm(hm, [s * 0.06, 0.42, 0.52], [s * 0.18, 0.5, 0.7], 0.012, 0.004, legC, 4, false); }
      if (v === 'stag') for (const s of [-1, 1]) { segm(hm, [s * 0.07, 0.36, 0.5], [s * 0.2, 0.42, 0.78], 0.04, 0.03, shade(shell, 0.6), 6); segm(hm, [s * 0.2, 0.42, 0.78], [s * 0.08, 0.45, 1.02], 0.03, 0.008, shade(shell, 0.6), 6, false); segm(hm, [s * 0.17, 0.42, 0.72], [s * 0.05, 0.44, 0.82], 0.015, 0.004, shade(shell, 0.6), 4, false); }
      if (v === 'scarab') { segm(hm, [0, 0.42, 0.48], [0, 0.66, 0.6], 0.05, 0.012, shade(shell, 0.7), 6, false); for (let k = -2; k <= 2; k++) segm(hm, [k * 0.05, 0.32, 0.5], [k * 0.06, 0.3, 0.58], 0.015, 0.004, shade(shell, 0.6), 3, false); }
      node(hm, [0, 0.38, 0.4], 'head');
      bugLegs(3, 0.3, 0.4, legC, 1, [0.25, 0.05, -0.18], 0.2, 0.25);
    } else if (kind === 'crab') {
      mb.sphere(0, 0.42, 0, 0.5, 0.18, 0.36, 14, c); mb.sphere(0, 0.36, 0, 0.46, 0.12, 0.33, 12, mixRGB(c, [0.95, 0.9, 0.8], 0.4));
      for (let k = -3; k <= 3; k++) mb.sphere(k * 0.11, 0.46, 0.33 - Math.abs(k) * 0.03, 0.04, 0.03, 0.03, 5, shade(c, 0.8)); // spiky rim
      if (v === '' && /geode/.test(type)) { mb.glow(0.7); for (let k = 0; k < 7; k++) mb.cyl(Math.cos(k * 0.9) * 0.25, 0.5, Math.sin(k * 0.9) * 0.15 - 0.05, 0.05, 0, 0.18, 5, ec); mb.glow(0); }
      body.add(new Node(mb.build()));
      for (const s of [-1, 1]) { segm(hm, [s * 0.1, 0.5, 0.28], [s * 0.12, 0.66, 0.34], 0.022, 0.02, c, 5); eyeG(hm, s * 0.12, 0.69, 0.35, 0.035); }
      node(hm, [0, 0.5, 0.28], 'head');
      for (const s of [-1, 1]) { // claws
        const cm = new MB(), cc = shade(c, 1.05), a = [0, 0, 0], e1 = [s * 0.2, 0.04, 0.08], e2 = [s * 0.26, 0.06, 0.22];
        segm(cm, a, e1, 0.06, 0.055, cc, 6); segm(cm, e1, e2, 0.055, 0.07, cc, 6);
        cm.sphere(s * 0.28, 0.07, 0.32, 0.13, 0.1, 0.15, 10, cc); segm(cm, [s * 0.26, 0.1, 0.42], [s * 0.2, 0.11, 0.56], 0.055, 0.012, shade(cc, 0.7), 5, false); segm(cm, [s * 0.32, 0.03, 0.42], [s * 0.27, 0.02, 0.54], 0.045, 0.01, shade(cc, 0.7), 5, false);
        const n = body.add(new Node(cm.build())); n.pos = [s * 0.3, 0.42, 0.22]; P[s < 0 ? 'armL' : 'armR'] = n;
      }
      bugLegs(4, 0.38, 0.5, shade(c, 0.85), 1, [0.14, 0.02, -0.1, -0.22], 0.38, 0.22);
    } else { // mantis
      const g = c, gl = light;
      mb.sphere(0, 0.5, -0.35, 0.13, 0.12, 0.38, 10, g); for (const s of [-1, 1]) mb.sphere(s * 0.06, 0.6, -0.32, 0.08, 0.02, 0.4, 8, shade(gl, 0.9)); // abdomen + folded wings
      segm(mb, [0, 0.5, -0.02], [0, 0.95, 0.22], 0.07, 0.055, g, 8); // long upright prothorax
      body.add(new Node(mb.build()));
      hm.sphere(0, 1.02, 0.26, 0.1, 0.08, 0.07, 9, g); segm(hm, [0, 0.98, 0.3], [0, 0.9, 0.36], 0.05, 0.015, gl, 5, false);
      for (const s of [-1, 1]) { hm.glow(0.4).sphere(s * 0.1, 1.05, 0.27, 0.05, 0.06, 0.05, 8, mixRGB(gl, ec, 0.3)).glow(0); segm(hm, [s * 0.03, 1.08, 0.3], [s * 0.15, 1.3, 0.5], 0.008, 0.003, shade(g, 0.6), 3, false); }
      node(hm, [0, 0.98, 0.24], 'head');
      for (const s of [-1, 1]) { // raptorial forelegs, folded like a prayer
        const am = new MB(), a = [0, 0, 0], k1 = [s * 0.05, 0.05, 0.28], k2 = [s * 0.04, -0.28, 0.2];
        segm(am, a, k1, 0.04, 0.035, g, 6); segm(am, k1, k2, 0.035, 0.02, g, 6);
        for (let i = 1; i < 5; i++) { const p = [k1[0], k1[1] - i * 0.07, k1[2] - i * 0.016]; segm(am, p, [p[0], p[1] - 0.01, p[2] + 0.05], 0.008, 0.001, [0.95, 0.9, 0.7], 3, false); }
        const n = body.add(new Node(am.build())); n.pos = [s * 0.05, 0.85, 0.16]; P[s < 0 ? 'armL' : 'armR'] = n;
      }
      bugLegs(2, 0.5, 0.75, shade(g, 0.8), 1, [0.0, -0.22]);
    }
  } else if (kind === 'tortoise') {
    const sh = c, plate = shade(c, 0.75), skin = mixRGB(c, [0.55, 0.5, 0.4], 0.6), y0 = 0.3;
    mb.sphere(0, y0, 0, 0.62, 0.48, 0.78, 16, sh); mb.box(0, y0 - 0.06, 0, 1.1, 0.12, 1.4, shade(skin, 0.8)); // shell + plastron
    for (let r = 0; r < 2; r++) for (let k = 0; k < (r ? 8 : 4); k++) { const a = k / (r ? 8 : 4) * 6.28 + r * 0.3, rr = r ? 0.42 : 0.18; mb.sphere(Math.cos(a) * rr * 0.75, y0 + (r ? 0.34 : 0.46), Math.sin(a) * rr, 0.16, 0.05, 0.18, 6, plate); }
    if (/ash/.test(type)) { mb.glow(0.9); for (let k = 0; k < 8; k++) { const a = k * 0.8; mb.sphere(Math.cos(a) * 0.3, y0 + 0.42, Math.sin(a) * 0.4, 0.05, 0.04, 0.05, 5, ec); } mb.glow(0); for (let k = 0; k < 4; k++) mb.cyl(Math.cos(k * 1.6) * 0.2, y0 + 0.42, Math.sin(k * 1.6) * 0.25, 0.12, 0.04, 0.25, 6, [0.22, 0.2, 0.2]); }
    body.add(new Node(mb.build()));
    segm(hm, [0, y0 + 0.05, 0.6], [0, y0 + 0.18, 0.88], 0.11, 0.09, skin, 8); hm.sphere(0, y0 + 0.22, 0.96, 0.13, 0.11, 0.15, 10, skin); segm(hm, [0, y0 + 0.17, 1.06], [0, y0 + 0.12, 1.1], 0.05, 0.01, shade(skin, 0.6), 5, false);
    for (const s of [-1, 1]) eyeReal(hm, s * 0.09, y0 + 0.27, 1.02, 0.025, ec, s);
    node(hm, [0, y0 + 0.08, 0.62], 'head');
    segm(tl, [0, y0 - 0.02, -0.75], [0, y0 - 0.06, -0.92], 0.05, 0.01, skin, 5, false); node(tl, [0, y0 - 0.02, -0.75], 'tail');
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const lm = new MB(); segm(lm, [0, 0.05, 0], [sx * 0.1, -0.2, 0], 0.11, 0.1, skin, 8); lm.sphere(sx * 0.1, -0.24, 0.03, 0.12, 0.06, 0.13, 8, shade(skin, 0.85)); for (let k = -1; k <= 1; k++) lm.sphere(sx * 0.1 + k * 0.05, -0.26, 0.14, 0.025, 0.02, 0.03, 4, [0.9, 0.85, 0.7]); const L = body.add(new Node(lm.build())); L.pos = [sx * 0.48, 0.28, sz * 0.48]; P.legs.push(L); }
  } else if (kind === 'lizard') {
    const croc = v === 'croc', gila = v === 'gila', sal = v === 'salamander', bas = v === 'basilisk', y0 = 0.28, under = mixRGB(c, [0.95, 0.9, 0.7], 0.5);
    furTorso(mb, [[-0.55, 0.12, 0.09, y0 + 0.05], [-0.4, 0.22, 0.14, y0 + 0.08], [-0.1, 0.26, 0.16, y0 + 0.1], [0.2, 0.24, 0.15, y0 + 0.1], [0.42, 0.16, 0.12, y0 + 0.1]], c, under, 16);
    if (croc) for (let k = 0; k < 9; k++) for (const s of [-1, 1]) mb.box(s * 0.08, y0 + 0.22, -0.5 + k * 0.11, 0.06, 0.06, 0.07, shade(c, 0.7)); // armoured scutes
    if (gila) for (let k = 0; k < 6; k++) mb.sphere(0, y0 + 0.2, -0.45 + k * 0.17, 0.22, 0.04, 0.06, 8, [0.95, 0.55, 0.25]);
    if (sal) for (let k = 0; k < 10; k++) mb.glow(0.5).sphere(((k % 2) - 0.5) * 0.2, y0 + 0.24, -0.45 + k * 0.09, 0.04, 0.02, 0.04, 5, k % 3 ? ec : [1, 0.85, 0.2]).glow(0);
    if (bas) { mb.glow(st ? 0.5 : 0); for (let k = 0; k < 8; k++) segm(mb, [0, y0 + 0.24, -0.45 + k * 0.12], [0, y0 + 0.44 - Math.abs(k - 4) * 0.03, -0.48 + k * 0.12], 0.04, 0.004, shade(c, 0.7), 4, false); mb.glow(0); }
    body.add(new Node(mb.build()));
    const sn = croc ? 0.55 : 0.28; // snout length
    furTorso(hm, [[0.4, 0.13, 0.1, y0 + 0.12], [0.5, 0.15, 0.11, y0 + 0.13], [0.6, 0.13, 0.09, y0 + 0.13], [0.6 + sn * 0.6, croc ? 0.09 : 0.08, croc ? 0.06 : 0.07, y0 + 0.11], [0.6 + sn, croc ? 0.07 : 0.04, 0.04, y0 + 0.1]], c, under, 14);
    for (const s of [-1, 1]) { hm.sphere(s * 0.08, y0 + 0.24, 0.6, 0.05, 0.05, 0.05, 7, c); eyeReal(hm, s * 0.09, y0 + 0.26, 0.62, 0.025, ec, s); }
    if (croc) for (let k = 0; k < 8; k++) for (const s of [-1, 1]) segm(hm, [s * 0.075, y0 + 0.08, 0.68 + k * 0.06], [s * 0.08, y0 + 0.04, 0.68 + k * 0.06], 0.012, 0.002, [0.95, 0.93, 0.85], 3, false);
    if (bas) for (let k = -1; k <= 1; k++) segm(hm, [k * 0.05, y0 + 0.22, 0.55], [k * 0.12, y0 + 0.4, 0.48], 0.03, 0.004, shade(c, 0.7), 4, false);
    node(hm, [0, y0 + 0.12, 0.42], 'head');
    const tlen = croc ? 1.1 : 0.85; furTorso(tl, [[-0.5, 0.12, 0.09, y0 + 0.06], [-0.5 - tlen * 0.4, 0.08, 0.06, y0 + 0.04], [-0.5 - tlen * 0.75, 0.04, 0.035, y0 + 0.03], [-0.5 - tlen, 0.01, 0.01, y0 + 0.02]], c, under, 10);
    if (croc) for (let k = 0; k < 7; k++) tl.box(0, y0 + 0.12 - k * 0.012, -0.58 - k * 0.14, 0.04, 0.07, 0.06, shade(c, 0.7));
    node(tl, [0, y0 + 0.06, -0.5], 'tail');
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { // sprawled legs
      const lm = new MB(), el = [sx * 0.16, 0.02, sz * 0.02], ft = [sx * 0.22, -0.22, sz * 0.06];
      segm(lm, [0, 0, 0], el, 0.06, 0.05, c, 6); segm(lm, el, ft, 0.05, 0.035, c, 6);
      for (let k = -1; k <= 1; k++) segm(lm, ft, [ft[0] + sx * 0.02 + k * 0.04, -0.25, ft[2] + 0.08], 0.015, 0.004, shade(c, 0.6), 3, false);
      const L = body.add(new Node(lm.build())); L.pos = [sx * 0.18, y0 + 0.04, sz * 0.28]; P.legs.push(L);
    }
  } else if (kind === 'rat') {
    const y0 = 0.16, pink = [0.9, 0.62, 0.62], under = mixRGB(c, [0.85, 0.82, 0.78], 0.4);
    furTorso(mb, [[-0.35, 0.08, 0.08, y0 + 0.12], [-0.25, 0.16, 0.15, y0 + 0.14], [0, 0.15, 0.15, y0 + 0.15], [0.18, 0.11, 0.11, y0 + 0.15], [0.26, 0.07, 0.07, y0 + 0.16]], c, under, 14);
    body.add(new Node(mb.build()));
    furTorso(hm, [[0.22, 0.09, 0.09, y0 + 0.17], [0.32, 0.08, 0.075, y0 + 0.17], [0.42, 0.045, 0.04, y0 + 0.14], [0.5, 0.015, 0.015, y0 + 0.12]], c, under, 12);
    hm.sphere(0, y0 + 0.12, 0.505, 0.018, 0.016, 0.014, 5, pink);
    for (const s of [-1, 1]) { hm.sphere(s * 0.07, y0 + 0.27, 0.27, 0.05, 0.055, 0.014, 8, pink); eyeReal(hm, s * 0.05, y0 + 0.2, 0.37, 0.018, ec, s); for (let k = 0; k < 3; k++) segm(hm, [s * 0.02, y0 + 0.13, 0.46], [s * 0.15, y0 + 0.12 + (k - 1) * 0.03, 0.44], 0.003, 0.001, [0.9, 0.9, 0.9], 3, false); }
    node(hm, [0, y0 + 0.16, 0.22], 'head');
    let prev = [0, y0 + 0.12, -0.34]; for (let k = 1; k <= 6; k++) { const p = [Math.sin(k * 0.6) * 0.04, y0 + 0.1 - k * 0.012, -0.34 - k * 0.09]; segm(tl, prev, p, 0.022 - k * 0.003, 0.02 - k * 0.003, pink, 5, false); prev = p; }
    node(tl, [0, y0 + 0.12, -0.34], 'tail');
    quadLegs(y0, 0.4, 0.15, -0.2, 0.05, c, pink, pawFoot(pink, 0.04));
  } else if (kind === 'feline') {
    const lion = v === 'lion' || v === 'mummy', lynx = v === 'lynx', cat = v === 'cat', y0 = 0.42, under = mixRGB(c, [0.95, 0.9, 0.8], 0.45), nose = lion ? [0.35, 0.22, 0.2] : [0.15, 0.1, 0.1];
    furTorso(mb, [[-0.6, 0.11, 0.12, y0 + 0.28], [-0.48, 0.19, 0.21, y0 + 0.26], [-0.25, 0.17, 0.19, y0 + 0.25], [0, 0.16, 0.18, y0 + 0.26], [0.25, 0.2, 0.23, y0 + 0.28], [0.44, 0.16, 0.2, y0 + 0.33]], c, under);
    furTorso(mb, [[0.36, 0.16, 0.2, y0 + 0.32], [0.5, 0.13, 0.16, y0 + 0.4], [0.6, 0.12, 0.13, y0 + 0.46]], c, under);
    if (v === 'mummy') for (let k = 0; k < 7; k++) mb.cyl(0, y0 + 0.08, -0.5 + k * 0.15, 0.215, 0.215, 0.045, 14, [0.82, 0.76, 0.62], false); // bandages
    if (v === 'panther' || v === 'lynx') for (let k = 0; k < 14; k++) mb.sphere(((k * 37) % 7 - 3) * 0.04, y0 + 0.38, -0.5 + k * 0.07, 0.03, 0.01, 0.03, 5, shade(c, lynx ? 0.6 : 0.75));
    body.add(new Node(mb.build()));
    hm.sphere(0, y0 + 0.5, 0.68, 0.15, 0.14, 0.15, 12, c); hm.sphere(0, y0 + 0.44, 0.8, 0.09, 0.07, 0.08, 10, under); hm.sphere(0, y0 + 0.48, 0.87, 0.035, 0.025, 0.02, 6, nose);
    segm(hm, [0, y0 + 0.4, 0.82], [0, y0 + 0.39, 0.86], 0.02, 0.015, shade(c, 0.5), 4, false);
    for (const s of [-1, 1]) {
      hm.glow(0.45).sphere(s * 0.065, y0 + 0.54, 0.8, 0.032, 0.024, 0.02, 7, mixRGB([0.9, 0.75, 0.2], ec, 0.35)).glow(0); hm.sphere(s * 0.067, y0 + 0.54, 0.818, 0.008, 0.02, 0.006, 4, black);
      const ear = lion ? 0.05 : lynx ? 0.1 : 0.08; hm.setM(M4.trs(s * 0.09, y0 + 0.62, 0.66, 0, 0, s * -0.25, 1, 1, 1)); hm.cyl(0, 0, 0, ear * 0.75, 0, ear * (lion ? 0.8 : 1.5), 4, c); hm.setM(null);
      if (lynx) segm(hm, [s * 0.11, y0 + 0.75, 0.66], [s * 0.12, y0 + 0.84, 0.66], 0.012, 0.002, black, 3, false);
      for (let k = 0; k < 3; k++) segm(hm, [s * 0.05, y0 + 0.45, 0.85], [s * 0.2, y0 + 0.44 + (k - 1) * 0.025, 0.84], 0.003, 0.001, [0.95, 0.95, 0.9], 3, false);
    }
    if (lion) { const mane = v === 'mummy' ? [0.6, 0.5, 0.35] : shade(mixRGB(c, [0.6, 0.35, 0.1], 0.5), 0.8); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; hm.sphere(Math.cos(a) * 0.17, y0 + 0.47 + Math.sin(a) * 0.17, 0.6 - Math.abs(Math.sin(a)) * 0.04, 0.1, 0.1, 0.12, 6, shade(mane, 0.85 + (i % 3) * 0.08)); } hm.sphere(0, y0 + 0.42, 0.52, 0.22, 0.2, 0.14, 10, mane); }
    node(hm, [0, y0 + 0.45, 0.58], 'head');
    const tlen = lynx ? 0.18 : 0.75; let prev = [0, y0 + 0.32, -0.6];
    for (let k = 1; k <= 6; k++) { const f = k / 6, p = [0, y0 + 0.32 - Math.sin(f * 2.2) * tlen * 0.55 + (cat ? f * f * 0.3 : 0), -0.6 - f * tlen * 0.85]; segm(tl, prev, p, 0.05 - f * 0.015, 0.045 - f * 0.015, c, 6); prev = p; }
    if (lion) tl.sphere(prev[0], prev[1], prev[2], 0.06, 0.08, 0.06, 6, shade(c, 0.5)); if (lynx) tl.sphere(prev[0], prev[1], prev[2], 0.04, 0.04, 0.04, 5, black);
    node(tl, [0, y0 + 0.32, -0.6], 'tail');
    quadLegs(y0, 0.62, 0.32, -0.42, 0.075, c, shade(c, 0.92), pawFoot(under, 0.07, [0.9, 0.88, 0.8]));
  } else if (kind === 'mammoth') {
    const y0 = 1.0, fur = c, under = shade(c, 0.8), ivory = [0.95, 0.9, 0.78];
    furTorso(mb, [[-0.7, 0.2, 0.25, y0 + 0.45], [-0.6, 0.42, 0.45, y0 + 0.45], [-0.2, 0.46, 0.5, y0 + 0.5], [0.2, 0.46, 0.55, y0 + 0.55], [0.5, 0.38, 0.5, y0 + 0.6], [0.65, 0.25, 0.32, y0 + 0.62]], fur, under);
    mb.sphere(0, y0 + 1.0, 0.25, 0.3, 0.22, 0.35, 10, fur); // shoulder hump
    const R = mulberry(5); for (let i = 0; i < 60; i++) { const z = -0.6 + R() * 1.25, a = (R() - 0.5) * 2.4; mb.box(Math.sin(a) * 0.42, y0 + 0.08 + R() * 0.08, z, 0.06, 0.45, 0.06, shade(fur, 0.7 + R() * 0.2)); } // shaggy hair
    body.add(new Node(mb.build()));
    hm.sphere(0, y0 + 0.95, 0.85, 0.32, 0.36, 0.3, 12, fur); for (const s of [-1, 1]) { hm.sphere(s * 0.3, y0 + 0.85, 0.75, 0.04, 0.17, 0.13, 8, shade(fur, 0.85)); eyeReal(hm, s * 0.2, y0 + 0.95, 1.08, 0.035, ec, s); }
    let p0 = [0, y0 + 0.75, 1.1]; const trunk = [[0, y0 + 0.4, 1.25], [0, y0 + 0.05, 1.3], [0, y0 - 0.25, 1.28], [0, y0 - 0.45, 1.36]]; trunk.forEach((p, i) => { segm(hm, p0, p, 0.14 - i * 0.025, 0.12 - i * 0.025, fur, 9); p0 = p; });
    for (const s of [-1, 1]) { let q = [s * 0.16, y0 + 0.6, 1.1]; for (let i = 1; i <= 6; i++) { const f = i / 6, n = [s * (0.18 + f * 0.35), y0 + 0.6 - Math.sin(f * 2.4) * 0.5 + f * 0.25, 1.1 + f * 0.6 - f * f * 0.3]; segm(hm, q, n, 0.07 - f * 0.04, 0.065 - f * 0.045, ivory, 8); q = n; } }
    node(hm, [0, y0 + 0.8, 0.65], 'head');
    segm(tl, [0, y0 + 0.6, -0.7], [0, y0 + 0.2, -0.82], 0.05, 0.03, shade(fur, 0.7), 5, false); node(tl, [0, y0 + 0.6, -0.7], 'tail');
    quadLegs(y0, 0.95, 0.42, -0.45, 0.17, fur, shade(fur, 0.85), (m, z, y) => { m.cyl(0, y - 0.02, z, 0.2, 0.18, 0.1, 12, [0.35, 0.3, 0.26]); for (let k = -1; k <= 1; k++) m.sphere(k * 0.09, y + 0.02, z + 0.16, 0.05, 0.04, 0.03, 5, ivory); });
  } else if (kind === 'hoofed') {
    const horse = v === 'horse', camel = v === 'camel', fawn = v === 'fawn', ram = v === 'ram', goat = v === 'goat';
    const y0 = horse ? 0.95 : camel ? 1.15 : fawn ? 0.7 : 0.62, under = mixRGB(c, [0.92, 0.9, 0.85], fawn ? 0.6 : 0.3);
    const maneC = /white/.test(type) ? [0.92, 0.92, 0.95] : /spectral/.test(type) ? [0.7, 0.9, 1] : shade(c, 0.35), hoof = [0.15, 0.12, 0.1];
    const L = horse ? 0.7 : camel ? 0.65 : fawn ? 0.5 : 0.55, R0 = horse ? 0.3 : camel ? 0.26 : fawn ? 0.17 : 0.23;
    furTorso(mb, [[-L, R0 * 0.55, R0 * 0.6, y0 + R0], [-L * 0.82, R0, R0 * 1.08, y0 + R0], [-L * 0.3, R0 * 0.95, R0 * 1.05, y0 + R0 * 0.95], [L * 0.2, R0 * 0.95, R0 * 1.05, y0 + R0], [L * 0.62, R0, R0 * 1.1, y0 + R0 * 1.05], [L * 0.82, R0 * 0.75, R0 * 0.85, y0 + R0 * 1.2]], c, under);
    if (ram) { const R = mulberry(9); for (let i = 0; i < 40; i++) mb.sphere((R() - 0.5) * 0.4, y0 + 0.2 + R() * 0.25, (R() - 0.5) * 1.0, 0.09, 0.08, 0.09, 6, mixRGB(c, [0.95, 0.93, 0.88], 0.5)); }
    if (camel) { mb.sphere(0, y0 + R0 * 2 + 0.08, -0.05, 0.2, 0.26, 0.3, 10, c); }
    if (fawn) for (let k = 0; k < 10; k++) mb.sphere(((k % 2) - 0.5) * 0.16, y0 + R0 * 1.85, -0.3 + k * 0.07, 0.022, 0.01, 0.022, 5, [0.97, 0.95, 0.9]);
    // neck
    const nk = horse ? [[L * 0.7, 0.2, 0.24, y0 + R0 * 1.3], [L * 0.85, 0.16, 0.2, y0 + R0 * 1.9], [L * 0.98, 0.13, 0.15, y0 + R0 * 2.5], [L * 1.06, 0.11, 0.12, y0 + R0 * 3.0]]
      : camel ? [[L * 0.75, 0.15, 0.17, y0 + R0 * 1.1], [L * 1.05, 0.11, 0.12, y0 + R0 * 1.1], [L * 1.3, 0.1, 0.1, y0 + R0 * 1.8], [L * 1.38, 0.09, 0.09, y0 + R0 * 2.7]]
      : [[L * 0.7, R0 * 0.8, R0 * 0.9, y0 + R0 * 1.3], [L * 0.9, R0 * 0.6, R0 * 0.66, y0 + R0 * 1.9], [L * 1.0, R0 * 0.5, R0 * 0.55, y0 + R0 * 2.4]];
    furTorso(mb, nk, c, under);
    const top = nk[nk.length - 1], hz = top[0], hy = top[3];
    if (horse) { for (let i = 0; i < 12; i++) { const f = i / 11, z = L * 0.62 + f * (hz - L * 0.62), y = y0 + R0 * (1.6 + f * 1.5); mb.box(0, y - 0.06, z - 0.06, 0.05, 0.2, 0.08, shade(maneC, 0.9 + (i % 2) * 0.15)); } }
    body.add(new Node(mb.build()));
    const hl = horse ? 0.42 : camel ? 0.35 : fawn ? 0.25 : 0.26, hr = horse ? 0.1 : camel ? 0.09 : fawn ? 0.075 : 0.085;
    furTorso(hm, [[hz - 0.06, hr * 1.1, hr * 1.2, hy + 0.04], [hz + hl * 0.3, hr * 1.05, hr * 1.15, hy - 0.02], [hz + hl * 0.7, hr * 0.8, hr * 0.85, hy - hl * 0.35], [hz + hl, hr * 0.7, hr * 0.7, hy - hl * 0.55]], c, under, 14);
    const muz = [0, hy - hl * 0.55, hz + hl]; hm.sphere(muz[0], muz[1], muz[2], hr * 0.75, hr * 0.7, hr * 0.5, 9, fawn ? [0.15, 0.12, 0.1] : shade(c, 0.7));
    for (const s of [-1, 1]) {
      hm.sphere(s * hr * 0.35, muz[1] + 0.01, muz[2] + hr * 0.3, hr * 0.15, hr * 0.12, 0.01, 5, black);
      eyeReal(hm, s * hr * 1.0, hy - 0.02, hz + hl * 0.25, horse ? 0.028 : 0.024, ec, s);
      const ear = fawn ? 0.13 : 0.08; hm.setM(M4.trs(s * hr * 0.8, hy + hr * 0.9, hz + 0.02, 0.2, 0, s * (fawn ? -1.0 : -0.3), 1, 1, 1)); hm.sphere(0, ear * 0.7, 0, ear * 0.45, ear, ear * 0.18, 8, c); hm.setM(null);
      if (ram) { let q = [s * hr * 0.7, hy + hr * 0.8, hz]; for (let i = 1; i <= 12; i++) { const a = i / 12 * 5.2, r = 0.16 - i * 0.008, n = [s * (hr * 0.9 + 0.1 + Math.sin(a) * 0.03), hy + Math.cos(a) * r, hz - 0.06 + Math.sin(a) * r * 1.1]; segm(hm, q, n, 0.055 - i * 0.003, 0.05 - i * 0.003, [0.78, 0.72, 0.6], 7); q = n; } }
      if (goat) { let q = [s * hr * 0.5, hy + hr, hz + 0.02]; for (let i = 1; i <= 6; i++) { const f = i / 6, n = [s * (hr * 0.5 + f * 0.06), hy + hr + f * 0.28, hz + 0.02 - f * f * 0.28]; segm(hm, q, n, 0.03 - f * 0.02, 0.028 - f * 0.022, [0.35, 0.3, 0.25], 6, false); q = n; } }
    }
    if (goat) segm(hm, [0, muz[1] - hr * 0.5, muz[2] - hr * 0.6], [0, muz[1] - hr * 1.8, muz[2] - hr * 0.9], 0.03, 0.006, shade(c, 0.85), 5, false);
    if (horse) for (let k = 0; k < 4; k++) hm.box(0, hy + hr - k * 0.02, hz + 0.02 + k * 0.03, 0.04, 0.08, 0.05, maneC); // forelock
    node(hm, [0, hy, hz - 0.04], 'head');
    if (horse) { for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.06; segm(tl, [0, y0 + R0 * 1.6, -L], [Math.sin(a) * 0.12, y0 + R0 * 1.6 - 0.75, -L - 0.25 + Math.abs(a) * 0.4], 0.05, 0.015, maneC, 5, false); } node(tl, [0, y0 + R0 * 1.6, -L], 'tail'); }
    else { segm(tl, [0, y0 + R0 * 1.4, -L], [0, y0 + R0 * (fawn || goat ? 1.9 : 0.6), -L - 0.12], 0.05, 0.02, fawn ? [0.97, 0.96, 0.92] : c, 5, false); node(tl, [0, y0 + R0 * 1.4, -L], 'tail'); }
    quadLegs(y0, R0 * 2.5, L * 0.62, -L * 0.68, horse ? 0.075 : camel ? 0.065 : 0.05, c, shade(c, 0.9), camel ? (m, z, y) => m.sphere(0, y, z + 0.03, 0.1, 0.04, 0.12, 8, shade(c, 0.6)) : hoofFoot(hoof, horse ? 0.08 : 0.055, !horse));
  } else if (kind === 'werewolf') {
    const fur = c, under = mixRGB(c, [0.75, 0.7, 0.62], 0.35), claw = [0.9, 0.88, 0.8];
    // hunched, barrel-chested torso leaning forward
    furTorso(mb, [[-0.25, 0.22, 0.2, 1.25], [-0.15, 0.3, 0.27, 1.5], [0.0, 0.36, 0.33, 1.8], [0.1, 0.34, 0.3, 2.05], [0.18, 0.26, 0.2, 2.2]].map(r => [r[0], r[1], r[2], r[3]]), fur, under, 16);
    const R = mulberry(11); for (let i = 0; i < 26; i++) { const a = R() * 3.2 - 1.6, y = 1.5 + R() * 0.7; segm(mb, [Math.sin(a) * 0.3, y, -0.05 + Math.cos(a) * 0.12 - 0.15], [Math.sin(a) * 0.36, y - 0.14, -0.2 + Math.cos(a) * 0.1], 0.05, 0.006, shade(fur, 0.75 + R() * 0.2), 4, false); } // shaggy back
    mb.sphere(0, 1.2, -0.12, 0.24, 0.2, 0.2, 10, fur); // hips
    body.add(new Node(mb.build()));
    // wolf head on a thick neck
    segm(hm, [0, 2.15, 0.12], [0, 2.32, 0.3], 0.17, 0.15, fur, 10); hm.sphere(0, 2.38, 0.34, 0.19, 0.17, 0.2, 12, fur);
    furTorso(hm, [[0.42, 0.12, 0.11, 2.34], [0.55, 0.09, 0.085, 2.3], [0.68, 0.065, 0.06, 2.26], [0.74, 0.04, 0.04, 2.25]], fur, under, 12); // muzzle
    hm.sphere(0, 2.28, 0.75, 0.04, 0.03, 0.03, 6, black);
    for (let k = -2; k <= 2; k++) segm(hm, [k * 0.025, 2.21, 0.6 + Math.abs(k) * 0.01], [k * 0.025, 2.17, 0.6], 0.012, 0.002, claw, 3, false); // fangs
    for (const s2 of [-1, 1]) { hm.setM(M4.trs(s2 * 0.11, 2.52, 0.28, -0.2, 0, s2 * -0.2, 1, 1, 1)); hm.cyl(0, 0, 0, 0.065, 0, 0.2, 4, fur); hm.setM(null); hm.glow(1).sphere(s2 * 0.08, 2.42, 0.5, 0.03, 0.022, 0.02, 6, mixRGB([1, 0.75, 0.15], ec, 0.3)).glow(0); }
    node(hm, [0, 2.2, 0.15], 'head');
    for (const s2 of [-1, 1]) { // long clawed arms hanging low
      const am = new MB(), sh = [0, 0, 0], el = [s2 * 0.12, -0.5, 0.1], wr = [s2 * 0.1, -1.0, 0.18];
      am.sphere(0, 0, 0, 0.16, 0.15, 0.16, 8, fur); segm(am, sh, el, 0.13, 0.1, fur, 8); segm(am, el, wr, 0.1, 0.08, fur, 8); am.sphere(wr[0], wr[1] - 0.05, wr[2] + 0.02, 0.1, 0.09, 0.08, 8, shade(fur, 0.85));
      for (let k = -1.5; k <= 1.5; k++) segm(am, [wr[0] + k * 0.04, wr[1] - 0.1, wr[2] + 0.04], [wr[0] + k * 0.05, wr[1] - 0.26, wr[2] + 0.12], 0.02, 0.003, claw, 4, false);
      const n = body.add(new Node(am.build())); n.pos = [s2 * 0.38, 2.0, 0.05]; P[s2 < 0 ? 'armL' : 'armR'] = n;
    }
    for (const s2 of [-1, 1]) { // digitigrade legs: thigh, backward hock, long foot
      const lm = new MB(), hip = [0, 0, 0], kn = [0, -0.45, 0.2], hk = [0, -0.85, -0.14], ft = [0, -1.18, 0.02];
      lm.sphere(0, -0.05, 0, 0.17, 0.2, 0.18, 8, fur); segm(lm, hip, kn, 0.15, 0.11, fur, 8); segm(lm, kn, hk, 0.1, 0.07, fur, 8); segm(lm, hk, ft, 0.07, 0.06, shade(fur, 0.85), 7);
      lm.sphere(0, -1.18, 0.1, 0.08, 0.05, 0.14, 8, shade(fur, 0.8)); for (let k = -1; k <= 1; k++) segm(lm, [k * 0.04, -1.19, 0.2], [k * 0.05, -1.21, 0.3], 0.018, 0.003, claw, 4, false);
      const L = body.add(new Node(lm.build())); L.pos = [s2 * 0.2, 1.2, -0.1]; P.legs.push(L);
    }
    let prev = [0, 1.25, -0.3]; for (let k = 1; k <= 5; k++) { const p = [0, 1.25 - k * 0.1, -0.3 - k * 0.09]; segm(tl, prev, p, 0.09 - k * 0.012, 0.08 - k * 0.012, fur, 7); prev = p; }
    node(tl, [0, 1.25, -0.3], 'tail');
  } else if (kind === 'hydra') {
    const sc = c, under = mixRGB(c, [0.9, 0.85, 0.6], 0.45), y0 = 0.42;
    furTorso(mb, [[-0.6, 0.15, 0.13, y0 + 0.2], [-0.45, 0.32, 0.26, y0 + 0.25], [-0.1, 0.38, 0.32, y0 + 0.3], [0.2, 0.34, 0.3, y0 + 0.32], [0.42, 0.24, 0.22, y0 + 0.36]], sc, under, 16);
    for (let k = 0; k < 8; k++) segm(mb, [0, y0 + 0.58 - Math.abs(k - 3) * 0.02, -0.45 + k * 0.12], [0, y0 + 0.76 - Math.abs(k - 3) * 0.03, -0.5 + k * 0.12], 0.05, 0.004, shade(sc, 0.6), 4, false); // back ridge
    body.add(new Node(mb.build()));
    P.necks = [];
    for (let i = 0; i < 3; i++) { // three heads on long necks
      const nm = new MB(), sp = (i - 1) * 0.42; let prev = [0, 0, 0];
      for (let k = 1; k <= 6; k++) { const f = k / 6, p = [sp * f, f * 1.05 + Math.sin(f * 3) * 0.1, 0.2 + f * 0.55 - f * f * 0.25]; segm(nm, prev, p, 0.15 - f * 0.06, 0.14 - f * 0.06, sc, 9); prev = p; }
      const h = prev; nm.sphere(h[0], h[1] + 0.03, h[2] + 0.06, 0.13, 0.11, 0.16, 10, sc);
      segm(nm, [h[0], h[1] + 0.02, h[2] + 0.12], [h[0], h[1] - 0.02, h[2] + 0.36], 0.085, 0.035, sc, 9); nm.sphere(h[0], h[1] - 0.05, h[2] + 0.2, 0.07, 0.035, 0.1, 8, under);
      for (const s2 of [-1, 1]) { nm.glow(0.8).sphere(h[0] + s2 * 0.08, h[1] + 0.08, h[2] + 0.14, 0.025, 0.025, 0.02, 6, ec).glow(0); segm(nm, [h[0] + s2 * 0.06, h[1] + 0.1, h[2]], [h[0] + s2 * 0.12, h[1] + 0.26, h[2] - 0.12], 0.03, 0.004, shade(sc, 0.6), 4, false); }
      for (let k = -1; k <= 1; k += 2) segm(nm, [h[0] + k * 0.04, h[1] - 0.04, h[2] + 0.3], [h[0] + k * 0.04, h[1] - 0.09, h[2] + 0.3], 0.012, 0.002, [0.95, 0.93, 0.85], 3, false);
      const n = body.add(new Node(nm.build())); n.pos = [sp * 0.3, y0 + 0.4, 0.3]; P.necks.push(n);
    }
    segm(tl, [0, y0 + 0.2, -0.55], [0, y0 + 0.05, -1.1], 0.14, 0.05, sc, 8); segm(tl, [0, y0 + 0.05, -1.1], [0, y0, -1.5], 0.05, 0.01, sc, 6, false); node(tl, [0, y0 + 0.2, -0.55], 'tail');
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const lm = new MB(), el = [sx * 0.2, -0.05, 0], ft = [sx * 0.26, -0.36, 0.06]; segm(lm, [0, 0, 0], el, 0.1, 0.08, sc, 7); segm(lm, el, ft, 0.08, 0.065, sc, 7); for (let k = -1; k <= 1; k++) segm(lm, ft, [ft[0] + k * 0.05, -0.4, ft[2] + 0.12], 0.025, 0.004, [0.9, 0.88, 0.8], 3, false); const L = body.add(new Node(lm.build())); L.pos = [sx * 0.3, y0 + 0.02, sz * 0.32]; P.legs.push(L); }
  } else if (kind === 'strider') {
    // a long-legged desert runner lizard (rideable): back ~1.1 high, long whip tail, neck frill
    const y0 = 0.78, under = mixRGB(c, [0.95, 0.9, 0.75], 0.45), claw = [0.25, 0.2, 0.15];
    furTorso(mb, [[-0.6, 0.12, 0.12, y0 + 0.12], [-0.45, 0.22, 0.2, y0 + 0.14], [-0.1, 0.25, 0.22, y0 + 0.15], [0.25, 0.23, 0.21, y0 + 0.17], [0.48, 0.15, 0.16, y0 + 0.22]], c, under, 16);
    for (let k = 0; k < 10; k++) mb.box(0, y0 + 0.35, -0.5 + k * 0.1, 0.05, 0.05, 0.06, shade(c, 0.65)); // spine scales
    for (let k = 0; k < 7; k++) mb.sphere(((k % 2) - 0.5) * 0.25, y0 + 0.3, -0.4 + k * 0.12, 0.05, 0.015, 0.05, 5, shade(c, 0.75));
    furTorso(mb, [[0.42, 0.14, 0.15, y0 + 0.25], [0.56, 0.1, 0.1, y0 + 0.42], [0.66, 0.085, 0.085, y0 + 0.58]], c, under, 12); // neck
    body.add(new Node(mb.build()));
    furTorso(hm, [[0.62, 0.1, 0.1, y0 + 0.66], [0.76, 0.1, 0.09, y0 + 0.66], [0.9, 0.07, 0.06, y0 + 0.62], [0.98, 0.04, 0.035, y0 + 0.6]], c, under, 12);
    for (const s2 of [-1, 1]) { eyeReal(hm, s2 * 0.08, y0 + 0.71, 0.78, 0.025, ec, s2); hm.setM(M4.trs(s2 * 0.08, y0 + 0.66, 0.64, 0, s2 * 0.6, s2 * -0.5, 1, 1, 1)); hm.sphere(0, 0, 0, 0.16, 0.12, 0.02, 9, shade(c, 0.85)); hm.setM(null); } // frill
    node(hm, [0, y0 + 0.62, 0.62], 'head');
    let prev = [0, y0 + 0.12, -0.58]; for (let k = 1; k <= 7; k++) { const f = k / 7, p = [0, y0 + 0.1 - f * 0.5 + f * f * 0.35, -0.58 - f * 1.3]; segm(tl, prev, p, 0.11 * (1 - f * 0.85), 0.1 * (1 - f * 0.9), c, 8); prev = p; }
    node(tl, [0, y0 + 0.12, -0.58], 'tail');
    quadLegs(y0, 0.85, 0.3, -0.38, 0.075, c, shade(c, 0.85), pawFoot(shade(c, 0.7), 0.07, claw));
  } else if (kind === 'kraken') {
    const sk = c, sucker = mixRGB(c, [0.95, 0.85, 0.8], 0.5);
    mb.sphere(0, 1.3, -0.15, 0.48, 0.62, 0.5, 14, sk); mb.sphere(0, 0.8, 0.05, 0.42, 0.32, 0.42, 12, shade(sk, 0.9));
    for (const s of [-1, 1]) { mb.sphere(s * 0.3, 0.95, 0.3, 0.12, 0.1, 0.06, 9, [0.9, 0.85, 0.6]); mb.glow(0.7).sphere(s * 0.31, 0.95, 0.35, 0.09, 0.025, 0.03, 6, ec).glow(0); }
    body.add(new Node(mb.build())); P.tents = [];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.28, tm = new MB(); let prev = [0, 0, 0];
      for (let k = 1; k <= 7; k++) { const f = k / 7, p = [Math.cos(a) * f * 0.9, -f * 0.62 + f * f * 0.3, Math.sin(a) * f * 0.9]; segm(tm, prev, p, 0.12 * (1 - f * 0.8), 0.12 * (1 - f * 0.85), sk, 7); if (k > 1) tm.sphere(p[0] * 0.98, p[1] - 0.05, p[2] * 0.98, 0.025, 0.015, 0.025, 4, sucker); prev = p; }
      const n = body.add(new Node(tm.build())); n.pos = [Math.cos(a) * 0.22, 0.7, Math.sin(a) * 0.22 + 0.05]; P.tents.push(n);
    }
  } else if (kind === 'jelly') {
    const bell = c; mb.glow(0.5).sphere(0, 1.25, 0, 0.5, 0.36, 0.5, 14, bell).glow(0);
    mb.glow(0.9).sphere(0, 1.25, 0, 0.26, 0.2, 0.26, 10, mixRGB(bell, ec, 0.5)).glow(0);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; mb.sphere(Math.cos(a) * 0.48, 1.02, Math.sin(a) * 0.48, 0.07, 0.05, 0.07, 5, light); }
    body.add(new Node(mb.build())); P.tents = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + 0.3, r = i % 2 ? 0.38 : 0.15, tm = new MB(); tm.glow(0.4); let prev = [0, 0, 0]; for (let k = 1; k <= 6; k++) { const p = [Math.sin(k * 0.9) * 0.05, -k * 0.16, 0]; segm(tm, prev, p, i % 2 ? 0.015 : 0.04, i % 2 ? 0.01 : 0.03, i % 2 ? light : mixRGB(bell, [1, 1, 1], 0.3), 5, false); prev = p; } tm.glow(0); const n = body.add(new Node(tm.build())); n.pos = [Math.cos(a) * r, 1.0, Math.sin(a) * r]; P.tents.push(n); }
  } else if (kind === 'imp') {
    const skin = c, horn = [0.2, 0.15, 0.12];
    mb.sphere(0, 0.75, 0, 0.17, 0.2, 0.15, 10, skin); mb.sphere(0, 0.7, 0.06, 0.12, 0.13, 0.1, 8, shade(skin, 1.15));
    for (const s of [-1, 1]) { segm(mb, [s * 0.08, 0.6, 0], [s * 0.1, 0.42, 0.04], 0.05, 0.04, skin, 6); segm(mb, [s * 0.1, 0.42, 0.04], [s * 0.1, 0.3, 0], 0.04, 0.03, skin, 5); mb.sphere(s * 0.1, 0.28, 0.04, 0.04, 0.03, 0.06, 6, horn); }
    body.add(new Node(mb.build()));
    hm.sphere(0, 1.02, 0.02, 0.15, 0.14, 0.14, 10, skin); hm.glow(0.9); for (const s of [-1, 1]) hm.sphere(s * 0.055, 1.04, 0.13, 0.03, 0.022, 0.02, 6, [1, 0.85, 0.2]); hm.glow(0);
    segm(hm, [-0.06, 0.95, 0.13], [0.06, 0.95, 0.13], 0.012, 0.012, black, 4, false); // grin
    for (const s of [-1, 1]) { segm(hm, [s * 0.08, 1.12, 0], [s * 0.16, 1.28, -0.06], 0.035, 0.004, horn, 5, false); segm(hm, [s * 0.14, 1.02, 0], [s * 0.26, 1.08, -0.04], 0.03, 0.004, skin, 4, false); }
    node(hm, [0, 0.95, 0], 'head');
    for (const s of [-1, 1]) { const am = new MB(); segm(am, [0, 0, 0], [s * 0.1, -0.14, 0.06], 0.035, 0.03, skin, 5); segm(am, [s * 0.1, -0.14, 0.06], [s * 0.12, -0.24, 0.1], 0.03, 0.02, skin, 5); for (let k = -1; k <= 1; k++) segm(am, [s * 0.12, -0.24, 0.1], [s * 0.12 + k * 0.02, -0.29, 0.14], 0.008, 0.002, horn, 3, false); const n = body.add(new Node(am.build())); n.pos = [s * 0.16, 0.85, 0]; P[s < 0 ? 'armL' : 'armR'] = n; }
    for (const s of [-1, 1]) { const wm = new MB(), mem = shade(skin, 0.6), sh = [0, 0, 0], tip = [s * 0.42, 0.22, -0.1], m2 = [s * 0.4, -0.04, -0.14], m3 = [s * 0.2, -0.12, -0.1]; segm(wm, sh, tip, 0.02, 0.008, shade(skin, 0.5), 4, false); wm.tri(sh, tip, m2, mem); wm.tri(sh, m2, m3, mem); const n = body.add(new Node(wm.build())); n.pos = [s * 0.08, 0.85, -0.12]; P[s < 0 ? 'wingL' : 'wingR'] = n; }
    let prev = [0, 0.62, -0.12]; for (let k = 1; k <= 5; k++) { const p = [Math.sin(k) * 0.05, 0.6 - k * 0.04 + k * k * 0.012, -0.12 - k * 0.08]; segm(tl, prev, p, 0.022, 0.018, skin, 4); prev = p; }
    tl.setM(M4.trs(prev[0], prev[1], prev[2], 0, 0, 0, 1, 1, 1)); tl.cyl(0, -0.02, 0, 0.06, 0, 0.1, 4, skin); tl.setM(null); node(tl, [0, 0.62, -0.12], 'tail');
    if (st || element === 'fire') { const fm = new MB(); fm.glow(1.2); for (let k = 0; k < 6; k++) fm.cyl(Math.cos(k) * 0.06, 0, Math.sin(k) * 0.06, 0.05, 0, 0.18 + (k % 3) * 0.06, 4, k % 2 ? [1, 0.6, 0.15] : [1, 0.85, 0.3]); fm.glow(0); const f = body.add(new Node(fm.build())); f.pos = [0, 1.15, 0]; P.flame = f; }
  }
  return root;
}
{
  const _raw = buildMonsterRaw;
  buildMonsterRaw = function (type, element, evolved) {
    const M = MONSTERS[type]; if (!M || !M.model) return _raw(type, element, evolved);
    const inner = buildCreature(type, element, evolved), B = MONSTERS[M.base] || M, k = (M.size || 1) / (B.size || 1);
    inner.scl = [k, k, k];
    const outer = new Node(); outer.add(inner); outer.parts = inner.parts; outer.inner = inner;
    return outer;
  };
  const _anim = animMonster;
  animMonster = function (m, type, walk, phase, attackT) {
    const M = MONSTERS[type]; if (!M || !M.model || !m.parts) return _anim(m, type, walk, phase, attackT);
    const p = m.parts, t = R.time, a = attackT > 0 ? 1 - attackT : -1, sd = m.seed ?? (m.seed = Math.random() * 50), kind = M.model;
    const reset = () => { p.body.pos = [0, 0, 0]; p.body.rot = [0, 0, 0]; };
    if (kind === 'bat' || kind === 'imp') {
      const fl = Math.sin(t * (kind === 'bat' ? 14 : 10) + phase) * (0.75 + 0.2 * walk);
      for (const [l, r] of [['armL', 'armR'], ['wingL', 'wingR']]) { if (p[l] && (kind === 'bat' || l === 'wingL')) p[l].rot = [0, kind === 'imp' ? -0.4 : 0, -fl]; if (p[r] && (kind === 'bat' || r === 'wingR')) p[r].rot = [0, kind === 'imp' ? 0.4 : 0, fl]; }
      p.body.pos = [0, Math.sin(t * 4 + phase) * 0.1, a >= 0 ? Math.sin(a * Math.PI) * 0.45 : 0]; p.body.rot = [0.15 * walk + (a >= 0 ? Math.sin(a * Math.PI) * 0.5 : 0), 0, Math.sin(t * 2 + sd) * 0.08];
      if (kind === 'imp') { if (p.armL) p.armL.rot = [a >= 0 ? -Math.sin(a * Math.PI) * 2 : Math.sin(t * 3) * 0.2, 0, 0]; if (p.armR) p.armR.rot = [a >= 0 ? -Math.sin(a * Math.PI) * 2 : -Math.sin(t * 3) * 0.2, 0, 0]; if (p.tail) p.tail.rot = [0, Math.sin(t * 3 + sd) * 0.4, 0]; if (p.flame) { const g = 1 + Math.sin(t * 12) * 0.12; p.flame.scl = [g, g * 1.2, g]; } }
      return;
    }
    if (kind === 'insect') {
      const sp = M.variant === 'moth' ? 9 : 48, amp = M.variant === 'moth' ? 0.7 : 0.5, fl = Math.sin(t * sp + phase) * amp;
      for (const pr of [0, 1]) { if (p['wingL' + pr]) p['wingL' + pr].rot = [0, 0, -fl - 0.1]; if (p['wingR' + pr]) p['wingR' + pr].rot = [0, 0, fl + 0.1]; }
      p.body.pos = [Math.sin(t * 2.3 + sd) * (M.variant === 'swarm' ? 0.25 : 0.06), Math.sin(t * 5 + phase) * 0.08, a >= 0 ? Math.sin(a * Math.PI) * 0.5 : 0];
      p.body.rot = [0.15 * walk + (a >= 0 ? Math.sin(a * Math.PI) * 0.7 : 0), M.variant === 'swarm' ? t * 1.5 : 0, 0];
      return;
    }
    if (kind === 'frog') {
      const hop = Math.max(0, Math.sin(phase * 1.2)), up = hop * 0.38 * walk;
      p.body.pos = [0, up, a >= 0 ? Math.sin(a * Math.PI) * 0.15 : 0]; p.body.rot = [-hop * 0.25 * walk, 0, 0];
      if (p.legs.length === 4) { p.legs[2].rot = [hop * 1.1 * walk, 0, 0]; p.legs[3].rot = [hop * 1.1 * walk, 0, 0]; p.legs[0].rot = p.legs[1].rot = [-hop * 0.5 * walk, 0, 0]; }
      if (p.throat) { const g = 1 + Math.max(0, Math.sin(t * 3 + sd)) * 0.35 * (1 - walk); p.throat.scl = [g, g, g]; }
      if (p.tongue) p.tongue.scl = [1, 1, a >= 0 ? Math.max(0.01, Math.sin(a * Math.PI) * 1.4) : 0.01];
      return;
    }
    if (kind === 'beetle' || kind === 'crab' || kind === 'mantis') {
      const A = 0.35 * walk + 0.04;
      p.legs.forEach((L, i) => { const side = i % 2, grp = (Math.floor(i / 2) + side) % 2, ph = phase * 1.8 + grp * Math.PI; L.rot = [Math.sin(ph) * A * (kind === 'crab' ? 0.3 : 1), 0, Math.max(0, Math.cos(ph)) * A * 0.6 * (side ? 1 : -1)]; });
      reset(); p.body.pos[1] = Math.abs(Math.sin(phase * 1.8)) * 0.02 * walk;
      if (kind === 'crab') { p.body.rot[2] = Math.sin(phase) * 0.05 * walk; const sn = a >= 0 ? Math.sin(a * Math.PI) : Math.max(0, Math.sin(t * 1.3 + sd)) * 0.2; if (p.armL) p.armL.rot = [-sn * 0.8, 0.2 + sn * 0.3, 0]; if (p.armR) p.armR.rot = [-sn * 0.8, -0.2 - sn * 0.3, 0]; }
      if (kind === 'mantis') { p.body.rot[1] = Math.sin(t * 0.8 + sd) * 0.15; const st2 = a >= 0 ? sm01(aSeg(a, 0.25, 0.5)) * (1 - aSeg(a, 0.5, 1)) : 0; if (p.armL) p.armL.rot = [-st2 * 1.4 + Math.sin(t * 1.2) * 0.04, 0, 0]; if (p.armR) p.armR.rot = [-st2 * 1.4 + Math.sin(t * 1.2 + 1) * 0.04, 0, 0]; }
      if (p.head) p.head.rot = [a >= 0 ? Math.sin(a * Math.PI) * 0.3 : 0, Math.sin(t * 0.6 + sd) * 0.2, 0];
      return;
    }
    if (kind === 'kraken' || kind === 'jelly') {
      const pulse = Math.sin(t * (kind === 'jelly' ? 2.5 : 1.8) + phase);
      p.body.pos = [0, (kind === 'jelly' ? 0.25 : 0.06) * pulse, a >= 0 ? Math.sin(a * Math.PI) * 0.3 : 0]; p.body.rot = [a >= 0 ? Math.sin(a * Math.PI) * 0.25 : 0, kind === 'jelly' ? t * 0.3 : 0, 0];
      if (kind === 'jelly') p.body.scl = [1 + pulse * 0.06, 1 - pulse * 0.08, 1 + pulse * 0.06];
      (p.tents || []).forEach((n, i) => { n.rot = [Math.sin(t * 2 + i * 0.8 + phase) * 0.25 - (a >= 0 && i % 2 ? Math.sin(a * Math.PI) * 0.8 : 0), 0, Math.cos(t * 1.7 + i) * 0.2]; });
      return;
    }
    if (kind === 'werewolf') {
      _anim(m.inner || m, 'golem', walk, phase, attackT);
      p.body.rot[0] += 0.12; if (p.head) p.head.rot = [a >= 0 ? -Math.sin(a * Math.PI) * 0.5 : Math.sin(t * 0.7 + sd) * 0.08, Math.sin(t * 0.5 + sd) * 0.25 * (1 - walk), 0];
      if (p.tail) p.tail.rot = [0, Math.sin(t * 3 + sd) * 0.3, 0];
      return;
    }
    // four-legged bodies use the shared quadruped gait
    _anim(m.inner || m, 'quad', walk, phase, attackT);
    if (p.necks) p.necks.forEach((n, i) => { const off = i * 2.1 + sd; n.rot = [Math.sin(t * 1.3 + off) * 0.12 + (a >= 0 && i === (Math.floor(sd) % 3) ? lerp(-0.4 * easeO(aSeg(a, 0, 0.35)), 0.6, sm01(aSeg(a, 0.35, 0.6))) * (1 - aSeg(a, 0.6, 1)) : 0), Math.sin(t * 0.9 + off) * 0.3, Math.sin(t * 1.1 + off) * 0.08]; });
    if ((kind === 'strider' || kind === 'hydra') && p.tail) p.tail.rot = [0, Math.sin(phase * 1.2 + t * 0.6) * (0.2 + 0.2 * walk), 0];
    if (kind === 'lizard' && p.tail) p.tail.rot = [0, Math.sin(phase * 1.2 + t * 0.6) * (0.25 + 0.2 * walk), 0];
    if (kind === 'lizard') m.parts.body.rot[1] = Math.sin(phase * 1.2) * 0.12 * walk;
  };
}
