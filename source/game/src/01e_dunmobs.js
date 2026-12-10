// ============================================================================
//  DUNGEON BESTIARY — 54 creatures that live only below ground. Each one is
//  built on an existing body plan (base) with its own colours, size, stats,
//  adornments (bone spikes, crystals, runes, flames…), element and drops.
//  Every dungeon theme has five depth tiers of 20 floors each (1–20 … 81–100).
// ============================================================================
Object.assign(ITEMS, {
  // crypt
  bone_shard: { name: 'Bone Shard', cat: 'material', value: 9, icon: '🦴', desc: 'A splinter of ancient bone, still faintly cold.' },
  grave_dust: { name: 'Grave Dust', cat: 'material', value: 14, icon: '⚱️', desc: 'Fine grey dust scraped from crypt floors. Alchemists prize it.' },
  ectoplasm: { name: 'Ectoplasm', cat: 'material', value: 26, icon: '👻', desc: 'Glowing residue left by a banished spirit.' },
  cursed_cloth: { name: 'Cursed Cloth', cat: 'material', value: 22, icon: '🧣', desc: 'Black burial cloth stitched with runes.' },
  death_sigil: { name: 'Death Sigil', cat: 'material', value: 120, icon: '☠️', desc: 'A knight\'s seal of undeath. Rare and valuable.' },
  // caverns
  bat_wing: { name: 'Bat Wing', cat: 'material', value: 8, icon: '🦇', desc: 'Leathery wing from a cave bat.' },
  magma_core: { name: 'Magma Core', cat: 'material', value: 48, icon: '🌋', desc: 'Still warm. Pulses like a heartbeat.' },
  troll_hide: { name: 'Troll Hide', cat: 'material', value: 40, icon: '🟫', desc: 'Thick, rubbery hide that slowly knits itself back together.' },
  basilisk_eye: { name: 'Basilisk Eye', cat: 'material', value: 95, icon: '👁️', desc: 'Its gaze still feels heavy.' },
  geode: { name: 'Glowing Geode', cat: 'material', value: 36, icon: '💎', desc: 'Crack it open to find living crystal.' },
  // frost
  frost_crystal: { name: 'Frost Crystal', cat: 'material', value: 24, icon: '❄️', desc: 'Never melts, even in a forge.' },
  rime_pelt: { name: 'Rime Pelt', cat: 'material', value: 30, icon: '🐾', desc: 'White fur dusted with permanent frost.' },
  glacial_heart: { name: 'Glacial Heart', cat: 'material', value: 110, icon: '🧊', desc: 'The frozen core of an ice elemental.' },
  revenant_shard: { name: 'Revenant Ice', cat: 'material', value: 44, icon: '🔷', desc: 'Ice that holds a whisper of a soul.' },
  // tomb
  scarab_shell: { name: 'Scarab Shell', cat: 'material', value: 12, icon: '🪲', desc: 'Iridescent beetle shell.' },
  mummy_wrap: { name: 'Mummy Wrappings', cat: 'material', value: 18, icon: '🩹', desc: 'Resin-soaked linen, thousands of years old.' },
  obsidian_shard: { name: 'Obsidian Shard', cat: 'material', value: 42, icon: '🖤', desc: 'Volcanic glass, sharp as a razor.' },
  sun_ruby: { name: 'Sun Ruby', cat: 'material', value: 140, icon: '🔴', desc: 'A gem that glows with captured desert sunlight.' },
  // sunken
  pearl: { name: 'Black Pearl', cat: 'material', value: 55, icon: '⚫', desc: 'Formed in lightless water.' },
  bog_moss: { name: 'Bog Moss', cat: 'material', value: 7, icon: '🌿', desc: 'Damp, spongy and oddly fragrant.' },
  leech_fang: { name: 'Leech Fang', cat: 'material', value: 16, icon: '🩸', desc: 'A ring of tiny hollow teeth.' },
  abyss_eye: { name: 'Abyssal Eye', cat: 'material', value: 130, icon: '🌀', desc: 'It blinks when nobody is looking.' },
  drowned_doubloon: { name: 'Drowned Doubloon', cat: 'material', value: 35, icon: '🪙', desc: 'Old coin from a ship that never came home.' },
  // grove
  living_wood: { name: 'Living Wood', cat: 'material', value: 28, icon: '🪵', desc: 'Bark that still grows when you are not looking.' },
  thornvine: { name: 'Thornvine', cat: 'material', value: 13, icon: '🌵', desc: 'Whip-thin vine covered in hooked thorns.' },
  spore_cap: { name: 'Spore Cap', cat: 'material', value: 15, icon: '🍄', desc: 'A glowing mushroom cap. Do not sniff.' },
  pixie_dust: { name: 'Pixie Dust', cat: 'material', value: 34, icon: '✨', desc: 'Sparkling powder that makes things float a little.' },
  heartwood: { name: 'Heartwood', cat: 'material', value: 115, icon: '🌳', desc: 'The amber core of an ancient tree spirit.' },
  // treasures found in dungeon chests (sell to any merchant)
  ancient_coin: { name: 'Ancient Coin', cat: 'material', value: 60, icon: '🪙', desc: 'Currency of a forgotten kingdom. Collectors pay well.' },
  jeweled_goblet: { name: 'Jeweled Goblet', cat: 'material', value: 260, icon: '🏆', desc: 'Gold inlaid with gems. Worth a small fortune.' },
  golden_idol: { name: 'Golden Idol', cat: 'material', value: 480, icon: '🗿', desc: 'A heavy golden statuette of a nameless god.' },
  lost_crown: { name: 'Lost Crown', cat: 'material', value: 1600, icon: '👑', desc: 'The crown of a king no one remembers.' },
  delver_elixir: { name: 'Delver\'s Elixir', cat: 'material', value: 90, icon: '⚗️', desc: 'A rare tonic. Sells well to alchemists.' },
});

// mob(id, base, name, colour, size, [hp, atk, def, spd] multipliers vs the base, element, drops, extra)
const DUN_MOBS = {};
function dmob(id, base, name, col, size, mul, el, drops, ex = {}) {
  const B = MONSTERS[base], m = Object.assign({}, B, {
    name, col, size, base, dungeon: true, el, passive: false, beastSkills: false, pack: [1, 1],
    hp: Math.round(B.hp * mul[0]), atk: +(B.atk * mul[1] || 6 * mul[1]).toFixed(1), def: +(B.def * mul[2] + 1).toFixed(1), spd: B.spd * (mul[3] || 1),
    xp: Math.round((B.xp || 10) * (mul[0] + mul[1]) * 0.75), range: B.range || 1.8, aggro: Math.max(12, B.aggro || 12), cd: B.cd || 1.3,
    drops: drops.concat([['ancient_coin', 0.04]]),
  }, ex);
  if (B.humanoid) m.noElement = true;
  DUN_MOBS[id] = m; MONSTERS[id] = m;
}
const BONE = 0xe2dccb, ROT = 0x6f7a5a;
// ---------------- CRYPT (dark) ----------------
dmob('grave_rat', 'rabbit', 'Grave Rat', 0x5a5048, 0.75, [2.6, 1, 1.5, 0.9], 'dark', [['bone_shard', 0.5], ['grave_dust', 0.25]], { atk: 5, range: 1.4, cd: 0.9, adorn: ['eyes'], emis: [0.12, 0.02, 0.02] });
dmob('skeleton', 'bandit', 'Skeleton Warrior', 0xd8d2c0, 1, [0.9, 1, 1.2], 'dark', [['bone_shard', 0.8, 1, 2], ['grave_dust', 0.2]], { skin: BONE, hair: 0x2a2620, outfit: 0x3a3430, outfit2: 0x222020, hat: null, bald: true, armorTier: 1 });
dmob('bone_archer', 'bandit_archer', 'Bone Archer', 0xd8d2c0, 1, [0.9, 1.05, 1], 'dark', [['bone_shard', 0.8, 1, 2], ['cursed_cloth', 0.15]], { skin: BONE, hair: 0x2a2620, outfit: 0x2a2a34, outfit2: 0x1a1a22, hat: 'hood' });
dmob('ghoul_hound', 'wolf', 'Ghoul Hound', 0x6a7058, 1.05, [1.3, 1.2, 1.1, 1.05], 'dark', [['grave_dust', 0.5], ['bone_shard', 0.4]], { adorn: ['bones'], emis: [0.06, 0.1, 0.02] });
dmob('wraith', 'wisp', 'Wraith', 0x6a5a8a, 1.05, [1.6, 1.4, 1.2], 'dark', [['ectoplasm', 0.7], ['cursed_cloth', 0.3]], { emis: [0.15, 0.06, 0.25], adorn: ['shroud'] });
dmob('bone_weaver', 'spider', 'Bone Weaver', 0xcfc6b0, 1.2, [1.6, 1.3, 1.4], 'dark', [['bone_shard', 0.7, 1, 3], ['spider_silk', 0.5]], { adorn: ['bones'] });
dmob('bone_golem', 'golem', 'Bone Colossus', 0xd6ceb8, 1.7, [1.5, 1.3, 1.3, 0.95], 'dark', [['bone_shard', 1, 3, 5], ['grave_dust', 0.6], ['death_sigil', 0.05]], { adorn: ['bones', 'runes'], emis: [0.1, 0.02, 0.15] });
dmob('lich_acolyte', 'bandit_archer', 'Lich Acolyte', 0x3a2a5a, 1, [1.4, 1.5, 1.2], 'dark', [['cursed_cloth', 0.6], ['ectoplasm', 0.4], ['grave_dust', 0.4]], { skin: 0xb8b8c8, hair: 0xe8e8f0, outfit: 0x2a1a3a, outfit2: 0x5a3a7a, hat: 'hood', weapon: 'staff', cls: 'mage', arrow: false, cape: 0x1a0a2a });
dmob('death_knight', 'bandit_chief', 'Death Knight', 0x2a2a34, 1.15, [2.0, 1.6, 1.8], 'dark', [['death_sigil', 0.3], ['steel_ingot', 0.5], ['bone_shard', 1, 2, 4]], { skin: 0x9a9aa8, hair: 0x1a1a1a, outfit: 0x1e1e26, outfit2: 0x40404c, cape: 0x3a0a1a, armorTier: 5, hat: null });
// ---------------- CAVERNS (earth / fire) ----------------
dmob('cave_bat', 'hawk', 'Cave Bat', 0x3a3038, 0.75, [0.9, 0.9, 0.8, 1.05], 'dark', [['bat_wing', 0.7, 1, 2]], { flyH: 1.8, emis: [0.1, 0, 0] });
dmob('rock_crawler', 'spider', 'Rock Crawler', 0x6a5a48, 1.1, [1.3, 1, 1.8, 0.9], 'earth', [['iron_ore', 0.5, 1, 2], ['geode', 0.12], ['chitin', 0.4]], { adorn: ['rocks'] });
dmob('kobold_miner', 'bandit', 'Kobold Miner', 0x8a6a3a, 0.8, [0.8, 0.9, 1, 1.1], 'earth', [['coal', 0.7, 1, 3], ['iron_ore', 0.5, 1, 2], ['silver_ore', 0.15]], { skin: 0xa07a48, hair: 0x4a3a2a, outfit: 0x5a4a30, outfit2: 0x3a2a1a, hat: 'bandana', bald: false });
dmob('tunnel_worm', 'serpent', 'Tunnel Worm', 0xb08a6a, 1.4, [1.5, 1.2, 1.2, 0.85], 'earth', [['geode', 0.25], ['raw_meat', 0.6]], { adorn: ['spikes'] });
dmob('magma_slime', 'slime', 'Magma Slime', 0xff6a20, 1.0, [2.0, 1.6, 1.5], 'fire', [['magma_core', 0.25], ['slime_gel', 0.6, 1, 2], ['coal', 0.5]], { emis: [0.5, 0.15, 0.02] });
dmob('cave_troll', 'yeti', 'Cave Troll', 0x6a7a5a, 1.75, [1.4, 1.3, 1.2, 0.9], 'earth', [['troll_hide', 0.6], ['raw_meat', 1, 1, 3]], { adorn: ['horns'] });
dmob('crystal_golem', 'golem', 'Crystal Golem', 0x7a8aa8, 1.7, [1.5, 1.3, 1.8], 'light', [['geode', 0.6, 1, 2], ['crystal', 1, 2, 4], ['silver_ore', 0.4]], { adorn: ['crystals'], emis: [0.08, 0.12, 0.2] });
dmob('salamander', 'drake', 'Deep Salamander', 0xd84a1a, 1.25, [1.4, 1.5, 1.2, 1.1], 'fire', [['magma_core', 0.35], ['drake_scale', 0.4]], { adorn: ['flame'], emis: [0.3, 0.08, 0] });
dmob('basilisk', 'serpent', 'Stone Basilisk', 0x6a7068, 1.9, [2.4, 1.8, 2.2, 0.85], 'earth', [['basilisk_eye', 0.3], ['serpent_scale', 1, 1, 3]], { adorn: ['spikes', 'crystals'] });
// ---------------- FROST HALLS (water / wind) ----------------
dmob('frost_sprite', 'wisp', 'Frost Sprite', 0xbfe8ff, 0.8, [1, 1.1, 1], 'water', [['frost_crystal', 0.6], ['wisp_essence', 0.3]], { emis: [0.2, 0.35, 0.5] });
dmob('rime_hound', 'wolf', 'Rime Hound', 0xe4eef4, 1.1, [1.3, 1.2, 1.2, 1.05], 'water', [['rime_pelt', 0.6], ['wolf_fang', 0.5]], { adorn: ['crystals'] });
dmob('ice_spider', 'spider', 'Ice Weaver', 0xa8d0e8, 1.15, [1.4, 1.2, 1.4], 'water', [['frost_crystal', 0.5], ['spider_silk', 0.6]], { adorn: ['crystals'], emis: [0.05, 0.12, 0.2] });
dmob('frozen_revenant', 'bandit', 'Frozen Revenant', 0x7aa0c8, 1.05, [1.4, 1.3, 1.4], 'water', [['revenant_shard', 0.5], ['frost_crystal', 0.4]], { skin: 0x9ac8e8, hair: 0xe0f4ff, outfit: 0x3a5a7a, outfit2: 0x1a2a3a, hat: null, armorTier: 3 });
dmob('frost_wyrmling', 'drake', 'Frost Wyrmling', 0x8ac0e0, 1.25, [1.4, 1.4, 1.3], 'water', [['drake_scale', 0.5], ['frost_crystal', 0.5]], { adorn: ['crystals'] });
dmob('glacial_brute', 'yeti', 'Glacial Brute', 0xd8f0ff, 1.9, [1.6, 1.5, 1.5, 0.9], 'water', [['rime_pelt', 0.8, 1, 2], ['glacial_heart', 0.08]], { adorn: ['crystals', 'horns'] });
dmob('ice_golem', 'golem', 'Ice Golem', 0xa0d8f8, 1.8, [1.7, 1.4, 1.9], 'water', [['glacial_heart', 0.25], ['frost_crystal', 1, 2, 3]], { adorn: ['crystals'], emis: [0.06, 0.15, 0.25] });
dmob('snow_wraith', 'wisp', 'Blizzard Wraith', 0xe8f4ff, 1.2, [2.2, 1.8, 1.4], 'wind', [['ectoplasm', 0.5], ['revenant_shard', 0.4]], { adorn: ['shroud'], emis: [0.2, 0.3, 0.4] });
dmob('icefang_serpent', 'serpent', 'Icefang Leviathan', 0x6a9ac8, 2.0, [2.6, 1.9, 2.0, 0.9], 'water', [['glacial_heart', 0.3], ['serpent_scale', 1, 2, 3]], { adorn: ['crystals', 'spikes'] });
// ---------------- SAND TOMB (earth / fire / light) ----------------
dmob('scarab', 'scorpion', 'Tomb Scarab', 0x2a6a5a, 0.75, [0.7, 0.9, 1.2, 1.1], 'earth', [['scarab_shell', 0.7, 1, 2]], { emis: [0.02, 0.1, 0.08] });
dmob('mummy', 'bandit', 'Mummy', 0xcab88a, 1.05, [1.4, 1.1, 1.2, 0.8], 'dark', [['mummy_wrap', 0.8, 1, 2], ['ancient_coin', 0.15]], { skin: 0xcab88a, hair: 0xcab88a, outfit: 0xbaa878, outfit2: 0x9a8858, hat: 'hood', bald: true });
dmob('royal_cobra', 'serpent', 'Royal Cobra', 0xc8a040, 1.25, [1.2, 1.4, 1.1, 1.1], 'fire', [['venom_sac', 0.6], ['serpent_scale', 0.5]], { emis: [0.1, 0.07, 0] });
dmob('jackal_sentinel', 'wolf', 'Jackal Sentinel', 0x2a2420, 1.2, [1.5, 1.4, 1.5], 'dark', [['obsidian_shard', 0.3], ['ancient_coin', 0.15]], { adorn: ['gold', 'horns'] });
dmob('dust_wraith', 'wisp', 'Dust Wraith', 0xd8b878, 1.1, [1.8, 1.5, 1.2], 'earth', [['ectoplasm', 0.4], ['mummy_wrap', 0.3]], { adorn: ['shroud'], emis: [0.2, 0.15, 0.05] });
dmob('cursed_priest', 'bandit_archer', 'Cursed High Priest', 0xd8c070, 1, [1.6, 1.6, 1.3], 'light', [['sun_ruby', 0.06], ['mummy_wrap', 0.6], ['ancient_coin', 0.3]], { skin: 0x8a6a48, hair: 0x1a1a1a, outfit: 0xe8d8a8, outfit2: 0xc8a030, hat: 'hood', weapon: 'staff', cls: 'mage', arrow: false, cape: 0x2a3a8a });
dmob('obsidian_guardian', 'golem', 'Obsidian Guardian', 0x1e1a24, 1.8, [1.8, 1.5, 2.2], 'fire', [['obsidian_shard', 1, 1, 3], ['gold_ingot', 0.3]], { adorn: ['gold', 'runes'], emis: [0.15, 0.06, 0] });
dmob('sand_wyrm', 'drake', 'Sand Wyrm', 0xc8a068, 1.5, [1.8, 1.6, 1.5], 'earth', [['drake_scale', 0.7, 1, 2], ['sun_ruby', 0.08]], { adorn: ['spikes'] });
dmob('gilded_lion', 'bear', 'Gilded Sphinx-Lion', 0xd8b048, 1.7, [2.2, 1.8, 2.0, 1.1], 'light', [['sun_ruby', 0.25], ['gold_ingot', 0.6, 1, 2]], { adorn: ['gold', 'crystals'], emis: [0.15, 0.12, 0.02] });
// ---------------- SUNKEN RUINS (water / dark) ----------------
dmob('bog_slime', 'slime', 'Bog Slime', 0x4a6a3a, 1.0, [1.6, 1.1, 1.2], 'water', [['bog_moss', 0.7, 1, 2], ['slime_gel', 0.6]], {});
dmob('giant_leech', 'serpent', 'Giant Leech', 0x3a2a30, 0.9, [1, 1.1, 0.9, 0.9], 'dark', [['leech_fang', 0.6], ['raw_meat', 0.3]], { emis: [0.08, 0, 0.02] });
dmob('drowned_sailor', 'bandit', 'Drowned Sailor', 0x4a6a6a, 1, [1.2, 1.1, 1.1, 0.9], 'water', [['drowned_doubloon', 0.5], ['bog_moss', 0.4]], { skin: 0x8aa89a, hair: 0x2a3a2a, outfit: 0x3a4a5a, outfit2: 0x2a2a2a, hat: 'bandana' });
dmob('bog_crab', 'scorpion', 'Bog Crab', 0x6a7a3a, 1.2, [1.4, 1.2, 2.0, 0.9], 'water', [['chitin', 0.7], ['pearl', 0.08]], { adorn: ['rocks'] });
dmob('marsh_lurker', 'boar', 'Marsh Lurker', 0x3a4a3a, 1.25, [1.5, 1.3, 1.3], 'water', [['bog_moss', 0.5], ['leech_fang', 0.3], ['raw_meat', 0.6]], { adorn: ['spikes'] });
dmob('will_o_wisp', 'wisp', 'Will-o\'-the-Wisp', 0x9affc8, 0.85, [1.3, 1.5, 1.2], 'light', [['wisp_essence', 0.6], ['ectoplasm', 0.3]], { emis: [0.3, 0.6, 0.4] });
dmob('naga_warrior', 'bandit_chief', 'Naga Warrior', 0x3a7a6a, 1.1, [1.5, 1.4, 1.5], 'water', [['serpent_scale', 0.7, 1, 2], ['pearl', 0.15]], { skin: 0x5a9a7a, hair: 0x1a3a3a, outfit: 0x1a4a4a, outfit2: 0xa08a3a, cape: 0x1a3a4a, hat: null, armorTier: 3 });
dmob('tide_drake', 'drake', 'Tide Drake', 0x2a6a8a, 1.5, [1.7, 1.6, 1.5], 'water', [['drake_scale', 0.7, 1, 2], ['pearl', 0.25]], { adorn: ['spikes'] });
dmob('abyssal_horror', 'bear', 'Abyssal Horror', 0x1a2a2a, 2.0, [2.4, 1.9, 1.8, 0.9], 'dark', [['abyss_eye', 0.3], ['pearl', 0.4]], { adorn: ['eyes', 'spikes'], emis: [0.02, 0.15, 0.12] });
// ---------------- OVERGROWN DEPTHS (earth / wind / light) ----------------
dmob('sporeling', 'slime', 'Sporeling', 0xc86a8a, 0.9, [1.2, 1, 1], 'earth', [['spore_cap', 0.7, 1, 2]], { adorn: ['shrooms'], emis: [0.1, 0.03, 0.06] });
dmob('thorn_wolf', 'wolf', 'Thornback Wolf', 0x4a5a2a, 1.05, [1.3, 1.2, 1.2], 'earth', [['thornvine', 0.6], ['wolf_pelt', 0.5]], { adorn: ['spikes'] });
dmob('pixie_light', 'wisp', 'Pixie Swarm', 0xffc8f0, 0.7, [0.9, 1.1, 0.8, 1.2], 'wind', [['pixie_dust', 0.6]], { emis: [0.4, 0.25, 0.4] });
dmob('mossback_boar', 'boar', 'Mossback Boar', 0x4a5a30, 1.3, [1.4, 1.2, 1.5], 'earth', [['bog_moss', 0.5], ['boar_tusk', 0.6], ['raw_meat', 0.8]], { adorn: ['shrooms'] });
dmob('thorn_mantis', 'spider', 'Thorn Mantis', 0x6a9a3a, 1.2, [1.4, 1.5, 1.2, 1.1], 'wind', [['thornvine', 0.6, 1, 2], ['chitin', 0.4]], { adorn: ['spikes'] });
dmob('vine_serpent', 'serpent', 'Vinewhip Serpent', 0x3a6a2a, 1.4, [1.5, 1.4, 1.3], 'earth', [['thornvine', 0.6], ['living_wood', 0.3]], { adorn: ['shrooms'] });
dmob('feral_druid', 'bandit_archer', 'Feral Druid', 0x4a6a2a, 1, [1.5, 1.6, 1.3], 'earth', [['living_wood', 0.5], ['pixie_dust', 0.3], ['heartwood', 0.04]], { skin: 0xb08a5a, hair: 0x3a5a1a, outfit: 0x3a5a2a, outfit2: 0x6a4a2a, hat: 'hood', weapon: 'staff', cls: 'mage', arrow: false, cape: 0x2a4a1a });
dmob('bark_golem', 'golem', 'Bark Golem', 0x5a4028, 1.8, [1.7, 1.4, 1.8], 'earth', [['living_wood', 1, 1, 3], ['heartwood', 0.15]], { adorn: ['shrooms', 'runes'], emis: [0.04, 0.1, 0.02] });
dmob('ancient_ursine', 'bear', 'Ancient Ursine', 0x3a3020, 2.0, [2.4, 1.9, 1.9, 0.95], 'earth', [['heartwood', 0.3], ['bear_hide', 1, 1, 2]], { adorn: ['horns', 'shrooms'] });

// depth tiers per theme (floors 1–20, 21–40, 41–60, 61–80, 81–100)
const DUN_TIERS = {
  crypt: [['grave_rat', 'skeleton'], ['bone_archer', 'ghoul_hound'], ['wraith', 'bone_weaver'], ['lich_acolyte', 'bone_golem'], ['death_knight']],
  cavern: [['cave_bat', 'rock_crawler'], ['kobold_miner', 'tunnel_worm'], ['magma_slime', 'cave_troll'], ['crystal_golem', 'salamander'], ['basilisk']],
  frost: [['frost_sprite', 'rime_hound'], ['ice_spider', 'frozen_revenant'], ['frost_wyrmling', 'glacial_brute'], ['ice_golem', 'snow_wraith'], ['icefang_serpent']],
  tomb: [['scarab', 'mummy'], ['royal_cobra', 'jackal_sentinel'], ['dust_wraith', 'cursed_priest'], ['obsidian_guardian', 'sand_wyrm'], ['gilded_lion']],
  sunken: [['bog_slime', 'giant_leech'], ['drowned_sailor', 'bog_crab'], ['marsh_lurker', 'will_o_wisp'], ['naga_warrior', 'tide_drake'], ['abyssal_horror']],
  grove: [['sporeling', 'thorn_wolf'], ['pixie_light', 'mossback_boar'], ['thorn_mantis', 'vine_serpent'], ['feral_druid', 'bark_golem'], ['ancient_ursine']],
};
// treasures each theme's chests can hold
const DUN_LOOT = {
  crypt: ['bone_shard', 'grave_dust', 'cursed_cloth', 'ectoplasm'], cavern: ['geode', 'iron_ore', 'silver_ore', 'magma_core', 'coal'],
  frost: ['frost_crystal', 'rime_pelt', 'revenant_shard'], tomb: ['scarab_shell', 'mummy_wrap', 'obsidian_shard', 'gold_ingot'],
  sunken: ['pearl', 'drowned_doubloon', 'bog_moss'], grove: ['living_wood', 'spore_cap', 'pixie_dust', 'thornvine'],
};
