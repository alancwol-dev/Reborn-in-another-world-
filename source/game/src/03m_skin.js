// ============================================================================
//  LIVING SKIN — gives every monster, pet and mount the same finish as the
//  hero models: rounder bodies, and a surface that suits the animal. Wolves
//  and bears grow real fur, drakes and serpents wear scales, spiders and
//  beetles have glossy shell with bristles, birds are feathered, frogs and
//  krakens are wet, slimes are lit gels, golems are cracked and mossy rock.
//  Works on the finished meshes, so all of the game's creatures get it.
// ============================================================================
const SKIN_ID = { fur: 23, scale: 24, chitin: 25, hide: 26, feather: 27, slime: 28, rock: 29 };
const SKIN_BODY = { wolf: 'fur', bear: 'fur', boar: 'fur', deer: 'fur', rabbit: 'fur', yeti: 'fur', bat: 'fur', rat: 'fur', feline: 'fur', mammoth: 'fur', hoofed: 'fur', werewolf: 'fur', drake: 'scale', serpent: 'scale', lizard: 'scale', hydra: 'scale', strider: 'scale', tortoise: 'scale', spider: 'chitin', scorpion: 'chitin', beetle: 'chitin', crab: 'chitin', mantis: 'chitin', insect: 'chitin', hawk: 'feather', frog: 'hide', kraken: 'hide', imp: 'hide', jelly: 'slime', slime: 'slime', golem: 'rock' };
// coat length in metres, strands per square metre
const COAT = { wolf: [0.085, 950], bear: [0.085, 800], boar: [0.075, 650], deer: [0.03, 700], rabbit: [0.04, 1500], yeti: [0.17, 620], bat: [0.045, 1300], rat: [0.035, 1300], feline: [0.035, 1000], mammoth: [0.2, 420], hoofed: [0.028, 650], werewolf: [0.1, 800], spider: [0.07, 260], insect: [0.03, 500], hawk: [0.07, 900], imp: null, kraken: null };
function skinKind(type) { const M = MONSTERS[type] || {}, b = M.model || (M.base && MONSTERS[M.base] && MONSTERS[M.base].model) || M.base || type; return [SKIN_BODY[b] || null, b]; }
const skinClaw = [[0.85, 0.8, 0.68], [0.9, 0.88, 0.8], [0.95, 0.92, 0.85], [0.9, 0.85, 0.7], [1, 1, 1], [0.92, 0.9, 0.82]];
function skinPass(mb, type, seed) {
  const [kind, body] = skinKind(type); if (!kind || !mb.v.length) return;
  if (kind === 'rock' && hdQ() > 0) { // chip the smooth blocks: split every face and push the points about
    const V = mb.v, o = [], jit = p => { const k = Math.min(1, Math.hypot(p[0], p[1], p[2]) + 0.3) * 0.055, h = s => (HD.vn(Math.round(p[0] * 200) + s, Math.round(p[1] * 200), Math.round(p[2] * 200)) - 0.5) * 2 * k; return [p[0] + h(1), p[1] + h(2), p[2] + h(3)]; };
    for (let i = 0; i + 24 <= V.length; i += 24) { const c = V.slice(i + 3, i + 8); if (c[3] !== 0) { for (let q = 0; q < 24; q++) o.push(V[i + q]); continue; } const p = [0, 8, 16].map(q => [V[i + q], V[i + q + 1], V[i + q + 2]]), m = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => p[a].map((x, k) => (x + p[b][k]) / 2)), J = p.concat(m).map(jit); for (const t of [[0, 3, 5], [3, 1, 4], [5, 4, 2], [3, 4, 5]]) for (const q of t) o.push(...J[q], ...c); }
    mb.v = o;
  }
  const v = mb.v, nT = Math.floor(v.length / 24), id = SKIN_ID[kind], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], ok = [];
  for (let t = 0, i = 0; t < nT; t++, i += 24) {
    if (v[i + 6] !== 0 || v[i + 7] > 0) continue; const r = v[i + 3], g = v[i + 4], b = v[i + 5], lum = r * 0.3 + g * 0.59 + b * 0.11;
    if (lum < 0.09 || lum > 0.97 || Math.abs((v[i + 8] - v[i]) * (v[i + 17] - v[i + 1]) - (v[i + 9] - v[i + 1]) * (v[i + 16] - v[i])) + Math.abs((v[i + 9] - v[i + 1]) * (v[i + 18] - v[i + 2]) - (v[i + 10] - v[i + 2]) * (v[i + 17] - v[i + 1])) + Math.abs((v[i + 10] - v[i + 2]) * (v[i + 16] - v[i]) - (v[i + 8] - v[i]) * (v[i + 18] - v[i + 2])) < 0.006 && skinClaw.some(c => Math.abs(c[0] - r) + Math.abs(c[1] - g) + Math.abs(c[2] - b) < 0.05)) continue;   // eyes, claws, teeth and hooves stay as they are
    ok.push(i); for (let q = 0; q < 3; q++) for (let a = 0; a < 3; a++) { const p = v[i + q * 8 + a]; if (p < lo[a]) lo[a] = p; if (p > hi[a]) hi[a] = p; }
  }
  if (!ok.length) return;
  const ex = [0, 1, 2].map(a => Math.max(hi[a] - lo[a], 0.01)), mx = Math.max(...ex), thin = Math.min(...ex) < mx * 0.13, mat = thin && kind !== 'feather' && kind !== 'chitin' ? 26 : id;
  for (const i of ok) { v[i + 6] = v[i + 14] = v[i + 22] = -mat; }
  const coat = COAT[body]; if (!coat || thin || hdQ() === 0) return;
  // --- grow a coat: strands sampled evenly over the surface, lying back along the body ---
  const M = MONSTERS[type] || {}, rnd = mulberry(seed * 977 + 13), cen = [0, 1, 2].map(a => (lo[a] + hi[a]) / 2), q = hdQ(), cum = []; let tot = 0;
  for (const i of ok) { const ax = v[i + 8] - v[i], ay = v[i + 9] - v[i + 1], az = v[i + 10] - v[i + 2], bx = v[i + 16] - v[i], by = v[i + 17] - v[i + 1], bz = v[i + 18] - v[i + 2]; tot += Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2; cum.push(tot); }
  const N = Math.min(q >= 2 ? 4600 : 1500, Math.round(tot * coat[1] * (kind === 'fur' ? 1.7 : 1) * (q >= 2 ? 1 : 0.4))), feather = kind === 'feather', bristle = kind === 'chitin'; let c = 0; const out = [];
  for (let s = 0; s < N; s++) {
    const w = (s + rnd()) / N * tot; while (c < cum.length - 1 && cum[c] < w) c++; const i = ok[c];
    let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const P = [0, 1, 2].map(k => v[i + k] + (v[i + 8 + k] - v[i + k]) * a + (v[i + 16 + k] - v[i + k]) * b);
    const A = [0, 1, 2].map(k => v[i + 8 + k] - v[i + k]), B = [0, 1, 2].map(k => v[i + 16 + k] - v[i + k]); let n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; const nl = Math.hypot(...n); if (nl < 1e-9) continue; n = n.map(x => x / nl);
    if ((P[0] - cen[0]) * n[0] / (ex[0] * ex[0]) + (P[1] - cen[1]) * n[1] / (ex[1] * ex[1]) + (P[2] - cen[2]) * n[2] / (ex[2] * ex[2]) < 0) n = n.map(x => -x);
    // lie of the coat: back along the body, falling with gravity on the flanks
    let d = [(rnd() - 0.5) * 0.5, -0.55 - (Math.abs(n[1]) < 0.6 ? 0.35 : 0) + (rnd() - 0.5) * 0.3, -0.75 + (rnd() - 0.5) * 0.3]; const dn = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; d = d.map((x, k) => x - dn * n[k]); const dl = Math.hypot(...d) || 1; const lift = bristle ? 1.4 : feather ? 0.14 : coat[0] > 0.14 ? 0.26 : 0.4; d = d.map((x, k) => x / dl + n[k] * lift); const d2 = Math.hypot(...d);
    const len = coat[0] * (0.6 + rnd() * 0.8) * (bristle ? 0.8 : 1) * (kind === 'fur' && P[1] > cen[1] + ex[1] * 0.25 ? 1.25 : 1), wd = (feather ? 0.42 : bristle ? 0.07 : 0.085) * len + 0.0022; let u = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]]; const ul = Math.hypot(...u) || 1; u = u.map(x => x / ul * wd);
    const T = P.map((x, k) => x + d[k] / d2 * len), sk = 0.72 + rnd() * 0.42, C = [v[i + 3], v[i + 4], v[i + 5]], root = C.map(x => x * sk * (bristle ? 0.45 : 0.66)), tip = C.map(x => Math.min(1, x * sk * (bristle ? 0.7 : 1.22) + (bristle ? 0 : 0.03)));
    const o = P.map((x, k) => x - n[k] * 0.006);
    if (feather) { const m = P.map((x, k) => x + d[k] / d2 * len * 0.6 + n[k] * 0.006); out.push([o, m.map((x, k) => x + u[k]), m.map((x, k) => x - u[k]), root, C, C, 27], [m.map((x, k) => x + u[k]), T, m.map((x, k) => x - u[k]), C, tip, C, 27]); }
    else out.push([o.map((x, k) => x + u[k]), T, o.map((x, k) => x - u[k]), root, tip, root, 0]);
  }
  for (const [p, q2, r, a, b, e, m] of out) v.push(p[0], p[1], p[2], a[0], a[1], a[2], m ? -m : 0, 0, q2[0], q2[1], q2[2], b[0], b[1], b[2], m ? -m : 0, 0, r[0], r[1], r[2], e[0], e[1], e[2], m ? -m : 0, 0);
}
// a posed copy of a finished model: new joints, same meshes. Spawning a second wolf costs almost nothing
function cloneRig(root) {
  const map = new Map();
  const cp = o => {
    if (o === null || typeof o !== 'object' || o.vao) return o; if (map.has(o)) return map.get(o);
    if (ArrayBuffer.isView(o)) { const r = o.slice(); map.set(o, r); return r; }
    const r = Array.isArray(o) ? [] : Object.create(Object.getPrototypeOf(o)); map.set(o, r); for (const k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = cp(o[k]); return r;
  };
  return cp(root);
}
const rigCache = {};
// build once per look with rounder primitives and the skin pass, then hand out copies
function skinnedRig(key, type, fn) {
  if (rigCache[key]) return cloneRig(rigCache[key]);
  const P = MB.prototype, _s = P.sphere, _c = P.cyl, _b = P.build; let n = 0; const up = (r, s) => type && r > 0.05 && s > 5 ? Math.min(20, Math.round(s * 1.5)) : s;
  P.sphere = function (x, y, z, rx, ry, rz, seg, ...a) { return _s.call(this, x, y, z, rx, ry, rz, up(Math.max(rx, ry, rz), seg), ...a); };
  P.cyl = function (x, y, z, r0, r1, h, seg, ...a) { return _c.call(this, x, y, z, r0, r1, h, up(Math.max(r0, r1) * 1.4, seg), ...a); };
  P.build = function () { if (type) try { skinPass(this, type, ++n); } catch (e) { console.warn('skin', type, e); } const m = _b.call(this); m.shared = true; return m; };
  let rig; try { rig = fn(); } finally { P.sphere = _s; P.cyl = _c; P.build = _b; }
  rigCache[key] = rig; return cloneRig(rig);
}
buildMonster = function (type, element, evolved = false) {
  return skinnedRig(['m', type, element, evolved, hdQ()].join('|'), type, () => {
    const _ps = MB.autoSmooth, k = skinKind(type)[0]; MB.autoSmooth = k !== 'rock';
    try { const m = buildMonsterRaw(type, element, evolved); m.spec = k === 'slime' ? 1.2 : k === 'rock' ? 0.15 : k === 'chitin' ? 0.4 : 0.05; return m; } finally { MB.autoSmooth = _ps; }
  });
};
