// =====================================================================
//  Towns: shop signs that swing in the wind, a tavern in every town,
//  and small touches on houses and shopfronts (firewood, pots, benches)
// =====================================================================
var SIGNS = { meshes: {} };
SHOP_TYPES.tavern = { name: 'Tavern', col: 0x9a5a2a, sign: '🍺' };

const TAVERN_NAMES = ['The Gilded Tankard', 'The Rusty Flagon', 'The Sleeping Drake', 'The Dancing Boar', 'The Crooked Antler', 'The Laughing Goblin', 'The Silver Stag', 'The Lantern & Lute'];
function tavernName(c) { let h = 0; for (const ch of String(c.id)) h = (h * 31 + ch.charCodeAt(0)) | 0; if (c.biome === 'snow') return 'The Frosted Mug'; if (c.roof === 'flat') return 'The Thirsty Scorpion'; return TAVERN_NAMES[Math.abs(h) % TAVERN_NAMES.length]; }

// ---------------- sign meshes (one per shop type, cached and never freed) ----------------
function signMesh(type) {
  if (SIGNS.meshes[type]) return SIGNS.meshes[type];
  const mb = new MB(), S = SHOP_TYPES[type] || { col: 0x8a6a4a };
  const paint = hexRGB(S.col).map(v => v * 0.75 + 0.08), wood = hexRGB(0x4a2e18), iron = hexRGB(0x2c2c2e), gold = hexRGB(0xd8b04a);
  const cream = [0.93, 0.88, 0.76], white = [0.96, 0.96, 0.94], amber = hexRGB(0xd89030);
  // chains from the bracket down to the board
  mb.mat(10); for (const z of [-0.33, 0.33]) for (let k = 0; k < 3; k++) mb.box(0, -0.06 - k * 0.055, z, k % 2 ? 0.035 : 0.012, 0.05, k % 2 ? 0.012 : 0.035, iron);
  // board with a dark wooden frame
  mb.mat(8); mb.rbox(0, -0.86, 0, 0.07, 0.68, 0.9, paint, 0.03, 2);
  mb.box(0, -0.2, 0, 0.09, 0.05, 0.96, wood); mb.box(0, -0.9, 0, 0.09, 0.05, 0.96, wood);
  for (const z of [-0.47, 0.47]) mb.box(0, -0.9, z, 0.09, 0.75, 0.05, wood);
  mb.mat(10); for (const z of [-0.47, 0.47]) for (const y of [-0.21, -0.88]) mb.sphere(0, y, z, 0.05, 0.035, 0.035, 5, gold);
  // the emblem, raised on both faces
  for (const sx of [-1, 1]) {
    const X = sx * 0.045, base = M4.trs(X, -0.53, 0, 0, 0, 0, 1, 1, 1);
    const at = (u, v, a = 0) => mb.setM(M4.mul(base, M4.trs(0, v, u, a, 0, 0, 1, 1, 1)));
    const pl = (u, v, su, sv, col, a = 0, mat = 0) => { at(u, v, a); mb.mat(mat).box(0, -sv / 2, 0, 0.03, sv, su, col); };
    const dot = (u, v, r, col, mat = 0, ry = 1) => { at(u, v); mb.mat(mat).sphere(0, 0, 0, 0.02, r * ry, r, 6, col); };
    const E = {
      tavern: () => { pl(-0.02, -0.03, 0.22, 0.28, amber); pl(-0.02, 0.11, 0.26, 0.03, iron, 0, 10); pl(-0.02, -0.15, 0.26, 0.03, iron, 0, 10); for (let k = 0; k < 4; k++) dot(-0.1 + k * 0.065, 0.14 + (k % 2) * 0.02, 0.055, white); pl(0.14, 0.04, 0.04, 0.03, iron, 0, 10); pl(0.14, -0.1, 0.04, 0.03, iron, 0, 10); pl(0.16, -0.03, 0.03, 0.17, iron, 0, 10); },
      inn: () => { pl(-0.2, 0.02, 0.04, 0.24, wood); pl(0.2, -0.04, 0.04, 0.14, wood); pl(0, -0.07, 0.38, 0.08, cream); pl(-0.12, -0.0, 0.1, 0.06, white); pl(0.06, -0.02, 0.26, 0.05, hexRGB(0x4a6ab0)); dot(0.15, 0.17, 0.05, gold, 0); },
      potion: () => { dot(0, -0.08, 0.13, hexRGB(0x9a6ae0)); pl(0, 0.1, 0.07, 0.1, hexRGB(0xb0d0e0)); pl(0, 0.17, 0.08, 0.04, hexRGB(0x8a5a30)); dot(-0.04, -0.04, 0.03, white); },
      armor: () => { for (let k = 0; k < 6; k++) pl(0, 0.14 - k * 0.055, 0.3 - k * 0.045, 0.055, hexRGB(0xa0a8b0), 0, 10); pl(0, 0.0, 0.035, 0.3, gold, 0, 10); pl(0, 0.06, 0.2, 0.035, gold, 0, 10); },
      weapon: () => { for (const a of [0.7, -0.7]) { pl(0, 0, 0.035, 0.38, hexRGB(0xc8ccd2), a, 10); } for (const a of [0.7, -0.7]) { const s = Math.sin(a), c = Math.cos(a); pl(-s * 0.13, -c * 0.13, 0.14, 0.03, gold, a, 10); pl(-s * 0.18, -c * 0.18, 0.03, 0.08, wood, a); } },
      guild: () => { pl(0, -0.01, 0.26, 0.28, cream); for (const v of [0.13, -0.15]) { at(0, v, 0); mb.setM(M4.mul(M4.mul(base, M4.trs(0, v, 0, 0, 0, 0, 1, 1, 1)), M4.trs(0, 0, -0.16, Math.PI / 2, 0, 0, 1, 1, 1))); mb.mat(0).cyl(0, 0, 0, 0.035, 0.035, 0.32, 8, hexRGB(0xc8b890)); } for (let k = 0; k < 3; k++) pl(0, 0.06 - k * 0.06, 0.18, 0.015, hexRGB(0x5a4a3a)); dot(0.05, -0.12, 0.04, hexRGB(0xb02020)); },
      general: () => { for (let k = 0; k < 4; k++) pl(0, -0.15 + k * 0.05, 0.22 + k * 0.03, 0.045, hexRGB(k % 2 ? 0xb08a4a : 0x9a7038)); dot(-0.07, 0.08, 0.05, hexRGB(0xd03030)); dot(0.03, 0.09, 0.05, hexRGB(0xf0c040)); dot(0.09, 0.07, 0.045, hexRGB(0x60b040)); },
      carpenter: () => { pl(0.03, 0.0, 0.34, 0.1, hexRGB(0xc0c4ca), 0.15, 10); for (let k = 0; k < 8; k++) pl(-0.12 + k * 0.04, -0.07 + k * 0.006, 0.02, 0.03, hexRGB(0xc0c4ca), 0.8, 10); pl(-0.19, 0.03, 0.08, 0.13, hexRGB(0x8a5a30), 0.15); },
      estate: () => { at(-0.12, 0.03); mb.mat(10).cyl(0, -0.02, 0, 0.08, 0.08, 0.04, 10, gold); pl(0.06, 0.03, 0.28, 0.04, gold, 0, 10); pl(0.15, -0.03, 0.03, 0.08, gold, 0, 10); pl(0.09, -0.02, 0.03, 0.06, gold, 0, 10); },
      magic: () => { pl(-0.08, -0.02, 0.16, 0.22, cream, 0.12); pl(0.08, -0.02, 0.16, 0.22, cream, -0.12); pl(0, -0.02, 0.02, 0.24, hexRGB(0x5a2a8a)); mb.glow(1.6); dot(0, 0.16, 0.035, hexRGB(0xb080ff)); mb.glow(0); },
      petshop: () => { dot(0, -0.06, 0.1, hexRGB(0x6a4030), 0, 0.85); for (const [u, v] of [[-0.12, 0.06], [-0.05, 0.13], [0.05, 0.13], [0.12, 0.06]]) dot(u, v, 0.045, hexRGB(0x6a4030)); },
      stable: () => { for (let k = 0; k < 9; k++) { const a = -2.3 + k / 8 * 4.6; pl(Math.sin(a) * 0.13, -Math.cos(a) * 0.13, 0.05, 0.06, hexRGB(0x9aa0a8), a, 10); } },
      arena: () => { for (const a of [0.7, -0.7]) { pl(0, 0, 0.03, 0.36, wood, a); const s = Math.sin(a), c = Math.cos(a); pl(s * 0.14, c * 0.14, 0.13, 0.09, hexRGB(0xb0b4ba), a, 10); } },
    };
    (E[type] || (() => dot(0, 0, 0.12, gold, 10)))();
    mb.setM(null);
  }
  return (SIGNS.meshes[type] = mb.build());
}

// ---------------- drawing: every sign near the camera swings with the wind ----------------
function signSwing(b, t) {
  const wind = (R.env && R.env.wind) || 0.3, ph = b.x * 0.37 + b.z * 0.21;
  const gust = 0.55 + 0.45 * Math.sin(t * 0.6 + b.x * 0.02 + b.z * 0.015);
  return wind * 0.2 * gust + (0.06 + wind * 0.32) * gust * Math.sin(t * 2.1 + ph) + 0.025 * Math.sin(t * 4.7 + ph * 2);
}
{
  const _ds = drawStatics;
  drawStatics = function (target, night) {
    const r = _ds.apply(this, arguments);
    try {
      if (G.scene === 'world' && !G.dun && G.cityData) {
        const lim = R.pass === 'shadow' ? 45 : 80, t = R.time || 0;
        for (const cd of G.cityData) {
          if (dist2(cd.city.x, cd.city.z, target[0], target[2]) > (lim + (cd.city.R || 60)) ** 2) continue;
          for (const b of cd.buildings) if (b.sign && dist2(b.x, b.z, target[0], target[2]) < lim * lim) R.drawMesh(signMesh(b.type), M4.mul(b.sign, M4.trs(0, 0, 0, 0, 0, signSwing(b, t), 1, 1, 1)));
        }
      }
    } catch (e) { if (!SIGNS.warned) { SIGNS.warned = 1; console.warn('signs', e); } }
    return r;
  };
}

// ---------------- the tavern's front: beer garden, kegs, string lights, name board ----------------
function tavernFront(mb, m, c, w, d, desert, snowy, lamps) {
  const wood = hexRGB(desert ? 0x8a6a44 : 0x5a3a22), dark = hexRGB(0x3a2414), iron = hexRGB(0x2c2c2e), gold = hexRGB(0xd8b04a), amber = hexRGB(0xd89030), foam = [0.97, 0.96, 0.92];
  const fz = d / 2;
  mb.setM(m);
  // name board above the door, with a carved tankard either side
  mb.mat(8); mb.rbox(0, 2.95, fz + 0.14, 3.0, 0.55, 0.08, hexRGB(0x6a3a1a), 0.03, 2); mb.box(0, 2.92, fz + 0.16, 3.1, 0.06, 0.06, dark); mb.box(0, 3.48, fz + 0.16, 3.1, 0.06, 0.06, dark);
  for (let k = 0; k < 7; k++) mb.box(-0.75 + k * 0.25, 3.15 + (k % 2) * 0.04, fz + 0.19, 0.16, 0.1, 0.02, gold);   // gilded lettering
  for (const sx of [-1.3, 1.3]) { mb.box(sx, 3.04, fz + 0.2, 0.2, 0.26, 0.03, amber); mb.box(sx, 3.28, fz + 0.21, 0.24, 0.07, 0.03, foam); }
  // porch posts and a strung line of warm lights
  for (const sx of [-1, 1]) { mb.mat(8).box(sx * (w / 2 - 0.35), -0.1, fz + 1.45, 0.16, 2.75, 0.16, wood); mb.box(sx * (w / 2 - 0.35), 2.6, fz + 1.45, 0.22, 0.1, 0.22, dark); }
  const N = 15; mb.mat(0); { const pts = []; for (let i = 0; i <= 24; i++) pts.push([(i / 24 - 0.5) * (w - 0.7), 2.62 - Math.sin(i / 24 * Math.PI) * 0.45, fz + 1.45]); HD.tube(mb, pts, 0.014, iron, 4, 1, false); }
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = (t - 0.5) * (w - 0.7), y = 2.62 - Math.sin(t * Math.PI) * 0.45;
    if (i % 2 === 1) mb.glow(2.6).sphere(x, y - 0.08, fz + 1.45, 0.06, 0.08, 0.06, 6, [hexRGB(0xffc860), hexRGB(0xffa040), hexRGB(0xfff0b0)][i % 3]).glow(0);
  }
  for (const sx of [-0.25, 0.25]) { const p = M4.pt(m, sx * w, 2.3, fz + 1.45); lamps.push({ x: p[0], y: p[1], z: p[2], r: 6, c: [1, 0.72, 0.38], i: 0 }); }
  // two round tables with stools, tankards and a candle
  for (const sx of [-1, 1]) {
    const tx = sx * (w * 0.3), tz = fz + 0.95;
    mb.mat(8); mb.cyl(tx, -0.1, tz, 0.08, 0.1, 0.82, 6, dark); mb.cyl(tx, 0.72, tz, 0.48, 0.48, 0.07, 12, wood);
    for (let k = 0; k < 3; k++) { const a = k / 3 * 6.28 + sx; mb.cyl(tx + Math.cos(a) * 0.72, -0.1, tz + Math.sin(a) * 0.5, 0.16, 0.18, 0.5, 8, wood); }
    for (let k = 0; k < 2; k++) { const ux = tx - 0.18 + k * 0.32, uz = tz + (k ? 0.1 : -0.12); mb.mat(0).cyl(ux, 0.79, uz, 0.07, 0.07, 0.16, 8, amber); mb.cyl(ux, 0.95, uz, 0.075, 0.07, 0.04, 8, foam); mb.mat(10).box(ux + 0.08, 0.83, uz, 0.03, 0.09, 0.02, iron); }
    mb.mat(0).cyl(tx, 0.79, tz + 0.2, 0.03, 0.03, 0.1, 6, [0.95, 0.92, 0.8]); mb.glow(3).sphere(tx, 0.92, tz + 0.2, 0.02, 0.035, 0.02, 4, hexRGB(0xffb040)).glow(0);
    const p = M4.pt(m, tx, 0, tz); if (typeof cityColliders !== 'undefined') cityColliders.push({ x: p[0], z: p[2], r: 0.55 });
  }
  // kegs stacked by the side wall, and a chalkboard menu by the door
  mb.mat(8);
  const keg = (x, y, z) => { mb.setM(M4.mul(m, M4.trs(x, y, z, Math.PI / 2, 0, 0, 1, 1, 1))); mb.cyl(0, -0.42, 0, 0.36, 0.36, 0.84, 10, hexRGB(0x8a5a33)); mb.mat(10); for (const yy of [-0.32, 0.26]) mb.cyl(0, yy, 0, 0.375, 0.375, 0.06, 10, iron); mb.mat(8); mb.cyl(0, 0.42, 0, 0.06, 0.06, 0.06, 6, dark); mb.setM(m); };
  keg(-(w / 2 + 0.55), 0.26, -0.6); keg(-(w / 2 + 0.55), 0.26, 0.3); keg(-(w / 2 + 0.55), 0.9, -0.15);
  mb.setM(M4.mul(m, M4.trs(1.35, 0, fz + 0.75, -0.18, 0.2, 0, 1, 1, 1))); mb.box(0, -0.1, 0, 0.6, 1.0, 0.05, wood); mb.box(0, 0.0, 0.03, 0.5, 0.8, 0.02, hexRGB(0x1e2420)); for (let k = 0; k < 4; k++) mb.box(-0.05 + (k % 2) * 0.05, 0.6 - k * 0.15, 0.045, 0.3 - (k % 2) * 0.1, 0.03, 0.01, [0.9, 0.9, 0.86]);
  mb.setM(m); mb.mat(0);
}

// ---------------- little touches on homes and shopfronts ----------------
function townExtras(mb, m, type, w, d, h, rnd, desert, snowy, isHome, tim) {
  if (type === 'tavern') return;
  const fz = d / 2, green = [hexRGB(0x3a7a2a), hexRGB(0x4a8a30), hexRGB(0x2f6a3a)];
  mb.setM(m);
  if (isHome) {
    // firewood stacked against a side wall (not in the desert)
    if (!desert && rnd() < 0.55) {
      const sx = rnd() < 0.5 ? -1 : 1, x = sx * (w / 2 + 0.35);
      mb.mat(8); mb.box(x, -0.1, -0.2, 0.55, 0.08, 1.7, tim);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 6 - r; k++) { mb.setM(M4.mul(m, M4.trs(x, 0.1 + r * 0.19, -0.95 + k * 0.29 + r * 0.14, 0, 0, Math.PI / 2, 1, 1, 1))); mb.cyl(0, -0.26, 0, 0.1, 0.1, 0.52, 6, hexRGB(rnd() < 0.5 ? 0x7a5432 : 0x6a4a2c)); }
      mb.setM(m); mb.box(x, 0.68, -0.2, 0.7, 0.05, 1.9, tim);
      if (snowy) mb.mat(3).box(x, 0.73, -0.2, 0.68, 0.06, 1.86, [0.93, 0.95, 0.99]);
    }
    // pots by the door
    if (rnd() < 0.5) {
      for (const sx of [-1.25, 1.25]) {
        if (rnd() < 0.3) continue;
        mb.mat(desert ? 9 : 0).cyl(sx, -0.1, fz + 0.4, 0.17, 0.22, 0.42, 8, hexRGB(desert ? 0xc08050 : 0xa0583a));
        if (desert) { mb.cyl(sx, 0.32, fz + 0.4, 0.1, 0.14, 0.12, 8, hexRGB(0xb07040)); continue; }
        mb.mat(0).swayW(0.4); for (let k = 0; k < 4; k++) mb.sphere(sx + (rnd() - 0.5) * 0.15, 0.42 + rnd() * 0.15, fz + 0.4 + (rnd() - 0.5) * 0.15, 0.13, 0.13, 0.13, 5, green[k % 3], 0.15, rnd);
        if (rnd() < 0.6) for (let k = 0; k < 3; k++) mb.sphere(sx + (rnd() - 0.5) * 0.22, 0.55 + rnd() * 0.12, fz + 0.48, 0.04, 0.04, 0.04, 4, [hexRGB(0xe04050), hexRGB(0xf0d040), hexRGB(0xe070c0)][(rnd() * 3) | 0]);
        mb.swayW(0);
      }
    }
    // desert homes: a rug drying over the parapet
    if (desert && rnd() < 0.4) { mb.mat(0); mb.box(w * 0.15, h - 1.1, fz + 0.06, 1.1, 1.15, 0.04, hexRGB(pick3(rnd, [0xb03a2a, 0x2a5a9a, 0xc0902a]))); for (let k = 0; k < 4; k++) mb.box(w * 0.15, h - 1.0 + k * 0.25, fz + 0.09, 1.1, 0.06, 0.02, hexRGB(0xf0e0b0)); }
  } else if (type !== 'house' && type !== 'arena') {
    // a bench outside the shop
    const bx = 1.75; mb.mat(8);
    mb.box(bx, 0.32, fz + 0.5, 1.1, 0.07, 0.36, tim); for (const sx of [-0.45, 0.45]) mb.box(bx + sx, -0.1, fz + 0.5, 0.08, 0.42, 0.3, tim);
    mb.box(bx, 0.39, fz + 0.33, 1.1, 0.4, 0.05, tim);
  }
  mb.setM(m); mb.mat(0);
}
function pick3(rnd, a) { return a[(rnd() * a.length) | 0]; }

// ---------------- the tavern keeper ----------------
UI.tavernPanel = function (city) {
  const cd = G.cityData.find(q => q.city.id === city.id), c = cd ? cd.city : city;
  const d = h('div', 'trade');
  d.appendChild(h('p', 'dim', `🍺 ${esc(tavernName(c))}: warm fire, loud songs, sticky tables.`));
  d.appendChild(h('div', 'baginfo', `💰 ${P.gold}g · Bag ${P.inv.length}/${bagCap()}`));
  const list = h('div', 'list');
  const row = (icon, name, desc, price, fn, label) => {
    const r = h('div', 'row' + (P.gold < price ? ' off' : ''), `<span class="big">${icon}</span><div><b>${esc(name)}</b><small>${esc(desc)}</small></div><span class="price">${price}g</span>`);
    r.appendChild(this.btn(label || 'Buy', () => { if (P.gold < price) { UI.msg('Not enough gold.', '#ff9a9a'); return; } P.gold -= price; AUDIO.sfx('coin'); fn(); this.openShop('tavern', city); }));
    list.appendChild(r);
  };
  row('🍺', 'Tankard of ale', '+8% attack, −4% speed for 5 minutes. Heals a little.', 12, () => {
    addBuff(P.buffs, 'ale', { str: 0.08, spd: -0.04 }, 300); P.hp = Math.min(pStats().maxHp, P.hp + pStats().maxHp * 0.1);
    UI.msg('You down a frothy ale. The room gets a little warmer.', '#ffd34a');
  });
  row('🍷', 'Spiced wine', '+6% crit for 5 minutes. Restores some mana.', 18, () => {
    addBuff(P.buffs, 'wine', { crit: 0.06 }, 300); P.mp = Math.min(pStats().maxMp, P.mp + pStats().maxMp * 0.2);
    UI.msg('Cinnamon, clove and something stronger.', '#ffd34a');
  });
  if (typeof DISHES === 'object') {
    const keys = Object.keys(DISHES).filter(k => ITEMS[k]), rnd = mulberry((c.x | 0) * 7 + G.day * 31);
    const picks = []; while (picks.length < Math.min(3, keys.length)) { const k = keys[(rnd() * keys.length) | 0]; if (!picks.includes(k)) picks.push(k); }
    for (const k of picks) { const I = ITEMS[k]; row(I.icon, `Today's special: ${I.name}`, 'Hot from the kitchen, to take away.', Math.round((I.value || 40) * 2.5), () => { if (addItem(P, k, 1)) { P.gold += Math.round((I.value || 40) * 2.5); return UI.msg('Your bag is full.', '#ff9a9a'); } UI.msg(`${I.icon} ${I.name} added to your bag.`, '#8fe3ff'); }); }
  }
  row('👂', 'Buy a round and listen', 'The regulars swap rumours about strange places nearby.', 8, () => UI.msg(tavernRumour(c), '#ffe0a0'), 'Listen');
  row('🎲', 'Dice with the regulars', 'Bet 25g. Roll higher than the house and double it.', 25, () => {
    const a = 1 + ((Math.random() * 6) | 0) + 1 + ((Math.random() * 6) | 0), b = 1 + ((Math.random() * 6) | 0) + 1 + ((Math.random() * 6) | 0);
    if (a > b) { P.gold += 50; UI.msg(`🎲 You roll ${a}, they roll ${b}. You win 50g!`, '#9aff9a'); } else UI.msg(`🎲 You roll ${a}, they roll ${b}. ${a === b ? 'A tie goes to the house.' : 'The house wins.'}`, '#ff9a9a');
  }, 'Roll');
  d.appendChild(list);
  this.open(`🍺 ${esc(tavernName(c))}`, d, { id: 'shop', pause: true });
};
function compassWord(dx, dz) { const a = Math.atan2(dx, -dz), k = Math.round(a / (Math.PI / 4)); return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][(k + 8) % 8]; }
function tavernRumour(c) {
  const opts = [];
  const add = (x, z, txt) => { const dd = Math.hypot(x - c.x, z - c.z); if (dd > 40) opts.push({ dd, txt: txt.replace('{dir}', compassWord(x - c.x, z - c.z)).replace('{far}', dd < 160 ? 'not far' : dd < 320 ? 'a good walk' : 'a long way') }); };
  if (typeof ENV === 'object') {
    for (const g of ENV.groves) add(g.x, g.z, '"Don\'t go into the dark wood {far} to the {dir}. Webs on every tree… and they say the spiders hoard what they catch."');
    for (const o of ENV.oases) add(o.x, o.z, '"There\'s an oasis {far} to the {dir}. Palms, cool water, and tarantulas the size of your hand."');
    for (const v of ENV.ravines) add(v.x, v.z, '"A frozen ravine lies {far} to the {dir}. Icicles like spears, and frost wyverns nesting above."');
  }
  for (const s of STRUCTS) if (s.type === 'dungeon') add(s.x, s.z, s.nest ? '"Something nests in a cave {far} to the {dir}. Cocooned treasure, if you can stomach the silk."' : '"There\'s a dungeon {far} to the {dir}. Folk who go down come back rich… or don\'t come back."');
  if (!opts.length) return '"Quiet times. Too quiet."';
  opts.sort((a, b) => a.dd - b.dd); const near = opts.slice(0, 6);
  return near[(Math.random() * near.length) | 0].txt;
}
{
  const _os = UI.openShop;
  UI.openShop = function (type, city) {
    if (type === 'tavern') { this._reopen = () => this.tavernPanel(city); return this.tavernPanel(city); }
    return _os.apply(this, arguments);
  };
}
