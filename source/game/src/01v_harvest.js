// ============================================================================
//  HARVEST II — more to catch, grow and cook.
//    • 9 new fish and 5 legendary fish (one per kind of water), with trophies
//    • 8 new crops (seeds at every General Store)
//    • 15 new dishes, each with its own "Meal" effect on top of Well Fed
// ============================================================================
Object.assign(ITEMS, {
  // fish
  pike: { name: 'River Pike', cat: 'material', value: 24, icon: '🐟', desc: 'A toothy river predator.' },
  perch: { name: 'Golden Perch', cat: 'material', value: 12, icon: '🐠', desc: 'A striped lake fish.' },
  bog_eel: { name: 'Bog Eel', cat: 'material', value: 20, icon: '🪱', desc: 'Slippery, and very good smoked.' },
  ghost_pike: { name: 'Ghost Pike', cat: 'material', value: 55, icon: '👻', desc: 'Pale as mist. Only bites at night in the swamps.' },
  crystal_carp: { name: 'Crystal Carp', cat: 'material', value: 45, icon: '💎', desc: 'Its scales are clear as ice.' },
  sunscale: { name: 'Sunscale', cat: 'material', value: 50, icon: '🌞', desc: 'A fish from desert oases, warm to the touch.' },
  pufferfish: { name: 'Pufferfish', cat: 'material', value: 35, icon: '🐡', desc: 'Handle with care.' },
  lionfish: { name: 'Lionfish', cat: 'material', value: 45, icon: '🦁', desc: 'Beautiful and spiny.' },
  anglerfish: { name: 'Deep Anglerfish', cat: 'material', value: 85, icon: '🔦', desc: 'Comes up from the deep at night, lure glowing.' },
  // legendaries
  old_mossjaw: { name: 'Old Mossjaw', cat: 'material', value: 900, icon: '🐊', legendFish: true, desc: 'A legendary pike older than Elderwood. Lakes and rivers.' },
  bog_king: { name: 'The Bog King', cat: 'material', value: 900, icon: '👑', legendFish: true, desc: 'A legendary catfish the size of a boat. Swamps.' },
  frostjaw: { name: 'Frostjaw', cat: 'material', value: 1000, icon: '🥶', legendFish: true, desc: 'A legendary fish of living ice. Frozen waters.' },
  mirage_koi: { name: 'Mirage Koi', cat: 'material', value: 1000, icon: '🌈', legendFish: true, desc: 'A legendary koi that shimmers in and out of sight. Desert oases.' },
  abyssal_leviathan: { name: 'Abyssal Leviathan', cat: 'material', value: 1500, icon: '🐋', legendFish: true, desc: 'The legend of the deep sea itself. Open ocean.' },
  // crops
  carrot: { name: 'Carrot', cat: 'ingredient', value: 4, icon: '🥕', desc: 'Crunchy and sweet.' },
  potato: { name: 'Potato', cat: 'ingredient', value: 4, icon: '🥔', desc: 'Goes with everything.' },
  tomato: { name: 'Tomato', cat: 'ingredient', value: 6, icon: '🍅', desc: 'Sun-ripened.' },
  corn: { name: 'Corn', cat: 'ingredient', value: 6, icon: '🌽', desc: 'Sweet golden corn.' },
  chili: { name: 'Fire Chili', cat: 'ingredient', value: 9, icon: '🌶️', desc: 'Dangerously hot.' },
  grapes: { name: 'Grapes', cat: 'ingredient', value: 10, icon: '🍇', desc: 'Plump and juicy.' },
  starfruit: { name: 'Starfruit', cat: 'ingredient', value: 22, icon: '⭐', desc: 'Glows faintly. Rare.' },
  dragonfruit: { name: 'Dragonfruit', cat: 'ingredient', value: 30, icon: '🐉', desc: 'Grown from a seed said to come from dragon country. Rare.' },
  // seeds
  seed_carrot: { name: 'Carrot Seeds', cat: 'seed', value: 2, buy: 8, icon: '🥕', crop: 'carrot', desc: 'Plant in a farm plot.' },
  seed_potato: { name: 'Seed Potatoes', cat: 'seed', value: 2, buy: 8, icon: '🥔', crop: 'potato', desc: 'Plant in a farm plot.' },
  seed_tomato: { name: 'Tomato Seeds', cat: 'seed', value: 3, buy: 12, icon: '🍅', crop: 'tomato', desc: 'Plant in a farm plot.' },
  seed_corn: { name: 'Corn Seeds', cat: 'seed', value: 3, buy: 12, icon: '🌽', crop: 'corn', desc: 'Plant in a farm plot.' },
  seed_chili: { name: 'Chili Seeds', cat: 'seed', value: 4, buy: 16, icon: '🌶️', crop: 'chili', desc: 'Plant in a farm plot.' },
  seed_grape: { name: 'Grape Vine', cat: 'seed', value: 5, buy: 20, icon: '🍇', crop: 'grape', desc: 'Plant in a farm plot.' },
  seed_star: { name: 'Starfruit Seed', cat: 'seed', value: 15, buy: 60, icon: '⭐', crop: 'star', desc: 'Rare. Slow to grow.' },
  seed_dragon: { name: 'Dragonfruit Seed', cat: 'seed', value: 20, buy: 80, icon: '🐉', crop: 'dragon', desc: 'Rare. Very slow to grow.' },
});
Object.assign(CROPS, {
  carrot: { name: 'Carrot', item: 'carrot', n: [3, 6], hours: 8, col: 0xf08a20, seed: 'seed_carrot', lv: 1 },
  potato: { name: 'Potato', item: 'potato', n: [3, 6], hours: 10, col: 0xc8a060, seed: 'seed_potato', lv: 1 },
  tomato: { name: 'Tomato', item: 'tomato', n: [3, 5], hours: 12, col: 0xe03020, seed: 'seed_tomato', lv: 2 },
  corn: { name: 'Corn', item: 'corn', n: [2, 4], hours: 14, col: 0xf0d040, seed: 'seed_corn', lv: 3 },
  chili: { name: 'Fire Chili', item: 'chili', n: [2, 5], hours: 12, col: 0xd02010, seed: 'seed_chili', lv: 4 },
  grape: { name: 'Grape Vine', item: 'grapes', n: [3, 6], hours: 18, col: 0x7a3aa0, seed: 'seed_grape', lv: 5 },
  star: { name: 'Starfruit', item: 'starfruit', n: [1, 3], hours: 26, col: 0xf8e870, seed: 'seed_star', lv: 9 },
  dragon: { name: 'Dragonfruit', item: 'dragonfruit', n: [1, 2], hours: 32, col: 0xf04090, seed: 'seed_dragon', lv: 12 },
});
const EXTRA_SEEDS = ['seed_carrot', 'seed_potato', 'seed_tomato', 'seed_corn', 'seed_chili', 'seed_grape', 'seed_star', 'seed_dragon'];
// new bites: [id, weight, minFishingLv]
FISH_TABLE.fresh.push(['pike', 18, 3], ['perch', 26, 1]);
FISH_TABLE.swamp.push(['bog_eel', 22, 2]);
FISH_TABLE.snow.push(['crystal_carp', 14, 6]);
(FISH_TABLE.desert || (FISH_TABLE.desert = [])).push(['sunscale', 14, 6]);
FISH_TABLE.ocean.push(['pufferfish', 16, 4], ['lionfish', 12, 7]);
const NIGHT_FISH = { swamp: 'ghost_pike', ocean: 'anglerfish' };
const LEGEND_FISH = { fresh: 'old_mossjaw', swamp: 'bog_king', snow: 'frostjaw', desert: 'mirage_koi', ocean: 'abyssal_leviathan' };
// trophies for the wall (each one makes a home comfier)
for (const k in LEGEND_FISH) { const id = LEGEND_FISH[k]; FURNITURE['trophy_' + id] = { name: ITEMS[id].name + ' Trophy', price: 0, icon: ITEMS[id].icon, w: 2, d: 1, wall: true, mats: { [id]: 1 }, comfy: 12 }; }

// ---------------- dishes with Meal effects ----------------
// meal: what eating it does for 10 minutes (stronger with better cooking quality)
const MEAL_KEYS = { str: 'attack', def: 'defence', spd: 'speed', crit: 'crit', aspd: 'attack speed', xp: 'XP', hpr: 'HP regen', mpr: 'MP regen' };
const DISHES = {
  carrot_soup: ['Carrot & Potato Soup', '🥣', 140, 0, { hpr: 0.004 }, { carrot: 2, potato: 1 }],
  baked_potato: ['Loaded Baked Potato', '🥔', 130, 0, { def: 0.12 }, { potato: 2, raw_meat: 1 }],
  tomato_pasta: ['Tomato Pasta', '🍝', 150, 40, { str: 0.12 }, { tomato: 2, wheat: 2 }],
  corn_chowder: ['Corn Chowder', '🍲', 170, 30, { def: 0.1, hpr: 0.002 }, { corn: 2, potato: 1, perch: 1 }],
  chili_con_carne: ['Chili con Carne', '🌶️', 200, 0, { str: 0.15, crit: 0.05 }, { chili: 2, raw_meat: 2, tomato: 1 }],
  grape_juice: ['Fresh Grape Juice', '🧃', 0, 150, { mpr: 0.006 }, { grapes: 3 }],
  fruit_salad: ['Rainbow Fruit Salad', '🥗', 120, 80, { spd: 0.12, aspd: 0.08 }, { grapes: 2, berries: 2, starfruit: 1 }],
  starfruit_tart: ['Starfruit Tart', '🥧', 160, 120, { xp: 0.2 }, { starfruit: 2, wheat: 1, berries: 2 }],
  dragonfruit_sorbet: ['Dragonfruit Sorbet', '🍧', 180, 120, { crit: 0.1, aspd: 0.1 }, { dragonfruit: 1, ice_fish: 1 }],
  pike_fillet: ['Pan-fried Pike', '🐟', 220, 0, { str: 0.1, def: 0.08 }, { pike: 1, potato: 1 }],
  eel_skewer: ['Smoked Eel Skewers', '🍢', 200, 40, { aspd: 0.1 }, { bog_eel: 1, chili: 1 }],
  seafood_platter: ['Seafood Platter', '🦞', 300, 150, { str: 0.1, mpr: 0.004 }, { lionfish: 1, pufferfish: 1, corn: 1 }],
  angler_curry: ['Abyssal Angler Curry', '🍛', 350, 100, { str: 0.2, crit: 0.08 }, { anglerfish: 1, chili: 2, potato: 1 }],
  crystal_sashimi: ['Crystal Sashimi', '🍣', 260, 200, { xp: 0.15, mpr: 0.004 }, { crystal_carp: 1, seaweed: 1 }],
  sunscale_grill: ['Sunscale Grill', '🔥', 280, 60, { str: 0.12, spd: 0.08 }, { sunscale: 1, tomato: 1 }],
  legend_banquet: ['Legendary Banquet', '👑', 1200, 800, { str: 0.3, def: 0.25, spd: 0.15, crit: 0.1, xp: 0.3 }, { dragonfruit: 2, starfruit: 2, legend_any: 1 }],
};
for (const id in DISHES) {
  const [name, icon, heal, mana, meal, need] = DISHES[id];
  const eff = Object.entries(meal).map(([k, v]) => `+${k === 'hpr' || k === 'mpr' ? (v * 100).toFixed(1) + '%/s' : Math.round(v * 100) + '%'} ${MEAL_KEYS[k]}`).join(', ');
  ITEMS[id] = { name, cat: 'consumable', value: Math.round(10 + heal / 4 + mana / 4 + Object.values(meal).reduce((a, b) => a + b, 0) * 300), icon, heal: heal || undefined, mana: mana || undefined, meal, mealT: id === 'legend_banquet' ? 1800 : 600, fq: 1,
    desc: `${heal ? `Restores ${heal} HP${mana ? ` and ${mana} MP` : ''}. ` : mana ? `Restores ${mana} MP. ` : ''}Meal (${id === 'legend_banquet' ? 30 : 10} min): ${eff}.` };
  if (id === 'legend_banquet') { for (const L of Object.values(LEGEND_FISH)) RECIPES.push({ out: id, n: 2, need: { dragonfruit: 2, starfruit: 2, [L]: 1 } }); }
  else RECIPES.push({ out: id, n: 1, need });
}
// the inn sells a few of the new dishes
if (typeof CITY_SHOP_EXTRA !== 'undefined' && CITY_SHOP_EXTRA.inn) CITY_SHOP_EXTRA.inn.push('carrot_soup', 'tomato_pasta', 'grape_juice');
Object.assign(PET_FOODS, { pike: [0, 4], perch: [0, 3], carrot: [0, 2], potato: [0, 2] });
