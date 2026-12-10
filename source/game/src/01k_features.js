// ============================================================================
//  FEATURE DATA — cooking quality, mounts, fishing, gems, enchanting, talents,
//  prestige classes, weather, weekly events, story & quest chains, NPC
//  friendship, arena, stalls, treasure maps, waystones.
// ============================================================================
// ---------------- cooking quality ----------------
CRAFT_SKILLS.cook = { name: 'Cooking', icon: '🍳' };
CRAFT_SKILLS.fish = { name: 'Fishing', icon: '🎣' };
const FOOD_QUALITY = [
  null,
  { tag: '', name: 'Plain', col: '#cfcfcf', heal: 1, buff: { str: 0.04 }, t: 180 },
  { tag: 'Tasty ', name: 'Tasty', col: '#8fe38f', heal: 1.25, buff: { str: 0.08, def: 0.05 }, t: 300 },
  { tag: 'Gourmet ', name: 'Gourmet', col: '#7fd4ff', heal: 1.5, buff: { str: 0.12, def: 0.1, spd: 0.05 }, t: 480 },
  { tag: 'Masterwork ', name: 'Masterwork', col: '#ffb347', heal: 2, buff: { str: 0.18, def: 0.15, spd: 0.1, crit: 0.05 }, t: 600 },
];
// ---------------- fishing ----------------
Object.assign(ITEMS, {
  fishing_rod: { name: 'Fishing Rod', cat: 'material', value: 60, buy: 250, icon: '🎣', desc: 'Stand by water and press Interact to fish. Keep it in your bag.' },
  master_rod: { name: 'Master Angler\'s Rod', cat: 'material', value: 900, buy: 4000, icon: '🎣', desc: 'A finely balanced rod: fish bite faster and rare catches are twice as likely.' },
  bait: { name: 'Glow Bait', cat: 'material', value: 3, buy: 10, icon: '🪱', desc: 'Used up while fishing: a longer time to react and better catches.' },
  carp: { name: 'Carp', cat: 'material', value: 8, icon: '🐟', desc: 'A common freshwater fish.' },
  trout: { name: 'Rainbow Trout', cat: 'material', value: 14, icon: '🐟', desc: 'Shimmering river fish.' },
  salmon: { name: 'Salmon', cat: 'material', value: 22, icon: '🍣', desc: 'Rich and pink.' },
  catfish: { name: 'Swamp Catfish', cat: 'material', value: 18, icon: '🐟', desc: 'Whiskered bottom-feeder from murky water.' },
  ice_fish: { name: 'Icefin', cat: 'material', value: 30, icon: '🧊', desc: 'Nearly transparent fish from frozen waters.' },
  sand_eel: { name: 'Oasis Eel', cat: 'material', value: 26, icon: '🐍', desc: 'Slippery eel from desert pools.' },
  tuna: { name: 'Bluefin Tuna', cat: 'material', value: 40, icon: '🐟', desc: 'A big ocean fish.' },
  swordfish: { name: 'Swordfish', cat: 'material', value: 70, icon: '🗡️', desc: 'A proud ocean hunter.' },
  moonfish: { name: 'Moonfish', cat: 'material', value: 90, icon: '🌙', desc: 'Only bites at night. Glows faintly.' },
  golden_koi: { name: 'Golden Koi', cat: 'material', value: 300, icon: '✨', desc: 'Legendary luck. Collectors and chefs adore it.' },
  seaweed: { name: 'Seaweed', cat: 'material', value: 2, icon: '🌿', desc: 'Not a fish, but good in soups.' },
  old_boot: { name: 'Old Boot', cat: 'material', value: 1, icon: '🥾', desc: 'Better luck next time.' },
  grilled_fish: { name: 'Grilled Fish', cat: 'consumable', value: 16, icon: '🐟', heal: 80, desc: 'Restores 80 HP.' },
  fish_stew: { name: 'Fisherman\'s Stew', cat: 'consumable', value: 40, icon: '🍲', heal: 160, mana: 60, desc: 'Restores 160 HP and 60 MP.' },
  sushi: { name: 'Sushi Platter', cat: 'consumable', value: 70, icon: '🍱', heal: 220, mana: 120, desc: 'Restores 220 HP and 120 MP.' },
  moon_soup: { name: 'Moonlight Soup', cat: 'consumable', value: 120, icon: '🌙', heal: 300, mana: 250, desc: 'Restores 300 HP and 250 MP.' },
  koi_feast: { name: 'Golden Koi Feast', cat: 'consumable', value: 500, icon: '🏆', heal: 600, mana: 400, desc: 'A legendary dish. Restores 600 HP and 400 MP.' },
});
RECIPES.push(
  { out: 'grilled_fish', n: 1, need: { carp: 1 } }, { out: 'grilled_fish', n: 1, need: { trout: 1 } }, { out: 'grilled_fish', n: 2, need: { catfish: 1 } },
  { out: 'fish_stew', n: 1, need: { salmon: 1, healing_herb: 1, mushroom: 1 } }, { out: 'fish_stew', n: 1, need: { sand_eel: 1, seaweed: 2 } },
  { out: 'sushi', n: 1, need: { tuna: 1, seaweed: 2 } }, { out: 'sushi', n: 2, need: { swordfish: 1, seaweed: 1, ice_fish: 1 } },
  { out: 'moon_soup', n: 1, need: { moonfish: 1, mana_flower: 2 } }, { out: 'koi_feast', n: 1, need: { golden_koi: 1, salmon: 1, berries: 3 } },
);
Object.assign(PET_FOODS, { carp: [0, 3], trout: [0, 3], salmon: [0, 4], grilled_fish: [0, 4], tuna: [0, 5] });
// what bites where: [id, weight, minFishingLv]
const FISH_TABLE = {
  fresh: [['carp', 40, 1], ['trout', 26, 1], ['salmon', 14, 4], ['seaweed', 10, 1], ['old_boot', 8, 1], ['golden_koi', 0.7, 12]],
  swamp: [['catfish', 40, 1], ['carp', 20, 1], ['seaweed', 18, 1], ['old_boot', 12, 1], ['golden_koi', 0.7, 12]],
  snow: [['ice_fish', 45, 1], ['salmon', 25, 3], ['old_boot', 10, 1], ['golden_koi', 0.7, 12]],
  desert: [['sand_eel', 45, 1], ['carp', 20, 1], ['seaweed', 12, 1], ['old_boot', 8, 1], ['golden_koi', 0.9, 10]],
  ocean: [['tuna', 36, 2], ['swordfish', 12, 8], ['seaweed', 26, 1], ['old_boot', 10, 1], ['golden_koi', 0.5, 15]],
};
// ---------------- gems & enchanting ----------------
const GEM_KINDS = { ruby: ['Ruby', '🔴', 'str'], sapphire: ['Sapphire', '🔵', 'int'], emerald: ['Emerald', '🟢', 'agi'], topaz: ['Topaz', '🟡', 'vit'], amethyst: ['Amethyst', '🟣', 'crit'], diamond: ['Diamond', '💎', 'all'] };
const GEM_GRADES = [null, ['Chipped', 3, 0.01, 2, 60], ['Flawless', 7, 0.02, 4, 220], ['Radiant', 14, 0.04, 8, 800]]; // name, stat, crit, all-stat, value
for (const k in GEM_KINDS) for (let g = 1; g <= 3; g++) {
  const [nm, ic, st] = GEM_KINDS[k], G0 = GEM_GRADES[g];
  ITEMS[`gem_${k}_${g}`] = { name: `${G0[0]} ${nm}`, cat: 'material', value: G0[4] * (k === 'diamond' ? 2 : 1), icon: ic, gem: k, grade: g,
    desc: `Socket into gear for ${st === 'crit' ? `+${Math.round(G0[2] * 100)}% crit` : st === 'all' ? `+${G0[3]} to every stat` : `+${G0[1]} ${st.toUpperCase()}`}. Three of a kind combine into a better grade at an anvil.` };
}
ITEMS.arcane_dust = { name: 'Arcane Dust', cat: 'material', value: 15, icon: '✨', desc: 'Salvaged from gear. Used to enchant equipment.' };
ITEMS.star_metal = { name: 'Star Metal', cat: 'material', value: 180, icon: '☄️', desc: 'Fell from the sky during a meteor shower. Refines into Celestial Shards.' };
SMELT.push({ out: 'celestial_shard', n: 2, need: { star_metal: 2 }, lv: 15, xp: 30 });
// ---------------- mounts ----------------
const MOUNTS = {
  brown_horse: { name: 'Brown Horse', base: 'deer', col: 0x7a4a2a, size: 1.5, speed: 1.6, price: 2500, city: 'elderwood', icon: '🐴', desc: 'A dependable riding horse.' },
  white_stallion: { name: 'White Stallion', base: 'deer', col: 0xf0ece4, size: 1.6, speed: 1.75, price: 6000, city: 'elderwood', icon: '🦄', desc: 'Fast, proud and beautiful.' },
  war_boar: { name: 'War Boar', base: 'boar', col: 0x4a3a2a, size: 1.9, speed: 1.55, price: 4000, city: 'elderwood', icon: '🐗', desc: 'Sturdy and fearless.' },
  sand_strider: { name: 'Sand Strider', base: 'drake', col: 0xc8a060, size: 1.4, speed: 1.75, price: 5500, city: 'sunreach', icon: '🦎', desc: 'A desert lizard that never tires in the heat.' },
  camel: { name: 'Caravan Camel', base: 'deer', col: 0xc89a5a, size: 1.7, speed: 1.55, price: 3000, city: 'sunreach', icon: '🐪', desc: 'Slow and steady — a trader\'s friend.' },
  frost_wolf: { name: 'Frost Wolf', base: 'wolf', col: 0xe8f0f8, size: 2.0, speed: 1.85, price: 7000, city: 'frosthollow', icon: '🐺', desc: 'A great white wolf that runs like the wind.' },
  great_bear: { name: 'Great Bear', base: 'bear', col: 0x5a3a24, size: 1.5, speed: 1.6, price: 6500, city: 'frosthollow', icon: '🐻', desc: 'A gentle giant.' },
  war_horse: { name: 'Black Warhorse', base: 'deer', col: 0x1e1a1e, size: 1.65, speed: 1.8, price: 9000, city: 'stonepeak', icon: '🐎', desc: 'Armoured and battle-trained.' },
  griffon: { name: 'Griffon', base: 'hawk', col: 0xd8b070, size: 2.6, speed: 2.1, price: 25000, city: 'stonepeak', icon: '🦅', desc: 'Glides above the ground at tremendous speed.', fly: true },
  spectral_steed: { name: 'Spectral Steed', base: 'deer', col: 0x9ad0ff, size: 1.7, speed: 2.0, tokens: 250, icon: '👻', desc: 'Arena reward. A ghostly horse that never tires.', emis: [0.2, 0.35, 0.5] },
  arena_drake: { name: 'Champion\'s Drake', base: 'drake', col: 0xd04030, size: 2.0, speed: 2.25, tokens: 600, icon: '🐉', desc: 'Arena reward. Only true champions ride a drake.', fly: true },
};
for (const k in MOUNTS) { const Mt = MOUNTS[k], B = MONSTERS[Mt.base]; MONSTERS['mount_' + k] = Object.assign({}, B, { name: Mt.name, base: Mt.base, col: Mt.col, size: Mt.size, passive: true, companion: true, drops: [], emis: Mt.emis, fly: Mt.fly || false, flyH: Mt.fly ? 1.2 : 0 }); }
// ---------------- shops ----------------
SHOP_TYPES.stable = { name: 'Stable', col: 0x8a6a3a, sign: '🐴' };
SHOP_TYPES.arena = { name: 'Coliseum', col: 0xa03a2a, sign: '🏟️' };
SHOP_TYPES.merchant = { name: 'Travelling Merchant', col: 0x6a3aa0, sign: '🐪' };
Object.assign(FURNITURE, {
  enchant_table: { name: 'Enchanting Table', price: 2500, icon: '🔮', w: 2, d: 1, light: true, desc: 'Socket gems, salvage gear and enchant equipment at home.' },
  fish_trophy: { name: 'Golden Koi Trophy', price: 400, icon: '🐟', w: 2, d: 1, wall: true, mats: { golden_koi: 1 } },
  arena_trophy: { name: 'Arena Champion Trophy', price: 1000, icon: '🏆', w: 1, d: 1, desc: 'Earned in the Coliseum.' },
});
// ---------------- talents (3 branches × 5 talents × 3 ranks per class) ----------------
// effect keys: atk def hp mp crit aspd spd cdr mpcost petAtk petHp sumDur drain gold xp block
const TAL = (id, name, icon, eff, max = 3) => ({ id, name, icon, eff, max });
const TALENTS = {
  fighter: [
    ['⚔️ Arms', [TAL('f_edge', 'Keen Edge', '🗡️', { atk: 0.04 }), TAL('f_crit', 'Precision', '🎯', { crit: 0.02 }), TAL('f_fury', 'Fury', '🔥', { aspd: 0.03 }), TAL('f_exec', 'Executioner', '💀', { atk: 0.05 }), TAL('f_master', 'Weapon Master', '👑', { atk: 0.06, crit: 0.02 })]],
    ['🛡️ Defence', [TAL('f_tough', 'Toughness', '❤️', { hp: 0.05 }), TAL('f_armor', 'Plate Training', '🛡️', { def: 0.05 }), TAL('f_block', 'Shield Wall', '🧱', { def: 0.04 }), TAL('f_last', 'Last Stand', '🩸', { hp: 0.06 }), TAL('f_fort', 'Fortress', '🏰', { def: 0.08, hp: 0.04 })]],
    ['🌪️ Battle', [TAL('f_swift', 'Battle Pace', '💨', { spd: 0.03 }), TAL('f_leech', 'Bloodthirst', '🧛', { drain: 0.015 }), TAL('f_focus', 'Focus', '⏱️', { cdr: 0.04 }), TAL('f_will', 'Iron Will', '💪', { mp: 0.08 }), TAL('f_war', 'Warlord', '⚜️', { cdr: 0.05, atk: 0.03 })]],
  ],
  archer: [
    ['🎯 Marksman', [TAL('a_aim', 'Steady Aim', '🎯', { atk: 0.04 }), TAL('a_crit', 'Deadeye', '👁️', { crit: 0.025 }), TAL('a_power', 'Power Draw', '🏹', { atk: 0.05 }), TAL('a_vital', 'Vital Shots', '💘', { crit: 0.03 }), TAL('a_sniper', 'Sniper', '🔭', { atk: 0.07, crit: 0.02 })]],
    ['🍃 Survival', [TAL('a_feet', 'Light Feet', '👣', { spd: 0.04 }), TAL('a_hide', 'Thick Hide', '🦌', { hp: 0.05 }), TAL('a_dodge', 'Evasion', '🌀', { def: 0.05 }), TAL('a_camp', 'Woodcraft', '🏕️', { hp: 0.05, mp: 0.05 }), TAL('a_ghost', 'Ghost Walk', '👻', { spd: 0.05, def: 0.05 })]],
    ['🐾 Hunter', [TAL('a_quick', 'Quick Nock', '⚡', { aspd: 0.04 }), TAL('a_loot', 'Scavenger', '💰', { gold: 0.05 }), TAL('a_trap', 'Trapper', '🪤', { cdr: 0.04 }), TAL('a_track', 'Tracker', '🧭', { xp: 0.03 }), TAL('a_alpha', 'Apex Hunter', '🦁', { aspd: 0.05, atk: 0.03 })]],
  ],
  mage: [
    ['🔥 Destruction', [TAL('m_power', 'Spell Power', '✨', { atk: 0.05 }), TAL('m_crit', 'Arcane Crit', '💥', { crit: 0.025 }), TAL('m_burn', 'Searing Magic', '🔥', { atk: 0.05 }), TAL('m_storm', 'Stormcaller', '⚡', { crit: 0.03 }), TAL('m_arch', 'Cataclysm', '☄️', { atk: 0.08 })]],
    ['🔮 Arcane', [TAL('m_mana', 'Deep Mana', '💧', { mp: 0.08 }), TAL('m_eff', 'Efficiency', '♻️', { mpcost: 0.05 }), TAL('m_haste', 'Haste', '⏱️', { cdr: 0.04 }), TAL('m_flow', 'Mana Flow', '🌊', { mp: 0.08 }), TAL('m_time', 'Time Warp', '⌛', { cdr: 0.06 })]],
    ['🛡️ Ward', [TAL('m_skin', 'Stoneskin', '🪨', { def: 0.06 }), TAL('m_vital', 'Vitality', '❤️', { hp: 0.06 }), TAL('m_siphon', 'Siphon', '🧛', { drain: 0.015 }), TAL('m_barrier', 'Barrier', '🔰', { def: 0.06 }), TAL('m_immortal', 'Undying', '♾️', { hp: 0.08, def: 0.04 })]],
  ],
  beastmaster: [
    ['🐺 Pack', [TAL('b_fang', 'Sharp Fangs', '🦷', { petAtk: 0.06 }), TAL('b_hide', 'Thick Pelts', '🛡️', { petHp: 0.08 }), TAL('b_alpha', 'Alpha Call', '📣', { petAtk: 0.06 }), TAL('b_bond', 'Unbreakable Bond', '💞', { petHp: 0.08 }), TAL('b_lord', 'Lord of Beasts', '👑', { petAtk: 0.1, petHp: 0.06 })]],
    ['🌿 Wild', [TAL('b_claw', 'Savage', '🐾', { atk: 0.05 }), TAL('b_run', 'Run Wild', '💨', { spd: 0.04 }), TAL('b_frenzy', 'Frenzy', '🔥', { aspd: 0.04 }), TAL('b_blood', 'Blood Hunt', '🩸', { drain: 0.015 }), TAL('b_primal', 'Primal', '🦍', { atk: 0.06, aspd: 0.03 })]],
    ['🏕️ Bond', [TAL('b_tough', 'Rugged', '❤️', { hp: 0.05 }), TAL('b_learn', 'Beast Lore', '📖', { xp: 0.03 }), TAL('b_calm', 'Calm Mind', '🧘', { cdr: 0.04 }), TAL('b_wise', 'Druidic', '🍃', { mp: 0.08 }), TAL('b_herd', 'Herdmaster', '🐄', { hp: 0.06, def: 0.06 })]],
  ],
  summoner: [
    ['🌀 Conjuration', [TAL('s_bind', 'Strong Binding', '⛓️', { petAtk: 0.06 }), TAL('s_long', 'Lasting Pact', '⏳', { sumDur: 0.08 }), TAL('s_vigor', 'Spirit Vigor', '💜', { petHp: 0.08 }), TAL('s_horde', 'Horde', '👥', { petAtk: 0.06 }), TAL('s_sov', 'Sovereign', '👑', { petAtk: 0.1, sumDur: 0.08 })]],
    ['👻 Spirit', [TAL('s_mana', 'Spirit Well', '💧', { mp: 0.08 }), TAL('s_eff', 'Thrift', '♻️', { mpcost: 0.05 }), TAL('s_quick', 'Quick Call', '⏱️', { cdr: 0.04 }), TAL('s_ward', 'Ward', '🛡️', { def: 0.06 }), TAL('s_veil', 'Beyond the Veil', '🌌', { cdr: 0.06, mp: 0.05 })]],
    ['🩸 Blood', [TAL('s_life', 'Life Pact', '❤️', { hp: 0.06 }), TAL('s_drain', 'Soul Drain', '🧛', { drain: 0.015 }), TAL('s_bolt', 'Dark Arts', '🌑', { atk: 0.05 }), TAL('s_crit', 'Hex', '💀', { crit: 0.025 }), TAL('s_lich', 'Lichdom', '☠️', { atk: 0.06, drain: 0.02 })]],
  ],
};
const PRESTIGE = {
  fighter: [['Paladin', '🛡️', 'Holy guardian: +20% defence, +15% max HP, heal 2% of damage dealt.', { def: 0.2, hp: 0.15, drain: 0.02 }], ['Berserker', '🪓', 'Unstoppable fury: +25% attack, +10% attack speed, 4% lifesteal, −10% defence.', { atk: 0.25, aspd: 0.1, drain: 0.04, def: -0.1 }]],
  archer: [['Sharpshooter', '🎯', 'Deadly precision: +15% attack, +12% crit.', { atk: 0.15, crit: 0.12 }], ['Ranger', '🌲', 'Master of the wilds: +20% speed, +15% attack speed, +10% gold.', { spd: 0.2, aspd: 0.15, gold: 0.1 }]],
  mage: [['Archmage', '🌟', 'Pure power: +25% attack, +30% MP, −10% cooldowns.', { atk: 0.25, mp: 0.3, cdr: 0.1 }], ['Battlemage', '⚔️', 'Spell and steel: +20% HP, +20% defence, +10% attack.', { hp: 0.2, def: 0.2, atk: 0.1 }]],
  beastmaster: [['Beastlord', '🦁', 'King of beasts: your beasts deal +40% damage and have +30% HP.', { petAtk: 0.4, petHp: 0.3 }], ['Warden', '🌳', 'Guardian of the wild: +15% attack, +15% defence, beasts +15% damage.', { atk: 0.15, def: 0.15, petAtk: 0.15 }]],
  summoner: [['Necromancer', '☠️', 'Lord of the dead: summons +30% damage and last 30% longer, 5% lifesteal.', { petAtk: 0.3, sumDur: 0.3, drain: 0.05 }], ['Spiritcaller', '🌌', 'Voice of the spirits: summons +20% damage, −15% cooldowns, +20% MP.', { petAtk: 0.2, cdr: 0.15, mp: 0.2 }]],
};
// ---------------- weather & weekly events ----------------
const WEATHER = {
  clear: { name: 'Clear', icon: '☀️' }, rain: { name: 'Rain', icon: '🌧️', boost: { water: 0.2, fire: -0.2 } }, storm: { name: 'Thunderstorm', icon: '⛈️', boost: { wind: 0.25, water: 0.1, fire: -0.2 } },
  fog: { name: 'Fog', icon: '🌫️', boost: { dark: 0.15 } }, snow: { name: 'Snowfall', icon: '🌨️', boost: { water: 0.15 } }, blizzard: { name: 'Blizzard', icon: '❄️', boost: { water: 0.25, fire: -0.25 }, slow: 0.15 },
  sandstorm: { name: 'Sandstorm', icon: '🌪️', boost: { earth: 0.2, wind: 0.1 } },
};
const BIOME_WEATHER = { forest: [['clear', 55], ['rain', 28], ['storm', 10], ['fog', 7]], plains: [['clear', 60], ['rain', 25], ['storm', 15]], swamp: [['fog', 40], ['rain', 40], ['clear', 20]], desert: [['clear', 70], ['sandstorm', 30]], snow: [['clear', 35], ['snow', 45], ['blizzard', 20]], mountain: [['clear', 50], ['fog', 25], ['snow', 25]] };
const WEEK_EVENTS = [
  { id: 'market', name: 'Market Day', icon: '🛍️', desc: 'Every shop sells for 20% less.' },
  { id: 'xpfest', name: 'Festival of Heroes', icon: '🎉', desc: '+25% XP from everything.' },
  { id: 'derby', name: 'Fishing Derby', icon: '🎣', desc: 'Rare fish bite twice as often, and fish bite faster.' },
  { id: 'bounty', name: 'Guild Bounty Day', icon: '📜', desc: 'Guild quests pay double gold.' },
  { id: 'merchant', name: 'Travelling Merchant', icon: '🐪', desc: 'An exotic merchant visits one of the cities.' },
  { id: 'meteor', name: 'Meteor Night', icon: '☄️', desc: 'At night, meteors fall from the sky carrying Star Metal and gems.' },
  { id: 'bloodmoon', name: 'Blood Moon', icon: '🩸', desc: 'At night monsters are much stronger — but give 50% more XP and gold.' },
];
// ---------------- story & quest chains ----------------
// objective: [type, ...args] — talk(city) kill(n) killType(type,n) visit(city) floor(n) guardian(floor) boss() arena(wave) level(n) collect(item,n)
const STORY = [
  { title: 'A Strange World', desc: 'You woke in an unfamiliar forest. Find the Adventurers\' Guild in Elderwood.', obj: ['talk', 'elderwood'], gold: 100, xp: 50 },
  { title: 'First Steps', desc: 'Prove yourself: defeat 10 monsters.', obj: ['kill', 10], gold: 200, xp: 120, items: [['hp_potion', 5]] },
  { title: 'Roads of Trade', desc: 'Travel east across the plains to the desert city of Sunreach.', obj: ['visit', 'sunreach'], gold: 300, xp: 200 },
  { title: 'Beneath the Sands', desc: 'Dungeons hold the old world\'s secrets. Reach floor 5 of any dungeon.', obj: ['floor', 5], gold: 500, xp: 400 },
  { title: 'Northern Chill', desc: 'Seek the frozen city of Frosthollow in the north.', obj: ['visit', 'frosthollow'], gold: 600, xp: 500 },
  { title: 'Old Powers', desc: 'Ancient beasts rule the wilds. Defeat a world boss.', obj: ['boss'], gold: 1500, xp: 1500, items: [['gem_ruby_2', 1]] },
  { title: 'The Mountain Keep', desc: 'Report to the Guild of Stonepeak, the fortress in the western mountains.', obj: ['talk', 'stonepeak'], gold: 1000, xp: 1000 },
  { title: 'Into the Deep', desc: 'Defeat the guardian on floor 10 of a dungeon.', obj: ['guardian', 10], gold: 3000, xp: 3000, items: [['delver_elixir', 2]] },
  { title: 'Blood and Sand', desc: 'Survive 10 waves in the Stonepeak Coliseum.', obj: ['arena', 10], gold: 4000, xp: 4000 },
  { title: 'The Abyss Calls', desc: 'Reach floor 30 of a dungeon.', obj: ['floor', 30], gold: 8000, xp: 8000, items: [['gem_diamond_2', 1]] },
  { title: 'A Legend Rises', desc: 'Grow strong: reach level 50.', obj: ['level', 50], gold: 15000, xp: 0 },
  { title: 'Hero of Another World', desc: 'Defeat the guardian on floor 50 of a dungeon and claim your place in this world\'s legends.', obj: ['guardian', 50], gold: 50000, xp: 50000, items: [['gem_diamond_3', 2]] },
];
const CHAINS = {
  elderwood: { title: 'The Wolf Problem', steps: [
    { desc: 'Wolves are attacking travellers. Defeat 8 wolves.', obj: ['killType', 'wolf', 8], gold: 300 },
    { desc: 'Bring proof: collect 5 Wolf Pelts.', obj: ['collect', 'wolf_pelt', 5], gold: 400 },
    { desc: 'Their leader is an elite. Defeat any elite monster.', obj: ['elite', 1], gold: 1000, items: [['gem_emerald_2', 1]] }] },
  sunreach: { title: 'Sands of Time', steps: [
    { desc: 'Scorpions infest the oasis roads. Defeat 8 Sand Scorpions.', obj: ['killType', 'scorpion', 8], gold: 500 },
    { desc: 'The alchemists need 6 Chitin Plates.', obj: ['collect', 'chitin', 6], gold: 600 },
    { desc: 'Explore a tomb: reach floor 3 of any dungeon.', obj: ['floor', 3], gold: 1500, items: [['gem_topaz_2', 1]] }] },
  frosthollow: { title: 'Frozen Hearts', steps: [
    { desc: 'Yetis are raiding the herds. Defeat 6 Yetis.', obj: ['killType', 'yeti', 6], gold: 800 },
    { desc: 'Catch 3 Icefin for the longhouse feast.', obj: ['collect', 'ice_fish', 3], gold: 900 },
    { desc: 'Prove your might: defeat a world boss.', obj: ['boss'], gold: 2500, items: [['gem_sapphire_2', 1]] }] },
  stonepeak: { title: 'Iron Will', steps: [
    { desc: 'Golems block the mountain passes. Defeat 8 Golems.', obj: ['killType', 'golem', 8], gold: 1000 },
    { desc: 'The forges need 10 Iron Ingots.', obj: ['collect', 'iron_ingot', 10], gold: 1000 },
    { desc: 'Win glory in the Coliseum: survive 5 waves.', obj: ['arena', 5], gold: 3000, items: [['gem_ruby_3', 1]] }] },
};
// ---------------- NPC friendship ----------------
const GIFT_LIKES = {
  inn: ['grilled_meat', 'herb_stew', 'berry_tart', 'bread', 'pumpkin_pie', 'grilled_fish', 'fish_stew', 'sushi'], potion: ['healing_herb', 'mana_flower', 'glowcap', 'frost_lily', 'sunbloom', 'slime_gel'],
  weapon: ['iron_ingot', 'steel_ingot', 'mithril_ingot', 'coal'], armor: ['leather', 'steel_ingot', 'silver_ingot', 'bear_hide'], guild: ['wolf_fang', 'bear_claw', 'golem_core', 'boss_trophy', 'death_sigil'],
  general: ['wheat', 'pumpkin', 'berries', 'carp', 'trout'], carpenter: ['timber', 'stone_chunk', 'enchanted_wood', 'living_wood'], magic: ['crystal', 'wisp_essence', 'ectoplasm', 'arcane_dust'],
  estate: ['gold_ingot', 'ancient_coin', 'jeweled_goblet', 'pearl'], petshop: ['pet_treat', 'raw_meat', 'carp', 'berries'], stable: ['berries', 'wheat', 'pumpkin'], arena: ['boss_trophy', 'death_sigil', 'steel_ingot'],
  villager: ['sunbloom', 'berries', 'bread', 'berry_tart', 'golden_koi', 'pumpkin_pie'],
};
const HEART_GIFTS = [['hp_potion2', 3], ['gem_ruby_1', 1], ['gem_sapphire_1', 1], ['delver_elixir', 1], ['pet_treat', 5], ['bait', 10], ['gem_topaz_1', 1]];
// ---------------- arena shop (tokens) ----------------
const ARENA_SHOP = [['gem_ruby_2', 40], ['gem_sapphire_2', 40], ['gem_emerald_2', 40], ['gem_topaz_2', 40], ['gem_amethyst_2', 50], ['gem_diamond_2', 120], ['delver_elixir', 30], ['arcane_dust', 3], ['bait', 1]];
