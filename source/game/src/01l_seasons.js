// ============================================================================
//  DATA — seasons, expanded farming (seasonal crops, animals, fertiliser,
//  sprinklers) and raid bosses.
// ============================================================================
const SEASON_DAYS = 7;
// tint/tint2: foliage colours blended by noise; amt: how strongly leaves and grass take the tint; snow: snow cover on upward faces
const SEASONS = [
  { id: 'spring', name: 'Spring', icon: '🌸', tint: [0.42, 0.78, 0.3], tint2: [0.95, 0.7, 0.82], amt: 0.22, snow: 0, grade: [1.0, 1.02, 1.0], desc: 'Blossoms and gentle rain. Seeds sprout quickly.' },
  { id: 'summer', name: 'Summer', icon: '☀️', tint: [0.42, 0.66, 0.2], tint2: [0.58, 0.68, 0.22], amt: 0.15, snow: 0, grade: [1.04, 1.01, 0.96], desc: 'Long sunny days and summer storms.' },
  { id: 'autumn', name: 'Autumn', icon: '🍂', tint: [0.92, 0.46, 0.12], tint2: [0.78, 0.2, 0.1], amt: 0.72, snow: 0, grade: [1.05, 0.98, 0.9], desc: 'Golden harvests, falling leaves and misty mornings.' },
  { id: 'winter', name: 'Winter', icon: '❄️', tint: [0.6, 0.66, 0.6], tint2: [0.7, 0.72, 0.7], amt: 0.42, snow: 0.75, grade: [0.94, 0.98, 1.06], desc: 'Snow blankets the land and lakes freeze over. Outdoor crops struggle — farm indoors.' },
];
// weather weight multipliers per season
const SEASON_WEATHER = [
  { rain: 1.6, storm: 0.6, fog: 1.2, snow: 0, blizzard: 0 },
  { clear: 1.5, rain: 0.6, storm: 1.5, fog: 0.5, snow: 0, blizzard: 0 },
  { rain: 1.3, fog: 2.2, storm: 0.8, snow: 0.3, blizzard: 0 },
  { rain: 0.15, storm: 0.1, snow: 4, blizzard: 1.5, fog: 1, clear: 0.8 },
];

// ---------------- farming ----------------
Object.assign(ITEMS, {
  seed_strawberry: { name: 'Strawberry Seeds', cat: 'seed', value: 4, buy: 14, icon: '🍓', crop: 'strawberry', desc: 'Spring crop. Plant in a farm plot.' },
  seed_melon: { name: 'Melon Seeds', cat: 'seed', value: 6, buy: 20, icon: '🍈', crop: 'melon', desc: 'Summer crop. Plant in a farm plot.' },
  seed_corn: { name: 'Corn Seeds', cat: 'seed', value: 4, buy: 14, icon: '🌽', crop: 'corn', desc: 'Summer and autumn crop.' },
  seed_grape: { name: 'Grape Vine Cutting', cat: 'seed', value: 7, buy: 24, icon: '🍇', crop: 'grape', desc: 'Autumn crop.' },
  seed_yam: { name: 'Yam Slips', cat: 'seed', value: 5, buy: 16, icon: '🍠', crop: 'yam', desc: 'Autumn crop.' },
  seed_turnip: { name: 'Snow Turnip Seeds', cat: 'seed', value: 5, buy: 18, icon: '🥬', crop: 'turnip', desc: 'Winter crop — one of the few that grows outdoors in the cold.' },
  seed_star: { name: 'Starfruit Seed', cat: 'seed', value: 40, buy: 160, icon: '⭐', crop: 'star', desc: 'A rare summer crop for master farmers.' },
  strawberry: { name: 'Strawberry', cat: 'ingredient', value: 9, icon: '🍓', desc: 'Sweet spring berries.' },
  melon: { name: 'Melon', cat: 'ingredient', value: 22, icon: '🍈', desc: 'Juicy summer melon.' },
  corn: { name: 'Corn', cat: 'ingredient', value: 8, icon: '🌽', desc: 'Golden ears of corn.' },
  grape: { name: 'Grapes', cat: 'ingredient', value: 12, icon: '🍇', desc: 'Plump autumn grapes.' },
  yam: { name: 'Yam', cat: 'ingredient', value: 10, icon: '🍠', desc: 'An earthy, filling root.' },
  snow_turnip: { name: 'Snow Turnip', cat: 'ingredient', value: 11, icon: '🥬', desc: 'Crisp and sweet after frost.' },
  starfruit: { name: 'Starfruit', cat: 'ingredient', value: 90, icon: '⭐', desc: 'Glows faintly. A delicacy.' },
  egg: { name: 'Egg', cat: 'ingredient', value: 6, icon: '🥚', desc: 'Fresh from your coop.' },
  milk: { name: 'Milk', cat: 'ingredient', value: 9, icon: '🥛', desc: 'Fresh from your barn.' },
  wool: { name: 'Wool', cat: 'material', value: 16, icon: '🧶', desc: 'Soft fleece from your sheep. Sells well; tailors love it.' },
  honey: { name: 'Honey', cat: 'ingredient', value: 14, icon: '🍯', desc: 'Golden honey from your hive.' },
  fertilizer: { name: 'Fertiliser', cat: 'farm', value: 6, buy: 20, icon: '💩', desc: 'Use on a growing crop for a 50% bigger harvest.' },
  growth_tonic: { name: 'Growth Tonic', cat: 'farm', value: 20, buy: 70, icon: '🧪', desc: 'Use on a growing crop so it ripens 40% faster.' },
  // cooked
  strawberry_cake: { name: 'Strawberry Shortcake', cat: 'consumable', value: 60, icon: '🍰', heal: 180, mana: 40, desc: 'Restores 180 HP and 40 MP.' },
  melon_slices: { name: 'Melon Slices', cat: 'consumable', value: 10, icon: '🍉', heal: 60, desc: 'Restores 60 HP.' },
  grilled_corn: { name: 'Grilled Corn', cat: 'consumable', value: 14, icon: '🌽', heal: 55, desc: 'Restores 55 HP.' },
  grape_juice: { name: 'Grape Juice', cat: 'consumable', value: 30, icon: '🍷', mana: 120, desc: 'Restores 120 MP.' },
  roast_yam: { name: 'Roast Yam', cat: 'consumable', value: 22, icon: '🍠', heal: 90, desc: 'Restores 90 HP.' },
  turnip_soup: { name: 'Snow Turnip Soup', cat: 'consumable', value: 45, icon: '🍲', heal: 150, mana: 30, desc: 'Restores 150 HP and 30 MP. Warms you to the bone.' },
  omelette: { name: 'Omelette', cat: 'consumable', value: 30, icon: '🍳', heal: 110, desc: 'Restores 110 HP.' },
  cheese: { name: 'Farmhouse Cheese', cat: 'consumable', value: 26, icon: '🧀', heal: 70, mana: 20, desc: 'Restores 70 HP and 20 MP.' },
  custard: { name: 'Berry Custard', cat: 'consumable', value: 34, icon: '🍮', heal: 100, mana: 30, desc: 'Restores 100 HP and 30 MP.' },
  honey_cake: { name: 'Honey Cake', cat: 'consumable', value: 55, icon: '🍯', heal: 160, mana: 60, desc: 'Restores 160 HP and 60 MP.' },
  starfruit_tart: { name: 'Starfruit Tart', cat: 'consumable', value: 220, icon: '🌟', heal: 320, mana: 160, desc: 'Restores 320 HP and 160 MP.' },
});
Object.assign(CROPS, {
  strawberry: { name: 'Strawberries', item: 'strawberry', n: [4, 7], hours: 12, col: 0xe03a4a, seed: 'seed_strawberry', lv: 2 },
  melon: { name: 'Melon', item: 'melon', n: [1, 3], hours: 20, col: 0x7ab040, seed: 'seed_melon', lv: 4 },
  corn: { name: 'Corn', item: 'corn', n: [3, 5], hours: 14, col: 0xf0d040, seed: 'seed_corn', lv: 3 },
  grape: { name: 'Grapevine', item: 'grape', n: [3, 6], hours: 18, col: 0x7a3aa0, seed: 'seed_grape', lv: 5 },
  yam: { name: 'Yams', item: 'yam', n: [2, 4], hours: 14, col: 0xb05a3a, seed: 'seed_yam', lv: 3 },
  turnip: { name: 'Snow Turnips', item: 'snow_turnip', n: [2, 4], hours: 14, col: 0xe8f0e8, seed: 'seed_turnip', lv: 3 },
  star: { name: 'Starfruit', item: 'starfruit', n: [1, 2], hours: 30, col: 0xffe060, seed: 'seed_star', lv: 10 },
});
// 0 spring · 1 summer · 2 autumn · 3 winter
const CROP_SEASONS = { wheat: [1, 2], herb: [0, 1, 2], berry: [1], sun: [0, 1], pumpkin: [2], moon: [0, 2], frost: [3], glow: [2, 3], strawberry: [0], melon: [1], corn: [1, 2], grape: [2], yam: [2], turnip: [3], star: [1] };
RECIPES.push(
  { out: 'strawberry_cake', n: 1, need: { strawberry: 3, wheat: 2, milk: 1 } }, { out: 'melon_slices', n: 3, need: { melon: 1 } },
  { out: 'grilled_corn', n: 1, need: { corn: 1 } }, { out: 'grape_juice', n: 1, need: { grape: 3 } }, { out: 'roast_yam', n: 1, need: { yam: 1 } },
  { out: 'turnip_soup', n: 1, need: { snow_turnip: 2, milk: 1 } }, { out: 'omelette', n: 1, need: { egg: 2, mushroom: 1 } }, { out: 'cheese', n: 1, need: { milk: 2 } },
  { out: 'custard', n: 1, need: { egg: 1, milk: 1, berries: 2 } }, { out: 'honey_cake', n: 1, need: { wheat: 2, honey: 1, egg: 1 } },
  { out: 'starfruit_tart', n: 1, need: { starfruit: 1, wheat: 1, egg: 1, honey: 1 } },
);
BREWS.push(
  { out: 'fertilizer', n: 3, need: { raw_meat: 1, mushroom: 2 }, lv: 1, xp: 4 },
  { out: 'growth_tonic', n: 2, need: { healing_herb: 2, slime_gel: 1, sunbloom: 1 }, lv: 3, xp: 8 },
);
Object.assign(FURNITURE, {
  sprinkler: { name: 'Sprinkler', price: 900, icon: '💦', w: 1, d: 1, mats: { iron_ingot: 3 }, desc: 'Keeps every farm plot within 5 m watered.' },
  chicken_coop: { name: 'Chicken Coop', price: 1200, icon: '🐔', w: 2, d: 2, mats: { timber: 8 }, desc: 'Three hens lay eggs every day. Leave wheat in your bag to feed them for double.' },
  cow_barn: { name: 'Cow Stall', price: 2600, icon: '🐄', w: 3, d: 2, mats: { timber: 12 }, desc: 'Your cow gives milk every day.' },
  sheep_pen: { name: 'Sheep Pen', price: 2200, icon: '🐑', w: 3, d: 2, mats: { timber: 10 }, desc: 'Your sheep grows wool every day.' },
  beehive: { name: 'Beehive', price: 900, icon: '🐝', w: 1, d: 1, mats: { timber: 4 }, desc: 'Bees make honey every day — more when flowers grow nearby.' },
  scarecrow: { name: 'Scarecrow', price: 180, icon: '🎃', w: 1, d: 1, desc: 'Farm plots within 6 m yield one extra crop.' },
});
const ANIMAL_HOMES = { chicken_coop: { item: 'egg', n: 3, label: 'Collect eggs' }, cow_barn: { item: 'milk', n: 2, label: 'Milk the cow' }, sheep_pen: { item: 'wool', n: 2, label: 'Shear the sheep' }, beehive: { item: 'honey', n: 1, label: 'Collect honey' } };
Object.assign(ITEMS, {
  blossom_trout: { name: 'Blossom Trout', cat: 'material', value: 40, icon: '🐟', desc: 'Pink-scaled. Only bites in spring.' },
  sunfish: { name: 'Sunfish', cat: 'material', value: 45, icon: '🐠', desc: 'Basks near the surface in summer.' },
  harvest_carp: { name: 'Harvest Carp', cat: 'material', value: 42, icon: '🐟', desc: 'Fat and golden in autumn.' },
  ice_pike: { name: 'Ice Pike', cat: 'material', value: 55, icon: '🐡', desc: 'Caught through the winter ice.' },
});
const SEASON_FISH = ['blossom_trout', 'sunfish', 'harvest_carp', 'ice_pike'];
RECIPES.push(...SEASON_FISH.map(f => ({ out: 'grilled_fish', n: 2, need: { [f]: 1 } })));
Object.assign(PET_FOODS, { egg: [0, 2], melon: [0, 3], strawberry: [0, 2], cheese: [0, 4] });
for (const k of ['general', 'villager']) if (GIFT_LIKES[k]) GIFT_LIKES[k].push('strawberry_cake', 'honey_cake', 'starfruit');
if (GIFT_LIKES.inn) GIFT_LIKES.inn.push('cheese', 'grape_juice', 'honey');

// ---------------- raid bosses ----------------
// lv = recommended level; the boss scales up to the party's average level. One is "featured" each season.
const RAIDS = [
  { id: 'thornmother', name: 'Thornmother Arachnae', type: 'spider', el: 'earth', scale: 3.6, lv: 30, theme: 'grove', icon: '🕷️', season: 0,
    mech: ['mark', 'rain', 'nova', 'mark', 'pull'], adds: 'spider', weapon: 'Thornfang', armor: 'Silkweaver', desc: 'A vast spider queen whose roots choke the deep grove.' },
  { id: 'solaris', name: 'Solaris, the Sun Drake', type: 'drake', el: 'fire', scale: 3.3, lv: 45, theme: 'tomb', icon: '🐉', season: 1,
    mech: ['rain', 'nova', 'mark', 'rain', 'pull'], adds: 'drake', weapon: 'Sunscourge', armor: 'Dawnforged', desc: 'A drake that drank the noon sun. Its breath turns sand to glass.' },
  { id: 'gravewind', name: 'Gravewind, the Hollow Serpent', type: 'serpent', el: 'dark', scale: 3.2, lv: 60, theme: 'crypt', icon: '🐍', season: 2,
    mech: ['pull', 'mark', 'rain', 'nova', 'mark'], adds: 'wisp', weapon: 'Hollowfang', armor: 'Gravewoven', desc: 'A serpent of bone and shadow coiled beneath the autumn crypts.' },
  { id: 'hrimgar', name: 'Hrimgar the Frost Titan', type: 'yeti', el: 'water', scale: 3.2, lv: 75, theme: 'frost', icon: '🧊', season: 3,
    mech: ['nova', 'mark', 'pull', 'rain', 'nova'], adds: 'yeti', weapon: 'Rimebreaker', armor: 'Hrimplate', desc: 'An ancient titan who brings the longest winter.' },
];
const RAID_IDX0 = 95; // dungeon index range used for raids (shared with co-op so guests can follow the host)
