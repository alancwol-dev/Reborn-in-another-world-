// ============================================================================
//  SUMMONER — a fifth class that fights through spirits called from beyond:
//  wolves, imps, guardians, healers, ravens, skeleton legions, treants and
//  drakes. Summons last a while and scale with INT and skill level.
// ============================================================================
CLASSES.summoner = {
  name: 'Summoner', icon: '🌀', desc: 'Calls spirits from other realms — wolves, imps, guardians and more fight beside you for a time. INT makes every summon stronger.',
  base: { vit: 6, str: 2, agi: 4, int: 9 }, grow: { vit: 2, str: 0, agi: 1, int: 3 },
  attack: 'bolt', range: 16, cd: 0.6, outfit: 0x3a2a6a, weaponType: 'tome',
  pool: ['summon_wolf', 'summon_imp', 'summon_golem', 'summon_wisp', 'soul_link', 'spirit_bolt'],
};
CLASS_WEAPONS.summoner = ['tome', 'staff', 'orb', 'wand', 'scepter', 'bell', 'talisman'];
// spirits (glowing, translucent-looking versions of familiar creatures)
const SPIRITS = {
  spirit_wolf: ['wolf', 'Spirit Wolf', 0x8ad8ff, 1.0, [0.12, 0.3, 0.45], {}],
  spirit_imp: ['wisp', 'Fire Imp', 0xff8a40, 0.85, [0.45, 0.18, 0.04], { ranged: true, adorn: ['horns'] }],
  spirit_golem: ['golem', 'Stone Guardian', 0x9ab0d0, 1.5, [0.08, 0.14, 0.24], { adorn: ['runes'] }],
  spirit_wisp: ['wisp', 'Healing Wisp', 0x9affc8, 0.8, [0.2, 0.5, 0.35], { ranged: true }],
  spirit_raven: ['hawk', 'Storm Raven', 0x5a6aff, 0.85, [0.15, 0.18, 0.5], { flyH: 1.6 }],
  spirit_skeleton: ['bandit', 'Bone Soldier', 0xe2dccb, 1.0, [0.12, 0.12, 0.2], { skin: 0xe2dccb, hair: 0x2a2620, outfit: 0x3a2a5a, outfit2: 0x1a1a2a, hat: null, bald: true, armorTier: 2 }],
  spirit_treant: ['golem', 'Thorn Treant', 0x5a7a3a, 1.6, [0.05, 0.14, 0.03], { adorn: ['shrooms', 'antlers'] }],
  spirit_drake: ['drake', 'Spirit Drake', 0xb08aff, 1.5, [0.3, 0.18, 0.5], { adorn: ['crystals'] }],
  spirit_titan: ['golem', 'Elder Titan', 0xd8c8ff, 2.8, [0.3, 0.25, 0.5], { adorn: ['runes', 'crystals'] }],
};
for (const k in SPIRITS) {
  const [base, name, col, size, emis, ex] = SPIRITS[k], B = MONSTERS[base];
  MONSTERS[k] = Object.assign({}, B, { name, base, col, size, emis, spirit: true, noContract: true, passive: false, beastSkills: false, drops: [], noElement: true }, ex);
}
Object.assign(SKILLS, {
  // starting pool
  summon_wolf: { name: 'Spirit Wolf', cls: 'summoner', kind: 'summon', mp: 16, cd: 10, sum: 'spirit_wolf', n: 1, dur: 30, pow: 0.75, icon: '🐺', desc: 'Call a ghostly wolf that hunts beside you for 30s.' },
  summon_imp: { name: 'Fire Imp', cls: 'summoner', kind: 'summon', mp: 18, cd: 12, sum: 'spirit_imp', n: 1, dur: 25, pow: 0.65, icon: '😈', desc: 'Summon an imp that hurls fireballs for 25s.' },
  summon_golem: { name: 'Stone Guardian', cls: 'summoner', kind: 'summon', mp: 26, cd: 22, sum: 'spirit_golem', n: 1, dur: 35, pow: 0.5, hpMul: 3.5, taunt: true, icon: '🗿', desc: 'A sturdy guardian that draws enemies\' attacks away from you.' },
  summon_wisp: { name: 'Healing Wisp', cls: 'summoner', kind: 'summon', mp: 22, cd: 26, sum: 'spirit_wisp', n: 1, dur: 30, pow: 0.3, healer: true, icon: '💚', desc: 'A gentle spirit that keeps healing you and your summons.' },
  soul_link: { name: 'Soul Link', cls: 'summoner', kind: 'sumbuff', mp: 20, cd: 22, buff: { str: 0.5, spd: 0.25, aspd: 0.2 }, dur: 12, icon: '🔗', desc: 'Your summons deal +50% damage and act faster for 12s.' },
  spirit_bolt: { name: 'Spirit Bolt', cls: 'summoner', kind: 'proj', mp: 7, cd: 2.4, pow: 2.0, n: 1, speed: 26, element: 'dark', eff: { weaken: 3 }, icon: '👻', desc: 'A bolt of spirit energy that weakens its target.' },
  // books
  summon_raven: { name: 'Storm Ravens', cls: 'summoner', kind: 'summon', mp: 24, cd: 16, sum: 'spirit_raven', n: 2, dur: 25, pow: 0.55, book: true, icon: '🐦‍⬛', desc: 'Two lightning-fast ravens that dive at your foes.' },
  summon_skeletons: { name: 'Bone Legion', cls: 'summoner', kind: 'summon', mp: 34, cd: 28, sum: 'spirit_skeleton', n: 3, dur: 25, pow: 0.55, hpMul: 1.4, book: true, icon: '💀', desc: 'Raise three skeleton soldiers from the earth.' },
  summon_treant: { name: 'Thorn Treant', cls: 'summoner', kind: 'summon', mp: 30, cd: 26, sum: 'spirit_treant', n: 1, dur: 30, pow: 0.7, hpMul: 3, taunt: true, slows: true, book: true, icon: '🌳', desc: 'A living tree whose blows slow enemies; it also draws their attention.' },
  summon_drake: { name: 'Spirit Drake', cls: 'summoner', kind: 'summon', mp: 45, cd: 40, sum: 'spirit_drake', n: 1, dur: 30, pow: 1.35, hpMul: 2, book: true, icon: '🐉', desc: 'Call a spectral drake — one of the strongest single summons.' },
  sacrifice: { name: 'Spirit Sacrifice', cls: 'summoner', kind: 'sacrifice', mp: 15, cd: 14, pow: 4.5, r: 5, element: 'dark', book: true, icon: '💥', desc: 'Detonate all your summons — each explodes for heavy damage around it.' },
  phantom_ward: { name: 'Phantom Ward', cls: 'summoner', kind: 'buff', mp: 22, cd: 24, buff: { def: 0.45 }, dur: 10, party: true, book: true, icon: '🛡️', desc: '+45% defence for you and all your summons for 10s.' },
  // level-70 ultimates
  ult_legion: { name: 'Army of the Dead', cls: 'summoner', kind: 'summon', ult: true, mp: 60, cd: 70, sum: 'spirit_skeleton', n: 8, dur: 25, pow: 0.9, hpMul: 1.6, icon: '⚰️', desc: 'Raise an army of eight skeleton soldiers for 25s.' },
  ult_titan: { name: 'Elder Titan', cls: 'summoner', kind: 'summon', ult: true, mp: 70, cd: 90, sum: 'spirit_titan', n: 1, dur: 30, pow: 3.2, hpMul: 7, taunt: true, icon: '🗿', desc: 'Summon a colossal Elder Titan that crushes everything near it for 30s.' },
  // dungeon tomes
  dun_soulharvest: { name: 'Soul Harvest', cls: 'summoner', kind: 'nova', dungeon: true, mp: 30, cd: 16, pow: 3, r: 8, hits: 1, element: 'dark', eff: { drain: 0.3, weaken: 6 }, icon: '🌑', desc: 'Rip the souls from everything within 8m, healing for 30% of the damage.' },
  dun_spectralhost: { name: 'Spectral Host', cls: 'summoner', kind: 'summon', dungeon: true, mp: 40, cd: 30, sum: 'spirit_wolf', n: 4, dur: 20, pow: 0.7, icon: '🐺', desc: 'Call a pack of four spirit wolves.' },
  dun_bindsoul: { name: 'Bind Soul', cls: 'summoner', kind: 'proj', dungeon: true, mp: 20, cd: 8, pow: 3.5, n: 1, speed: 22, element: 'dark', eff: { stun: 2, weaken: 6 }, pierce: true, icon: '⛓️', desc: 'A chain of spirit energy that pierces and binds foes for 2s.' },
});
CLASS_ULTS.summoner = ['ult_legion', 'ult_titan'];
// two summoner-only weapons
Object.assign(WEAPON_DEFS, {
  bell: { icon: '🔔', label: 'Summoning Bell', atk: 0.9, kind: 'proj', cd: 0.6, range: 14, speed: 20, size: 0.5, col: [1, 0.9, 0.5], pierce: true, hold: 'cast', desc: 'Rings out piercing waves of sound; summons near you hit harder (+10%).', names: ['Hand Bell', 'Summoning Bell', 'Spirit Bell', 'Temple Bell', 'Soulchime', 'Dragon Bell', 'Titan Bell', 'Seraph Bell', 'Void Bell'] },
  talisman: { icon: '📜', label: 'Talisman', atk: 0.5, kind: 'proj', cd: 0.55, range: 16, speed: 24, size: 0.3, n: 3, spread: 0.16, col: [1, 0.5, 0.4], element: 'fire', hold: 'cast', desc: 'Throws three burning paper charms; summons last 10% longer.', names: ['Paper Charm', 'Talisman', 'Ofuda', 'Seal Charm', 'Spirit Seal', 'Dragon Seal', 'Titan Seal', 'Seraph Seal', 'Void Seal'] },
});
for (const k of ['bell', 'talisman']) { WEAPON_NAMES[k] = WEAPON_DEFS[k].names; WEAPON_ATTACK[k] = { attack: 'custom', range: WEAPON_DEFS[k].range, cd: WEAPON_DEFS[k].cd }; }
