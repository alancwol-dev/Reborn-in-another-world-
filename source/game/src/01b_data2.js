// ============================================================================
//  DATA 2 — weapons per class, shields, bandits, world bosses, structures,
//  farming, smithing and alchemy.
// ============================================================================
// ---- which weapons each class can wield; shields need a one-handed weapon ----
const CLASS_WEAPONS = { fighter: ['sword'], archer: ['bow'], mage: ['staff'], beastmaster: ['whip', 'sword'] };
const CLASS_SHIELD = { fighter: true, beastmaster: true };
const ONE_HANDED = { sword: true, whip: true };
const canWield = (cls, wtype) => (CLASS_WEAPONS[cls] || []).includes(wtype);
const canShield = (cls, wtype) => !!CLASS_SHIELD[cls] && !!ONE_HANDED[wtype];
// what a weapon swing does, by weapon (a beastmaster with a sword fights like a swordsman)
const WEAPON_ATTACK = { sword: { attack: 'melee', range: 2.4, cd: 0.55 }, whip: { attack: 'whip', range: 3.4, cd: 0.6 }, bow: { attack: 'arrow', range: 18, cd: 0.5 }, staff: { attack: 'bolt', range: 16, cd: 0.6 } };
ARMOR_SLOTS.shield = { name: 'Shield', icon: '🛡️', def: 3 };
const SHIELD_NAMES = ['Plank Shield', 'Buckler', 'Iron Heater', 'Steel Kite Shield', 'Mithril Aegis', 'Dragonscale Shield', 'Adamant Bulwark', 'Celestial Aegis', 'Abyssal Ward'];

// ---- humanoid enemies ----
Object.assign(MONSTERS, {
  bandit: { name: 'Bandit', hp: 60, atk: 8, def: 3, spd: 4.6, size: 1, xp: 20, range: 2.2, aggro: 13, cd: 1.1, humanoid: true, weapon: 'sword', outfit: 0x5a4a3a, outfit2: 0x2a2420, hat: 'bandana', noElement: true, drops: [['coin_pouch', 0.6], ['leather', 0.35], ['iron_ingot', 0.12], ['bandit_badge', 0.5]], col: 0x8a6a4a, pack: [1, 1] },
  bandit_archer: { name: 'Bandit Archer', hp: 42, atk: 9, def: 2, spd: 4.4, size: 1, xp: 20, range: 13, aggro: 16, cd: 1.6, ranged: true, arrow: true, humanoid: true, weapon: 'bow', outfit: 0x3f4a2a, outfit2: 0x2a2a22, hat: 'hood', noElement: true, drops: [['coin_pouch', 0.6], ['leather', 0.4], ['bandit_badge', 0.5]], col: 0x6a7a4a, pack: [1, 1] },
  bandit_chief: { name: 'Bandit Captain', hp: 150, atk: 13, def: 7, spd: 4.4, size: 1.1, xp: 60, range: 2.4, aggro: 14, cd: 1.0, humanoid: true, weapon: 'sword', shield: true, outfit: 0x7a2a2a, outfit2: 0x2a2020, cape: 0x5a1a1a, armorTier: 3, noElement: true, drops: [['coin_pouch', 1, 2, 3], ['steel_ingot', 0.3], ['bandit_badge', 1, 1, 2]], col: 0xa04040, pack: [1, 1] },
});

// ---- world bosses: fixed lairs, at most 3 per biome ----
// type: monster kind (giant version), scale: model size, hpM/atkM: multipliers on a level-scaled monster
const BOSSES = [
  { id: 'b_forest1', biome: 'forest', type: 'bear', element: 'earth', name: 'Old Ironbark, the Grizzly King', scale: 2.3, x: -70, z: -110 },
  { id: 'b_forest2', biome: 'forest', type: 'wolf', element: 'dark', name: 'Moonless Fenrir', scale: 2.1, x: 40, z: -230 },
  { id: 'b_forest3', biome: 'forest', type: 'bandit_chief', element: null, name: 'Red Varg the Bandit King', scale: 1.35, x: 175, z: -160 },
  { id: 'b_plains1', biome: 'plains', type: 'boar', element: 'fire', name: 'Cinderhorn the Rampager', scale: 2.4, x: 190, z: 150 },
  { id: 'b_plains2', biome: 'plains', type: 'slime', element: 'wind', name: 'Tempest Slime Emperor', scale: 3.2, x: 70, z: 200 },
  { id: 'b_desert1', biome: 'desert', type: 'golem', element: 'fire', name: 'Sunforged Colossus', scale: 2.1, x: 340, z: -60 },
  { id: 'b_desert2', biome: 'desert', type: 'wisp', element: 'light', name: 'Mirage Seraph', scale: 2.6, x: 250, z: -160 },
  { id: 'b_snow1', biome: 'snow', type: 'bear', element: 'water', name: 'Rimefang, the Polar Tyrant', scale: 2.3, x: 60, z: -340 },
  { id: 'b_snow2', biome: 'snow', type: 'wolf', element: 'water', name: 'Frostmaw Alpha', scale: 2.1, x: -150, z: -300 },
  { id: 'b_mount1', biome: 'mountain', type: 'golem', element: 'earth', name: 'Mountainheart Titan', scale: 2.3, x: -330, z: 150 },
  { id: 'b_mount2', biome: 'mountain', type: 'golem', element: 'dark', name: 'Obsidian Warden', scale: 2.1, x: -220, z: -60 },
  { id: 'b_mount3', biome: 'mountain', type: 'wisp', element: 'wind', name: 'Storm Sylph Queen', scale: 2.6, x: -350, z: -80 },
  { id: 'b_swamp1', biome: 'swamp', type: 'slime', element: 'dark', name: 'The Bog Mother', scale: 3.4, x: -130, z: 270 },
  { id: 'b_swamp2', biome: 'swamp', type: 'boar', element: 'earth', name: 'Mirehide Behemoth', scale: 2.4, x: -40, z: 330 },
];

// ---- new items: smithing, farming, alchemy, loot ----
Object.assign(ITEMS, {
  coal: { name: 'Coal', cat: 'material', value: 4, buy: 10, icon: '⚫', desc: 'Fuel for the furnace. Found in rocks and sold by smiths.' },
  mithril_ore: { name: 'Mithril Ore', cat: 'material', value: 40, icon: '💎', desc: 'Light, blue-silver ore from high mountains and golems.' },
  leather: { name: 'Leather', cat: 'material', value: 8, buy: 20, icon: '🟫', desc: 'Tanned hide. Binds hilts, straps armour and covers shields.' },
  iron_ingot: { name: 'Iron Ingot', cat: 'material', value: 24, icon: '🔩', desc: 'Smelted iron, ready for the anvil.' },
  steel_ingot: { name: 'Steel Ingot', cat: 'material', value: 55, icon: '⚙️', desc: 'Iron folded with coal. Hard and springy.' },
  silver_ingot: { name: 'Silver Ingot', cat: 'material', value: 60, icon: '🥈', desc: 'Pure silver. Used for fine fittings.' },
  mithril_ingot: { name: 'Mithril Ingot', cat: 'material', value: 110, icon: '🔷', desc: 'Legendary light metal.' },
  dragon_scale: { name: 'Boss Scale', cat: 'material', value: 150, icon: '🐉', desc: 'A great plate torn from a world boss. Needed for Dragonbone gear.' },
  boss_trophy: { name: 'Boss Trophy', cat: 'material', value: 400, icon: '🏆', desc: 'Proof you felled a world boss. Collectors pay well.' },
  coin_pouch: { name: 'Coin Pouch', cat: 'material', value: 30, icon: '👝', desc: 'Stolen coins. Sell it — or keep it, no one\'s asking.' },
  bandit_badge: { name: 'Bandit Badge', cat: 'material', value: 15, icon: '🎖️', desc: 'Worn by bandit crews. The guild pays bounties on these.' },
  // seeds & crops
  seed_wheat: { name: 'Wheat Seeds', cat: 'seed', value: 2, buy: 6, icon: '🌾', crop: 'wheat', desc: 'Plant in a farm plot. Grows in about half a day.' },
  seed_herb: { name: 'Herb Seeds', cat: 'seed', value: 3, buy: 10, icon: '🌱', crop: 'herb', desc: 'Grows Healing Herbs.' },
  seed_moon: { name: 'Moonpetal Seeds', cat: 'seed', value: 6, buy: 22, icon: '🌸', crop: 'moon', desc: 'Grows Moonpetals for mana potions.' },
  seed_berry: { name: 'Berry Cuttings', cat: 'seed', value: 3, buy: 12, icon: '🫐', crop: 'berry', desc: 'Grows a berry bush.' },
  seed_pumpkin: { name: 'Pumpkin Seeds', cat: 'seed', value: 4, buy: 14, icon: '🎃', crop: 'pumpkin', desc: 'Grows big pumpkins.' },
  seed_sun: { name: 'Sunbloom Seeds', cat: 'seed', value: 3, buy: 12, icon: '🌻', crop: 'sun', desc: 'Grows Sunblooms.' },
  seed_glow: { name: 'Glowcap Spores', cat: 'seed', value: 12, buy: 45, icon: '🍄‍🟫', crop: 'glow', desc: 'Grows rare Glowcaps. Slow.' },
  seed_frost: { name: 'Frost Lily Bulb', cat: 'seed', value: 10, buy: 38, icon: '❄️', crop: 'frost', desc: 'Grows Frost Lilies, even outside the snow.' },
  wheat: { name: 'Wheat', cat: 'ingredient', value: 4, icon: '🌾', desc: 'Golden grain. Bake it into bread.' },
  pumpkin: { name: 'Pumpkin', cat: 'ingredient', value: 10, icon: '🎃', desc: 'Heavy and sweet.' },
  bread: { name: 'Bread', cat: 'consumable', value: 12, icon: '🍞', heal: 55, desc: 'Restores 55 HP.' },
  pumpkin_pie: { name: 'Pumpkin Pie', cat: 'consumable', value: 30, icon: '🥧', heal: 120, mana: 40, desc: 'Restores 120 HP and 40 MP.' },
  // alchemy
  antidote: { name: 'Antidote', cat: 'consumable', value: 14, buy: 35, icon: '🧴', cure: true, heal: 20, desc: 'Cures poison, burning and slows.' },
  elixir_str: { name: 'Elixir of Might', cat: 'consumable', value: 60, icon: '💪', buffStr: 0.25, buffT: 120, desc: '+25% attack for 2 minutes.' },
  elixir_swift: { name: 'Swiftness Tonic', cat: 'consumable', value: 45, icon: '💨', buffSpd: 0.2, buffT: 120, desc: '+20% move speed for 2 minutes.' },
  elixir_iron: { name: 'Ironhide Draught', cat: 'consumable', value: 60, icon: '🛡️', buffDef: 0.35, buffT: 120, desc: '+35% defence for 2 minutes.' },
  elixir_hawk: { name: 'Hawkeye Philtre', cat: 'consumable', value: 70, icon: '🎯', buffCrit: 0.12, buffT: 120, desc: '+12% critical chance for 2 minutes.' },
  elixir_life: { name: 'Elixir of Life', cat: 'consumable', value: 160, icon: '💖', healPct: 1, manaPct: 1, desc: 'Fully restores HP and MP.' },
});
ITEMS.healing_herb.desc += ' Grow your own from Herb Seeds.';

// ---- farming ----
// hours = in-game hours to ripen (a game day is 12 real minutes)
const CROPS = {
  wheat: { name: 'Wheat', item: 'wheat', n: [3, 5], hours: 10, col: 0xe0c060, seed: 'seed_wheat', lv: 1 },
  herb: { name: 'Healing Herb', item: 'healing_herb', n: [3, 5], hours: 8, col: 0x5ab040, seed: 'seed_herb', lv: 1 },
  berry: { name: 'Berry Bush', item: 'berries', n: [4, 7], hours: 12, col: 0x5050c0, seed: 'seed_berry', lv: 2 },
  sun: { name: 'Sunbloom', item: 'sunbloom', n: [2, 4], hours: 10, col: 0xf0d030, seed: 'seed_sun', lv: 2 },
  pumpkin: { name: 'Pumpkin', item: 'pumpkin', n: [1, 3], hours: 16, col: 0xe08020, seed: 'seed_pumpkin', lv: 3 },
  moon: { name: 'Moonpetal', item: 'mana_flower', n: [2, 4], hours: 14, col: 0xe080d0, seed: 'seed_moon', lv: 4 },
  frost: { name: 'Frost Lily', item: 'frost_lily', n: [1, 3], hours: 18, col: 0xb0e0ff, seed: 'seed_frost', lv: 6 },
  glow: { name: 'Glowcap', item: 'glowcap', n: [1, 2], hours: 22, col: 0x60f0c0, seed: 'seed_glow', lv: 8 },
};
const CRAFT_SKILLS = { farm: { name: 'Farming', icon: '🌾' }, smith: { name: 'Smithing', icon: '⚒️' }, alch: { name: 'Alchemy', icon: '⚗️' } };
const craftXpNeed = lv => Math.floor(25 * Math.pow(lv, 1.45));

// ---- smithing ----
const SMELT = [
  { out: 'iron_ingot', n: 1, need: { iron_ore: 2, coal: 1 }, lv: 1, xp: 6 },
  { out: 'silver_ingot', n: 1, need: { silver_ore: 2, coal: 1 }, lv: 4, xp: 10 },
  { out: 'steel_ingot', n: 1, need: { iron_ingot: 2, coal: 2 }, lv: 6, xp: 14 },
  { out: 'mithril_ingot', n: 1, need: { mithril_ore: 2, coal: 2 }, lv: 14, xp: 24 },
  { out: 'leather', n: 2, need: { deer_hide: 1 }, lv: 1, xp: 3 },
  { out: 'leather', n: 1, need: { wolf_pelt: 1 }, lv: 1, xp: 3 },
  { out: 'leather', n: 3, need: { bear_hide: 1 }, lv: 2, xp: 5 },
  { out: 'leather', n: 1, need: { rabbit_fur: 2 }, lv: 1, xp: 2 },
];
// gear tiers the anvil can make (6+ is the smiths' Master Forge)
const SMITH_TIERS = [
  { tier: 1, lv: 1, mat: 'leather', extra: {} },
  { tier: 2, lv: 3, mat: 'iron_ingot', extra: { leather: 1 } },
  { tier: 3, lv: 8, mat: 'steel_ingot', extra: { leather: 1, coal: 1 } },
  { tier: 4, lv: 15, mat: 'mithril_ingot', extra: { silver_ingot: 1, leather: 1 } },
  { tier: 5, lv: 22, mat: 'mithril_ingot', extra: { dragon_scale: 1, silver_ingot: 1 } },
];
const SMITH_UNITS = { weapon: 3, body: 4, head: 2, feet: 2, shield: 3 };

// ---- alchemy ----
const BREWS = [
  { out: 'hp_potion', n: 1, need: { healing_herb: 3, slime_gel: 1 }, lv: 1, xp: 5 },
  { out: 'mp_potion', n: 1, need: { mana_flower: 2, slime_gel: 1 }, lv: 1, xp: 5 },
  { out: 'antidote', n: 2, need: { healing_herb: 1, berries: 2 }, lv: 2, xp: 5 },
  { out: 'elixir_swift', n: 1, need: { wisp_essence: 1, berries: 2, rabbit_fur: 1 }, lv: 4, xp: 10 },
  { out: 'hp_potion2', n: 1, need: { healing_herb: 3, glowcap: 1, slime_gel: 1 }, lv: 6, xp: 12 },
  { out: 'mp_potion2', n: 1, need: { mana_flower: 3, wisp_essence: 1 }, lv: 6, xp: 12 },
  { out: 'elixir_str', n: 1, need: { bear_claw: 1, sunbloom: 2, slime_gel: 1 }, lv: 8, xp: 16 },
  { out: 'elixir_iron', n: 1, need: { boar_tusk: 1, mushroom: 2, stone_chunk: 2 }, lv: 10, xp: 16 },
  { out: 'elixir_hawk', n: 1, need: { wolf_fang: 2, glowcap: 1, mana_flower: 1 }, lv: 12, xp: 20 },
  { out: 'elixir_life', n: 1, need: { glowcap: 2, frost_lily: 1, crystal: 2, hp_potion2: 1 }, lv: 18, xp: 40 },
];
// kitchen additions
RECIPES.push({ out: 'bread', n: 2, need: { wheat: 3 } }, { out: 'pumpkin_pie', n: 1, need: { pumpkin: 1, wheat: 2, berries: 1 } });

// workstations you can place at home
Object.assign(FURNITURE, {
  anvil: { name: 'Anvil & Furnace', price: 900, icon: '⚒️', w: 2, d: 1.2, desc: 'Smelt ore and smith gear at home.' },
  alchemy_table: { name: 'Alchemy Table', price: 800, icon: '⚗️', w: 2, d: 1, desc: 'Brew potions and elixirs at home.' },
  farm_plot: { name: 'Farm Plot', price: 250, icon: '🟫', w: 2, d: 2, desc: 'Tilled soil. Plant seeds and harvest crops.' },
});
