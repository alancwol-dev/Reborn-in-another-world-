// ============================================================================
//  DATA — classes, skills, elements, monsters, items, shops, people.
// ============================================================================
const ELEMENTS = ['fire', 'water', 'earth', 'wind', 'light', 'dark'];
const EL = {
  fire: { name: 'Fire', col: hexRGB(0xff5a2a), icon: '🔥' },
  water: { name: 'Water', col: hexRGB(0x3aa0ff), icon: '💧' },
  earth: { name: 'Earth', col: hexRGB(0xa07a3a), icon: '🪨' },
  wind: { name: 'Wind', col: hexRGB(0x7cf0b0), icon: '🌪️' },
  light: { name: 'Light', col: hexRGB(0xfff2a0), icon: '✨' },
  dark: { name: 'Dark', col: hexRGB(0x9a4cff), icon: '🌑' },
  none: { name: 'Neutral', col: [1, 1, 1], icon: '⚪' },
};
// attacker element vs defender element
function elemMult(a, d) {
  if (!a || a === 'none' || !d || d === 'none') return 1;
  const beats = { water: 'fire', fire: 'wind', wind: 'earth', earth: 'water', light: 'dark', dark: 'light' };
  if (beats[a] === d) return 1.5;
  if (a === d) return 0.75;
  if (beats[d] === a && a !== 'light' && a !== 'dark') return 0.8;
  return 1;
}

const CLASSES = {
  fighter: {
    name: 'Fighter', icon: '⚔️', desc: 'Front-line warrior. Heavy sword swings, high HP and defence.',
    base: { vit: 8, str: 8, agi: 4, int: 2 }, grow: { vit: 3, str: 3, agi: 1, int: 0 },
    attack: 'melee', range: 2.4, cd: 0.55, outfit: 0x8a3b2a, weaponType: 'sword',
    pool: ['power_slash', 'whirlwind', 'shield_bash', 'war_cry', 'charge', 'iron_skin'],
  },
  archer: {
    name: 'Archer', icon: '🏹', desc: 'Swift ranged hunter. Critical hits, evasion and arrow volleys.',
    base: { vit: 6, str: 4, agi: 9, int: 3 }, grow: { vit: 2, str: 1, agi: 3, int: 1 },
    attack: 'arrow', range: 18, cd: 0.5, outfit: 0x3f6b35, weaponType: 'bow',
    pool: ['multishot', 'piercing_arrow', 'arrow_rain', 'evasive_roll', 'poison_arrow', 'eagle_eye'],
  },
  mage: {
    name: 'Mage', icon: '🔮', desc: 'Master of the elements. Learns spells from books — every spell levels up as you cast it.',
    base: { vit: 5, str: 2, agi: 4, int: 10 }, grow: { vit: 1, str: 0, agi: 1, int: 4 },
    attack: 'bolt', range: 16, cd: 0.6, outfit: 0x3b3f8a, weaponType: 'staff',
    pool: ['fireball', 'ice_lance', 'stone_bullet', 'wind_blade', 'heal', 'mana_shield'],
  },
  beastmaster: {
    name: 'Beastmaster', icon: '🐺', desc: 'Contracts up to 3 monsters. Beasts fight beside you, level up and evolve.',
    base: { vit: 7, str: 5, agi: 5, int: 4 }, grow: { vit: 2, str: 2, agi: 2, int: 1 },
    attack: 'whip', range: 3.4, cd: 0.6, outfit: 0x6b4a2a, weaponType: 'whip',
    pool: ['lash_flurry', 'rally', 'mend_beasts', 'primal_roar', 'beast_fury', 'binding_lash'],
  },
};

// skill kinds: melee(arc), proj, ground(target aoe), nova(self aoe), buff, heal, dash, petbuff, pethheal
// fields: mp, cd, pow (atk multiplier), r (radius), n (projectile count), pierce, eff {burn,slow,stun,poison,knock,drain,weaken}
const SKILLS = {
  // ---- fighter ----
  power_slash: { name: 'Power Slash', cls: 'fighter', kind: 'melee', mp: 8, cd: 3, pow: 2.2, r: 3.2, arc: 1.6, eff: { knock: 4 }, icon: '🗡️', desc: 'A crushing wide swing.' },
  whirlwind: { name: 'Whirlwind', cls: 'fighter', kind: 'nova', mp: 14, cd: 6, pow: 1.6, r: 4, hits: 3, icon: '🌀', desc: 'Spin, striking everything around you three times.' },
  shield_bash: { name: 'Shield Bash', cls: 'fighter', kind: 'melee', mp: 10, cd: 7, pow: 1.3, r: 2.6, arc: 1.0, eff: { stun: 1.8 }, icon: '🛡️', desc: 'Bash an enemy, stunning it.' },
  war_cry: { name: 'War Cry', cls: 'fighter', kind: 'buff', mp: 15, cd: 20, buff: { str: 0.35 }, dur: 10, icon: '📣', desc: '+35% attack for 10s.' },
  charge: { name: 'Charge', cls: 'fighter', kind: 'dash', mp: 10, cd: 6, pow: 1.5, dist: 9, eff: { knock: 5 }, icon: '💨', desc: 'Dash forward, slamming enemies in your path.' },
  iron_skin: { name: 'Iron Skin', cls: 'fighter', kind: 'buff', mp: 15, cd: 22, buff: { def: 0.6 }, dur: 10, icon: '🪖', desc: '+60% defence for 10s.' },
  earthsplitter: { name: 'Earthsplitter', cls: 'fighter', kind: 'ground', mp: 22, cd: 9, pow: 2.8, r: 3.5, range: 7, element: 'earth', eff: { stun: 1 }, icon: '⛏️', desc: 'Split the earth at a target point.', book: true },
  execute: { name: 'Execute', cls: 'fighter', kind: 'melee', mp: 18, cd: 10, pow: 2.5, r: 2.8, arc: 1.0, execute: true, icon: '⚰️', desc: 'Triple damage against enemies under 30% HP.', book: true },
  berserk: { name: 'Berserk', cls: 'fighter', kind: 'buff', mp: 25, cd: 30, buff: { str: 0.6, aspd: 0.3 }, dur: 12, icon: '😤', desc: '+60% attack, faster swings.', book: true },
  blade_storm: { name: 'Blade Storm', cls: 'fighter', kind: 'nova', mp: 30, cd: 14, pow: 1.4, r: 5, hits: 6, element: 'wind', icon: '🌪️', desc: 'A storm of six slashes.', book: true },
  // ---- archer ----
  multishot: { name: 'Multishot', cls: 'archer', kind: 'proj', mp: 8, cd: 3, pow: 1.0, n: 5, spread: 0.6, speed: 26, icon: '🎯', desc: 'Fire a fan of five arrows.' },
  piercing_arrow: { name: 'Piercing Arrow', cls: 'archer', kind: 'proj', mp: 10, cd: 4, pow: 2.4, n: 1, pierce: true, speed: 36, icon: '➶', desc: 'An arrow that passes through every enemy.' },
  arrow_rain: { name: 'Arrow Rain', cls: 'archer', kind: 'ground', mp: 18, cd: 8, pow: 0.6, r: 4, range: 16, hits: 6, icon: '☔', desc: 'Arrows rain down on an area.' },
  evasive_roll: { name: 'Evasive Roll', cls: 'archer', kind: 'dash', mp: 6, cd: 4, pow: 0, dist: 7, invuln: 0.4, icon: '🤸', desc: 'Roll away, briefly untouchable.' },
  poison_arrow: { name: 'Poison Arrow', cls: 'archer', kind: 'proj', mp: 10, cd: 5, pow: 1.2, n: 1, speed: 28, eff: { poison: 5 }, icon: '☠️', desc: 'Poisons the target over 5s.' },
  eagle_eye: { name: 'Eagle Eye', cls: 'archer', kind: 'buff', mp: 15, cd: 20, buff: { crit: 0.35 }, dur: 10, icon: '🦅', desc: '+35% critical chance for 10s.' },
  explosive_arrow: { name: 'Explosive Arrow', cls: 'archer', kind: 'proj', mp: 16, cd: 6, pow: 2.2, n: 1, speed: 28, explode: 3, element: 'fire', eff: { burn: 3 }, icon: '💥', desc: 'Detonates on impact.', book: true },
  frost_arrow: { name: 'Frost Arrow', cls: 'archer', kind: 'proj', mp: 12, cd: 5, pow: 1.8, n: 3, spread: 0.25, speed: 30, element: 'water', eff: { slow: 3 }, icon: '❄️', desc: 'Three freezing arrows.', book: true },
  storm_volley: { name: 'Storm Volley', cls: 'archer', kind: 'proj', mp: 28, cd: 12, pow: 1.1, n: 12, spread: 6.28, speed: 26, element: 'wind', icon: '🌩️', desc: 'Arrows in every direction.', book: true },
  // ---- mage (spell books per element) ----
  fireball: { name: 'Fireball', cls: 'mage', kind: 'proj', mp: 10, cd: 2.5, pow: 2.0, n: 1, speed: 20, explode: 2.5, element: 'fire', eff: { burn: 3 }, icon: '🔥', desc: 'Explosive ball of fire.', school: 'fire' },
  fire_pillar: { name: 'Fire Pillar', cls: 'mage', kind: 'ground', mp: 18, cd: 6, pow: 0.9, r: 2.8, range: 15, hits: 4, element: 'fire', eff: { burn: 3 }, icon: '🕯️', desc: 'A column of flame erupts at the target.', school: 'fire', book: true },
  meteor: { name: 'Meteor', cls: 'mage', kind: 'ground', mp: 40, cd: 16, pow: 6, r: 5, range: 16, delay: 1.0, element: 'fire', eff: { burn: 4, stun: 1 }, icon: '☄️', desc: 'Call down a meteor after a short delay.', school: 'fire', book: true },
  ice_lance: { name: 'Ice Lance', cls: 'mage', kind: 'proj', mp: 10, cd: 3, pow: 1.8, n: 1, speed: 30, pierce: true, element: 'water', eff: { slow: 2.5 }, icon: '🧊', desc: 'Piercing shard of ice that slows.', school: 'water' },
  water_bolt: { name: 'Water Bolt', cls: 'mage', kind: 'proj', mp: 6, cd: 1.2, pow: 1.4, n: 1, speed: 24, element: 'water', eff: { knock: 2 }, icon: '💧', desc: 'Quick bolt of pressurised water.', school: 'water', book: true },
  frost_nova: { name: 'Frost Nova', cls: 'mage', kind: 'nova', mp: 22, cd: 10, pow: 1.6, r: 5, hits: 1, element: 'water', eff: { slow: 4, stun: 1.2 }, icon: '❄️', desc: 'Freeze everything around you.', school: 'water', book: true },
  stone_bullet: { name: 'Stone Bullet', cls: 'mage', kind: 'proj', mp: 8, cd: 2, pow: 2.2, n: 1, speed: 22, element: 'earth', eff: { knock: 3 }, icon: '🪨', desc: 'Hurl a heavy stone.', school: 'earth' },
  earth_spike: { name: 'Earth Spike', cls: 'mage', kind: 'ground', mp: 16, cd: 6, pow: 2.4, r: 2.5, range: 14, element: 'earth', eff: { stun: 1.5 }, icon: '🗻', desc: 'Spikes burst from the ground, stunning.', school: 'earth', book: true },
  quake: { name: 'Quake', cls: 'mage', kind: 'nova', mp: 35, cd: 15, pow: 1.2, r: 7, hits: 4, element: 'earth', eff: { slow: 2 }, icon: '🌋', desc: 'The ground shakes violently around you.', school: 'earth', book: true },
  wind_blade: { name: 'Wind Blade', cls: 'mage', kind: 'proj', mp: 8, cd: 1.8, pow: 1.5, n: 2, spread: 0.2, speed: 34, pierce: true, element: 'wind', icon: '🍃', desc: 'Twin blades of cutting wind.', school: 'wind' },
  gale: { name: 'Gale', cls: 'mage', kind: 'nova', mp: 14, cd: 7, pow: 1.2, r: 5, hits: 1, element: 'wind', eff: { knock: 10 }, icon: '🌬️', desc: 'Blast enemies away from you.', school: 'wind', book: true },
  tornado: { name: 'Tornado', cls: 'mage', kind: 'proj', mp: 30, cd: 12, pow: 0.7, n: 1, speed: 6, pierce: true, tick: 0.25, life: 4, size: 2.2, element: 'wind', icon: '🌪️', desc: 'A slow tornado that shreds everything it touches.', school: 'wind', book: true },
  heal: { name: 'Heal', cls: 'mage', kind: 'heal', mp: 15, cd: 6, pow: 1.5, element: 'light', icon: '💚', desc: 'Restore HP to yourself and nearby allies.', school: 'light' },
  holy_arrow: { name: 'Holy Arrow', cls: 'mage', kind: 'proj', mp: 9, cd: 1.8, pow: 1.7, n: 3, spread: 0.3, speed: 30, element: 'light', icon: '✨', desc: 'Three homing-fast arrows of light.', school: 'light', book: true },
  judgment: { name: 'Judgment', cls: 'mage', kind: 'ground', mp: 32, cd: 13, pow: 4, r: 4, range: 15, delay: 0.6, element: 'light', eff: { stun: 1 }, icon: '⚖️', desc: 'A pillar of holy light smites the area.', school: 'light', book: true },
  mana_shield: { name: 'Mana Shield', cls: 'mage', kind: 'buff', mp: 20, cd: 20, buff: { shield: 1 }, dur: 10, icon: '🔵', desc: 'Damage drains MP instead of HP.', school: 'arcane' },
  shadow_bolt: { name: 'Shadow Bolt', cls: 'mage', kind: 'proj', mp: 10, cd: 2, pow: 1.9, n: 1, speed: 22, element: 'dark', eff: { drain: 0.3 }, icon: '🌑', desc: 'Steals life from the target.', school: 'dark', book: true },
  curse: { name: 'Curse', cls: 'mage', kind: 'ground', mp: 18, cd: 9, pow: 0.4, r: 4, range: 15, element: 'dark', eff: { weaken: 6, poison: 6 }, icon: '🕸️', desc: 'Curse an area: enemies rot and deal less damage.', school: 'dark', book: true },
  void_orb: { name: 'Void Orb', cls: 'mage', kind: 'proj', mp: 34, cd: 13, pow: 0.9, n: 1, speed: 7, pierce: true, tick: 0.3, life: 4, size: 1.8, element: 'dark', eff: { drain: 0.15 }, icon: '🕳️', desc: 'A devouring orb that drifts through enemies.', school: 'dark', book: true },
  // ---- beastmaster ----
  lash_flurry: { name: 'Lash Flurry', cls: 'beastmaster', kind: 'melee', mp: 8, cd: 3, pow: 0.9, r: 3.8, arc: 1.2, hits: 3, icon: '〰️', desc: 'Three rapid whip strikes.' },
  rally: { name: 'Rally', cls: 'beastmaster', kind: 'petbuff', mp: 14, cd: 18, buff: { str: 0.5, spd: 0.3 }, dur: 12, icon: '🚩', desc: 'Your beasts deal +50% damage and move faster.' },
  mend_beasts: { name: 'Mend Beasts', cls: 'beastmaster', kind: 'heal', mp: 14, cd: 8, pow: 1.2, pets: true, icon: '🩹', desc: 'Heal your beasts (and yourself a little).' },
  primal_roar: { name: 'Primal Roar', cls: 'beastmaster', kind: 'nova', mp: 16, cd: 10, pow: 0.6, r: 5.5, hits: 1, eff: { stun: 1.5 }, icon: '🦁', desc: 'A roar that stuns nearby enemies.' },
  beast_fury: { name: 'Beast Fury', cls: 'beastmaster', kind: 'petbuff', mp: 18, cd: 22, buff: { aspd: 0.5, skillcd: 0.5 }, dur: 10, icon: '💢', desc: 'Your beasts attack and use skills much faster.' },
  binding_lash: { name: 'Binding Lash', cls: 'beastmaster', kind: 'proj', mp: 10, cd: 6, pow: 1.0, n: 1, speed: 26, eff: { stun: 2.2 }, icon: '🪢', desc: 'Bind an enemy in place — great for contracts.' },
  pack_leader: { name: 'Pack Leader', cls: 'beastmaster', kind: 'petbuff', mp: 25, cd: 30, buff: { def: 0.6, str: 0.3 }, dur: 15, icon: '👑', desc: 'Beasts gain +60% defence and +30% attack.', book: true },
  wild_hunt: { name: 'Wild Hunt', cls: 'beastmaster', kind: 'nova', mp: 28, cd: 14, pow: 1.5, r: 6, hits: 3, icon: '🐾', desc: 'Spectral beasts tear through the area.', book: true },
  // ---- beast (pet) skills, element-locked ----
  flame_breath: { name: 'Flame Breath', cls: 'beast', element: 'fire', kind: 'nova', cd: 8, pow: 1.6, r: 3.5, hits: 2, eff: { burn: 3 }, icon: '🐉', desc: 'Breathes fire around itself.' },
  fire_fang: { name: 'Fire Fang', cls: 'beast', element: 'fire', kind: 'melee', cd: 5, pow: 2.2, r: 2.6, arc: 1.2, eff: { burn: 3 }, icon: '🔥', desc: 'A burning bite.' },
  bubble_shot: { name: 'Bubble Shot', cls: 'beast', element: 'water', kind: 'proj', cd: 4, pow: 1.6, n: 3, spread: 0.3, speed: 18, eff: { slow: 2 }, icon: '🫧', desc: 'Sprays slowing bubbles.' },
  tidal_heal: { name: 'Tidal Heal', cls: 'beast', element: 'water', kind: 'heal', cd: 12, pow: 1.2, icon: '🌊', desc: 'Heals you and your party.' },
  rock_throw: { name: 'Rock Throw', cls: 'beast', element: 'earth', kind: 'proj', cd: 5, pow: 2.4, n: 1, speed: 18, eff: { stun: 1 }, icon: '🪨', desc: 'Hurls a boulder.' },
  stone_hide: { name: 'Stone Hide', cls: 'beast', element: 'earth', kind: 'buff', cd: 18, buff: { def: 0.8 }, dur: 10, icon: '🗿', desc: 'Hardens its skin.' },
  gust_slash: { name: 'Gust Slash', cls: 'beast', element: 'wind', kind: 'proj', cd: 4, pow: 1.5, n: 2, spread: 0.3, speed: 30, pierce: true, icon: '🍃', desc: 'Cutting gusts.' },
  tailwind: { name: 'Tailwind', cls: 'beast', element: 'wind', kind: 'buff', cd: 16, buff: { spd: 0.4, aspd: 0.3 }, dur: 10, party: true, icon: '💨', desc: 'You and your beasts move and attack faster.' },
  radiant_pulse: { name: 'Radiant Pulse', cls: 'beast', element: 'light', kind: 'heal', cd: 10, pow: 1.5, icon: '🌟', desc: 'Heals the whole party.' },
  light_ray: { name: 'Light Ray', cls: 'beast', element: 'light', kind: 'proj', cd: 4, pow: 2.0, n: 1, speed: 40, pierce: true, icon: '☀️', desc: 'A piercing ray of light.' },
  shadow_claw: { name: 'Shadow Claw', cls: 'beast', element: 'dark', kind: 'melee', cd: 5, pow: 2.0, r: 2.6, arc: 1.4, eff: { drain: 0.4 }, icon: '🦇', desc: 'Life-stealing claws.' },
  terror: { name: 'Terror', cls: 'beast', element: 'dark', kind: 'nova', cd: 12, pow: 0.5, r: 5, hits: 1, eff: { stun: 2, weaken: 4 }, icon: '👁️', desc: 'Paralyses enemies with fear.' },
};
const SKILL_MAX_LV = 10;
function skillXpNeed(lv) { return Math.floor(8 * Math.pow(lv, 1.6)); }
// effective numbers at a given skill level (milestones at 5 and 10)
function skillAt(id, lv = 1) {
  const s = SKILLS[id]; const o = Object.assign({}, s); o.id = id; o.lv = lv;
  o.pow = (s.pow || 0) * (1 + 0.12 * (lv - 1)) * (lv >= 10 ? 1.25 : 1);
  o.mp = Math.round((s.mp || 0) * (1 - 0.04 * (lv - 1)));
  o.cd = s.cd * (1 - 0.035 * (lv - 1));
  if (s.r) o.r = s.r * (lv >= 5 ? 1.25 : 1);
  if (s.kind === 'proj' && lv >= 5 && (s.n || 1) < 6) o.n = (s.n || 1) + 1;
  if (s.hits && lv >= 5) o.hits = s.hits + 1;
  if (s.dur) o.dur = s.dur * (1 + 0.05 * (lv - 1));
  if (s.eff) { o.eff = {}; for (const k in s.eff) o.eff[k] = s.eff[k] * (lv >= 10 && k !== 'drain' ? 1.5 : 1); }
  return o;
}
function skillMilestoneText(id) {
  const s = SKILLS[id], t = [];
  if (s.kind === 'proj' && (s.n || 1) < 6) t.push('Lv5: +1 projectile'); else if (s.r) t.push('Lv5: +25% area'); else if (s.hits) t.push('Lv5: +1 hit');
  t.push('Lv10: Mastery (+25% power' + (s.eff ? ', stronger effects' : '') + ')');
  return t.join(' · ');
}

// ---------------- monsters ----------------
const MONSTERS = {
  slime: { name: 'Slime', hp: 30, atk: 4, def: 1, spd: 2.6, size: 0.75, xp: 8, range: 1.4, aggro: 8, cd: 1.2, drops: [['slime_gel', 0.9, 1, 2], ['crystal', 0.25]], col: 0x66dd88, pack: [1, 3], beastSkills: true },
  wolf: { name: 'Wolf', hp: 45, atk: 6, def: 2, spd: 5.2, size: 1, xp: 14, range: 1.8, aggro: 12, cd: 1.25, drops: [['wolf_pelt', 0.7], ['wolf_fang', 0.5], ['raw_meat', 0.6], ['crystal', 0.15]], col: 0x8a8a92, pack: [1, 3], beastSkills: true },
  boar: { name: 'Boar', hp: 70, atk: 9, def: 4, spd: 4.4, size: 1.1, xp: 18, range: 1.8, aggro: 10, cd: 1.4, charge: true, drops: [['boar_tusk', 0.6], ['raw_meat', 0.9, 1, 2], ['crystal', 0.15]], col: 0x6b4a33, pack: [1, 2], beastSkills: true },
  bear: { name: 'Bear', hp: 120, atk: 12, def: 6, spd: 3.8, size: 1.5, xp: 30, range: 2.4, aggro: 11, cd: 1.6, drops: [['bear_hide', 0.7], ['bear_claw', 0.5], ['raw_meat', 1, 2, 3], ['crystal', 0.2]], col: 0x5a3a24, pack: [1, 1], beastSkills: true },
  golem: { name: 'Golem', hp: 170, atk: 14, def: 12, spd: 2.3, size: 1.6, xp: 40, range: 2.4, aggro: 9, cd: 2.0, drops: [['golem_core', 0.5], ['iron_ore', 0.8, 1, 3], ['silver_ore', 0.25], ['crystal', 0.3]], col: 0x8a8580, pack: [1, 1], beastSkills: true },
  wisp: { name: 'Wisp', hp: 35, atk: 8, def: 2, spd: 4, size: 0.7, xp: 16, range: 10, aggro: 14, cd: 1.6, ranged: true, fly: true, drops: [['wisp_essence', 0.8], ['crystal', 0.35]], col: 0xffffff, pack: [1, 3], beastSkills: true },
  // passive animals (not contractable)
  deer: { name: 'Deer', hp: 30, atk: 0, def: 1, spd: 6.5, size: 1.1, xp: 5, passive: true, drops: [['deer_hide', 0.8], ['venison', 0.9]], col: 0xa0703a, pack: [1, 3] },
  rabbit: { name: 'Rabbit', hp: 12, atk: 0, def: 0, spd: 6, size: 0.5, xp: 3, passive: true, drops: [['rabbit_fur', 0.8], ['raw_meat', 0.5]], col: 0xd8ccb8, pack: [1, 2] },
};
const EVOLUTIONS = {
  slime: { to: 'King Slime', lv: 10, mats: { slime_gel: 10, crystal: 3 }, names: { fire: 'Magma King', water: 'Tide King', earth: 'Mud Monarch', wind: 'Cloud King', light: 'Halo King', dark: 'Abyss King' } },
  wolf: { to: 'Dire Wolf', lv: 12, mats: { wolf_fang: 8, wolf_pelt: 4, crystal: 3 }, names: { fire: 'Hellhound', water: 'Frost Fang', earth: 'Rockhide Wolf', wind: 'Stormrunner', light: 'Sun Wolf', dark: 'Shadow Fenrir' } },
  boar: { to: 'Warhog', lv: 12, mats: { boar_tusk: 6, iron_ore: 3, crystal: 3 }, names: { fire: 'Blaze Tusk', water: 'Glacier Hog', earth: 'Ironback', wind: 'Gale Charger', light: 'Radiant Boar', dark: 'Dread Tusk' } },
  bear: { to: 'Grizzly Lord', lv: 15, mats: { bear_claw: 6, bear_hide: 4, crystal: 4 }, names: { fire: 'Ember Ursa', water: 'Polar Lord', earth: 'Mountain Ursa', wind: 'Thunder Bear', light: 'Celestial Ursa', dark: 'Nightmare Bear' } },
  golem: { to: 'Titan Golem', lv: 20, mats: { golem_core: 3, silver_ore: 4, crystal: 5 }, names: { fire: 'Forge Titan', water: 'Coral Titan', earth: 'Terra Titan', wind: 'Sky Titan', light: 'Holy Colossus', dark: 'Obsidian Titan' } },
  wisp: { to: 'Spirit', lv: 15, mats: { wisp_essence: 6, mana_flower: 4, crystal: 4 }, names: { fire: 'Phoenix Spirit', water: 'Undine', earth: 'Gnome Spirit', wind: 'Sylph', light: 'Seraph', dark: 'Wraith' } },
};

// ---------------- items ----------------
const ITEMS = {
  slime_gel: { name: 'Slime Gel', cat: 'material', value: 4, icon: '🟢', desc: 'Sticky gel. Used in potions and evolutions.' },
  wolf_pelt: { name: 'Wolf Pelt', cat: 'material', value: 10, icon: '🐺', desc: 'Warm, thick fur.' },
  wolf_fang: { name: 'Wolf Fang', cat: 'material', value: 8, icon: '🦷', desc: 'A sharp fang.' },
  boar_tusk: { name: 'Boar Tusk', cat: 'material', value: 12, icon: '🐗', desc: 'Curved ivory tusk.' },
  bear_hide: { name: 'Bear Hide', cat: 'material', value: 22, icon: '🐻', desc: 'Huge, tough hide.' },
  bear_claw: { name: 'Bear Claw', cat: 'material', value: 18, icon: '🐾', desc: 'A wicked claw.' },
  golem_core: { name: 'Golem Core', cat: 'material', value: 45, icon: '💠', desc: 'Pulses with earthen energy.' },
  iron_ore: { name: 'Iron Ore', cat: 'material', value: 9, icon: '⛓️', desc: 'Raw iron.' },
  silver_ore: { name: 'Silver Ore', cat: 'material', value: 25, icon: '🥈', desc: 'Precious silver.' },
  wisp_essence: { name: 'Wisp Essence', cat: 'material', value: 20, icon: '🫧', desc: 'Faintly glowing essence.' },
  deer_hide: { name: 'Deer Hide', cat: 'material', value: 8, icon: '🦌', desc: 'Soft leather.' },
  rabbit_fur: { name: 'Rabbit Fur', cat: 'material', value: 5, icon: '🐇', desc: 'Fluffy fur.' },
  crystal: { name: 'Elemental Crystal', cat: 'material', value: 15, icon: '🔷', desc: 'Crystallised elemental power. Used for evolutions.' },
  raw_meat: { name: 'Raw Meat', cat: 'ingredient', value: 4, icon: '🥩', desc: 'Cook it for a hearty meal.' },
  venison: { name: 'Venison', cat: 'ingredient', value: 7, icon: '🍖', desc: 'Lean deer meat.' },
  healing_herb: { name: 'Healing Herb', cat: 'ingredient', value: 3, icon: '🌿', desc: 'A common medicinal herb.' },
  mana_flower: { name: 'Moonpetal', cat: 'ingredient', value: 8, icon: '🌸', desc: 'Restores mana. Blooms brighter at night.' },
  mushroom: { name: 'Forest Mushroom', cat: 'ingredient', value: 3, icon: '🍄', desc: 'Earthy and edible.' },
  glowcap: { name: 'Glowcap', cat: 'ingredient', value: 14, icon: '🍄‍🟫', desc: 'A rare luminous mushroom.' },
  berries: { name: 'Wild Berries', cat: 'ingredient', value: 2, icon: '🫐', desc: 'Sweet and tart.' },
  frost_lily: { name: 'Frost Lily', cat: 'ingredient', value: 12, icon: '❄️', desc: 'Grows only in snow.' },
  cactus_fruit: { name: 'Cactus Fruit', cat: 'ingredient', value: 9, icon: '🌵', desc: 'Juicy desert fruit.' },
  sunbloom: { name: 'Sunbloom', cat: 'ingredient', value: 6, icon: '🌻', desc: 'Bright meadow flower.' },
  stone_chunk: { name: 'Stone', cat: 'material', value: 1, icon: '🪨', desc: 'Just a rock.' },
  // consumables
  hp_potion: { name: 'Health Potion', cat: 'consumable', value: 12, buy: 30, icon: '🧪', heal: 60, desc: 'Restores 60 HP.' },
  hp_potion2: { name: 'Greater Health Potion', cat: 'consumable', value: 35, buy: 90, icon: '❤️‍🩹', heal: 180, desc: 'Restores 180 HP.' },
  mp_potion: { name: 'Mana Potion', cat: 'consumable', value: 12, buy: 30, icon: '🫙', mana: 40, desc: 'Restores 40 MP.' },
  mp_potion2: { name: 'Greater Mana Potion', cat: 'consumable', value: 35, buy: 90, icon: '💙', mana: 120, desc: 'Restores 120 MP.' },
  grilled_meat: { name: 'Grilled Meat', cat: 'consumable', value: 10, icon: '🍗', heal: 45, desc: 'Restores 45 HP.' },
  herb_stew: { name: 'Herb Stew', cat: 'consumable', value: 22, icon: '🍲', heal: 90, mana: 30, desc: 'Restores 90 HP and 30 MP.' },
  berry_tart: { name: 'Berry Tart', cat: 'consumable', value: 14, icon: '🥧', mana: 50, desc: 'Restores 50 MP.' },
  hunters_roast: { name: "Hunter's Roast", cat: 'consumable', value: 40, icon: '🍖', heal: 200, buffStr: 0.2, desc: 'Restores 200 HP and +20% attack for 60s.' },
  glow_soup: { name: 'Glowcap Soup', cat: 'consumable', value: 45, icon: '🥣', heal: 80, mana: 120, desc: 'Restores 80 HP and 120 MP.' },
  beast_treat: { name: 'Beast Treat', cat: 'consumable', value: 15, buy: 40, icon: '🦴', petHeal: 120, desc: 'Fully revives and heals 120 HP on all your beasts.' },
};
const RECIPES = [
  { out: 'grilled_meat', n: 1, need: { raw_meat: 1 } },
  { out: 'grilled_meat', n: 2, need: { venison: 1 } },
  { out: 'herb_stew', n: 1, need: { healing_herb: 2, mushroom: 1, raw_meat: 1 } },
  { out: 'berry_tart', n: 1, need: { berries: 3, sunbloom: 1 } },
  { out: 'hunters_roast', n: 1, need: { venison: 2, healing_herb: 1, cactus_fruit: 1 } },
  { out: 'glow_soup', n: 1, need: { glowcap: 1, mana_flower: 1, mushroom: 2 } },
  { out: 'hp_potion', n: 1, need: { healing_herb: 3, slime_gel: 1 } },
  { out: 'mp_potion', n: 1, need: { mana_flower: 2, slime_gel: 1 } },
  { out: 'beast_treat', n: 2, need: { raw_meat: 2, berries: 2 } },
];

// equipment generated from tiers
const TIERS = [
  { name: 'Worn', mul: 0.6, lv: 1, col: 0x9a9a9a },
  { name: 'Leather', mul: 1, lv: 1, col: 0x8a5a33 },
  { name: 'Iron', mul: 1.8, lv: 6, col: 0xa8adb5 },
  { name: 'Steel', mul: 2.8, lv: 12, col: 0xd0d6de },
  { name: 'Mithril', mul: 4.2, lv: 20, col: 0x9ff0ff },
  { name: 'Dragonbone', mul: 6, lv: 30, col: 0xffb347 },
  { name: 'Adamantite', mul: 8.5, lv: 38, col: 0x5ad0a0, glow: 0x40ffb0 },
  { name: 'Celestial', mul: 12, lv: 46, col: 0xfff0b8, glow: 0xfff080 },
  { name: 'Abyssal', mul: 16, lv: 55, col: 0x5a3a8a, glow: 0xb060ff },
];
const MAX_TIER = TIERS.length - 1;
const WEAPON_NAMES = { sword: ['Shortsword', 'Sword', 'Longsword', 'Greatsword', 'Blade', 'Fang', 'Edge', 'Seraph Blade', 'Voidcleaver'], bow: ['Bow', 'Shortbow', 'Longbow', 'Recurve', 'Warbow', 'Skybow', 'Greatbow', 'Starbow', 'Nightpiercer'], staff: ['Wand', 'Staff', 'Rod', 'Sceptre', 'Spire', 'Soulstaff', 'Runestaff', 'Astral Rod', 'Abyss Sceptre'], whip: ['Whip', 'Lash', 'Chainwhip', 'Scourge', 'Tamer', 'Beastlash', 'Wyrmlash', 'Halo Whip', 'Void Tether'] };
const ARMOR_SLOTS = { head: { name: 'Helm', icon: '⛑️', def: 2 }, body: { name: 'Armour', icon: '🥋', def: 4 }, feet: { name: 'Boots', icon: '🥾', def: 1.5 }, acc: { name: 'Charm', icon: '📿', def: 0 } };
const BONUS_STATS = ['vit', 'str', 'agi', 'int'];
let _equipUid = 1;
function makeWeapon(type, tier, rnd = Math.random) {
  const T = TIERS[tier];
  const it = { uid: _equipUid++, cat: 'equip', slot: 'weapon', wtype: type, tier, name: `${T.name} ${WEAPON_NAMES[type][Math.min(tier, MAX_TIER)]}`, atk: Math.round(6 * T.mul + rnd() * 2 * T.mul), bonus: {}, icon: { sword: '🗡️', bow: '🏹', staff: '🪄', whip: '➰' }[type] };
  if (tier >= 2 && rnd() < 0.5) it.bonus[BONUS_STATS[(rnd() * 4) | 0]] = Math.round(tier * (1 + rnd()));
  it.value = Math.round(15 * T.mul * T.mul + 5);
  return it;
}
function makeArmor(slot, tier, rnd = Math.random) {
  const T = TIERS[tier], S = ARMOR_SLOTS[slot];
  const it = { uid: _equipUid++, cat: 'equip', slot, tier, name: `${T.name} ${S.name}`, def: Math.round(S.def * T.mul * 2), bonus: {}, icon: S.icon };
  if (slot === 'shield') { it.name = `${SHIELD_NAMES[Math.min(tier, SHIELD_NAMES.length - 1)]}`; it.block = Math.round((0.12 + tier * 0.025) * 100) / 100; }
  if (slot === 'acc') { it.name = `${T.name} ${['Charm', 'Talisman', 'Brooch', 'Pendant'][(rnd() * 4) | 0]}`; it.icon = '💍'; it.bonus[BONUS_STATS[(rnd() * 4) | 0]] = Math.round(1 + tier * 1.5); }
  else if (tier >= 2 && rnd() < 0.4) it.bonus[BONUS_STATS[(rnd() * 4) | 0]] = Math.round(tier * (0.5 + rnd()));
  it.value = Math.round(12 * T.mul * T.mul + 4);
  return it;
}
function makeBook(kind, id) {
  // kind: 'skill' (class/mage skill id), 'beast' (pet skill id), 'evo' (monster type)
  if (kind === 'skill') { const s = SKILLS[id]; return { uid: _equipUid++, cat: 'book', kind, id, name: (s.cls === 'mage' ? 'Grimoire: ' : s.cls === 'summoner' ? 'Pact: ' : 'Manual: ') + s.name, icon: s.cls === 'mage' ? '📕' : s.cls === 'summoner' ? '📓' : '📗', value: 60 + (s.mp || 10) * 4, desc: `${CLASSES[s.cls].name} only. Teaches ${s.name}: ${s.desc}` }; }
  if (kind === 'beast') { const s = SKILLS[id]; return { uid: _equipUid++, cat: 'book', kind, id, name: `Beast Tome: ${s.name}`, icon: '📘', value: 80, desc: `Teaches a ${EL[s.element].name} beast "${s.name}": ${s.desc} Only ${EL[s.element].name} beasts can learn it.` }; }
  if (kind === 'evo') { const e = EVOLUTIONS[id]; return { uid: _equipUid++, cat: 'book', kind, id, name: `Evolution Codex: ${MONSTERS[id].name}`, icon: '📙', value: 120, desc: `Each codex you read reveals the next stage of the ${MONSTERS[id].name} evolution path (first: ${e.to} at Lv ${e.lv}).` }; }
}

// ---------------- furniture ----------------
const FURNITURE = {
  bed: { name: 'Bed', price: 300, icon: '🛏️', w: 2, d: 3, desc: 'Sleep at home for free.' },
  table: { name: 'Table', price: 120, icon: '🪵', w: 2, d: 2 },
  chair: { name: 'Chair', price: 50, icon: '🪑', w: 1, d: 1 },
  bookshelf: { name: 'Bookshelf', price: 180, icon: '📚', w: 2, d: 1 },
  chest: { name: 'Storage Chest', price: 150, icon: '🧰', w: 1, d: 1, desc: 'Store items.' },
  rug: { name: 'Rug', price: 90, icon: '🟥', w: 3, d: 2, flat: true },
  plant: { name: 'Potted Plant', price: 40, icon: '🪴', w: 1, d: 1 },
  lamp: { name: 'Lamp', price: 80, icon: '🏮', w: 1, d: 1, light: true },
  fireplace: { name: 'Fireplace', price: 400, icon: '🔥', w: 3, d: 1, light: true },
  wardrobe: { name: 'Wardrobe', price: 220, icon: '🚪', w: 2, d: 1 },
  painting: { name: 'Painting', price: 160, icon: '🖼️', w: 2, d: 1, wall: true },
  trophy: { name: 'Bear Trophy', price: 350, icon: '🐻', w: 2, d: 1, wall: true },
  bench: { name: 'Bench', price: 70, icon: '🪵', w: 2, d: 1 },
  flowers: { name: 'Flower Vase', price: 45, icon: '💐', w: 1, d: 1 },
  pet_bed: { name: 'Beast Bed', price: 140, icon: '🧺', w: 2, d: 2, desc: 'Your beasts love it.' },
};

// ---------------- people ----------------
const RACES = {
  human: { name: 'Human', ears: null },
  cat: { name: 'Catkin', ears: 'cat', tail: 'cat' },
  rabbit: { name: 'Rabbitkin', ears: 'rabbit', tail: 'puff' },
  fox: { name: 'Foxkin', ears: 'fox', tail: 'fox' },
  wolf: { name: 'Wolfkin', ears: 'wolf', tail: 'wolf' },
};
const NAMES_F = ['Mira', 'Lyra', 'Sena', 'Rin', 'Kaya', 'Elin', 'Noa', 'Yuki', 'Aria', 'Hana', 'Mei', 'Tia', 'Luna', 'Saya', 'Ember', 'Pip', 'Coco', 'Neve'];
const NAMES_M = ['Bran', 'Ozric', 'Taro', 'Kael', 'Joren', 'Hugo', 'Ren', 'Dain', 'Toma', 'Lio', 'Garr', 'Fen', 'Ash', 'Milo', 'Corvin', 'Rook'];
const NAMES_F2 = ['Isolde', 'Wren', 'Marlow', 'Odette', 'Briar', 'Petra', 'Thea', 'Junia', 'Sorrel', 'Maeve', 'Fenna', 'Rosalind', 'Ilse', 'Dahlia'];
const NAMES_M2 = ['Edric', 'Barnaby', 'Silas', 'Oswin', 'Tobias', 'Lucan', 'Wendell', 'Alder', 'Finnian', 'Cedric', 'Magnus', 'Jory', 'Percival', 'Anselm'];
const TALK_GENERIC = [
  "You look a bit lost. Fell out of the sky, did you? Happens more than you'd think around here.",
  "The Adventurers' Guild pays good coin for monster parts. Even slime gel!",
  "Monsters get nastier the further you travel from the old forest. Mind your level.",
  "At night the dark-element beasts come out. I lock my door at sundown.",
  "They say a Beastmaster can tame a slime and raise it into a king. Imagine that!",
  "Frosthollow lies far to the north, past the snowline. Brr.",
  "Stonepeak is up in the western mountains — the golems there are made of solid rock.",
  "Sunreach is out east where the meadows turn to desert. Lovely sunsets.",
  "Fire beats wind, wind beats earth, earth beats water, water beats fire. Light and dark? They just hate each other.",
  "If you've got coin, the inn will patch you up. Save your progress there too, I hear.",
  "I heard some folks from other worlds end up buying a house here and never leave.",
  "Moonpetals glow at night. Mages pay well for them.",
  "Spell books turn up in monster dens. A mage who practises a spell enough can master it.",
  "Contracted beasts share in every hunt. Bring three and they'll grow fast.",
];
const TALK_RACE = {
  cat: ["Nya? Don't stare at my ears, it's rude!", "I could nap in a sunbeam all day... but rent doesn't pay itself.", "Fish is the best ingredient. Fight me."],
  rabbit: ["My ears can hear a wolf pack from a mile away. Trust me, there's one east of here.", "Carrots? Please, that's a stereotype. ...Do you have any, though?", "Hop to it, adventurer!"],
  fox: ["Hehe, a traveller from another world? How delightfully curious.", "Foxkin are the best merchants. Don't let anyone tell you otherwise.", "Tricks? Me? Never~"],
  wolf: ["Smell that? Rain's coming. Or a bear.", "My grandfather was a Beastmaster's contracted wolf, you know. Long story.", "Strength earns respect. Go hunt something big."],
  human: ["Fine weather for travelling, isn't it?", "The guild's notice board changes every morning.", "Have you tried the herb stew at the inn? Healing herb, mushroom and a bit of meat."],
};

// cities (positions are world coords; world is centred on 0,0)
const CITIES = [
  { id: 'elderwood', name: 'Elderwood', biome: 'forest', x: 150, z: -100, housePrice: 3000, tiers: [1, 2, 3], magic: false },
  { id: 'sunreach', name: 'Sunreach', biome: 'desert', x: 418, z: 100, housePrice: 5000, tiers: [2, 3, 4], magic: true },
  { id: 'frosthollow', name: 'Frosthollow', biome: 'snow', x: -60, z: -410, housePrice: 6000, tiers: [3, 4, 5], magic: true },
  { id: 'stonepeak', name: 'Stonepeak', biome: 'mountain', x: -400, z: 60, housePrice: 7000, tiers: [3, 4, 5], magic: false },
];
const SHOP_TYPES = {
  inn: { name: 'Inn', col: 0xc0703a, sign: '🛏️' },
  potion: { name: 'Potion Shop', col: 0x6a4ab0, sign: '🧪' },
  armor: { name: 'Armourer', col: 0x707a85, sign: '🛡️' },
  weapon: { name: 'Weaponsmith', col: 0x8a4a3a, sign: '⚔️' },
  guild: { name: "Adventurers' Guild", col: 0x2f5f8a, sign: '📜' },
  general: { name: 'General Store', col: 0x5a8a3a, sign: '🧺' },
  carpenter: { name: 'Carpenter', col: 0x9a6a3a, sign: '🪚' },
  estate: { name: 'Estate Office', col: 0x8a7a3a, sign: '🏠' },
  magic: { name: 'Arcane Library', col: 0x4a2a8a, sign: '📚' },
  house: { name: 'Your House', col: 0xa05050, sign: '🏡' },
};
const GUILD_RANKS = [{ r: 'F', pts: 0 }, { r: 'E', pts: 30 }, { r: 'D', pts: 90 }, { r: 'C', pts: 200 }, { r: 'B', pts: 400 }, { r: 'A', pts: 750 }, { r: 'S', pts: 1300 }];
const HOUSE_REQ = { level: 8, rank: 'D' };

// ---------------- storage rings & pocket realm ----------------
ITEMS.timber = { name: 'Timber', cat: 'material', value: 3, buy: 12, icon: '🪵', desc: 'Building material. Gather from fallen logs or buy from the Carpenter.' };
ITEMS.stone_chunk.desc = 'Building material for your Pocket Realm.'; ITEMS.stone_chunk.buy = 6;
ITEMS.iron_ore.buy = 30;
const RINGS = {
  pouch_ring: { name: 'Pouch Ring', price: 800, slots: 20, icon: '💍', desc: 'A storage ring. +20 bag slots.' },
  satchel_ring: { name: 'Satchel Ring', price: 2500, slots: 40, icon: '💍', desc: 'A storage ring. +40 bag slots.' },
  vault_ring: { name: 'Vault Ring', price: 7000, slots: 80, icon: '💎', desc: 'A storage ring. +80 bag slots.' },
  treasury_ring: { name: 'Treasury Ring', price: 20000, slots: 150, icon: '💰', desc: 'A storage ring with a little counting-house inside. +150 bag slots.' },
  hoard_ring: { name: 'Dragon-Hoard Ring', price: 60000, slots: 300, icon: '🐉', desc: 'Forged around a dragon scale; it remembers being a hoard. +300 bag slots.' },
  celestial_ring: { name: 'Celestial Vault Ring', price: 180000, slots: 600, icon: '🌌', desc: 'Holds a pocket of starry space. +600 bag slots.' },
  bottomless_ring: { name: 'Bottomless Ring', price: 500000, slots: 1000, icon: '♾️', desc: 'Nobody has ever found the bottom. +1000 bag slots.' },
  realm_ring: { name: 'Pocket Realm Amulet', price: 60000, slots: 0, realm: true, amulet: true, icon: '🧿', desc: 'An amulet that opens a pocket dimension you can build a home in, from anywhere. Worn in the amulet slot, so it never replaces your storage ring.' },
};
const BASE_BAG = 30;
// buildable pieces for the Pocket Realm (grid 2x2 units). cost in materials + gold
const BUILD_PIECES = {
  floor_wood: { name: 'Wooden Floor', icon: '🟫', cost: { timber: 2 }, gold: 5, kind: 'floor' },
  floor_stone: { name: 'Stone Floor', icon: '⬜', cost: { stone_chunk: 3 }, gold: 5, kind: 'floor' },
  wall_wood: { name: 'Wooden Wall', icon: '🧱', cost: { timber: 3 }, gold: 10, kind: 'wall' },
  wall_stone: { name: 'Stone Wall', icon: '🪨', cost: { stone_chunk: 4 }, gold: 10, kind: 'wall' },
  wall_window: { name: 'Window Wall', icon: '🪟', cost: { timber: 3, iron_ore: 1 }, gold: 25, kind: 'wall', window: true },
  door: { name: 'Door', icon: '🚪', cost: { timber: 4, iron_ore: 1 }, gold: 30, kind: 'wall', door: true },
  pillar: { name: 'Pillar', icon: '🏛️', cost: { stone_chunk: 2 }, gold: 10, kind: 'pillar' },
  fence: { name: 'Fence', icon: '🚧', cost: { timber: 1 }, gold: 3, kind: 'wall', low: true },
  roof_wood: { name: 'Roof Tile', icon: '🔺', cost: { timber: 2 }, gold: 8, kind: 'roof' },
  path: { name: 'Garden Path', icon: '🟨', cost: { stone_chunk: 1 }, gold: 2, kind: 'floor', path: true },
  tree: { name: 'Garden Tree', icon: '🌳', cost: { timber: 1, healing_herb: 2 }, gold: 40, kind: 'deco' },
  flowerbed: { name: 'Flower Bed', icon: '🌷', cost: { sunbloom: 1, berries: 1 }, gold: 15, kind: 'deco' },
  pond: { name: 'Pond', icon: '🐟', cost: { stone_chunk: 4 }, gold: 80, kind: 'floor', pond: true },
  lantern: { name: 'Garden Lantern', icon: '🏮', cost: { iron_ore: 1, timber: 1 }, gold: 30, kind: 'deco', light: true },
};
// realm expansion: radius in grid cells per level
const REALM_LEVELS = [
  { r: 6, cost: {}, gold: 0 },
  { r: 9, cost: { timber: 30, stone_chunk: 30 }, gold: 2000 },
  { r: 12, cost: { timber: 60, stone_chunk: 60, iron_ore: 20 }, gold: 5000 },
  { r: 16, cost: { timber: 100, stone_chunk: 100, iron_ore: 40, golem_core: 2 }, gold: 12000 },
  { r: 20, cost: { timber: 160, stone_chunk: 160, silver_ore: 30, crystal: 10 }, gold: 25000 },
];


// ---------------- difficulty ----------------
const DIFFICULTY = {
  story: { name: 'Story', desc: 'Relaxed. Weaker monsters, slower boss mechanics, generous drops.', mech: 0.7, hp: 0.7, dmg: 0.65, mat: 1.25, book: 1.3, gold: 1.2, xp: 1.0, lvl: 0, elite: 0.02 },
  normal: { name: 'Normal', desc: 'The intended balance.', hp: 1, dmg: 1, mat: 1, book: 1, gold: 1, xp: 1, lvl: 0, elite: 0.04 },
  hard: { name: 'Hard', desc: 'Hard-hitting monsters, and bosses learn their mechanics sooner. Materials and skill books are scarcer.', mech: 1.4, hp: 1.2, dmg: 1.35, mat: 0.7, book: 0.6, gold: 0.9, xp: 1.15, lvl: 2, elite: 0.07 },
  nightmare: { name: 'Nightmare', desc: 'Brutal. Bosses use their full playbook early, everything hits like a cart, more elites, very rare materials and books.', mech: 2, hp: 1.45, dmg: 1.8, mat: 0.5, book: 0.35, gold: 0.8, xp: 1.3, lvl: 5, elite: 0.12 },
};
function DIFF() { return DIFFICULTY[(typeof P !== 'undefined' && P && P.difficulty) || 'normal'] || DIFFICULTY.normal; }

// ---------------- late-game materials ----------------
Object.assign(ITEMS, {
  adamantite: { name: 'Adamantite Ore', cat: 'material', value: 90, icon: '🟩', desc: 'A green-black ore of incredible hardness. Found on high-level golems and elites, or deep mountain veins.' },
  celestial_shard: { name: 'Celestial Shard', cat: 'material', value: 160, icon: '🌟', desc: 'A splinter of starlight. Dropped by Light elites and high-level wisps.' },
  abyssal_essence: { name: 'Abyssal Essence', cat: 'material', value: 240, icon: '🟣', desc: 'Condensed darkness. Dropped by Dark elites.' },
  marble: { name: 'Marble Block', cat: 'material', value: 18, buy: 60, icon: '⬜', desc: 'Polished stone for grand homes.' },
  gold_ingot: { name: 'Gold Ingot', cat: 'material', value: 60, buy: 180, icon: '🟨', desc: 'For gilded décor.' },
  crystal_glass: { name: 'Crystal Glass', cat: 'material', value: 30, buy: 95, icon: '🔹', desc: 'Clear, faintly glowing glass.' },
  enchanted_wood: { name: 'Enchanted Timber', cat: 'material', value: 25, buy: 80, icon: '🪄', desc: 'Silvery wood that never rots.' },
  obsidian: { name: 'Obsidian Slab', cat: 'material', value: 40, buy: 130, icon: '⬛', desc: 'Glassy black stone.' },
  silk: { name: 'Fine Silk', cat: 'material', value: 22, buy: 70, icon: '🧵', desc: 'For rugs, banners and canopies.' },
});
// forge recipes for late-game gear (any slot)
const FORGE = [
  { tier: 6, mats: { adamantite: 8, golem_core: 2, iron_ore: 10 }, gold: 3500 },
  { tier: 7, mats: { celestial_shard: 6, adamantite: 6, gold_ingot: 3 }, gold: 9000 },
  { tier: 8, mats: { abyssal_essence: 6, celestial_shard: 4, obsidian: 6 }, gold: 22000 },
];
// what each late carpenter sells
const DECOR_SHOP = { elderwood: ['silk'], sunreach: ['marble', 'gold_ingot', 'silk'], frosthollow: ['crystal_glass', 'enchanted_wood', 'marble'], stonepeak: ['marble', 'obsidian', 'gold_ingot', 'crystal_glass'] };

// ---------------- new build pieces & furniture ----------------
Object.assign(BUILD_PIECES, {
  floor_marble: { name: 'Marble Floor', icon: '⬜', cost: { marble: 2 }, gold: 30, kind: 'floor' },
  wall_marble: { name: 'Marble Wall', icon: '🏛️', cost: { marble: 3 }, gold: 40, kind: 'wall' },
  wall_obsidian: { name: 'Obsidian Wall', icon: '⬛', cost: { obsidian: 3 }, gold: 60, kind: 'wall' },
  wall_stained: { name: 'Stained Glass Window', icon: '🌈', cost: { crystal_glass: 2, enchanted_wood: 1 }, gold: 90, kind: 'wall', window: true },
  pillar_gold: { name: 'Gilded Pillar', icon: '✨', cost: { marble: 2, gold_ingot: 1 }, gold: 80, kind: 'pillar' },
  roof_slate: { name: 'Slate Roof', icon: '🔷', cost: { obsidian: 1, timber: 2 }, gold: 25, kind: 'roof' },
  hedge: { name: 'Hedge', icon: '🌳', cost: { healing_herb: 2 }, gold: 20, kind: 'wall', low: true },
  statue: { name: 'Hero Statue', icon: '🗿', cost: { marble: 6, gold_ingot: 1 }, gold: 400, kind: 'deco' },
  fountain_big: { name: 'Garden Fountain', icon: '⛲', cost: { marble: 8, crystal_glass: 2 }, gold: 600, kind: 'deco' },
  arch: { name: 'Rose Arch', icon: '🌹', cost: { enchanted_wood: 2, sunbloom: 2 }, gold: 120, kind: 'deco' },
  crystal_lamp: { name: 'Crystal Lamp Post', icon: '💎', cost: { crystal_glass: 2, gold_ingot: 1 }, gold: 150, kind: 'deco', light: true },
});
Object.assign(FURNITURE, {
  canopy_bed: { name: 'Canopy Bed', price: 1500, icon: '🛏️', w: 3, d: 3, mats: { enchanted_wood: 4, silk: 4 }, desc: 'A bed fit for royalty. Sleep here for free.' },
  throne: { name: 'Throne', price: 2500, icon: '👑', w: 2, d: 2, mats: { gold_ingot: 3, silk: 2 } },
  chandelier: { name: 'Crystal Chandelier', price: 1800, icon: '💡', w: 2, d: 2, mats: { crystal_glass: 4, gold_ingot: 1 }, light: true },
  grand_shelf: { name: 'Grand Bookcase', price: 900, icon: '📚', w: 3, d: 1, mats: { enchanted_wood: 3 } },
  aquarium: { name: 'Aquarium', price: 1200, icon: '🐠', w: 2, d: 1, mats: { crystal_glass: 3 } },
  armor_stand: { name: 'Armour Stand', price: 700, icon: '🛡️', w: 1, d: 1, mats: { iron_ore: 4 } },
  crystal_orb: { name: 'Crystal Orb', price: 1100, icon: '🔮', w: 1, d: 1, mats: { crystal_glass: 2, celestial_shard: 1 }, light: true },
  gold_statue: { name: 'Golden Beast Statue', price: 3000, icon: '🐺', w: 2, d: 2, mats: { gold_ingot: 4, marble: 2 } },
  grand_rug: { name: 'Grand Rug', price: 600, icon: '🟪', w: 4, d: 3, flat: true, mats: { silk: 3 } },
  banner: { name: 'Wall Banner', price: 300, icon: '🎌', w: 1, d: 1, wall: true, mats: { silk: 1 } },
  piano: { name: 'Grand Piano', price: 4000, icon: '🎹', w: 3, d: 2, mats: { enchanted_wood: 4, obsidian: 2 } },
  weapon_rack: { name: 'Weapon Rack', price: 500, icon: '⚔️', w: 2, d: 1, mats: { iron_ore: 3, timber: 3 } },
});
// city-house interior finishes
const FINISHES = {
  floor: {
    wood: { name: 'Oak Planks', col: 0xb08050, mat: 8, cost: {}, gold: 0 },
    stone: { name: 'Flagstone', col: 0x8a847c, mat: 9, cost: { stone_chunk: 20 }, gold: 200 },
    marble: { name: 'Marble', col: 0xe8e4de, mat: 9, cost: { marble: 12 }, gold: 800 },
    dark: { name: 'Ebony Planks', col: 0x4a3020, mat: 8, cost: { enchanted_wood: 6 }, gold: 600 },
    carpet: { name: 'Royal Carpet', col: 0x8a2a3a, mat: 0, cost: { silk: 8 }, gold: 700 },
  },
  wall: {
    plaster: { name: 'Cream Plaster', col: 0xe8dcc4, mat: 7, cost: {}, gold: 0 },
    panel: { name: 'Wood Panelling', col: 0x8a5a33, mat: 8, cost: { timber: 20 }, gold: 250 },
    stone: { name: 'Stone Brick', col: 0x9a948a, mat: 9, cost: { stone_chunk: 25 }, gold: 250 },
    marble: { name: 'Marble', col: 0xeae6e0, mat: 9, cost: { marble: 14 }, gold: 900 },
    sage: { name: 'Sage Wallpaper', col: 0x8aa080, mat: 7, cost: { silk: 4 }, gold: 400 },
    royal: { name: 'Royal Blue', col: 0x3a4a8a, mat: 7, cost: { silk: 6, gold_ingot: 1 }, gold: 900 },
  },
};
