// ============================================================================
//  WILDLIFE — 100 new overworld enemies (about nine per biome, including new
//  human factions for camps), 40 new materials and meats, and the cooking,
//  alchemy, smelting and "wildcraft" smithing recipes that use them.
// ============================================================================
Object.assign(ITEMS, {
  // meats & cooking ingredients
  game_meat: { name: 'Game Meat', cat: 'ingredient', value: 8, icon: '🥩', desc: 'Lean meat from wild beasts.' },
  wyrm_meat: { name: 'Wyrm Meat', cat: 'ingredient', value: 22, icon: '🍖', desc: 'Dense, smoky meat from serpents and drakes.' },
  fowl: { name: 'Wild Fowl', cat: 'ingredient', value: 9, icon: '🍗', desc: 'A plump game bird.' },
  crab_meat: { name: 'Shell Meat', cat: 'ingredient', value: 12, icon: '🦀', desc: 'Sweet meat from armoured creatures.' },
  jelly: { name: 'Slime Jelly', cat: 'ingredient', value: 6, icon: '🍮', desc: 'Surprisingly tasty when sweetened.' },
  giant_egg: { name: 'Giant Egg', cat: 'ingredient', value: 40, icon: '🥚', desc: 'Taken from a great nest. Feeds a whole party.' },
  // forest
  moss_hide: { name: 'Moss Hide', cat: 'material', value: 14, icon: '🟩', desc: 'A hide grown through with living moss.' },
  beetle_shell: { name: 'Beetle Shell', cat: 'material', value: 12, icon: '🪲', desc: 'Glossy shell plate, light and hard.' },
  lynx_pelt: { name: 'Shadow Lynx Pelt', cat: 'material', value: 30, icon: '🐈‍⬛', desc: 'Fur that drinks the light.' },
  // plains
  ram_horn: { name: 'Ram Horn', cat: 'material', value: 16, icon: '🐏', desc: 'A heavy curled horn.' },
  kestrel_feather: { name: 'Kestrel Feather', cat: 'material', value: 11, icon: '🪶', desc: 'Built for speed.' },
  hare_foot: { name: 'Lucky Hare Foot', cat: 'material', value: 20, icon: '🐾', desc: 'Not so lucky for the hare.' },
  // desert
  sandwyrm_scale: { name: 'Sandwyrm Scale', cat: 'material', value: 24, icon: '🟨', desc: 'Sand-polished scale, warm to the touch.' },
  vulture_plume: { name: 'Vulture Plume', cat: 'material', value: 13, icon: '🪶', desc: 'A ragged black feather.' },
  desert_glass: { name: 'Desert Glass', cat: 'material', value: 28, icon: '🔶', desc: 'Sand fused by lightning.' },
  // snow
  mammoth_tusk: { name: 'Mammoth Tusk', cat: 'material', value: 34, icon: '🦣', desc: 'Ivory as long as your arm.' },
  ice_fang: { name: 'Ice Fang', cat: 'material', value: 18, icon: '🧊', desc: 'A fang that never warms.' },
  frost_wing: { name: 'Frost Wing', cat: 'material', value: 22, icon: '❄️', desc: 'A wing of crystalline feathers.' },
  // mountain
  troll_tooth: { name: 'Troll Tooth', cat: 'material', value: 26, icon: '🦷', desc: 'Chipped from chewing rocks.' },
  iron_carapace: { name: 'Iron Carapace', cat: 'material', value: 32, icon: '🛡️', desc: 'A shell plate with veins of real iron.' },
  storm_quill: { name: 'Storm Quill', cat: 'material', value: 30, icon: '⚡', desc: 'Crackles when you hold it.' },
  // swamp
  croc_leather: { name: 'Croc Leather', cat: 'material', value: 24, icon: '🐊', desc: 'Tough, scaled hide.' },
  swamp_ichor: { name: 'Swamp Ichor', cat: 'material', value: 18, icon: '🟢', desc: 'Thick green fluid. Alchemists love it.' },
  wisp_lantern: { name: 'Wisp Lantern', cat: 'material', value: 40, icon: '🏮', desc: 'The glowing heart of a will-o\'-wisp.' },
  // jungle
  panther_claw: { name: 'Panther Claw', cat: 'material', value: 22, icon: '🐆', desc: 'Curved and black as night.' },
  mantis_blade: { name: 'Mantis Blade', cat: 'material', value: 28, icon: '🗡️', desc: 'A serrated foreleg, sharp enough to shave with.' },
  jungle_venom: { name: 'Jungle Venom', cat: 'material', value: 20, icon: '🐸', desc: 'Bright colours mean danger.' },
  // volcanic
  ember_hide: { name: 'Ember Hide', cat: 'material', value: 26, icon: '🔥', desc: 'Smoulders gently forever.' },
  lava_scale: { name: 'Lava Scale', cat: 'material', value: 38, icon: '🌋', desc: 'Cooled lava in the shape of a scale.' },
  cinder_ash: { name: 'Cinder Ash', cat: 'material', value: 10, icon: '⚫', desc: 'Fine black ash, still warm.' },
  // crystal
  prism_shard: { name: 'Prism Shard', cat: 'material', value: 30, icon: '🔷', desc: 'Splits light into seven colours.' },
  crystal_antler: { name: 'Crystal Antler', cat: 'material', value: 45, icon: '🦌', desc: 'Grown from living crystal.' },
  lumen_dust: { name: 'Lumen Dust', cat: 'material', value: 22, icon: '✨', desc: 'Glowing dust shed by light spirits.' },
  // badlands
  rattle: { name: 'Rattlesnake Rattle', cat: 'material', value: 14, icon: '🐍', desc: 'Still rattles when shaken.' },
  coyote_pelt: { name: 'Coyote Pelt', cat: 'material', value: 15, icon: '🐺', desc: 'Dusty red fur.' },
  red_clay: { name: 'Red Clay', cat: 'material', value: 8, icon: '🧱', desc: 'Fine canyon clay.' },
  // blossom
  sakura_petal: { name: 'Sakura Petal', cat: 'material', value: 12, icon: '🌸', desc: 'Never wilts.' },
  spirit_bell: { name: 'Spirit Bell', cat: 'material', value: 36, icon: '🔔', desc: 'Rings with no wind.' },
  jade_scale: { name: 'Jade Scale', cat: 'material', value: 42, icon: '🟢', desc: 'Polished green scale from a river serpent.' },
  // factions
  faction_badge: { name: 'Outlaw Badge', cat: 'material', value: 25, icon: '📛', desc: 'Proof you dealt with an outlaw. Guilds pay for these.' },
  cult_sigil: { name: 'Ash Cult Sigil', cat: 'material', value: 45, icon: '🔺', desc: 'A burning triangle on a chain.' },
  // smelted / tanned
  wild_leather: { name: 'Wild Leather', cat: 'material', value: 30, icon: '🟫', desc: 'Leather cured from the hides of wild beasts.' },
  magma_ingot: { name: 'Magma Ingot', cat: 'material', value: 70, icon: '🟧', desc: 'Iron forged with lava scale. Glows dull red.' },
  prism_ingot: { name: 'Prism Ingot', cat: 'material', value: 75, icon: '🟦', desc: 'Iron folded with crystal. Rings like a bell.' },
});
const WILD_MOBS = {};
const WILD_BY_BIOME = {};
function wmob(biome, w, id, base, name, col, size, mul, el, drops, ex = {}) {
  const B = MONSTERS[base], m = Object.assign({}, B, {
    name, col, size, base, wmob: true, el, passive: false, beastSkills: false,
    hp: Math.round(B.hp * mul[0]), atk: +((B.atk || 6) * mul[1]).toFixed(1), def: +((B.def || 1) * mul[2] + 0.5).toFixed(1), spd: B.spd * (mul[3] || 1),
    xp: Math.round((B.xp || 10) * (mul[0] + mul[1]) * 0.6), drops,
  }, ex);
  if (B.humanoid) m.noElement = true;
  WILD_MOBS[id] = m; MONSTERS[id] = m; (WILD_BY_BIOME[biome] = WILD_BY_BIOME[biome] || []).push([id, w]);
}
const HUM = (skin, hair, outfit, outfit2, hat, more = {}) => Object.assign({ skin, hair, outfit, outfit2, hat }, more);
// ---------------- forest ----------------
wmob('forest', 1.6, 'thornback_boar', 'boar', 'Thornback Boar', 0x5a4a32, 1.1, [1.2, 1.1, 1.2], 'earth', [['game_meat', 0.6], ['moss_hide', 0.3]], { adorn: ['spikes'] });
wmob('forest', 1.0, 'moss_bear', 'bear', 'Moss Bear', 0x4a5a32, 1.15, [1.3, 1.1, 1.2], 'earth', [['game_meat', 0.6, 1, 2], ['moss_hide', 0.5]], { adorn: ['shrooms'] });
wmob('forest', 1.2, 'shadow_lynx', 'wolf', 'Shadow Lynx', 0x2a2630, 0.95, [1.0, 1.3, 0.9, 1.15], 'dark', [['lynx_pelt', 0.35], ['game_meat', 0.4]], { adorn: ['eyes'], emis: [0.08, 0.02, 0.12] });
wmob('forest', 1.6, 'bramble_slime', 'slime', 'Bramble Slime', 0x5a8a3a, 1.0, [1.1, 1.0, 1.1], 'earth', [['jelly', 0.6], ['thornvine', 0.2]], { adorn: ['spikes'] });
wmob('forest', 1.1, 'poacher', 'bandit', 'Poacher', 0x6a5a3a, 1, [1.0, 1.0, 1.0], null, [['game_meat', 0.4], ['faction_badge', 0.25], ['leather', 0.3]], HUM(0xd8a878, 0x4a3020, 0x4a5a32, 0x3a3020, 'hood'));
wmob('forest', 0.9, 'poacher_archer', 'bandit_archer', 'Poacher Trapper', 0x6a5a3a, 1, [0.9, 1.0, 0.9], null, [['fowl', 0.4], ['faction_badge', 0.2]], HUM(0xe0b890, 0x6a4a2a, 0x3a5a2a, 0x4a3a22, 'hood'));
wmob('forest', 1.3, 'giant_beetle', 'scorpion', 'Giant Stag Beetle', 0x2a4a2a, 1.0, [1.2, 1.0, 1.8, 0.85], 'earth', [['beetle_shell', 0.55], ['crab_meat', 0.3]], { adorn: ['horns'] });
wmob('forest', 0.6, 'owlbear', 'bear', 'Owlbear', 0x8a6a4a, 1.35, [1.8, 1.4, 1.3], 'wind', [['game_meat', 0.7, 2, 3], ['fowl', 0.5], ['lynx_pelt', 0.1]], { adorn: ['eyes', 'horns'] });
wmob('forest', 1.0, 'dryad_wisp', 'wisp', 'Dryad Wisp', 0x7ad07a, 1.0, [1.0, 1.0, 1.0], 'earth', [['mana_flower', 0.4], ['living_wood', 0.08]], { emis: [0.1, 0.3, 0.1] });
// ---------------- plains ----------------
wmob('plains', 1.4, 'plains_stalker', 'wolf', 'Plains Stalker', 0xb09060, 1.0, [1.0, 1.15, 1.0, 1.1], 'wind', [['game_meat', 0.5], ['coyote_pelt', 0.2]], {});
wmob('plains', 1.2, 'war_boar', 'boar', 'War Boar', 0x6a4a3a, 1.2, [1.4, 1.2, 1.4], 'fire', [['game_meat', 0.7, 1, 2], ['boar_tusk', 0.4]], { adorn: ['plates'] });
wmob('plains', 1.2, 'horned_ram', 'deer', 'Horned Ram', 0xe8e0d0, 1.0, [1.2, 1.1, 1.2], 'earth', [['ram_horn', 0.45], ['game_meat', 0.5]], { adorn: ['horns'], passive: false });
wmob('plains', 1.5, 'meadow_slime', 'slime', 'Meadow Slime', 0x9ad06a, 0.9, [0.9, 0.9, 1.0], 'light', [['jelly', 0.7], ['sunbloom', 0.2]], {});
wmob('plains', 1.0, 'highway_robber', 'bandit', 'Highway Robber', 0x7a5a3a, 1, [1.0, 1.1, 1.0], null, [['faction_badge', 0.3], ['ancient_coin', 0.1]], HUM(0xe0b890, 0x2a2018, 0x7a3a2a, 0x3a2a1a, 'bandana'));
wmob('plains', 0.8, 'robber_scout', 'bandit_archer', 'Robber Scout', 0x7a5a3a, 1, [0.9, 1.0, 0.9], null, [['faction_badge', 0.25], ['kestrel_feather', 0.2]], HUM(0xd8a070, 0x5a3a1a, 0x8a5a2a, 0x4a3a2a, 'hood'));
wmob('plains', 1.2, 'sky_kestrel', 'hawk', 'Sky Kestrel', 0xb07a4a, 0.85, [0.8, 1.1, 0.8, 1.2], 'wind', [['kestrel_feather', 0.6], ['fowl', 0.5]], {});
wmob('plains', 1.0, 'jackalope', 'rabbit', 'Jackalope', 0xc8a070, 1.4, [2.2, 1.6, 1.4], 'wind', [['hare_foot', 0.3], ['game_meat', 0.4]], { adorn: ['antlers'], passive: false, atk: 7 });
wmob('plains', 0.8, 'straw_golem', 'golem', 'Straw Golem', 0xd8b860, 0.8, [0.9, 0.9, 0.9], 'fire', [['wheat', 0.6, 2, 4], ['timber', 0.3]], {});
// ---------------- desert ----------------
wmob('desert', 1.4, 'dune_stalker', 'scorpion', 'Dune Stalker', 0xc8a060, 1.05, [1.2, 1.2, 1.3], 'earth', [['chitin', 0.4], ['crab_meat', 0.4]], { adorn: ['spikes'] });
wmob('desert', 1.0, 'sand_wyrm', 'serpent', 'Sand Wyrm', 0xd8b070, 1.3, [1.6, 1.3, 1.3], 'earth', [['sandwyrm_scale', 0.45], ['wyrm_meat', 0.4]], { adorn: ['plates'] });
wmob('desert', 1.1, 'nomad_raider', 'bandit', 'Nomad Raider', 0xd8c090, 1, [1.1, 1.1, 1.0], null, [['faction_badge', 0.3], ['desert_glass', 0.1]], HUM(0xb07850, 0x1a1410, 0xe0d0a8, 0x3a5a8a, 'hood'));
wmob('desert', 0.9, 'nomad_slinger', 'bandit_archer', 'Nomad Slinger', 0xd8c090, 1, [0.9, 1.1, 0.9], null, [['faction_badge', 0.25], ['cactus_fruit', 0.3]], HUM(0xa06a44, 0x1a1410, 0xd8c8a0, 0x8a3a2a, 'hood'));
wmob('desert', 1.0, 'mirage_wisp', 'wisp', 'Mirage Wisp', 0xffe0a0, 1.0, [1.0, 1.1, 1.0], 'light', [['desert_glass', 0.3], ['lumen_dust', 0.1]], { emis: [0.3, 0.25, 0.1] });
wmob('desert', 1.2, 'sun_jackal', 'wolf', 'Sun Jackal', 0xd8a050, 0.9, [0.9, 1.1, 0.9, 1.2], 'fire', [['game_meat', 0.5], ['coyote_pelt', 0.25]], {});
wmob('desert', 0.8, 'dust_devil', 'wisp', 'Dust Devil', 0xc8a878, 1.3, [1.3, 1.2, 1.0, 1.3], 'wind', [['desert_glass', 0.35]], { adorn: ['rocks'] });
wmob('desert', 0.8, 'sandstone_golem', 'golem', 'Sandstone Golem', 0xd8b880, 1.1, [1.5, 1.2, 1.6, 0.85], 'earth', [['stone_chunk', 0.5, 1, 3], ['desert_glass', 0.15]], { adorn: ['runes'] });
wmob('desert', 1.1, 'vulture', 'hawk', 'Bone Vulture', 0x3a2a22, 1.0, [1.0, 1.0, 0.9], 'dark', [['vulture_plume', 0.6], ['fowl', 0.4]], { adorn: ['bones'] });
// ---------------- snow ----------------
wmob('snow', 1.4, 'ice_wolf', 'wolf', 'Ice Wolf', 0xd8e8f8, 1.0, [1.1, 1.1, 1.1], 'water', [['ice_fang', 0.45], ['game_meat', 0.4]], { adorn: ['crystals'] });
wmob('snow', 1.0, 'snow_stalker', 'yeti', 'Snow Stalker', 0xe8f0f8, 0.8, [0.9, 1.1, 0.9, 1.2], 'water', [['yeti_fur', 0.4], ['ice_fang', 0.2]], {});
wmob('snow', 1.1, 'frost_raider', 'bandit', 'Frost Raider', 0x8a9ab0, 1, [1.2, 1.2, 1.2], null, [['faction_badge', 0.3], ['rime_pelt', 0.08]], HUM(0xf0d8c8, 0xd8d0c0, 0x5a6a8a, 0xe8e8e8, 'hood', { armorTier: 2 }));
wmob('snow', 0.8, 'ice_archer', 'bandit_archer', 'Ice Huntress', 0x8a9ab0, 1, [1.0, 1.2, 1.0], null, [['faction_badge', 0.25], ['frost_wing', 0.12]], HUM(0xf0d8c8, 0xf0f0f0, 0xd8e0f0, 0x4a5a7a, 'hood'));
wmob('snow', 1.0, 'frost_sprite', 'wisp', 'Frost Sprite', 0xa0e0ff, 0.9, [0.9, 1.1, 0.9], 'water', [['frost_crystal', 0.3], ['frost_wing', 0.2]], { emis: [0.1, 0.25, 0.35] });
wmob('snow', 0.7, 'glacier_golem', 'golem', 'Glacier Golem', 0xb8d8f0, 1.15, [1.6, 1.3, 1.7, 0.8], 'water', [['frost_crystal', 0.4, 1, 2], ['ice_fang', 0.2]], { adorn: ['crystals'] });
wmob('snow', 0.8, 'woolly_tusker', 'boar', 'Woolly Mammoth', 0x7a5a3a, 1.7, [2.2, 1.4, 1.6, 0.85], 'earth', [['mammoth_tusk', 0.4], ['game_meat', 0.8, 2, 4], ['yeti_fur', 0.3]], { adorn: ['horns'] });
wmob('snow', 1.0, 'snow_hare', 'rabbit', 'Snowshoe Hare', 0xf8f8f8, 1.0, [1.0, 1.0, 1.0], 'water', [['hare_foot', 0.25], ['game_meat', 0.4]], { passive: false, atk: 5 });
wmob('snow', 1.0, 'frost_hawk', 'hawk', 'Frost Hawk', 0xc8e0f8, 1.0, [1.0, 1.1, 1.0], 'water', [['frost_wing', 0.45], ['fowl', 0.4]], {});
// ---------------- mountain ----------------
wmob('mountain', 1.0, 'rock_troll', 'yeti', 'Rock Troll', 0x7a7468, 1.25, [1.8, 1.5, 1.6, 0.85], 'earth', [['troll_tooth', 0.45], ['stone_chunk', 0.4, 1, 3]], { adorn: ['rocks'] });
wmob('mountain', 0.9, 'cliff_drake', 'drake', 'Cliff Drake', 0x8a6a4a, 0.85, [1.1, 1.2, 1.1], 'wind', [['drake_scale', 0.3], ['wyrm_meat', 0.4]], {});
wmob('mountain', 1.2, 'mountain_goat', 'deer', 'Mountain Goat', 0xd8d0c0, 0.9, [1.0, 1.0, 1.1, 1.1], 'earth', [['ram_horn', 0.3], ['game_meat', 0.5]], { adorn: ['horns'], passive: false });
wmob('mountain', 1.3, 'stone_slime', 'slime', 'Pebble Slime', 0x8a847c, 0.9, [1.2, 1.0, 1.6, 0.8], 'earth', [['jelly', 0.4], ['iron_ore', 0.3]], { adorn: ['rocks'] });
wmob('mountain', 1.0, 'highland_bandit', 'bandit', 'Highland Brigand', 0x6a5a4a, 1, [1.2, 1.2, 1.2], null, [['faction_badge', 0.3], ['iron_ore', 0.3]], HUM(0xe0b890, 0xa04a2a, 0x3a5a3a, 0x8a2a2a, null, { armorTier: 2 }));
wmob('mountain', 1.0, 'crag_spider', 'spider', 'Crag Spider', 0x5a5450, 1.0, [1.1, 1.2, 1.3], 'earth', [['spider_silk', 0.5], ['iron_carapace', 0.15]], { adorn: ['rocks'] });
wmob('mountain', 1.0, 'thunder_hawk', 'hawk', 'Thunder Hawk', 0x4a5a8a, 1.1, [1.2, 1.3, 1.0, 1.1], 'wind', [['storm_quill', 0.35], ['fowl', 0.4]], { emis: [0.05, 0.08, 0.2] });
wmob('mountain', 0.7, 'iron_golem', 'golem', 'Iron Golem', 0x5a5a62, 1.1, [1.8, 1.4, 2.0, 0.8], 'earth', [['iron_carapace', 0.4], ['iron_ingot', 0.3, 1, 2]], { adorn: ['plates'] });
wmob('mountain', 0.9, 'cave_bear', 'bear', 'Cave Bear', 0x4a3a2a, 1.2, [1.6, 1.4, 1.3], 'earth', [['game_meat', 0.7, 1, 3], ['bear_hide', 0.3]], {});
// ---------------- swamp ----------------
wmob('swamp', 1.1, 'bog_lurker', 'serpent', 'Marsh Crocodile', 0x3a4a2a, 1.3, [1.6, 1.4, 1.5, 0.85], 'water', [['croc_leather', 0.45], ['wyrm_meat', 0.4]], { adorn: ['plates'] });
wmob('swamp', 0.8, 'swamp_witch', 'bandit_archer', 'Bog Witch', 0x3a4a2a, 1, [1.0, 1.4, 1.0], null, [['swamp_ichor', 0.4], ['cursed_cloth', 0.1]], HUM(0x9ab08a, 0x2a2a1a, 0x2a3a22, 0x5a2a5a, 'hood', { weapon: 'staff', cls: 'mage', arrow: false }));
wmob('swamp', 1.4, 'mire_slime', 'slime', 'Mire Slime', 0x4a5a2a, 1.1, [1.2, 1.0, 1.1], 'water', [['jelly', 0.5], ['swamp_ichor', 0.3]], {});
wmob('swamp', 1.2, 'leech_toad', 'slime', 'Leech Toad', 0x6a7a3a, 0.9, [1.0, 1.1, 1.0], 'water', [['swamp_ichor', 0.35], ['leech_fang', 0.15]], { adorn: ['eyes'] });
wmob('swamp', 1.0, 'bog_spider', 'spider', 'Bog Weaver', 0x3a4a30, 1.0, [1.1, 1.1, 1.0], 'water', [['spider_silk', 0.5], ['venom_sac', 0.2]], { adorn: ['shrooms'] });
wmob('swamp', 0.8, 'will_o_wisp', 'wisp', "Will-o'-Wisp", 0x8affc0, 0.8, [0.8, 1.3, 0.8, 1.2], 'dark', [['wisp_lantern', 0.25], ['ectoplasm', 0.1]], { emis: [0.2, 0.5, 0.3] });
wmob('swamp', 1.1, 'swamp_hog', 'boar', 'Swamp Hog', 0x5a4a3a, 1.1, [1.3, 1.1, 1.2], 'water', [['game_meat', 0.6, 1, 2], ['bog_moss', 0.3]], { adorn: ['shrooms'] });
wmob('swamp', 0.9, 'marsh_hag', 'bandit', 'Marsh Ghoul', 0x5a6a4a, 1, [1.3, 1.2, 1.1], null, [['grave_dust', 0.3], ['swamp_ichor', 0.2]], HUM(0x7a8a6a, 0x1a1a10, 0x3a3a2a, 0x2a2a1a, null, { bald: true }));
wmob('swamp', 0.9, 'giant_mosquito', 'hawk', 'Giant Mosquito', 0x4a3a2a, 0.7, [0.7, 1.0, 0.7, 1.3], 'dark', [['leech_fang', 0.3]], {});
// ---------------- jungle ----------------
wmob('jungle', 1.2, 'jungle_panther', 'wolf', 'Black Panther', 0x1a1a1e, 1.05, [1.1, 1.4, 1.0, 1.2], 'dark', [['panther_claw', 0.45], ['game_meat', 0.4]], { adorn: ['eyes'] });
wmob('jungle', 1.1, 'giant_mantis', 'scorpion', 'Giant Mantis', 0x5ab03a, 1.1, [1.2, 1.5, 1.0, 1.1], 'wind', [['mantis_blade', 0.4], ['crab_meat', 0.3]], { adorn: ['spikes'] });
wmob('jungle', 1.1, 'canopy_serpent', 'serpent', 'Canopy Python', 0x3a8a3a, 1.2, [1.4, 1.2, 1.2], 'earth', [['wyrm_meat', 0.5], ['serpent_scale', 0.3]], {});
wmob('jungle', 1.3, 'poison_frog', 'slime', 'Dart Frog', 0x2ab0e0, 0.7, [0.8, 1.3, 0.8, 1.2], 'water', [['jungle_venom', 0.5]], { adorn: ['eyes'], emis: [0.05, 0.15, 0.2] });
wmob('jungle', 1.0, 'jungle_tribesman', 'bandit', 'Jungle Warrior', 0x8a5a3a, 1, [1.2, 1.2, 1.0], null, [['panther_claw', 0.15], ['faction_badge', 0.2], ['corn', 0.3]], HUM(0x8a5a3a, 0x1a1410, 0x5a8a3a, 0xd0a040, null, { weapon: 'spear' }));
wmob('jungle', 0.9, 'blowgun_hunter', 'bandit_archer', 'Blowgun Hunter', 0x8a5a3a, 1, [1.0, 1.2, 0.9], null, [['jungle_venom', 0.3], ['faction_badge', 0.2]], HUM(0x7a4a2a, 0x1a1410, 0x3a6a2a, 0xc04030, null));
wmob('jungle', 1.0, 'macaw_harpy', 'hawk', 'Macaw Harpy', 0xe04a3a, 1.0, [1.0, 1.1, 1.0, 1.1], 'wind', [['kestrel_feather', 0.3], ['fowl', 0.5]], {});
wmob('jungle', 0.7, 'silverback', 'yeti', 'Silverback', 0x2a2a2a, 1.2, [1.8, 1.6, 1.4], 'earth', [['game_meat', 0.6, 2, 3], ['troll_tooth', 0.15]], {});
wmob('jungle', 1.0, 'jungle_spider', 'spider', 'Tiger Tarantula', 0xd08a2a, 1.1, [1.3, 1.3, 1.1], 'earth', [['spider_silk', 0.5], ['jungle_venom', 0.25]], {});
// ---------------- volcanic ----------------
wmob('volcanic', 1.4, 'magma_slime', 'slime', 'Magma Slime', 0xff6a20, 1.0, [1.2, 1.2, 1.2], 'fire', [['jelly', 0.4], ['cinder_ash', 0.5]], { emis: [0.5, 0.15, 0.02] });
wmob('volcanic', 0.9, 'lava_drake', 'drake', 'Lava Drake', 0x8a2a1a, 1.1, [1.5, 1.5, 1.3], 'fire', [['lava_scale', 0.35], ['wyrm_meat', 0.5]], { adorn: ['flame'] });
wmob('volcanic', 1.2, 'ember_hound', 'wolf', 'Ember Hound', 0x3a1a10, 1.0, [1.1, 1.3, 1.0, 1.15], 'fire', [['ember_hide', 0.45], ['game_meat', 0.3]], { adorn: ['flame'], emis: [0.3, 0.08, 0.02] });
wmob('volcanic', 0.8, 'obsidian_golem', 'golem', 'Obsidian Golem', 0x1a161c, 1.15, [1.9, 1.4, 2.0, 0.8], 'fire', [['obsidian_shard', 0.3], ['lava_scale', 0.2]], { adorn: ['crystals'] });
wmob('volcanic', 1.0, 'ash_cultist', 'bandit', 'Ash Cultist', 0x3a2a2a, 1, [1.2, 1.3, 1.1], null, [['cult_sigil', 0.25], ['cinder_ash', 0.4]], HUM(0xc8a088, 0x1a1010, 0x2a1a1a, 0xc03a1a, 'hood'));
wmob('volcanic', 0.8, 'flame_caller', 'bandit_archer', 'Flame Caller', 0x3a2a2a, 1, [1.1, 1.5, 1.0], null, [['cult_sigil', 0.3], ['ember_hide', 0.15]], HUM(0xc8a088, 0xe04a1a, 0x5a1a1a, 0xd08a2a, 'hood', { weapon: 'staff', cls: 'mage', arrow: false, cape: 0x3a0a0a }));
wmob('volcanic', 1.1, 'cinder_scorpion', 'scorpion', 'Cinder Scorpion', 0x2a1a1a, 1.1, [1.3, 1.3, 1.5], 'fire', [['crab_meat', 0.3], ['lava_scale', 0.2], ['chitin', 0.3]], { adorn: ['flame'] });
wmob('volcanic', 1.0, 'fire_imp', 'wisp', 'Fire Imp', 0xff8a3a, 0.8, [0.8, 1.3, 0.8, 1.2], 'fire', [['cinder_ash', 0.5], ['ember_hide', 0.1]], { adorn: ['horns'], emis: [0.6, 0.2, 0.05] });
wmob('volcanic', 0.7, 'ashback_tortoise', 'boar', 'Ashback Tortoise', 0x3a3430, 1.4, [2.2, 1.0, 2.4, 0.6], 'fire', [['crab_meat', 0.6, 1, 3], ['obsidian_shard', 0.2]], { adorn: ['rocks', 'flame'] });
// ---------------- crystal ----------------
wmob('crystal', 1.4, 'crystal_slime', 'slime', 'Crystal Slime', 0xa0d8ff, 1.0, [1.1, 1.0, 1.4], 'light', [['jelly', 0.4], ['prism_shard', 0.2]], { adorn: ['crystals'], emis: [0.1, 0.15, 0.25] });
wmob('crystal', 0.8, 'prism_golem', 'golem', 'Prism Golem', 0xc8a8f0, 1.1, [1.8, 1.3, 1.9, 0.8], 'light', [['prism_shard', 0.45, 1, 2], ['crystal', 0.3]], { adorn: ['crystals'] });
wmob('crystal', 1.1, 'shard_spider', 'spider', 'Shardback Spider', 0x7a6aa0, 1.0, [1.2, 1.2, 1.4], 'light', [['spider_silk', 0.4], ['prism_shard', 0.2]], { adorn: ['crystals'] });
wmob('crystal', 1.0, 'gem_hawk', 'hawk', 'Gemwing Hawk', 0x7ad0f0, 1.0, [1.0, 1.2, 1.0, 1.1], 'wind', [['fowl', 0.4], ['lumen_dust', 0.2]], { adorn: ['crystals'] });
wmob('crystal', 1.0, 'crystal_stag', 'deer', 'Crystal Stag', 0xe8e0f8, 1.15, [1.4, 1.2, 1.2], 'light', [['crystal_antler', 0.3], ['game_meat', 0.4]], { adorn: ['antlers', 'crystals'], passive: false });
wmob('crystal', 1.2, 'lumen_wisp', 'wisp', 'Lumen Wisp', 0xf8f0ff, 0.9, [0.9, 1.2, 0.9], 'light', [['lumen_dust', 0.5]], { emis: [0.4, 0.35, 0.5] });
wmob('crystal', 1.0, 'geode_crab', 'scorpion', 'Geode Crab', 0x8a7a9a, 1.0, [1.2, 1.0, 1.8, 0.85], 'earth', [['crab_meat', 0.5], ['geode', 0.2]], { adorn: ['rocks', 'crystals'] });
wmob('crystal', 0.9, 'crystal_hunter', 'bandit', 'Crystal Prospector', 0x6a6a8a, 1, [1.2, 1.2, 1.1], null, [['prism_shard', 0.25], ['faction_badge', 0.2]], HUM(0xe0c0a0, 0x4a4a6a, 0x4a4a6a, 0xa0d0f0, null, { armorTier: 2 }));
wmob('crystal', 0.7, 'arcane_seer', 'bandit_archer', 'Arcane Seer', 0x5a3a8a, 1, [1.1, 1.5, 1.0], null, [['lumen_dust', 0.35], ['arcane_dust', 0.25]], HUM(0xe8d0c0, 0xd8d8f0, 0x3a2a6a, 0xa080e0, 'hood', { weapon: 'staff', cls: 'mage', arrow: false, cape: 0x2a1a4a }));
// ---------------- badlands ----------------
wmob('badlands', 1.3, 'canyon_scorpion', 'scorpion', 'Canyon Scorpion', 0xa04a2a, 1.05, [1.2, 1.3, 1.3], 'fire', [['chitin', 0.4], ['crab_meat', 0.35]], {});
wmob('badlands', 1.3, 'mesa_coyote', 'wolf', 'Mesa Coyote', 0xb06a3a, 0.9, [0.9, 1.1, 0.9, 1.2], 'earth', [['coyote_pelt', 0.5], ['game_meat', 0.4]], {});
wmob('badlands', 1.2, 'rattlesnake', 'serpent', 'Diamondback', 0x8a6a4a, 0.8, [0.8, 1.3, 0.8, 1.1], 'earth', [['rattle', 0.45], ['venom_sac', 0.2]], {});
wmob('badlands', 1.1, 'outlaw', 'bandit', 'Outlaw', 0x8a4a2a, 1, [1.1, 1.2, 1.0], null, [['faction_badge', 0.35], ['ancient_coin', 0.1]], HUM(0xd09a70, 0x3a2418, 0x8a4a2a, 0x3a2a1a, 'bandana'));
wmob('badlands', 0.9, 'outlaw_marksman', 'bandit_archer', 'Outlaw Marksman', 0x8a4a2a, 1, [1.0, 1.3, 0.9], null, [['faction_badge', 0.3]], HUM(0xd09a70, 0x1a1410, 0x6a3a1a, 0xc0a070, 'bandana'));
wmob('badlands', 1.0, 'buzzard', 'hawk', 'Canyon Buzzard', 0x4a2a1a, 1.0, [1.0, 1.0, 0.9], 'wind', [['vulture_plume', 0.5], ['fowl', 0.4]], {});
wmob('badlands', 0.7, 'dust_golem', 'golem', 'Red Clay Golem', 0xa04a2a, 1.1, [1.6, 1.3, 1.6, 0.8], 'earth', [['red_clay', 0.7, 2, 4], ['stone_chunk', 0.3]], { adorn: ['runes'] });
wmob('badlands', 1.0, 'red_boar', 'boar', 'Razorback', 0x8a3a22, 1.1, [1.3, 1.3, 1.2], 'fire', [['game_meat', 0.6, 1, 2], ['boar_tusk', 0.35]], { adorn: ['spikes'] });
wmob('badlands', 0.9, 'gila_lizard', 'drake', 'Gila Monster', 0xd06a3a, 0.7, [1.0, 1.1, 1.2], 'fire', [['wyrm_meat', 0.4], ['venom_sac', 0.2]], {});
// ---------------- blossom ----------------
wmob('blossom', 1.2, 'petal_sprite', 'wisp', 'Petal Sprite', 0xffb0d0, 0.8, [0.8, 1.0, 0.8], 'light', [['sakura_petal', 0.6]], { emis: [0.3, 0.15, 0.2] });
wmob('blossom', 1.2, 'sakura_fox', 'wolf', 'Kitsune', 0xf0a040, 0.85, [1.0, 1.2, 0.9, 1.2], 'fire', [['spirit_bell', 0.12], ['game_meat', 0.3]], { adorn: ['flame'] });
wmob('blossom', 1.3, 'moon_rabbit', 'rabbit', 'Moon Rabbit', 0xf8f0f8, 1.1, [1.4, 1.2, 1.2], 'light', [['hare_foot', 0.3], ['sakura_petal', 0.3]], { passive: false, atk: 6, emis: [0.1, 0.1, 0.15] });
wmob('blossom', 1.3, 'blossom_slime', 'slime', 'Blossom Slime', 0xffc0e0, 1.0, [1.0, 1.0, 1.0], 'light', [['jelly', 0.6], ['sakura_petal', 0.3]], { adorn: ['shrooms'] });
wmob('blossom', 0.9, 'ronin', 'bandit', 'Ronin', 0x3a3a4a, 1, [1.3, 1.4, 1.2], null, [['faction_badge', 0.3], ['spirit_bell', 0.08]], HUM(0xe8c8a0, 0x1a1a1a, 0x2a2a3a, 0xa02a2a, null, { armorTier: 2, weapon: 'katana' }));
wmob('blossom', 0.8, 'shrine_archer', 'bandit_archer', 'Shrine Archer', 0xd8d0c0, 1, [1.1, 1.3, 1.0], null, [['sakura_petal', 0.3], ['faction_badge', 0.2]], HUM(0xf0d0b8, 0x1a1a1a, 0xf0e8e0, 0xc02a2a, null));
wmob('blossom', 1.0, 'tanuki', 'bear', 'Tanuki', 0x8a6a4a, 0.7, [1.0, 1.0, 1.0, 1.2], 'earth', [['game_meat', 0.4], ['ancient_coin', 0.1]], {});
wmob('blossom', 1.0, 'crane', 'hawk', 'Red-crowned Crane', 0xf8f8f8, 1.1, [1.0, 1.1, 1.0], 'wind', [['fowl', 0.5], ['kestrel_feather', 0.2]], {});
wmob('blossom', 0.8, 'jade_serpent', 'serpent', 'Jade River Serpent', 0x3ab07a, 1.2, [1.5, 1.3, 1.3], 'water', [['jade_scale', 0.3], ['wyrm_meat', 0.4]], { adorn: ['plates'] });
wmob('blossom', 0.5, 'oni', 'yeti', 'Oni', 0xc03a2a, 1.3, [2.0, 1.7, 1.5], 'fire', [['spirit_bell', 0.2], ['troll_tooth', 0.3]], { adorn: ['horns'] });

// ---------------- recipes ----------------
Object.assign(ITEMS, {
  roast_game: { name: 'Roast Game', cat: 'consumable', value: 16, icon: '🍖', heal: 75, desc: 'Restores 75 HP.' },
  game_stew: { name: 'Hunter\'s Stew', cat: 'consumable', value: 40, icon: '🍲', heal: 160, desc: 'Restores 160 HP.' },
  wyrm_steak: { name: 'Wyrm Steak', cat: 'consumable', value: 45, icon: '🥩', heal: 210, desc: 'Restores 210 HP.' },
  spiced_wyrm: { name: 'Fire-Spiced Wyrm', cat: 'consumable', value: 70, icon: '🌶️', heal: 260, mana: 40, desc: 'Restores 260 HP and 40 MP.' },
  roast_fowl: { name: 'Roast Fowl', cat: 'consumable', value: 18, icon: '🍗', heal: 80, desc: 'Restores 80 HP.' },
  fowl_pie: { name: 'Fowl Pie', cat: 'consumable', value: 50, icon: '🥧', heal: 190, mana: 30, desc: 'Restores 190 HP and 30 MP.' },
  crab_cakes: { name: 'Shell Cakes', cat: 'consumable', value: 40, icon: '🦀', heal: 140, mana: 40, desc: 'Restores 140 HP and 40 MP.' },
  jelly_dessert: { name: 'Jelly Dessert', cat: 'consumable', value: 22, icon: '🍮', mana: 90, desc: 'Restores 90 MP.' },
  hunters_feast: { name: 'Hunter\'s Feast', cat: 'consumable', value: 140, icon: '🍱', heal: 400, mana: 160, desc: 'Restores 400 HP and 160 MP.' },
  jungle_curry: { name: 'Jungle Curry', cat: 'consumable', value: 60, icon: '🍛', heal: 220, mana: 60, desc: 'Restores 220 HP and 60 MP.' },
  frost_broth: { name: 'Mammoth Broth', cat: 'consumable', value: 65, icon: '🥣', heal: 260, desc: 'Restores 260 HP.' },
  sakura_mochi: { name: 'Sakura Mochi', cat: 'consumable', value: 55, icon: '🍡', heal: 120, mana: 120, desc: 'Restores 120 HP and 120 MP.' },
  giant_omelette: { name: 'Giant Omelette', cat: 'consumable', value: 120, icon: '🍳', heal: 500, desc: 'Restores 500 HP. Big enough to share.' },
  // potions
  troll_tonic: { name: 'Troll Tonic', cat: 'consumable', value: 90, icon: '🧪', wbuff: { def: 0.25 }, buffT: 300, desc: '+25% defence for 5 minutes.' },
  ember_draught: { name: 'Ember Draught', cat: 'consumable', value: 90, icon: '🔥', wbuff: { str: 0.2 }, buffT: 300, desc: '+20% attack for 5 minutes.' },
  swiftwing_elixir: { name: 'Swiftwing Elixir', cat: 'consumable', value: 80, icon: '🪶', wbuff: { spd: 0.2 }, buffT: 300, desc: '+20% move speed for 5 minutes.' },
  prism_elixir: { name: 'Prism Elixir', cat: 'consumable', value: 110, icon: '🔷', wbuff: { crit: 0.12 }, buffT: 300, desc: '+12% critical chance for 5 minutes.' },
  mantis_brew: { name: 'Mantis Brew', cat: 'consumable', value: 100, icon: '🗡️', buffAspd: 0.18, buffT: 300, desc: 'Attack 18% faster for 5 minutes.' },
  vampire_draught: { name: 'Leech Draught', cat: 'consumable', value: 120, icon: '🩸', buffDrain: 0.06, buffT: 300, desc: 'Heal for 6% of the damage you deal for 5 minutes.' },
  beast_musk: { name: 'Beast Musk', cat: 'consumable', value: 90, icon: '🐾', petBuff: 0.25, buffT: 300, desc: 'Your beasts deal 25% more damage for 5 minutes.' },
  grand_hp_potion: { name: 'Grand Healing Potion', cat: 'consumable', value: 160, icon: '❤️‍🔥', heal: 650, desc: 'Restores 650 HP.' },
  grand_mp_potion: { name: 'Grand Mana Potion', cat: 'consumable', value: 160, icon: '💠', mana: 420, desc: 'Restores 420 MP.' },
  spirit_tea: { name: 'Spirit Tea', cat: 'consumable', value: 120, icon: '🍵', heal: 180, mana: 180, wbuff: { spd: 0.1 }, buffT: 180, desc: 'Restores 180 HP and 180 MP, +10% speed for 3 minutes.' },
  antivenom: { name: 'Antivenom', cat: 'consumable', value: 30, icon: '💉', cure: true, heal: 60, desc: 'Cures poison and burns, restores 60 HP.' },
});
RECIPES.push(
  { out: 'roast_game', n: 1, need: { game_meat: 1 } }, { out: 'game_stew', n: 1, need: { game_meat: 2, healing_herb: 1, mushroom: 1 } },
  { out: 'wyrm_steak', n: 1, need: { wyrm_meat: 1 } }, { out: 'spiced_wyrm', n: 1, need: { wyrm_meat: 1, cinder_ash: 1, sunbloom: 1 } },
  { out: 'roast_fowl', n: 1, need: { fowl: 1 } }, { out: 'fowl_pie', n: 1, need: { fowl: 1, wheat: 2, egg: 1 } },
  { out: 'crab_cakes', n: 2, need: { crab_meat: 2, wheat: 1 } }, { out: 'jelly_dessert', n: 1, need: { jelly: 2, berries: 2 } },
  { out: 'hunters_feast', n: 1, need: { game_meat: 2, wyrm_meat: 1, fowl: 1, healing_herb: 2 } }, { out: 'jungle_curry', n: 1, need: { game_meat: 1, corn: 1, yam: 1, jungle_venom: 1 } },
  { out: 'frost_broth', n: 1, need: { game_meat: 2, snow_turnip: 1, ice_fang: 1 } }, { out: 'sakura_mochi', n: 2, need: { sakura_petal: 2, wheat: 1, honey: 1 } },
  { out: 'giant_omelette', n: 1, need: { giant_egg: 1, mushroom: 2 } },
);
BREWS.push(
  { out: 'troll_tonic', n: 1, need: { troll_tooth: 1, healing_herb: 2, stone_chunk: 1 }, lv: 4, xp: 14 },
  { out: 'ember_draught', n: 1, need: { ember_hide: 1, cinder_ash: 2 }, lv: 5, xp: 16 },
  { out: 'swiftwing_elixir', n: 1, need: { kestrel_feather: 2, frost_wing: 1 }, lv: 4, xp: 14 },
  { out: 'prism_elixir', n: 1, need: { prism_shard: 1, lumen_dust: 2 }, lv: 6, xp: 18 },
  { out: 'mantis_brew', n: 1, need: { mantis_blade: 1, jungle_venom: 1, mana_flower: 1 }, lv: 6, xp: 18 },
  { out: 'vampire_draught', n: 1, need: { swamp_ichor: 2, leech_fang: 1 }, lv: 5, xp: 16 },
  { out: 'beast_musk', n: 1, need: { coyote_pelt: 1, panther_claw: 1 }, lv: 4, xp: 14 },
  { out: 'grand_hp_potion', n: 1, need: { wisp_lantern: 1, healing_herb: 3, jelly: 1 }, lv: 7, xp: 22 },
  { out: 'grand_mp_potion', n: 1, need: { lumen_dust: 1, mana_flower: 3, jelly: 1 }, lv: 7, xp: 22 },
  { out: 'spirit_tea', n: 1, need: { sakura_petal: 2, spirit_bell: 1 }, lv: 6, xp: 18 },
  { out: 'antivenom', n: 2, need: { rattle: 1, venom_sac: 1, healing_herb: 1 }, lv: 3, xp: 10 },
);
SMELT.push(
  { out: 'wild_leather', n: 1, need: { moss_hide: 2 }, lv: 2, xp: 6 }, { out: 'wild_leather', n: 1, need: { coyote_pelt: 2 }, lv: 2, xp: 6 },
  { out: 'wild_leather', n: 2, need: { croc_leather: 2 }, lv: 3, xp: 8 }, { out: 'wild_leather', n: 2, need: { ember_hide: 1, lynx_pelt: 1 }, lv: 4, xp: 8 },
  { out: 'magma_ingot', n: 1, need: { lava_scale: 2, iron_ingot: 1 }, lv: 6, xp: 14 },
  { out: 'prism_ingot', n: 1, need: { prism_shard: 2, iron_ingot: 1 }, lv: 6, xp: 14 },
);
// wildcraft: trophy gear from beast parts (made at any anvil, "🐾 Wildcraft" tab)
const WILDCRAFT = [
  { id: 'hunter_charm', name: 'Hunter\'s Charm', slot: 'acc', lv: 2, need: { hare_foot: 2, wild_leather: 1 }, bonus: { agi: 4, str: 2 }, desc: 'A lucky foot on a cord.' },
  { id: 'beetle_buckler', name: 'Beetle-Shell Buckler', slot: 'shield', lv: 3, need: { beetle_shell: 4, wild_leather: 1 }, bonus: { vit: 5 }, desc: 'Light, glossy and hard.' },
  { id: 'ram_helm', name: 'Ram-Horn Helm', slot: 'head', lv: 3, need: { ram_horn: 2, wild_leather: 2 }, bonus: { vit: 3, str: 3 }, desc: 'Curled horns for charging.' },
  { id: 'lynx_cloak', name: 'Shadow Lynx Mantle', slot: 'body', lv: 5, need: { lynx_pelt: 3, wild_leather: 2 }, bonus: { agi: 6, str: 3 }, desc: 'Moves like a shadow.' },
  { id: 'kestrel_boots', name: 'Kestrel-Feather Boots', slot: 'feet', lv: 4, need: { kestrel_feather: 4, wild_leather: 2 }, bonus: { agi: 6 }, desc: 'Feel lighter with every step.' },
  { id: 'desert_visor', name: 'Glasswind Visor', slot: 'head', lv: 5, need: { desert_glass: 3, sandwyrm_scale: 2 }, bonus: { int: 4, agi: 3 }, desc: 'Sees through any sandstorm.' },
  { id: 'mammoth_plate', name: 'Mammoth-Ivory Plate', slot: 'body', lv: 6, need: { mammoth_tusk: 3, iron_ingot: 3, wild_leather: 2 }, bonus: { vit: 8, str: 3 }, desc: 'Massive ivory plates.' },
  { id: 'troll_amulet', name: 'Troll-Tooth Necklace', slot: 'acc', lv: 5, need: { troll_tooth: 4, iron_carapace: 1 }, bonus: { vit: 6, str: 4 }, desc: 'Still smells of the troll.' },
  { id: 'storm_greaves', name: 'Stormquill Greaves', slot: 'feet', lv: 7, need: { storm_quill: 3, iron_carapace: 2 }, bonus: { agi: 5, int: 4 }, desc: 'Sparks fly when you run.' },
  { id: 'croc_vest', name: 'Croc-Hide Jerkin', slot: 'body', lv: 5, need: { croc_leather: 4, wild_leather: 1 }, bonus: { vit: 5, agi: 4 }, desc: 'Tough as a riverbank.' },
  { id: 'panther_mask', name: 'Panther Mask', slot: 'head', lv: 6, need: { panther_claw: 3, wild_leather: 2 }, bonus: { agi: 5, str: 4 }, desc: 'Strike from the dark.' },
  { id: 'magma_helm', name: 'Magmaforged Helm', slot: 'head', lv: 8, need: { magma_ingot: 2, ember_hide: 2 }, bonus: { str: 6, vit: 4 }, desc: 'Warm on the coldest nights.' },
  { id: 'magma_plate', name: 'Magmaforged Breastplate', slot: 'body', lv: 9, need: { magma_ingot: 4, ember_hide: 2, cult_sigil: 1 }, bonus: { str: 7, vit: 7 }, desc: 'Lava runs in its seams.' },
  { id: 'prism_circlet', name: 'Prism Circlet', slot: 'head', lv: 8, need: { prism_ingot: 2, lumen_dust: 3 }, bonus: { int: 8, vit: 2 }, desc: 'Focuses magic like light through glass.' },
  { id: 'prism_robe', name: 'Prismweave Robe', slot: 'body', lv: 9, need: { prism_ingot: 3, crystal_antler: 1, spider_silk: 4 }, bonus: { int: 10, vit: 4 }, desc: 'Shimmers with every colour.' },
  { id: 'jade_charm', name: 'Jade Serpent Charm', slot: 'acc', lv: 8, need: { jade_scale: 2, spirit_bell: 1 }, bonus: { int: 5, vit: 5, agi: 3 }, desc: 'A charm of calm waters.' },
  { id: 'outlaw_duster', name: 'Outlaw\'s Duster', slot: 'body', lv: 4, need: { coyote_pelt: 3, faction_badge: 3 }, bonus: { agi: 5, str: 3 }, desc: 'Long coat with many pockets.' },
  // weapons (your class's weapon type)
  { id: 'mantis_weapon', name: 'Mantis-Edge', slot: 'weapon', lv: 6, need: { mantis_blade: 3, iron_ingot: 2 }, bonus: { agi: 5, str: 3 }, desc: 'Serrated like a mantis foreleg.' },
  { id: 'magma_weapon', name: 'Magmaforged', slot: 'weapon', lv: 9, need: { magma_ingot: 3, lava_scale: 2 }, bonus: { str: 8 }, desc: 'Burns what it touches.' },
  { id: 'prism_weapon', name: 'Prismatic', slot: 'weapon', lv: 9, need: { prism_ingot: 3, crystal_antler: 1 }, bonus: { int: 8, agi: 2 }, desc: 'Splits light into seven blades.' },
  { id: 'ronin_weapon', name: 'Wanderer\'s', slot: 'weapon', lv: 7, need: { spirit_bell: 2, iron_ingot: 4, faction_badge: 4 }, bonus: { str: 5, agi: 5 }, desc: 'Taken from the hand of a masterless warrior.' },
];
