// ---------------- new world structures ----------------
Object.assign(STRUCT_DEF, {
  shrine: { r: 7, name: 'Elemental Shrine', icon: '⛩️' },
  graveyard: { r: 13, name: 'Old Graveyard', icon: '🪦' },
  mine: { r: 10, name: 'Abandoned Mine', icon: '⛏️' },
  wreck: { r: 11, name: 'Shipwreck', icon: '⚓' },
  witch_hut: { r: 9, name: 'Hedge Witch\'s Hut', icon: '🧙' },
  obelisk: { r: 9, name: 'Runed Obelisk', icon: '🗿' },
  nest: { r: 10, name: 'Great Nest', icon: '🪺' },
  caravan: { r: 10, name: 'Wrecked Caravan', icon: '🛒' },
  statue: { r: 12, name: 'Fallen Colossus', icon: '🗽' },
});
// placement of the new sites (deterministic, so co-op guests see the same world)
(() => {
  const rnd = mulberry(424242), add = [];
  const okAt = (x, z, r, allowRoad) => {
    if (x * x + z * z < 105 * 105 || Math.abs(x) > WORLD_HALF - 45 || Math.abs(z) > WORLD_HALF - 45) return false;
    if (nearTownSite(x, z, CITY_R + 30 + r)) return false;
    if (!allowRoad && roadDist0(x, z) < r + 6) return false;
    for (const s of STRUCTS.concat(add)) if (dist2(x, z, s.x, s.z) < (s.r + r + 22) ** 2) return false;
    return true;
  };
  const flatOK = (x, z, r, minH = 1.2, maxH = 24, slope = 5) => { const h = rawHeight(x, z); if (h < minH || h > maxH) return false; for (const dx of [-r, r]) for (const dz of [-r, r]) { const hh = rawHeight(x + dx, z + dz); if (hh < 0.8 || Math.abs(hh - h) > slope) return false; } return true; };
  const plan = {
    shrine: [12, null], graveyard: [8, ['forest', 'plains', 'swamp', 'snow', 'blossom', 'jungle']], mine: [9, ['mountain', 'badlands', 'volcanic', 'snow', 'crystal']],
    witch_hut: [6, ['swamp', 'jungle', 'forest']], obelisk: [8, ['desert', 'badlands', 'crystal', 'plains', 'volcanic', 'snow']], nest: [8, ['mountain', 'jungle', 'desert', 'badlands', 'snow', 'crystal']],
    caravan: [8, null], statue: [6, null], wreck: [7, null],
  };
  for (const type in plan) {
    const [want, biomes] = plan[type], r = STRUCT_DEF[type].r; let n = 0;
    for (let tries = 0; tries < 5000 && n < want; tries++) {
      let x = (rnd() * 2 - 1) * (WORLD_HALF - 60), z = (rnd() * 2 - 1) * (WORLD_HALF - 60);
      const b = biomeAt(x, z);
      if (biomes && !biomes.includes(b)) continue;
      if (type === 'wreck') { // on a beach: dry here, water a few metres away
        const h = rawHeight(x, z); if (h < 0.7 || h > 3.2) continue;
        let wet = false; for (let a = 0; a < 6.28 && !wet; a += 0.8) if (rawHeight(x + Math.cos(a) * (r + 10), z + Math.sin(a) * (r + 10)) < -0.3) wet = true;
        if (!wet || !okAt(x, z, r)) continue;
      } else if (type === 'caravan') {
        if (roadDist0(x, z) > 22 || roadDist0(x, z) < 5 || !okAt(x, z, r, true) || !flatOK(x, z, r)) continue;
      } else if (!okAt(x, z, r) || !flatOK(x, z, r, type === 'mine' ? 3 : 1.2, type === 'mine' ? 30 : 22, type === 'mine' ? 8 : 5)) continue;
      add.push({ id: `${type}_${n}`, type, x, z, r, biome: b, seed: (rnd() * 1e6) | 0 }); n++;
    }
  }
  for (const s of add) {
    s.y = Math.max(1.2, terrainHeight(s.x, s.z));
    const gx = Math.floor(s.x / 64), gz = Math.floor(s.z / 64), k = gx * 4096 + gz; let l = _sGrid.get(k); if (!l) _sGrid.set(k, l = []); l.push(s);
    STRUCTS.push(s);
  }
})();
