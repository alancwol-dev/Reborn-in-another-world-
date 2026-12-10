// ============================================================================
//  COMPANION PETS (every class) — little friends bought at a city Pet Shop.
//  They never fight; they fetch loot bags for you, get hungry, love being fed
//  and petted, and curl up in pet beds at home and in your Pocket Realm.
// ============================================================================
const COMPANIONS = {
  puppy: { name: 'Puppy', base: 'wolf', col: 0xc89a6a, size: 0.48, price: 600, icon: '🐶', city: 'elderwood', desc: 'Loyal and eager. Never stops wagging.' },
  bunny: { name: 'Bunny', base: 'rabbit', col: 0xf0e8e0, size: 0.6, price: 400, icon: '🐰', city: 'elderwood', desc: 'Hops after loot with its nose twitching.' },
  fawn: { name: 'Fawn', base: 'deer', col: 0xc8905a, size: 0.55, price: 1500, icon: '🦌', city: 'elderwood', desc: 'Graceful and quick on its feet. Fetches from a little further away.', range: 2 },
  piglet: { name: 'Piglet', base: 'boar', col: 0xf0a8a8, size: 0.5, price: 800, icon: '🐷', city: 'elderwood', desc: 'Sniffs out an extra coin or two (+10% gold from bags).', gold: 0.1 },
  sand_cat: { name: 'Sand Kit', base: 'wolf', col: 0xe0c080, size: 0.42, price: 1200, icon: '🐱', city: 'sunreach', desc: 'A tiny desert fox-cat with enormous ears.' },
  parrot: { name: 'Parrot', base: 'hawk', col: 0x30c060, size: 0.45, price: 2200, icon: '🦜', city: 'sunreach', desc: 'Flies to loot — the fastest fetcher of all.', fly: true, speed: 1.4 },
  jelly: { name: 'Jelly', base: 'slime', col: 0x70c0ff, size: 0.45, price: 900, icon: '🫧', city: 'sunreach', desc: 'A wobbly little slime that glows at night.', emis: [0.05, 0.12, 0.2] },
  sand_crab: { name: 'Sand Crab', base: 'scorpion', col: 0xe07a4a, size: 0.45, price: 1800, icon: '🦀', city: 'sunreach', desc: 'Scuttles sideways, but never misses a coin (+10% gold).', gold: 0.1 },
  snow_fox: { name: 'Snow Fox', base: 'wolf', col: 0xf4f8ff, size: 0.5, price: 2500, icon: '🦊', city: 'frosthollow', desc: 'Silent and sharp-eyed. Fetches from further away.', range: 3 },
  bear_cub: { name: 'Bear Cub', base: 'bear', col: 0x7a5a3a, size: 0.42, price: 3000, icon: '🐻', city: 'frosthollow', desc: 'Clumsy, cuddly — and its hugs heal you a little when petted.', heal: true },
  owl: { name: 'Snowy Owl', base: 'hawk', col: 0xf0f0f0, size: 0.42, price: 3500, icon: '🦉', city: 'frosthollow', desc: 'A wise flyer. Spots loot far away.', fly: true, range: 4 },
  yeti_pup: { name: 'Yeti Pup', base: 'yeti', col: 0xe8ecf0, size: 0.4, price: 4500, icon: '❄️', city: 'frosthollow', desc: 'A fluffy ball of mischief. Its happiness spreads (+5% XP).', xp: 0.05 },
  pebble: { name: 'Pebble Golem', base: 'golem', col: 0x9a948a, size: 0.35, price: 2800, icon: '🪨', city: 'stonepeak', desc: 'A tiny stone guardian. Slow and steady, and impossibly loyal.', hunger: 0.4 },
  dragonling: { name: 'Dragonling', base: 'drake', col: 0xd05a3a, size: 0.45, price: 12000, icon: '🐉', city: 'stonepeak', desc: 'A baby dragon! Fetches from far away and finds extra gold (+15%).', range: 3, gold: 0.15 },
  sprite: { name: 'Wisp Sprite', base: 'wisp', col: 0xd8c8ff, size: 0.5, price: 6000, icon: '✨', city: 'stonepeak', desc: 'A floating spirit of light. Brightens every room (+5% XP).', fly: true, xp: 0.05, emis: [0.3, 0.25, 0.4] },
  spiderling: { name: 'Spiderling', base: 'spider', col: 0x5a4a6a, size: 0.35, price: 1600, icon: '🕷️', city: 'stonepeak', desc: 'Eight little legs, all of them helpful.', speed: 1.2 },
};
for (const k in COMPANIONS) {
  const C = COMPANIONS[k], B = MONSTERS[C.base];
  MONSTERS['pet_' + k] = Object.assign({}, B, { name: C.name, base: C.base, col: C.col, size: C.size, passive: true, companion: true, beastSkills: false, drops: [], emis: C.emis, fly: C.fly || B.fly, flyH: C.fly ? 1.3 : B.flyH });
}
SHOP_TYPES.petshop = { name: 'Pet Shop', col: 0xe08ab0, sign: '🐾' };
Object.assign(ITEMS, {
  pet_food: { name: 'Pet Food', cat: 'consumable', value: 4, buy: 12, icon: '🥫', desc: 'Tasty kibble your companion loves (+5 happiness).', petLove: 5 },
  pet_treat: { name: 'Pet Treat', cat: 'consumable', value: 10, buy: 30, icon: '🦴', desc: 'A special treat (+10 happiness).', petLove: 10 },
  pet_toy: { name: 'Squeaky Toy', cat: 'consumable', value: 20, buy: 60, icon: '🧸', desc: 'Play with your companion (+15 happiness).', petLove: 15 },
  pet_brush: { name: 'Grooming Brush', cat: 'consumable', value: 40, buy: 120, icon: '🪮', desc: 'A good brushing (+25 happiness).', petLove: 25 },
});
// food from the world a companion will happily eat
const PET_FOODS = { raw_meat: [25, 1], grilled_meat: [30, 3], venison: [30, 2], berries: [12, 2], beast_treat: [35, 5], bread: [20, 2], pumpkin_pie: [30, 4], frost_jerky: [30, 4] };
Object.assign(FURNITURE, {
  pet_bowl: { name: 'Pet Bowl', price: 80, icon: '🥣', w: 1, d: 1, desc: 'A bowl of treats — companions at home slowly get happier.' },
  cat_tree: { name: 'Climbing Tree', price: 450, icon: '🌳', w: 1, d: 1, desc: 'Companions love to play on it.' },
  pet_house: { name: 'Pet House', price: 650, icon: '🏠', w: 2, d: 2, desc: 'A cosy kennel — a companion can sleep inside.' },
});
