// ============================================================================
//  DUNGEON CRAFTING & DECOR — every dungeon material now has a use:
//  smelting into alloys and refined goods, set forging, alchemy, cooking,
//  furniture, realm build pieces and house finishes.
// ============================================================================
Object.assign(ITEMS, {
  // alloys & refined goods
  grave_steel: { name: 'Grave Steel', cat: 'material', value: 70, icon: '⚫', desc: 'Steel quenched in grave dust. Used to forge Gravewarden gear.' },
  magmasteel: { name: 'Magmasteel', cat: 'material', value: 90, icon: '🟧', desc: 'Steel folded around a magma core. Used to forge Deepforge gear.' },
  frostsilver: { name: 'Frostsilver', cat: 'material', value: 80, icon: '🔹', desc: 'Silver that stays ice-cold. Used to forge Rimeguard gear.' },
  sunbronze: { name: 'Sunbronze', cat: 'material', value: 80, icon: '🟨', desc: 'Gold-bronze alloy of the old pharaohs. Used to forge Sunbound gear.' },
  tidesteel: { name: 'Tidesteel', cat: 'material', value: 85, icon: '🔷', desc: 'Pearl-inlaid steel that never rusts. Used to forge Tidecaller gear.' },
  livingwood_lumber: { name: 'Livingwood Lumber', cat: 'material', value: 60, icon: '🪵', desc: 'Planks that still grow. Used to make Wildheart gear.' },
  // brews
  grave_tonic: { name: 'Grave Tonic', cat: 'consumable', value: 45, icon: '🧪', heal: 320, cure: true, desc: 'Restores 320 HP and cures ailments.' },
  ecto_draught: { name: 'Ectoplasmic Draught', cat: 'consumable', value: 45, icon: '👻', mana: 220, desc: 'Restores 220 MP.' },
  troll_blood: { name: 'Troll Blood Philtre', cat: 'consumable', value: 70, icon: '🩸', healPct: 0.6, desc: 'Restores 60% of your max HP.' },
  ember_brew: { name: 'Ember Brew', cat: 'consumable', value: 75, icon: '🔥', buffStr: 0.35, buffT: 180, desc: '+35% attack for 3 minutes.' },
  frost_ward: { name: 'Frostward Elixir', cat: 'consumable', value: 80, icon: '❄️', buffDef: 0.5, buffT: 180, desc: '+50% defence for 3 minutes.' },
  spore_tonic: { name: 'Sporecap Tonic', cat: 'consumable', value: 70, icon: '🍄', buffAspd: 0.15, buffT: 180, desc: 'Attack 15% faster for 3 minutes.' },
  vampire_elixir: { name: 'Vampiric Elixir', cat: 'consumable', value: 110, icon: '🧛', buffDrain: 0.15, buffT: 150, desc: 'Heal for 15% of the damage you deal for 2½ minutes.' },
  aurora_elixir: { name: 'Aurora Elixir', cat: 'consumable', value: 140, icon: '🌈', buffCrit: 0.15, buffSpd: 0.15, buffT: 180, desc: '+15% crit and +15% speed for 3 minutes.' },
  fae_draught: { name: 'Faerie Draught', cat: 'consumable', value: 110, icon: '🧚', buffSpd: 0.35, buffT: 180, desc: '+35% move speed for 3 minutes.' },
  titan_draught: { name: 'Titan Draught', cat: 'consumable', value: 160, icon: '🗿', buffDef: 0.4, buffStr: 0.2, buffT: 180, desc: '+40% defence and +20% attack for 3 minutes.' },
  beast_feast: { name: 'Beast Feast', cat: 'consumable', value: 60, icon: '🍖', petHeal: true, petBuff: 0.5, buffT: 180, desc: 'Revives and heals your beasts, and gives them +50% damage for 3 minutes.' },
  kraken_elixir: { name: 'Kraken Elixir', cat: 'consumable', value: 180, icon: '🦑', buffStr: 0.3, buffDef: 0.3, buffT: 180, desc: '+30% attack and defence for 3 minutes.' },
  stoneskin: { name: 'Stoneskin Draught', cat: 'consumable', value: 170, icon: '🪨', buffDef: 0.9, buffT: 60, desc: '+90% defence for 1 minute.' },
  ankh_elixir: { name: 'Elixir of Rebirth', cat: 'consumable', value: 220, icon: '☥', healPct: 1, manaPct: 1, petHeal: true, desc: 'Fully restores you and revives and heals all your beasts.' },
  revenant_draught: { name: 'Draught of the Revenant', cat: 'consumable', value: 300, icon: '☠️', buffStr: 0.5, buffDrain: 0.1, buffT: 120, desc: '+50% attack and 10% lifesteal for 2 minutes.' },
  // dungeon cooking
  cavern_stew: { name: 'Cavern Stew', cat: 'consumable', value: 40, icon: '🍲', heal: 260, mana: 60, desc: 'Restores 260 HP and 60 MP.' },
  frost_jerky: { name: 'Frost Jerky', cat: 'consumable', value: 30, icon: '🥩', heal: 160, buffDef: 0.15, buffT: 90, desc: 'Restores 160 HP; +15% defence for 90s.' },
  delvers_pie: { name: 'Delver\'s Pie', cat: 'consumable', value: 60, icon: '🥧', heal: 400, mana: 120, desc: 'Restores 400 HP and 120 MP.' },
});
// Delver's Elixir becomes a powerful drinkable
Object.assign(ITEMS.delver_elixir, { cat: 'consumable', healPct: 1, manaPct: 1, buffStr: 0.2, buffDef: 0.2, buffSpd: 0.1, buffT: 300, desc: 'Fully restores you; +20% attack and defence and +10% speed for 5 minutes.' });

// ---- smelting, refining & tanning ----
SMELT.push(
  { out: 'grave_steel', n: 1, need: { bone_shard: 4, grave_dust: 1, iron_ingot: 1 }, lv: 8, xp: 18 },
  { out: 'frostsilver', n: 1, need: { frost_crystal: 3, silver_ingot: 2 }, lv: 10, xp: 20 },
  { out: 'sunbronze', n: 1, need: { scarab_shell: 4, gold_ingot: 1 }, lv: 10, xp: 20 },
  { out: 'livingwood_lumber', n: 1, need: { living_wood: 2, thornvine: 2 }, lv: 8, xp: 16 },
  { out: 'magmasteel', n: 1, need: { magma_core: 1, ember_stone: 1, steel_ingot: 2 }, lv: 12, xp: 24 },
  { out: 'tidesteel', n: 1, need: { coral_branch: 2, pearl: 1, steel_ingot: 1 }, lv: 12, xp: 24 },
  { out: 'steel_ingot', n: 2, need: { iron_carapace: 1, coal: 1 }, lv: 8, xp: 12 },
  { out: 'gold_ingot', n: 1, need: { drowned_doubloon: 5 }, lv: 6, xp: 10 },
  { out: 'gold_ingot', n: 1, need: { ancient_coin: 8 }, lv: 6, xp: 10 },
  { out: 'gold_ingot', n: 3, need: { golden_scarab: 1 }, lv: 10, xp: 14 },
  { out: 'obsidian', n: 1, need: { obsidian_shard: 3 }, lv: 10, xp: 14 },
  { out: 'crystal_glass', n: 2, need: { geode: 1 }, lv: 8, xp: 12 },
  { out: 'enchanted_wood', n: 4, need: { heartwood: 1 }, lv: 14, xp: 24 },
  { out: 'celestial_shard', n: 2, need: { sun_ruby: 1 }, lv: 20, xp: 40 },
  { out: 'celestial_shard', n: 1, need: { glacial_heart: 1, aurora_shard: 1 }, lv: 20, xp: 40 },
  { out: 'abyssal_essence', n: 1, need: { abyss_eye: 1, soul_gem: 1 }, lv: 24, xp: 50 },
  { out: 'leather', n: 4, need: { troll_hide: 1 }, lv: 4, xp: 8 },
  { out: 'leather', n: 2, need: { rime_pelt: 1 }, lv: 3, xp: 6 },
  { out: 'leather', n: 1, need: { bat_wing: 3 }, lv: 1, xp: 3 },
  { out: 'silk', n: 1, need: { mummy_wrap: 3 }, lv: 6, xp: 8 },
  { out: 'silk', n: 1, need: { cursed_cloth: 2 }, lv: 6, xp: 8 },
);
// ---- alchemy ----
BREWS.push(
  { out: 'grave_tonic', n: 1, need: { grave_dust: 2, healing_herb: 2, bog_moss: 1 }, lv: 8, xp: 16 },
  { out: 'ecto_draught', n: 1, need: { ectoplasm: 1, mana_flower: 2 }, lv: 8, xp: 16 },
  { out: 'beast_feast', n: 2, need: { antler: 1, raw_meat: 3, berries: 2 }, lv: 10, xp: 18 },
  { out: 'troll_blood', n: 1, need: { troll_hide: 1, leech_fang: 1, healing_herb: 2 }, lv: 12, xp: 22 },
  { out: 'ember_brew', n: 1, need: { ember_stone: 1, sunbloom: 1, slime_gel: 1 }, lv: 12, xp: 22 },
  { out: 'frost_ward', n: 1, need: { frost_crystal: 2, revenant_shard: 1 }, lv: 14, xp: 26 },
  { out: 'spore_tonic', n: 1, need: { spore_cap: 2, venom_sac: 1 }, lv: 14, xp: 26 },
  { out: 'vampire_elixir', n: 1, need: { vampire_fang: 1, grave_dust: 1, berries: 2 }, lv: 16, xp: 30 },
  { out: 'fae_draught', n: 1, need: { fae_wing: 1, pixie_dust: 1 }, lv: 16, xp: 30 },
  { out: 'aurora_elixir', n: 1, need: { aurora_shard: 1, pixie_dust: 1, mana_flower: 1 }, lv: 18, xp: 34 },
  { out: 'titan_draught', n: 1, need: { giant_tooth: 1, iron_carapace: 1, troll_hide: 1 }, lv: 20, xp: 40 },
  { out: 'kraken_elixir', n: 1, need: { kraken_ink: 1, pearl: 1, glowcap: 1 }, lv: 22, xp: 44 },
  { out: 'ankh_elixir', n: 1, need: { sacred_ankh: 1, healing_herb: 3, glowcap: 1 }, lv: 24, xp: 48 },
  { out: 'stoneskin', n: 1, need: { basilisk_eye: 1, iron_carapace: 1 }, lv: 26, xp: 52 },
  { out: 'delver_elixir', n: 1, need: { soul_gem: 1, aurora_shard: 1, ectoplasm: 2 }, lv: 30, xp: 70 },
  { out: 'revenant_draught', n: 1, need: { death_sigil: 1, vampire_fang: 2, ectoplasm: 2 }, lv: 32, xp: 80 },
);
// ---- kitchen ----
RECIPES.push(
  { out: 'cavern_stew', n: 1, need: { raw_meat: 2, spore_cap: 1, bog_moss: 1 } },
  { out: 'frost_jerky', n: 2, need: { raw_meat: 2, frost_crystal: 1 } },
  { out: 'delvers_pie', n: 1, need: { wheat: 2, raw_meat: 2, spore_cap: 1, berries: 1 } },
);
// ---- set forging: alloy and trimmings per theme ----
const DUN_FORGE = {
  crypt: { alloy: 'grave_steel', trim: { cursed_cloth: 2, leech_fang: 0 }, rare: 'death_sigil' },
  cavern: { alloy: 'magmasteel', trim: { troll_hide: 1, geode: 1 }, rare: 'basilisk_eye' },
  frost: { alloy: 'frostsilver', trim: { rime_pelt: 2, revenant_shard: 1 }, rare: 'glacial_heart' },
  tomb: { alloy: 'sunbronze', trim: { mummy_wrap: 2, obsidian_shard: 2 }, rare: 'sun_ruby' },
  sunken: { alloy: 'tidesteel', trim: { drowned_doubloon: 2, leech_fang: 2 }, rare: 'abyss_eye' },
  grove: { alloy: 'livingwood_lumber', trim: { thornvine: 2, antler: 1 }, rare: 'heartwood' },
};
for (const t in DUN_FORGE) for (const k in DUN_FORGE[t].trim) if (!DUN_FORGE[t].trim[k]) delete DUN_FORGE[t].trim[k];

// ---- furniture (for both your city house and your Pocket Realm) ----
Object.assign(FURNITURE, {
  skull_candles: { name: 'Skull Candelabra', price: 300, icon: '🕯️', w: 1, d: 1, light: true, mats: { bone_shard: 6 } },
  coffin: { name: 'Ornate Coffin', price: 450, icon: '⚰️', w: 1, d: 2, mats: { cursed_cloth: 2, timber: 4 } },
  bone_throne: { name: 'Bone Throne', price: 2500, icon: '💀', w: 2, d: 2, mats: { bone_shard: 20, death_sigil: 1 } },
  geode_cluster: { name: 'Geode Cluster', price: 500, icon: '💎', w: 1, d: 1, light: true, mats: { geode: 3 } },
  magma_brazier: { name: 'Magma Brazier', price: 800, icon: '🔥', w: 1, d: 1, light: true, mats: { magma_core: 1, iron_ingot: 2 } },
  ice_sculpture: { name: 'Ice Sculpture', price: 700, icon: '🧊', w: 1, d: 1, mats: { frost_crystal: 6 } },
  frost_lantern: { name: 'Frost Lantern', price: 400, icon: '🏮', w: 1, d: 1, light: true, mats: { frost_crystal: 2, revenant_shard: 1 } },
  sarcophagus: { name: 'Golden Sarcophagus', price: 1800, icon: '🪦', w: 1, d: 2, mats: { gold_ingot: 2, mummy_wrap: 4 } },
  idol_shrine: { name: 'Idol Shrine', price: 1200, icon: '🗿', w: 1, d: 1, light: true, mats: { golden_idol: 1, stone_chunk: 4 } },
  treasure_pile: { name: 'Treasure Hoard', price: 1000, icon: '💰', w: 2, d: 2, mats: { ancient_coin: 20, jeweled_goblet: 1 } },
  crown_case: { name: 'Crown Display Case', price: 3000, icon: '👑', w: 1, d: 1, light: true, mats: { lost_crown: 1, crystal_glass: 2 } },
  pearl_fountain: { name: 'Pearl Fountain', price: 1500, icon: '⛲', w: 2, d: 2, mats: { pearl: 3, coral_branch: 4 } },
  coral_garden: { name: 'Coral Garden', price: 600, icon: '🪸', w: 2, d: 1, mats: { coral_branch: 6 } },
  kraken_painting: { name: 'Kraken Painting', price: 900, icon: '🖼️', w: 2, d: 1, wall: true, mats: { kraken_ink: 1 } },
  glowshroom_lamp: { name: 'Glowshroom Lamp', price: 350, icon: '🍄', w: 1, d: 1, light: true, mats: { spore_cap: 4 } },
  bonsai: { name: 'Living Bonsai', price: 500, icon: '🌳', w: 1, d: 1, mats: { living_wood: 3 } },
  antler_chandelier: { name: 'Antler Chandelier', price: 900, icon: '🦌', w: 2, d: 2, light: true, mats: { antler: 4 } },
  fae_lantern: { name: 'Faerie Lantern', price: 700, icon: '🧚', w: 1, d: 1, light: true, mats: { fae_wing: 1, pixie_dust: 2 } },
  dragon_skull: { name: 'Dragon Skull', price: 2000, icon: '🐲', w: 2, d: 1, wall: true, mats: { drake_scale: 6, bone_shard: 10 } },
  delver_banner: { name: 'Delver\'s Banner', price: 400, icon: '🚩', w: 1, d: 1, wall: true, mats: { cursed_cloth: 2 } },
  potion_shelf: { name: 'Potion Shelf', price: 500, icon: '⚗️', w: 2, d: 1, mats: { timber: 3, slime_gel: 4 } },
  soul_pedestal: { name: 'Soul Gem Pedestal', price: 2200, icon: '💜', w: 1, d: 1, light: true, mats: { soul_gem: 1, obsidian_shard: 4 } },
  aurora_lamp: { name: 'Aurora Lamp', price: 1200, icon: '🌈', w: 1, d: 1, light: true, mats: { aurora_shard: 2 } },
  scarab_statue: { name: 'Golden Scarab Statue', price: 1600, icon: '🪲', w: 1, d: 1, mats: { golden_scarab: 2 } },
  ankh_altar: { name: 'Ankh Altar', price: 1400, icon: '☥', w: 2, d: 1, light: true, mats: { sacred_ankh: 1, scarab_shell: 6 } },
  obsidian_hearth: { name: 'Obsidian Hearth', price: 1600, icon: '🔥', w: 3, d: 1, light: true, mats: { obsidian_shard: 8, ember_stone: 2 } },
  sofa: { name: 'Plush Sofa', price: 600, icon: '🛋️', w: 3, d: 1, mats: { silk: 2, timber: 2 } },
  armchair: { name: 'Armchair', price: 300, icon: '💺', w: 1, d: 1, mats: { leather: 2 } },
  banquet_table: { name: 'Banquet Table', price: 700, icon: '🍽️', w: 4, d: 2, mats: { timber: 6 } },
  globe: { name: 'Explorer\'s Globe', price: 450, icon: '🌍', w: 1, d: 1, mats: { timber: 2, iron_ingot: 1 } },
  telescope: { name: 'Telescope', price: 800, icon: '🔭', w: 1, d: 1, mats: { iron_ingot: 2, crystal_glass: 1 } },
  harp: { name: 'Golden Harp', price: 1500, icon: '🎵', w: 1, d: 1, mats: { living_wood: 2, gold_ingot: 1 } },
  clock: { name: 'Grandfather Clock', price: 650, icon: '🕰️', w: 1, d: 1, mats: { timber: 4, iron_ingot: 1 } },
  bathtub: { name: 'Copper Bathtub', price: 900, icon: '🛁', w: 2, d: 1, mats: { iron_ingot: 3 } },
  hammock: { name: 'Hammock', price: 250, icon: '🏝️', w: 3, d: 1, mats: { leather: 3, timber: 2 } },
  map_table: { name: 'Dungeon Map Table', price: 1000, icon: '🗺️', w: 2, d: 2, mats: { timber: 4, ancient_coin: 5 } },
});
// ---- Pocket Realm build pieces ----
Object.assign(BUILD_PIECES, {
  floor_bone: { name: 'Catacomb Floor', icon: '🦴', cost: { bone_shard: 3 }, gold: 20, kind: 'floor' },
  floor_ice: { name: 'Ice Floor', icon: '🧊', cost: { frost_crystal: 2 }, gold: 30, kind: 'floor' },
  floor_sandstone: { name: 'Sandstone Floor', icon: '🟨', cost: { scarab_shell: 2 }, gold: 25, kind: 'floor' },
  floor_moss: { name: 'Moss Carpet', icon: '🟩', cost: { bog_moss: 3 }, gold: 15, kind: 'floor' },
  floor_crystal: { name: 'Crystal Floor', icon: '💠', cost: { geode: 1 }, gold: 60, kind: 'floor' },
  wall_bone: { name: 'Ossuary Wall', icon: '💀', cost: { bone_shard: 6 }, gold: 40, kind: 'wall' },
  wall_ice: { name: 'Ice Wall', icon: '❄️', cost: { frost_crystal: 3 }, gold: 40, kind: 'wall' },
  wall_hiero: { name: 'Hieroglyph Wall', icon: '𓂀', cost: { scarab_shell: 3, gold_ingot: 1 }, gold: 60, kind: 'wall' },
  wall_vine: { name: 'Living Vine Wall', icon: '🌿', cost: { living_wood: 2, thornvine: 2 }, gold: 40, kind: 'wall' },
  wall_coral: { name: 'Coral Wall', icon: '🪸', cost: { coral_branch: 3 }, gold: 40, kind: 'wall' },
  pillar_obelisk: { name: 'Obsidian Obelisk', icon: '🗼', cost: { obsidian_shard: 4 }, gold: 80, kind: 'pillar' },
  crystal_spire: { name: 'Crystal Spire', icon: '🔮', cost: { geode: 2 }, gold: 100, kind: 'deco', light: true },
  ice_statue: { name: 'Ice Statue', icon: '🗽', cost: { frost_crystal: 4 }, gold: 120, kind: 'deco' },
  mushroom_ring: { name: 'Faerie Ring', icon: '🍄', cost: { spore_cap: 3, pixie_dust: 1 }, gold: 80, kind: 'deco', light: true },
  sphinx_statue: { name: 'Sphinx Statue', icon: '🦁', cost: { sacred_ankh: 1, scarab_shell: 4 }, gold: 300, kind: 'deco' },
  bone_arch: { name: 'Bone Arch', icon: '⛩️', cost: { bone_shard: 10 }, gold: 120, kind: 'deco' },
});
// ---- city-house finishes ----
Object.assign(FINISHES.floor, {
  catacomb: { name: 'Catacomb Stone', col: 0x5e574e, mat: 9, cost: { bone_shard: 20 }, gold: 400 },
  sandstone: { name: 'Sandstone Tiles', col: 0xd0b080, mat: 9, cost: { scarab_shell: 12 }, gold: 400 },
  ice: { name: 'Polished Ice', col: 0xbfe0f0, mat: 9, cost: { frost_crystal: 12 }, gold: 500 },
  moss: { name: 'Moss Carpet', col: 0x4a6a3a, mat: 6, cost: { bog_moss: 15 }, gold: 300 },
  obsidian: { name: 'Obsidian Tiles', col: 0x24202a, mat: 10, cost: { obsidian_shard: 14 }, gold: 900 },
});
Object.assign(FINISHES.wall, {
  hieroglyph: { name: 'Hieroglyphs', col: 0xc8a870, mat: 9, cost: { scarab_shell: 12, gold_ingot: 1 }, gold: 600 },
  coral: { name: 'Coral Plaster', col: 0xd07a68, mat: 7, cost: { coral_branch: 10 }, gold: 500 },
  vine: { name: 'Living Vines', col: 0x3a5a2a, mat: 11, cost: { thornvine: 12, living_wood: 4 }, gold: 500 },
  frost: { name: 'Frosted Stone', col: 0xa8c8e0, mat: 9, cost: { frost_crystal: 10 }, gold: 500 },
  ossuary: { name: 'Ossuary Bone', col: 0xd8d0bc, mat: 9, cost: { bone_shard: 25 }, gold: 600 },
});
