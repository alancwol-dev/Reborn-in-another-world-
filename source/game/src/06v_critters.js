// ============================================================================
//  AMBIENT WILDLIFE — harmless creatures that make the world feel alive:
//  squirrels that scamper and bolt up trees, songbirds that hop and peck then
//  scatter, flocks wheeling overhead (crows, vultures, eagles, parrots),
//  desert lizards, swamp frogs and fish leaping in the rivers.
// ============================================================================
const CRIT = { list: [], t: 0, last: 0, meshes: {} };
function critMesh(key, fn) { if (CRIT.meshes[key]) return CRIT.meshes[key]; const mb = new MB(); const _ps = MB.autoSmooth; MB.autoSmooth = true; try { fn(mb); } finally { MB.autoSmooth = _ps; } if (typeof skinPass === 'function') { const kd = /^b[bw]/.test(key) ? 'feather' : key === 'liz' ? 'scale' : key === 'frog' || key === 'fish' ? 'hide' : 'fur'; for (let i = 6; i < mb.v.length; i += 8) if (mb.v[i] === 0 && mb.v[i - 3] + mb.v[i - 2] + mb.v[i - 1] > 0.35) mb.v[i] = -SKIN_ID[kd]; } return CRIT.meshes[key] = mb.build(); }
const CR_EYE = [0.03, 0.03, 0.03];
function critSquirrel(grey) {
  const c = grey ? [0.5, 0.48, 0.46] : [0.66, 0.36, 0.16], b = [0.92, 0.86, 0.74], k = grey ? 'sqg' : 'sq';
  const body = critMesh(k + 'b', mb => {
    mb.sphere(0, 0.11, -0.01, 0.075, 0.08, 0.12, 10, c); mb.sphere(0, 0.09, 0.03, 0.055, 0.06, 0.07, 8, b);
    mb.sphere(0, 0.18, 0.1, 0.055, 0.052, 0.06, 10, c); mb.sphere(0, 0.165, 0.15, 0.025, 0.022, 0.025, 6, b);
    for (const s of [-1, 1]) { mb.cyl(s * 0.03, 0.22, 0.09, 0.014, 0, 0.04, 4, c); mb.sphere(s * 0.03, 0.19, 0.145, 0.01, 0.01, 0.008, 5, CR_EYE); mb.sphere(s * 0.045, 0.03, 0.06, 0.018, 0.035, 0.02, 5, c); mb.sphere(s * 0.05, 0.05, -0.06, 0.03, 0.05, 0.04, 6, c); }
    mb.sphere(0, 0.168, 0.172, 0.008, 0.007, 0.006, 4, [0.2, 0.1, 0.1]);
  });
  const tail = critMesh(k + 't', mb => { HD.tube(mb, [[0, 0, 0], [0, 0.06, -0.08], [0, 0.18, -0.1], [0, 0.27, -0.05], [0, 0.29, 0.02]], [0.03, 0.055, 0.06, 0.05, 0.02], t => HD.mix(c, HD.sh(c, 1.25), t), 8); });
  return { body, tail };
}
function critBird(kind) {
  const P = { robin: [[0.42, 0.32, 0.24], [0.9, 0.42, 0.2], [0.95, 0.65, 0.2]], finch: [[0.85, 0.75, 0.2], [0.95, 0.85, 0.3], [0.9, 0.6, 0.2]], jay: [[0.25, 0.42, 0.78], [0.85, 0.88, 0.92], [0.15, 0.15, 0.18]], sparrow: [[0.5, 0.38, 0.26], [0.78, 0.7, 0.58], [0.35, 0.3, 0.25]],
    crow: [[0.08, 0.08, 0.1], [0.12, 0.12, 0.15], [0.15, 0.15, 0.15]], vulture: [[0.18, 0.12, 0.1], [0.75, 0.45, 0.4], [0.75, 0.7, 0.55]], eagle: [[0.36, 0.24, 0.14], [0.95, 0.95, 0.92], [0.95, 0.75, 0.2]], parrot: [[0.85, 0.15, 0.12], [0.2, 0.55, 0.9], [0.95, 0.85, 0.2]] }[kind];
  const big = kind === 'crow' || kind === 'vulture' || kind === 'eagle' || kind === 'parrot', s = kind === 'vulture' || kind === 'eagle' ? 3.2 : kind === 'crow' ? 2 : kind === 'parrot' ? 1.8 : 1;
  const body = critMesh('bb' + kind, mb => {
    mb.sphere(0, 0.07 * s, 0, 0.045 * s, 0.045 * s, 0.075 * s, 10, P[0]); mb.sphere(0, 0.06 * s, 0.02 * s, 0.038 * s, 0.035 * s, 0.05 * s, 8, P[1]);
    mb.sphere(0, 0.11 * s, 0.06 * s, 0.033 * s, 0.032 * s, 0.035 * s, 9, kind === 'eagle' || kind === 'vulture' ? P[1] : P[0]);
    mb.cyl(0, 0.105 * s, 0.09 * s, 0.009 * s, 0, 0.035 * s, 5, P[2]); mb.setM(M4.trs(0, 0.105 * s, 0.09 * s, 1.57, 0, 0, 1, 1, 1)); mb.cyl(0, 0, 0, 0.01 * s, 0, 0.03 * s, 5, P[2]); mb.setM(null);
    for (const sd of [-1, 1]) mb.sphere(sd * 0.022 * s, 0.118 * s, 0.075 * s, 0.006 * s, 0.006 * s, 0.005 * s, 4, CR_EYE);
    mb.setM(M4.trs(0, 0.075 * s, -0.06 * s, -0.25, 0, 0, 1, 1, 1)); mb.sphere(0, 0, -0.03 * s, 0.025 * s, 0.006 * s, 0.05 * s, 6, P[0]); mb.setM(null);
    for (const sd of [-1, 1]) mb.cyl(sd * 0.015 * s, 0, 0.005 * s, 0.003 * s, 0.003 * s, 0.035 * s, 3, [0.4, 0.3, 0.2]);
  });
  const wing = critMesh('bw' + kind, mb => { mb.sphere(0.055 * s * (big ? 1.4 : 1), 0, 0, 0.06 * s * (big ? 1.4 : 1), 0.006 * s, 0.035 * s, 8, P[0]); if (kind === 'eagle' || kind === 'vulture' || kind === 'crow') for (let k = 0; k < 4; k++) mb.sphere(0.13 * s + k * 0.012 * s, 0, -0.01 * s - k * 0.008 * s, 0.025 * s, 0.004 * s, 0.01 * s, 5, HD.sh(P[0], 0.8)); if (kind === 'parrot') mb.sphere(0.07 * s, 0.002, -0.01, 0.04 * s, 0.006 * s, 0.025 * s, 6, P[1]); });
  return { body, wing, s };
}
function critLizard() { return critMesh('liz', mb => { const c = [0.72, 0.58, 0.36], d = [0.52, 0.4, 0.24]; HD.tube(mb, [[0, 0.03, 0.12], [0, 0.035, 0.05], [0, 0.03, -0.05], [0.01, 0.02, -0.14], [0.03, 0.015, -0.22]], [0.018, 0.03, 0.028, 0.014, 0.004], t => (((t * 14) | 0) % 2 ? c : d), 7); mb.sphere(0, 0.035, 0.14, 0.02, 0.016, 0.03, 7, c); for (const s of [-1, 1]) { mb.sphere(s * 0.014, 0.045, 0.15, 0.005, 0.005, 0.005, 4, CR_EYE); for (const z of [0.06, -0.04]) HD.tube(mb, [[s * 0.02, 0.03, z], [s * 0.045, 0.015, z + 0.01], [s * 0.05, 0.0, z + 0.025]], 0.006, c, 4); } }); }
function critFrog() { return critMesh('frog', mb => { const c = [0.3, 0.52, 0.22]; mb.sphere(0, 0.035, 0, 0.045, 0.03, 0.05, 9, c); mb.sphere(0, 0.03, 0.01, 0.035, 0.02, 0.04, 7, [0.85, 0.82, 0.55]); for (const s of [-1, 1]) { mb.sphere(s * 0.025, 0.06, 0.03, 0.014, 0.014, 0.014, 6, c); mb.sphere(s * 0.027, 0.065, 0.04, 0.007, 0.007, 0.006, 4, CR_EYE); mb.sphere(s * 0.045, 0.015, -0.025, 0.02, 0.012, 0.03, 6, HD.sh(c, 0.85)); } }); }
function critFish() { return critMesh('fish', mb => { const c = [0.7, 0.76, 0.8]; mb.sphere(0, 0, 0, 0.03, 0.045, 0.11, 9, c); mb.sphere(0, -0.012, 0.01, 0.025, 0.025, 0.08, 7, [0.92, 0.92, 0.88]); mb.tri([0, 0, -0.1], [0, 0.05, -0.17], [0, -0.05, -0.17], HD.sh(c, 0.8)); mb.tri([0, 0, -0.1], [0, -0.05, -0.17], [0, 0.05, -0.17], HD.sh(c, 0.8)); for (const s of [-1, 1]) mb.sphere(s * 0.022, 0.01, 0.07, 0.006, 0.006, 0.005, 4, CR_EYE); }); }

function critNew(type, x, z, o = {}) {
  const c = { type, x, z, y: groundY(x, z), rot: Math.random() * 6.28, t: Math.random() * 3, st: 'idle', node: new Node(), vx: 0, vz: 0, vy: 0, ...o };
  if (type === 'squirrel') { const m = critSquirrel(Math.random() < 0.3); c.node.mesh = m.body; c.tail = c.node.add(new Node(m.tail)); c.tail.pos = [0, 0.1, -0.11]; }
  else if (type === 'bird' || type === 'sky') { const m = critBird(c.kind); c.node.mesh = m.body; c.wl = c.node.add(new Node(m.wing)); c.wr = c.node.add(new Node(m.wing)); for (const w of [c.wl, c.wr]) w.pos = [0, 0.085 * m.s, 0.005]; c.wl.scl = [-1, 1, 1]; c.s = m.s; }
  else if (type === 'lizard') c.node.mesh = critLizard();
  else if (type === 'frog') c.node.mesh = critFrog();
  else if (type === 'fish') c.node.mesh = critFish();
  CRIT.list.push(c); return c;
}
function critTreeNear(x, z, r) {
  let best = null, bd = r * r; const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const ch = chunks.get(chunkKey(cx + dx, cz + dz)); if (ch && ch.trees) for (const t of ch.trees) { const d = dist2(x, z, t[0], t[1]); if (d < bd) { bd = d; best = t; } } }
  return best;
}
function critSpawn() {
  const night = isNight(G.time), counts = {}; for (const c of CRIT.list) counts[c.type] = (counts[c.type] || 0) + 1;
  const a = Math.random() * 6.28, r = 14 + Math.random() * 22, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
  if (nearCity(x, z, CITY_R + 2) && Math.random() < 0.7) return;
  const h = groundY(x, z), b = biomeAt(x, z), rv = typeof riverAt === 'function' ? riverAt(x, z) : null;
  if (h < 0.1) { if (rv && rv.d < rv.w * 0.8 && (counts.fish || 0) < 2 && Math.random() < 0.5) critNew('fish', x, z, { st: 'jump', t: 0, y: -0.2, dx: rv.dx, dz: rv.dz }); return; }
  if ((b === 'forest' || b === 'blossom' || b === 'plains' || b === 'jungle') && !night) {
    if ((counts.squirrel || 0) < 3 && b !== 'plains' && Math.random() < 0.45) critNew('squirrel', x, z);
    else if ((counts.bird || 0) < 8 && Math.random() < 0.6) { const kind = b === 'jungle' ? 'parrot' : ['robin', 'finch', 'jay', 'sparrow'][(Math.random() * 4) | 0]; for (let i = 0; i < 2 + ((Math.random() * 3) | 0); i++) critNew('bird', x + (Math.random() - 0.5) * 3, z + (Math.random() - 0.5) * 3, { kind }); }
  }
  if (b === 'desert' || b === 'badlands') { if ((counts.lizard || 0) < 4) critNew('lizard', x, z); }
  if ((b === 'swamp' || (rv && rv.d < rv.w + 4)) && (counts.frog || 0) < 4 && h < 1.2) critNew('frog', x, z);
  // a flock wheeling overhead
  if ((counts.sky || 0) === 0 && Math.random() < 0.3) {
    const kind = b === 'desert' || b === 'badlands' ? 'vulture' : b === 'snow' || night ? 'crow' : b === 'mountain' ? 'eagle' : b === 'jungle' ? 'parrot' : 'crow', n = kind === 'vulture' || kind === 'eagle' ? 2 + ((Math.random() * 2) | 0) : 5 + ((Math.random() * 4) | 0);
    const cx = P.x + (Math.random() - 0.5) * 30, cz = P.z + (Math.random() - 0.5) * 30, rr = kind === 'vulture' || kind === 'eagle' ? 9 : 6, y = Math.max(h, P.y) + (kind === 'vulture' || kind === 'eagle' ? 16 : 11);
    for (let i = 0; i < n; i++) critNew('sky', cx, cz, { kind, cx, cz, R: rr + (Math.random() - 0.5) * 3, ph: i / n * 6.28 + Math.random() * 0.4, sy: y + (Math.random() - 0.5) * 2, life: 40 + Math.random() * 30, sp: (kind === 'vulture' || kind === 'eagle' ? 0.25 : 0.55) * (Math.random() < 0.5 ? -1 : 1) });
  }
}
function critTick(dt) {
  CRIT.t += dt; if (CRIT.t > 1.2) { CRIT.t = 0; if (CRIT.list.length < 26) critSpawn(); }
  const pd = (c) => Math.hypot(c.x - P.x, c.z - P.z);
  for (const c of CRIT.list) {
    c.t += dt; const d = pd(c);
    if (d > 60 || c.dead) { c.dead = true; continue; }
    if (c.type === 'squirrel') {
      if (c.st !== 'flee' && c.st !== 'climb' && d < 6) { c.st = 'flee'; c.tree = critTreeNear(c.x, c.z, 14); }
      if (c.st === 'idle') { if (c.t > 1 + Math.random() * 2) { c.st = 'hop'; c.t = 0; c.rot += (Math.random() - 0.5) * 2.5; c.hopL = 0.5 + Math.random() * 1.2; } }
      else if (c.st === 'hop') { const sp = 2.4; c.x += Math.sin(c.rot) * sp * dt; c.z += Math.cos(c.rot) * sp * dt; if (c.t * sp > c.hopL) { c.st = 'idle'; c.t = 0; } }
      else if (c.st === 'flee') { let tx, tz; if (c.tree) { tx = c.tree[0]; tz = c.tree[1]; } else { tx = c.x + (c.x - P.x); tz = c.z + (c.z - P.z); } c.rot = Math.atan2(tx - c.x, tz - c.z); const sp = 6; c.x += Math.sin(c.rot) * sp * dt; c.z += Math.cos(c.rot) * sp * dt; if (c.tree && Math.hypot(tx - c.x, tz - c.z) < 0.35) { c.st = 'climb'; c.t = 0; c.cy = groundY(c.x, c.z); } if (c.t > 4) c.dead = true; }
      else if (c.st === 'climb') { c.cy += dt * 2.8; if (c.t > 2.2) c.dead = true; }
      const gy = groundY(c.x, c.z); c.y = c.st === 'climb' ? c.cy : gy + (c.st === 'hop' || c.st === 'flee' ? Math.abs(Math.sin(c.t * 14)) * 0.12 : 0);
      c.node.rot = c.st === 'climb' ? [-1.45, c.rot, 0] : [0, c.rot, 0];
      c.tail.rot = [Math.sin(c.t * (c.st === 'idle' ? 3 : 12)) * 0.25 - (c.st === 'idle' ? 0 : 0.4), 0, 0];
    } else if (c.type === 'bird') {
      if (c.st !== 'fly' && d < 6.5) { c.st = 'fly'; c.t = 0; c.vx = (c.x - P.x) / d * 4 + (Math.random() - 0.5) * 2; c.vz = (c.z - P.z) / d * 4 + (Math.random() - 0.5) * 2; c.vy = 3 + Math.random() * 2; c.rot = Math.atan2(c.vx, c.vz); if (Math.random() < 0.3 && typeof AUDIO !== 'undefined' && AUDIO.sfx) AUDIO.sfx('flap', 0.3); }
      if (c.st === 'fly') { c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; c.vy = Math.max(0.6, c.vy - dt * 0.8); const f = Math.sin(c.t * 38) * 0.9; c.wl.rot = [0, 0, -f]; c.wr.rot = [0, 0, f]; c.node.rot = [-0.25, c.rot, 0]; if (c.t > 5) c.dead = true; }
      else {
        if (c.t > 0.6 + Math.random() * 1.5) { c.t = 0; if (Math.random() < 0.5) { c.rot += (Math.random() - 0.5) * 2; c.hop = 0.25; } }
        if (c.hop > 0) { c.hop -= dt; c.x += Math.sin(c.rot) * dt * 1.4; c.z += Math.cos(c.rot) * dt * 1.4; }
        c.y = groundY(c.x, c.z) + (c.hop > 0 ? Math.abs(Math.sin(c.hop * 25)) * 0.05 : 0);
        const peck = Math.max(0, Math.sin(c.t * 9)) ** 4; c.node.rot = [peck * 0.5, c.rot, 0]; c.wl.rot = [0.1, 1.35, 0.25]; c.wr.rot = [0.1, -1.35, -0.25];
      }
    } else if (c.type === 'sky') {
      c.ph += c.sp * dt; c.life -= dt; if (c.life < 0) c.sy += dt * 3;
      if (c.life < -8) c.dead = true;
      const nx = c.cx + Math.cos(c.ph) * c.R, nz = c.cz + Math.sin(c.ph) * c.R; c.rot = Math.atan2(nx - c.x, nz - c.z) || c.rot; c.x = nx; c.z = nz; c.y = c.sy + Math.sin(c.ph * 2) * 0.6;
      const glide = c.kind === 'vulture' || c.kind === 'eagle' ? (Math.sin(c.t * 0.5 + c.ph) > -0.7 ? 0.1 : 1) : (Math.sin(c.t * 0.8 + c.ph) > 0.3 ? 0.15 : 1);
      const f = glide > 0.5 ? Math.sin(c.t * (c.s > 2 ? 8 : 20)) * 0.8 : 0.08; c.wl.rot = [0, 0, -f]; c.wr.rot = [0, 0, f]; c.node.rot = [0, c.rot, Math.sign(c.sp) * 0.25];
    } else if (c.type === 'lizard') {
      if (c.t > c.next) { c.t = 0; c.next = 0.3 + Math.random() * 2.5; c.dart = 0.25 + Math.random() * 0.3; c.rot += (Math.random() - 0.5) * 3; }
      if (d < 4 && !c.fled) { c.fled = true; c.rot = Math.atan2(c.x - P.x, c.z - P.z); c.dart = 1.2; c.t = 0; c.next = 3; }
      if (c.dart > 0) { c.dart -= dt; c.x += Math.sin(c.rot) * dt * 5; c.z += Math.cos(c.rot) * dt * 5; }
      if (c.next == null) c.next = 1;
      c.y = groundY(c.x, c.z); c.node.rot = [0, c.rot + (c.dart > 0 ? Math.sin(c.t * 40) * 0.2 : 0), 0];
    } else if (c.type === 'frog') {
      if (c.t > (c.next || 2)) { c.t = 0; c.next = 1.5 + Math.random() * 4; c.jump = 0.45; c.rot += (Math.random() - 0.5) * 2; if (Math.random() < 0.15 && typeof AUDIO !== 'undefined' && AUDIO.sfx) AUDIO.sfx('ribbit', 0.25); }
      if (d < 3 && !c.fled) { c.fled = true; c.rot = Math.atan2(c.x - P.x, c.z - P.z); c.jump = 0.45; c.t = 0; }
      let air = 0; if (c.jump > 0) { c.jump -= dt; c.x += Math.sin(c.rot) * dt * 2.6; c.z += Math.cos(c.rot) * dt * 2.6; air = Math.sin((0.45 - c.jump) / 0.45 * 3.14) * 0.25; }
      c.y = Math.max(groundY(c.x, c.z), -0.13) + air; c.node.rot = [air > 0 ? -0.4 : 0, c.rot, 0];
    } else if (c.type === 'fish') {
      const T = c.t / 0.9; if (T > 1) { emit(c.x, -0.1, c.z, 8, [0.8, 0.9, 1], { speed: 1.2, up: 1.6, life: 0.5, size: 0.06 }); c.dead = true; continue; }
      if (!c.splashed) { c.splashed = true; emit(c.x, -0.1, c.z, 8, [0.8, 0.9, 1], { speed: 1.2, up: 1.6, life: 0.5, size: 0.06 }); }
      c.x += (c.dx || 0.5) * dt * 1.6; c.z += (c.dz || 0.5) * dt * 1.6; c.y = -0.15 + Math.sin(T * 3.14) * 0.9; c.rot = Math.atan2(c.dx || 0.5, c.dz || 0.5); c.node.rot = [-(Math.cos(T * 3.14)) * 1.1, c.rot, 0];
    }
    c.node.pos = [c.x, c.y, c.z];
  }
  CRIT.list = CRIT.list.filter(c => !c.dead);
}
{
  const _da = drawActors;
  drawActors = function (list) {
    if (G.scene === 'world' && !G.dun && G.started && P) {
      if (R.pass === 'main' && !G.paused) { const now = performance.now(), dt = Math.min(0.1, (now - (CRIT.last || now)) / 1000); CRIT.last = now; try { critTick(dt); } catch (e) { console.warn('critters', e); CRIT.list = []; } }
      if (CRIT.list.length) list = list.concat(CRIT.list.map(c => ({ node: c.node })));
    } else if (CRIT.list.length) CRIT.list = [];
    return _da.call(this, list);
  };
}
