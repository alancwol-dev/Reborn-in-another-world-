// ============================================================================
//  NEW BIOMES — monsters, elements, dungeon themes, water, sky and ambience
//  for the Jungle, Volcanic Wastes, Crystal Highlands, Badlands and Sakura Vale.
// ============================================================================
Object.assign(SPAWN_TABLE, EXTRA_SPAWNS);
Object.assign(ELEM_TABLE, EXTRA_ELEMS);
Object.assign(BIOME_THEME, { jungle: 'grove', volcanic: 'cavern', crystal: 'frost', badlands: 'tomb', blossom: 'grove' });
Object.assign(BIOME_WATER, { jungle: [hexRGB(0x0e3a2a), hexRGB(0x3a9a7a)], volcanic: [hexRGB(0x2a1a14), hexRGB(0x6a4a3a)], crystal: [hexRGB(0x1a3a6a), hexRGB(0x7ad0ff)], badlands: [hexRGB(0x2a3a3a), hexRGB(0x5a8a7a)], blossom: [hexRGB(0x1a4a6a), hexRGB(0x5ac0d0)] });
{
  const _as = applySky;
  applySky = function (t, biome) {
    _as.apply(this, arguments);
    if (!G.started || G.dun || G.scene !== 'world') return;
    const e = R.env;
    if (biome === 'volcanic') { e.fog = mixRGB(e.fog, [0.42, 0.24, 0.18], 0.55); e.zenith = e.zenith && mixRGB(e.zenith, [0.35, 0.2, 0.18], 0.5); e.grade = e.grade.map((v, i) => v * [1.08, 0.97, 0.9][i]); e.fogFar *= 0.8; e.clouds = Math.max(e.clouds || 0, 0.6); }
    if (biome === 'crystal') { e.sat = 1.15; e.fog = mixRGB(e.fog, [0.75, 0.78, 0.95], 0.3); e.grade = e.grade.map((v, i) => v * [1.0, 1.0, 1.06][i]); }
    if (biome === 'jungle') { e.fog = mixRGB(e.fog, [0.5, 0.65, 0.5], 0.3); e.mist = Math.max(e.mist || 0, 0.3); e.fogFar *= 0.85; }
    if (biome === 'badlands') { e.fog = mixRGB(e.fog, [0.85, 0.62, 0.45], 0.35); e.grade = e.grade.map((v, i) => v * [1.06, 1.0, 0.93][i]); }
    if (biome === 'blossom') { e.fog = mixRGB(e.fog, [0.92, 0.8, 0.86], 0.25); e.sat = 1.1; }
  };
}
function biomeFX(dt) {
  if (G.scene !== 'world' || G.dun || SETTINGS.particles === 'low') return;
  const b = G.biome, rr = r => (Math.random() - 0.5) * r, x = P.x, z = P.z, night = isNight(G.time);
  if (b === 'volcanic') {
    if (Math.random() < dt * 22) { const ex = x + rr(44), ez = z + rr(36); emit(ex, groundY(ex, ez) + 0.2, ez, 1, [1, 0.45 + Math.random() * 0.3, 0.1], { speed: 0.3, up: 2.5, grav: -0.6, life: 2.2, size: 0.08, boost: 3 }); }
    if (Math.random() < dt * 4) { const ex = x + rr(50), ez = z + rr(40); emit(ex, P.y + 6 + Math.random() * 4, ez, 1, [0.3, 0.28, 0.27], { soft: true, speed: 0.2, up: 0, vy: -0.6, vx: 0.5, grav: 0, drag: 0, life: 6, size: 0.1, alpha: 0.7 }); }
    if (Math.random() < dt * 0.6) { // lava bubble burst near the player
      for (let k = 0; k < 6; k++) { const lx = x + rr(40), lz = z + rr(40); if (lavaAt(lx, lz) > 0.63 && biomeAt(lx, lz) === 'volcanic') { emit(lx, groundY(lx, lz) + 0.1, lz, 12, [1, 0.5, 0.12], { speed: 1.5, up: 3, life: 0.8, size: 0.16, boost: 3 }); break; } }
    }
  }
  if (b === 'crystal' && Math.random() < dt * 10) { const ex = x + rr(36), ez = z + rr(30); emit(ex, groundY(ex, ez) + 0.5 + Math.random() * 3, ez, 1, rnd1([[0.6, 0.9, 1], [0.85, 0.65, 1], [1, 0.7, 0.9]]), { speed: 0.15, up: 0.2, grav: -0.05, life: 2.5, size: 0.07, boost: 3 }); }
  if (b === 'blossom' && Math.random() < dt * 14) { const ex = x + rr(40), ez = z + rr(34); emit(ex, P.y + 4 + Math.random() * 5, ez, 1, Math.random() < 0.6 ? [1, 0.7, 0.82] : [1, 0.88, 0.93], { soft: true, speed: 0.3, up: 0, vy: -0.9, vx: 1, grav: 0, drag: 0, life: 6, size: 0.08, alpha: 0.95 }); }
  if (b === 'jungle') {
    if (Math.random() < dt * (night ? 12 : 3)) { const ex = x + rr(36), ez = z + rr(30); emit(ex, groundY(ex, ez) + 0.5 + Math.random() * 2.5, ez, 1, night ? [0.6, 1, 0.5] : [1, 0.9, 0.5], { speed: 0.3, up: 0.1, grav: -0.05, life: 2.5, size: 0.05, boost: 2.5 }); }
    if (Math.random() < dt * 3) { const ex = x + rr(40), ez = z + rr(34); emit(ex, groundY(ex, ez) + 0.4, ez, 1, [0.6, 0.72, 0.6], { soft: true, speed: 0.12, up: 0.05, grav: -0.02, life: 6, size: 1.6, grow: 1.4, alpha: 0.18 }); }
  }
  if (b === 'badlands' && Math.random() < dt * 5) { const ex = x + rr(50) - 10, ez = z + rr(40); emit(ex, groundY(ex, ez) + 0.3 + Math.random(), ez, 1, [0.82, 0.5, 0.32], { soft: true, speed: 0.3, up: 0.1, vx: 5, grav: 0, drag: 0, life: 3, size: 0.8, grow: 1.3, alpha: 0.2 }); }
}
// lava burns: standing in a molten channel hurts (a little) — the glow warns you
let _lavaT = 0;
function lavaTick(dt) {
  if (G.scene !== 'world' || G.dun || G.mounted && MOUNTS[P.mountSel] && MOUNTS[P.mountSel].fly) return;
  if (biomeAt(P.x, P.z) !== 'volcanic' || lavaAt(P.x, P.z) < 0.64 || P.y > 3.4) return;
  if ((_lavaT -= dt) > 0) return; _lavaT = 0.8;
  const st = pStats(); applyHit({ team: 'enemy', status: {} }, P, st.maxHp * 0.06 * (60 + st.def) / 60, { element: 'fire', noCrit: true });
  UI.float(P.x, P.y + 2.4, P.z, '🔥 Lava!', '#ff7a3a');
}
{
  const _up = updateProjs;
  updateProjs = function (dt) { const r = _up.apply(this, arguments); try { if (G.started && P) { biomeFX(dt); lavaTick(dt); } } catch (e) { console.error(e); } return r; };
}
