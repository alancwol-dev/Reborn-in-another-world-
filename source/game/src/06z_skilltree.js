// ============================================================================
//  SKILL TREE — a large, Diablo-style tree for every class, separate from the
//  small stat Talents. One point per level from level 2.
//    • Seven clusters, each unlocked by points spent lower down the tree:
//      Basic 0 · Core 3 · Specialty 8 · Defensive 14 · Mastery 22 ·
//      Ultimate 32 · Key Passive 45.
//    • Skill upgrades: "Enhanced X" (up to 5 ranks, +8% damage each), then
//      ONE of two exclusive upgrades that change how the skill works —
//      convert its element, add projectiles, hits, piercing, explosions,
//      stuns, longer buffs, more summons…
//    • Passives (3 ranks): element and skill-type damage, defences, cooldowns,
//      status duration, lifesteal, beast/summon power…
//    • Key Passive: pick one build-defining capstone.
//  Respec any time for gold.
// ============================================================================
const TREE_GATES = [0, 3, 8, 14, 22, 32, 45];
const TREE_NAMES = ['🌱 Basic', '⚔️ Core', '✨ Specialty', '🛡️ Defensive', '🎓 Mastery', '💥 Ultimate', '👑 Key Passive'];
// U(skill, [nameA, descA, modA], [nameB, descB, modB])
const U = (skill, A, B) => ({ skill, A, B });
// P_(id, name, icon, eff, max=3)
const PS = (id, name, icon, eff, max = 3) => ({ id, name, icon, eff, max });
const KP = (id, name, icon, eff, desc) => ({ id, name, icon, eff, desc, max: 1, key: true });
const TREE_DEF = {
  fighter: [
    { up: [U('power_slash', ['Brutal Slash', 'Stuns for 1s.', { eff: { stun: 1 } }], ['Frostbrand Slash', 'Becomes water: slows, +10% damage.', { element: 'water', eff: { slow: 3 }, pow: 1.1 }]),
      U('charge', ['Juggernaut Charge', '+40% distance and damage.', { dist: 1.4, pow: 1.4 }], ['Thunder Charge', 'Becomes wind and stuns.', { element: 'wind', eff: { stun: 1 } }])],
      ps: [PS('ft_brute', 'Brute Force', '💪', { k_melee: 0.05 }), PS('ft_skin', 'Thick Skin', '❤️', { hp: 0.04 })] },
    { up: [U('whirlwind', ['Violent Whirlwind', '+2 hits.', { hits: 2 }], ['Flaming Whirlwind', 'Becomes fire: burns, +15% area.', { element: 'fire', eff: { burn: 3 }, r: 1.15 }]),
      U('shield_bash', ['Concussive Bash', 'Longer stun, +20% reach.', { eff: { stun: 1 }, r: 1.2 }], ['Shattering Bash', 'Weakens, +40% damage.', { eff: { weaken: 5 }, pow: 1.4 }]),
      U('execute', ['Guillotine', '+40% damage, 20% shorter cooldown.', { pow: 1.4, cd: 0.8 }], ['Reaper\'s Execute', 'A wide reaping arc.', { arc: 2.2, r: 1.3 }])],
      ps: [PS('ft_mom', 'Momentum', '💨', { k_dash: 0.08 }), PS('ft_crit', 'Battle-Hardened', '🎯', { crit: 0.015 })] },
    { up: [U('earthsplitter', ['Fissure', '+2 hits, +20% area.', { hits: 2, r: 1.2 }], ['Magma Split', 'Becomes fire: burns, +20% damage.', { element: 'fire', eff: { burn: 4 }, pow: 1.2 }]),
      U('rising_blade', ['Skyward Blade', '+35% damage.', { pow: 1.35 }], ['Holy Blade', 'Becomes light and dazes.', { element: 'light', eff: { stun: 0.6 } }]),
      U('blade_dance', ['Dervish', '+2 cuts.', { hits: 2 }], ['Venom Dance', 'Every cut poisons.', { eff: { poison: 4 } }])],
      ps: [PS('ft_seis', 'Seismic Might', '⛰️', { el_earth: 0.07 }), PS('ft_pyre', 'Pyre Blade', '🔥', { el_fire: 0.07 }), PS('ft_frost', 'Frost Blade', '❄️', { el_water: 0.07 })] },
    { up: [U('iron_skin', ['Stone Skin', '50% longer.', { dur: 1.5 }], ['Thorned Skin', '+30% stronger, shorter cooldown.', { buff: 1.3, cd: 0.8 }]),
      U('counter_stance', ['Unbreakable', '+50% longer.', { dur: 1.5 }], ['Riposte Stance', '+50% stronger.', { buff: 1.5 }])],
      ps: [PS('ft_steel', 'Steel Resolve', '🛡️', { def: 0.05 }), PS('ft_blood', 'Bloodletter', '🩸', { drain: 0.01 }), PS('ft_rage', 'Berserker\'s Blood', '😤', { lowHp: 0.08 })] },
    { up: [U('blade_storm', ['Endless Storm', '+3 slashes.', { hits: 3 }], ['Storm of Steel', '+30% damage, +25% area.', { pow: 1.3, r: 1.25 }]),
      U('ground_slam', ['Aftershock', '+1 slam, +20% area.', { hits: 1, r: 1.2 }], ['Earthen Prison', 'Much longer stun.', { eff: { stun: 1.2 } }]),
      U('titan_slam', ['Colossus Slam', '+35% area, +25% damage.', { r: 1.35, pow: 1.25 }], ['Quick Slam', 'Lands faster, 40% shorter cooldown.', { cd: 0.6, delay: 0.3 }])],
      ps: [PS('ft_tact', 'Tactician', '⏱️', { cdr: 0.03 }), PS('ft_shock', 'Shockwaves', '💢', { k_nova: 0.06 })] },
    { up: [U('berserk', ['Unbound Rage', '50% longer.', { dur: 1.5 }], ['Blood Frenzy', '+40% stronger.', { buff: 1.4 }]),
      U('eclipse_cleave', ['Total Eclipse', '+30% damage, +20% reach.', { pow: 1.3, r: 1.2 }], ['Bloodmoon Cleave', 'Heals you for 30% of damage.', { eff: { drain: 0.3 } }])],
      ps: [PS('ft_pain', 'Prolonged Pain', '⏳', { effDur: 0.1 }), PS('ft_war', 'Warmonger', '⚔️', { atk: 0.03 })] },
    { keys: [KP('fk_jugg', 'Juggernaut', '🏰', { def: 0.6, hp: 0.3, spd: -0.12 }, '+60% defence and +30% max HP, but 12% slower.'),
      KP('fk_rage', 'Rage Unbound', '👹', { lowHp: 0.6, aspd: 0.15 }, 'Below half HP: +60% attack. Always +15% attack speed.'),
      KP('fk_blood', 'Bloodbath', '🧛', { drain: 0.08, atk: 0.1 }, '+8% lifesteal and +10% attack.'),
      KP('fk_echo', 'Echoing Steel', '🔁', { echo: 0.22 }, 'Skills have a 22% chance to strike again for free.')] },
  ],
  archer: [
    { up: [U('multishot', ['Wide Volley', '+3 arrows.', { n: 3, spread: 1.1 }], ['Barbed Volley', 'Poisons, +15% damage.', { eff: { poison: 3 }, pow: 1.15 }]),
      U('piercing_arrow', ['Rail Shot', '+40% damage, faster.', { pow: 1.4, speed: 1.3 }], ['Frost Spear', 'Becomes water and slows.', { element: 'water', eff: { slow: 3 } }])],
      ps: [PS('at_draw', 'Strong Draw', '🏹', { k_proj: 0.05 }), PS('at_eye', 'Keen Eye', '👁️', { crit: 0.015 })] },
    { up: [U('arrow_rain', ['Downpour', '+3 volleys.', { hits: 3 }], ['Fire Rain', 'Becomes fire and burns.', { element: 'fire', eff: { burn: 3 } }]),
      U('poison_arrow', ['Virulent Arrow', 'Stronger poison, +30% damage.', { eff: { poison: 4 }, pow: 1.3 }], ['Plague Arrow', 'Bursts into a poison cloud.', { explode: 2.5 }]),
      U('evasive_roll', ['Ghost Roll', 'Longer untouchable, shorter cooldown.', { invuln: 0.3, cd: 0.75 }], ['Caltrop Roll', 'Leaves caltrops: hits and slows.', { powAdd: 1.2, element: 'earth', eff: { slow: 3 } }])],
      ps: [PS('at_feet', 'Fleet Foot', '👣', { spd: 0.03 }), PS('at_rapid', 'Rapid Fire', '⚡', { aspd: 0.02 })] },
    { up: [U('explosive_arrow', ['Cluster Bomb', 'Bigger blast, +20% damage.', { explode: 1.5, pow: 1.2 }], ['Napalm', 'Burns much longer.', { eff: { burn: 4 } }]),
      U('frost_arrow', ['Glacial Arrows', 'Freezes (stun).', { eff: { stun: 0.8 } }], ['Shardstorm', '+3 arrows.', { n: 3 }]),
      U('thunder_arrow', ['Chain Thunder', 'Pierces through enemies.', { pierce: true }], ['Overcharge', 'Bigger blast, +30% damage.', { explode: 1.5, pow: 1.3 }])],
      ps: [PS('at_wind', 'Stormcaller', '🌬️', { el_wind: 0.07 }), PS('at_fire', 'Fire Fletcher', '🔥', { el_fire: 0.07 }), PS('at_dark', 'Nightstalker', '🌑', { el_dark: 0.07 })] },
    { up: [U('shadow_step', ['Phantom', 'Longer untouchable, +30% distance.', { invuln: 0.4, dist: 1.3 }], ['Umbral Blades', '+60% damage.', { pow: 1.6 }]),
      U('snare_trap', ['Bear Trap', 'Double damage.', { pow: 2 }], ['Wide Snares', '+50% area.', { r: 1.5 }])],
      ps: [PS('at_hide', 'Thick Hide', '🦌', { hp: 0.04 }), PS('at_dodge', 'Evasion', '🌀', { def: 0.05 }), PS('at_tox', 'Toxicology', '☠️', { effDur: 0.1 })] },
    { up: [U('storm_volley', ['Hurricane', '+8 arrows.', { n: 8 }], ['Thunderhead', 'Stuns, +20% damage.', { eff: { stun: 0.5 }, pow: 1.2 }]),
      U('twin_shot', ['Quick Draw', '40% shorter cooldown.', { cd: 0.6 }], ['Heavy Bolts', '+45% damage.', { pow: 1.45 }]),
      U('venom_volley', ['Neurotoxin', 'Also slows.', { eff: { slow: 3 } }], ['Bloom of Venom', '+4 arrows.', { n: 4 }])],
      ps: [PS('at_area', 'Barrage Expert', '☔', { k_ground: 0.06 }), PS('at_cd', 'Quiver Discipline', '⏱️', { cdr: 0.03 })] },
    { up: [U('rain_of_fire', ['Firestorm', '+4 volleys.', { hits: 4 }], ['Inferno Ring', '+40% area.', { r: 1.4 }]),
      U('eagle_eye', ['Hawk Sight', '50% longer.', { dur: 1.5 }], ['Assassin\'s Eye', '+50% stronger.', { buff: 1.5 }])],
      ps: [PS('at_water', 'Frostfletch', '❄️', { el_water: 0.07 }), PS('at_mp', 'Economy of Motion', '💧', { mpcost: 0.05 })] },
    { keys: [KP('ak_dead', 'Deadeye', '🎯', { crit: 0.15, k_proj: 0.2, hp: -0.15 }, '+15% crit and +20% projectile skill damage, but -15% max HP.'),
      KP('ak_storm', 'Storm Archer', '🌩️', { el_wind: 0.35, cdr: 0.08 }, '+35% wind damage and 8% shorter cooldowns.'),
      KP('ak_venom', 'Venomcraft', '🐍', { effDur: 0.6, k_proj: 0.1 }, 'Your poisons, burns and slows last 60% longer; +10% projectile damage.'),
      KP('ak_echo', 'Phantom Archer', '👻', { echo: 0.22 }, 'Skills have a 22% chance to fire again for free.')] },
  ],
  mage: [
    { up: [U('fireball', ['Greater Fireball', 'Bigger blast, +25% damage.', { explode: 1.2, pow: 1.25 }], ['Twin Fireballs', 'Hurl two at once.', { n: 1, spread: 0.3 }]),
      U('ice_lance', ['Glacial Lance', 'Freezes (stun).', { eff: { stun: 0.8 } }], ['Shard Volley', '+2 lances.', { n: 2, spread: 0.4 }]),
      U('stone_bullet', ['Boulder Shot', 'Bigger, and it explodes.', { size: 1.8, explode: 2 }], ['Gravel Spray', '+4 stones at 70% damage.', { n: 4, spread: 0.7, pow: 0.7 }]),
      U('wind_blade', ['Razor Gale', '+2 blades.', { n: 2 }], ['Storm Blade', 'Stuns, +20% damage.', { eff: { stun: 0.4 }, pow: 1.2 }])],
      ps: [PS('mt_fire', 'Pyromancy', '🔥', { el_fire: 0.06 }), PS('mt_water', 'Cryomancy', '❄️', { el_water: 0.06 })] },
    { up: [U('meteor', ['Meteor Shower', '+3 meteors at 60% damage.', { hits: 3, pow: 0.6 }], ['Comet', 'Lands much faster, +20% damage.', { delay: 0.4, pow: 1.2 }]),
      U('frost_nova', ['Deep Freeze', 'Longer freeze.', { eff: { stun: 1 } }], ['Wide Nova', '+30% area, shorter cooldown.', { r: 1.3, cd: 0.8 }]),
      U('arc_spark', ['Overload', '+40% damage.', { pow: 1.4 }], ['Static Field', '+2 sparks.', { n: 2, spread: 0.6 }])],
      ps: [PS('mt_earth', 'Geomancy', '⛰️', { el_earth: 0.06 }), PS('mt_wind', 'Aeromancy', '🌬️', { el_wind: 0.06 })] },
    { up: [U('blizzard', ['Whiteout', '+4 waves.', { hits: 4 }], ['Frozen Wastes', '+35% area.', { r: 1.35 }]),
      U('judgment', ['Final Judgment', '+50% damage, slower.', { pow: 1.5, delay: 1.4 }], ['Swift Judgment', 'Lands fast, 35% shorter cooldown.', { cd: 0.65, delay: 0.5 }]),
      U('shadow_bolt', ['Soul Rend', 'Much more life drain.', { eff: { drain: 0.3 } }], ['Shadow Barrage', '+2 bolts.', { n: 2, spread: 0.35 }]),
      U('tornado', ['Twin Tornadoes', 'Two tornadoes.', { n: 1, spread: 0.5 }], ['Firenado', 'Becomes fire and burns.', { element: 'fire', eff: { burn: 3 } }])],
      ps: [PS('mt_light', 'Theurgy', '✨', { el_light: 0.06 }), PS('mt_dark', 'Necromancy', '🌑', { el_dark: 0.06 }), PS('mt_arc', 'Arcanism', '🔮', { el_arcane: 0.06 })] },
    { up: [U('mana_shield', ['Mana Fortress', '60% longer.', { dur: 1.6 }], ['Spellward', '40% shorter cooldown.', { cd: 0.6 }]),
      U('heal', ['Greater Heal', '+50% healing.', { pow: 1.5 }], ['Quick Heal', 'Shorter cooldown, cheaper.', { cd: 0.6, mp: 0.7 }])],
      ps: [PS('mt_mp', 'Deep Mana', '💧', { mp: 0.05 }), PS('mt_cost', 'Efficiency', '♻️', { mpcost: 0.04 }), PS('mt_hp', 'Warded Robes', '❤️', { hp: 0.04 })] },
    { up: [U('lightning_strike', ['Twin Strike', '+1 strike.', { hits: 1 }], ['Ball Lightning', '+50% area.', { r: 1.5 }]),
      U('black_hole', ['Event Horizon', '+30% area, +2 pulses.', { r: 1.3, hits: 2 }], ['Collapse', '+50% damage.', { pow: 1.5 }]),
      U('arcane_missiles', ['Missile Swarm', '+4 missiles.', { n: 4 }], ['Seeking Missiles', 'Pierce, +20% damage.', { pierce: true, pow: 1.2 }])],
      ps: [PS('mt_cd', 'Quickened Casting', '⏱️', { cdr: 0.03 }), PS('mt_aoe', 'Area Mastery', '🌀', { k_ground: 0.05 })] },
    { up: [U('cataclysm', ['End of Days', '+30% area.', { r: 1.3 }], ['Apocalypse', '+30% damage, shorter cooldown.', { pow: 1.3, cd: 0.8 }]),
      U('starfall', ['Meteor Storm', '+3 stars.', { hits: 3 }], ['Supernova', '+40% damage.', { pow: 1.4 }])],
      ps: [PS('mt_dur', 'Lingering Magic', '⏳', { effDur: 0.1 }), PS('mt_bolt', 'Bolt Mastery', '➶', { k_proj: 0.05 })] },
    { keys: [KP('mk_glass', 'Glass Cannon', '💎', { atk: 0.4, hp: -0.25 }, '+40% attack, but -25% max HP.'),
      KP('mk_echo', 'Arcane Echo', '🔁', { echo: 0.3 }, 'Spells have a 30% chance to cast twice.'),
      KP('mk_elem', 'Elementalist', '🌈', { effDur: 0.5, elAll: 0.15 }, '+15% damage with every element and 50% longer status effects.'),
      KP('mk_flow', 'Flow of Mana', '🌊', { free: 4 }, 'Every 4th skill costs no MP and has no cooldown.')] },
  ],
  beastmaster: [
    { up: [U('lash_flurry', ['Ripping Lash', 'Poisons.', { eff: { poison: 3 } }], ['Long Lash', '+30% reach, +1 strike.', { r: 1.3, hits: 1 }]),
      U('binding_lash', ['Iron Binding', 'Longer bind.', { eff: { stun: 1.5 } }], ['Lash Volley', '+2 lashes.', { n: 2, spread: 0.4 }])],
      ps: [PS('bt_beast', 'Beast Lore', '🐾', { petAtk: 0.06 }), PS('bt_whip', 'Whipcraft', '➰', { k_melee: 0.05 })] },
    { up: [U('rally', ['War Rally', '+40% stronger.', { buff: 1.4 }], ['Lasting Rally', '60% longer.', { dur: 1.6 }]),
      U('mend_beasts', ['Rejuvenate', '+50% healing.', { pow: 1.5 }], ['Swift Mend', '40% shorter cooldown.', { cd: 0.6 }]),
      U('primal_roar', ['Deafening Roar', 'Longer stun, +20% area.', { eff: { stun: 1 }, r: 1.2 }], ['Savage Roar', 'Triple damage and weakens.', { pow: 3, eff: { weaken: 4 } }])],
      ps: [PS('bt_hide', 'Thick Pelts', '🦬', { petHp: 0.06 }), PS('bt_hp', 'Wild Vigour', '❤️', { hp: 0.04 })] },
    { up: [U('beast_fury', ['Frenzy', '+40% stronger.', { buff: 1.4 }], ['Endless Fury', '50% longer.', { dur: 1.5 }]),
      U('predator_lunge', ['Pounce', '+40% damage.', { pow: 1.4 }], ['Venom Pounce', 'Poisons.', { eff: { poison: 5 } }]),
      U('serpent_whip', ['Hydra Whip', '+2 heads.', { n: 2, spread: 0.35 }], ['Basilisk Whip', 'Petrifies (stun) and slows.', { eff: { stun: 0.8, slow: 2 } }])],
      ps: [PS('bt_earth', 'Earthkin', '⛰️', { el_earth: 0.07 }), PS('bt_spd', 'Run With the Pack', '💨', { spd: 0.03 }), PS('bt_nova', 'Thunder of Hooves', '💢', { k_nova: 0.06 })] },
    { up: [U('pack_leader', ['Alpha', '+30% stronger.', { buff: 1.3 }], ['Pack Tactics', '50% longer, shorter cooldown.', { dur: 1.5, cd: 0.8 }]),
      U('call_of_the_wild', ['Wild Blood', '+40% stronger.', { buff: 1.4 }], ['Long Hunt', '50% longer.', { dur: 1.5 }])],
      ps: [PS('bt_def', 'Hardened Hide', '🛡️', { def: 0.05 }), PS('bt_drain', 'Blood Bond', '🩸', { drain: 0.01 }), PS('bt_dur', 'Lingering Venom', '⏳', { effDur: 0.1 })] },
    { up: [U('wild_hunt', ['Endless Hunt', '+2 waves.', { hits: 2 }], ['Shadow Hunt', 'Becomes dark and steals life.', { element: 'dark', eff: { drain: 0.15 } }]),
      U('trample', ['Earthquake Herd', '+2 waves.', { hits: 2 }], ['Wide Charge', '+35% area.', { r: 1.35 }]),
      U('whip_cyclone', ['Tornado Whip', '+2 spins, +15% area.', { hits: 2, r: 1.15 }], ['Barbed Cyclone', 'Poisons.', { eff: { poison: 4 } }]),
      U('thorn_lash', ['Bramble Whip', 'More poison, +25% damage.', { eff: { poison: 3 }, pow: 1.25 }], ['Root Snare', 'Roots (stun).', { eff: { stun: 1 } }])],
      ps: [PS('bt_cd', 'Instinct', '⏱️', { cdr: 0.03 }), PS('bt_atk', 'Predator', '🐆', { atk: 0.03 })] },
    { up: [U('stampede', ['Thunderous Herd', '+2 waves.', { hits: 2 }], ['Spirit Herd', 'Becomes light, +20% damage.', { element: 'light', pow: 1.2 }]),
      U('spirit_stampede', ['Ancestral Herd', '+2 waves.', { hits: 2 }], ['Earthshatter', '+40% damage.', { pow: 1.4 }])],
      ps: [PS('bt_alpha', 'Alpha Presence', '👑', { petAtk: 0.06, petHp: 0.03 })] },
    { keys: [KP('bk_bond', 'Alpha Bond', '🐺', { petAtk: 0.5, petHp: 0.4, atk: -0.1 }, 'Beasts deal +50% damage and have +40% HP; your own attack -10%.'),
      KP('bk_heart', 'Wild Heart', '❤️‍🔥', { lowHp: 0.4, drain: 0.05 }, 'Below half HP: +40% attack. Always +5% lifesteal.'),
      KP('bk_echo', 'Hunter\'s Echo', '🔁', { echo: 0.22 }, 'Skills have a 22% chance to strike again for free.'),
      KP('bk_flow', 'Primal Flow', '🌊', { free: 4 }, 'Every 4th skill costs no MP and has no cooldown.')] },
  ],
  summoner: [
    { up: [U('summon_wolf', ['Dire Spirit', '+50% damage.', { pow: 1.5 }], ['Pack Call', '+1 wolf.', { n: 1 }]),
      U('spirit_bolt', ['Spirit Lance', 'Pierces, +20% damage.', { pierce: true, pow: 1.2 }], ['Spirit Spread', '+2 bolts.', { n: 2, spread: 0.35 }])],
      ps: [PS('st_bond', 'Spirit Bond', '👻', { petAtk: 0.06 }), PS('st_dur', 'Lingering Souls', '⏳', { sumDur: 0.08 })] },
    { up: [U('summon_imp', ['Imp Lord', '+50% damage, lasts longer.', { pow: 1.5, dur: 1.2 }], ['Imp Trio', '+2 imps.', { n: 2 }]),
      U('summon_golem', ['Iron Guardian', '+60% HP.', { hpMul: 1.6 }], ['Twin Guardians', '+1 guardian.', { n: 1 }]),
      U('summon_wisp', ['Radiant Wisp', '+60% healing power.', { pow: 1.6 }], ['Lingering Wisp', '80% longer.', { dur: 1.8 }])],
      ps: [PS('st_hp', 'Ectoplasm', '❤️', { petHp: 0.06 }), PS('st_mp', 'Soul Reservoir', '💧', { mp: 0.05 })] },
    { up: [U('soul_link', ['Deep Link', '+40% stronger.', { buff: 1.4 }], ['Swift Link', '40% shorter cooldown.', { cd: 0.6 }]),
      U('summon_raven', ['Thunderbirds', '+40% damage.', { pow: 1.4 }], ['Murder of Crows', '+2 ravens.', { n: 2 }]),
      U('summon_skeletons', ['Bone Knights', 'Tougher and +20% damage.', { hpMul: 1.6, pow: 1.2 }], ['Bone Horde', '+2 skeletons.', { n: 2 }])],
      ps: [PS('st_dark', 'Gravecraft', '🌑', { el_dark: 0.07 }), PS('st_light', 'Lightbinding', '✨', { el_light: 0.07 }), PS('st_bolt', 'Spirit Bolts', '➶', { k_proj: 0.05 })] },
    { up: [U('spirit_ward', ['Greater Ward', '+40% stronger.', { buff: 1.4 }], ['Long Ward', '60% longer.', { dur: 1.6 }]),
      U('soul_chains', ['Soul Shackles', 'Longer bind.', { eff: { stun: 1 } }], ['Chain Volley', '+2 chains.', { n: 2, spread: 0.4 }])],
      ps: [PS('st_def', 'Veilward', '🛡️', { def: 0.05 }), PS('st_hp2', 'Soul Armour', '💜', { hp: 0.04 }), PS('st_cost', 'Pact Efficiency', '♻️', { mpcost: 0.04 })] },
    { up: [U('summon_treant', ['Elder Treant', 'Tougher, +30% damage.', { hpMul: 1.5, pow: 1.3 }], ['Grove Guardians', '+1 treant.', { n: 1 }]),
      U('void_rift', ['Abyssal Rift', '+40% area.', { r: 1.4 }], ['Rift Storm', '+3 pulses.', { hits: 3 }]),
      U('wraith_storm', ['Banshee Storm', '+3 waves.', { hits: 3 }], ['Fear Wraiths', 'Terrifies (stun).', { eff: { stun: 0.8 } }]),
      U('grave_bolt', ['Tomb Bolts', '+2 bolts.', { n: 2 }], ['Grave Hunger', 'Much more life drain.', { eff: { drain: 0.3 } }])],
      ps: [PS('st_cd', 'Ritual Haste', '⏱️', { cdr: 0.03 }), PS('st_sdur', 'Bound Spirits', '🔗', { sumDur: 0.08 })] },
    { up: [U('summon_drake', ['Ancient Drake', '+40% damage.', { pow: 1.4 }], ['Brood', '+1 drake at 75% damage.', { n: 1, pow: 0.75 }]),
      U('empower_spirits', ['Overcharge', '+40% stronger.', { buff: 1.4 }], ['Sustained Power', '80% longer.', { dur: 1.8 }]),
      U('eclipse_legion', ['Endless Legion', '+2 knights.', { n: 2 }], ['Eclipse Knights', 'Tougher, +40% damage.', { pow: 1.4, hpMul: 1.4 }])],
      ps: [PS('st_eff', 'Curse Weaver', '⏳', { effDur: 0.1 })] },
    { keys: [KP('sk_legion', 'Legion Master', '💀', { sumDur: 0.6, petAtk: 0.25 }, 'Summons last 60% longer and deal +25% damage.'),
      KP('sk_pact', 'Soul Pact', '🩸', { petAtk: 0.5, hp: -0.2 }, 'Summons and beasts deal +50% damage; you have -20% max HP.'),
      KP('sk_echo', 'Spirit Echo', '🔁', { echo: 0.25 }, 'Skills have a 25% chance to cast again for free.'),
      KP('sk_flow', 'Endless Pact', '🌊', { free: 4 }, 'Every 4th skill costs no MP and has no cooldown.')] },
  ],
};
// flatten into nodes: enhanced (5 ranks), two exclusive choices (1 rank each), passives, key passives
const TREE_NODES = {}; // cls -> [{id, tier, kind, ...}]
const buildTreeNodes = cls => {
  const out = TREE_NODES[cls] = [];
  TREE_DEF[cls].forEach((c, tier) => {
    for (const u of c.up || []) {
      if (!SKILLS[u.skill]) continue;
      const base = `${cls}_${u.skill}`;
      out.push({ id: base + '_e', tier, kind: 'enh', skill: u.skill, max: 5, name: `Enhanced ${SKILLS[u.skill].name}`, icon: SKILLS[u.skill].icon });
      for (const [k, [nm, desc, mod]] of [['a', u.A], ['b', u.B]]) out.push({ id: base + '_' + k, tier, kind: 'choice', skill: u.skill, max: 1, name: nm, desc, mod, needs: base + '_e', other: base + (k === 'a' ? '_b' : '_a'), icon: SKILLS[u.skill].icon });
    }
    for (const p of c.ps || []) out.push(Object.assign({ tier, kind: 'passive' }, p));
    for (const k of c.keys || []) out.push(Object.assign({ tier, kind: 'key' }, k));
  });
};
for (const cls in TREE_DEF) buildTreeNodes(cls);
const treeNode = id => { for (const cls in TREE_NODES) { const n = TREE_NODES[cls].find(x => x.id === id); if (n) return n; } return null; };
const treeOf = () => { P.tree = P.tree || {}; return P.tree; };
const treePtsTotal = () => Math.max(0, (P.lv || 1) - 1) + (P.treeBonus || 0) + (P.xt ? 99999 : 0);
const treeSpent = () => Object.values(treeOf()).reduce((a, b) => a + b, 0);
const treeSpentBelow = tier => (TREE_NODES[P.cls] || []).filter(n => n.tier < tier).reduce((a, n) => a + (treeOf()[n.id] || 0), 0);
// all of the player's tree mods, cached until the tree changes
let _treeCache = null, _treeKey = '';
function treeMods() {
  const T = treeOf(), key = P.cls + JSON.stringify(T);
  if (key === _treeKey && _treeCache) return _treeCache;
  const m = { stat: {}, skill: {} };
  for (const n of TREE_NODES[P.cls] || []) {
    const r = T[n.id] || 0; if (!r) continue;
    if (n.kind === 'passive' || n.kind === 'key') for (const k in n.eff) m.stat[k] = (m.stat[k] || 0) + n.eff[k] * r;
    if (n.kind === 'enh') (m.skill[n.skill] = m.skill[n.skill] || { pow: 1, mods: [] }).pow *= 1 + 0.08 * r;
    if (n.kind === 'choice') (m.skill[n.skill] = m.skill[n.skill] || { pow: 1, mods: [] }).mods.push(n.mod);
  }
  _treeKey = key; _treeCache = m; return m;
}
function applySkillMod(o, mod) {
  for (const k in mod) {
    const v = mod[k];
    if (k === 'element' || k === 'pierce' || k === 'party' || k === 'execute') o[k] = v;
    else if (k === 'n' || k === 'hits' || k === 'invuln') o[k] = (o[k] || (k === 'invuln' ? 0 : 1)) + v;
    else if (k === 'blinks') o.blinks = (o.blinks || 1) + v;
    else if (k === 'explode') o.explode = (o.explode || 0) + v;
    else if (k === 'powAdd') o.pow = Math.max(o.pow || 0, v);
    else if (k === 'spread') o.spread = Math.max(o.spread || 0, v);
    else if (k === 'eff') { o.eff = Object.assign({}, o.eff); for (const e in v) o.eff[e] = (o.eff[e] || 0) + v[e]; }
    else if (k === 'buff') { if (o.buff) { o.buff = Object.assign({}, o.buff); for (const b in o.buff) o.buff[b] *= v; } }
    else if (k === 'delay') o.delay = (o.delay || 0.15) * v;
    else if (typeof o[k] === 'number' || k in { pow: 1, cd: 1, mp: 1, r: 1, dur: 1, dist: 1, speed: 1, size: 1, arc: 1, life: 1, hpMul: 1 }) o[k] = (o[k] ?? (k === 'hpMul' ? 1 : 0)) * v;
  }
  return o;
}
// the upgraded version of a skill for the player
function treeSkill(id, o) {
  if (!P || !P.tree) return o;
  const base = SKILLS[id] && SKILLS[id].chainOf ? SKILLS[id].chainOf : id;
  const sm = treeMods().skill[base]; const st = treeMods().stat;
  if (sm) { o.pow = (o.pow || 0) * sm.pow; for (const mod of sm.mods) applySkillMod(o, base === id ? mod : { pow: mod.pow, element: mod.element, eff: mod.eff }); }
  if (st.effDur && o.eff) { o.eff = Object.assign({}, o.eff); for (const e in o.eff) if (e !== 'drain' && e !== 'knock') o.eff[e] *= 1 + st.effDur; }
  return o;
}
// extra damage from element/skill-type passives
function treeDmgMult(sk) {
  if (!P || !P.tree) return 1;
  const st = treeMods().stat, el = sk.element && sk.element !== 'none' ? sk.element : (sk.school === 'arcane' || (!sk.element && sk.cls === 'mage') ? 'arcane' : null);
  let m = 1 + (st['k_' + sk.kind] || 0) + (el ? (st['el_' + el] || 0) + (st.elAll || 0) : 0);
  return m;
}
{
  // upgraded numbers everywhere the game asks for a skill's stats (cooldowns, MP, casting)
  const _sa = skillAt;
  skillAt = function (id, lv) {
    const o = _sa.apply(this, arguments);
    const S = SKILLS[id], b = S && (S.chainOf ? SKILLS[S.chainOf] : S);
    return b && P && b.cls === P.cls ? treeSkill(id, o) : o;
  };
  // tree passives join the talent modifiers
  const _pm = playerMods;
  playerMods = function () {
    const m = _pm.apply(this, arguments); if (!P || !P.tree) return m;
    const st = treeMods().stat;
    for (const k of ['atk', 'def', 'hp', 'mp', 'crit', 'aspd', 'spd', 'cdr', 'mpcost', 'drain', 'petAtk', 'petHp', 'sumDur']) if (st[k]) m[k] = (m[k] || 0) + st[k];
    return m;
  };
  // Rage-style passives: more attack below half HP
  const _ps = pStats;
  pStats = function (p = P) {
    const s = _ps.apply(this, arguments); if (p !== P || !P.tree) return s;
    const lh = treeMods().stat.lowHp; if (lh && P.hp < s.maxHp * 0.5) s.atk *= 1 + lh;
    return s;
  };
  const _cs = castSkill;
  castSkill = function (caster, id, lv, aim) {
    if (caster !== P || !P.tree) return _cs.apply(this, arguments);
    const S = SKILLS[id], b = S && (S.chainOf ? SKILLS[S.chainOf] : S);
    let r;
    // summons read their definition directly, so hand them the upgraded one for this cast
    if (S && b && b.cls === P.cls && ['summon', 'sumbuff'].includes(S.kind) && treeMods().skill[id]) {
      const up = treeSkill(id, Object.assign({}, S));
      if (up.n) up.n = Math.round(up.n);
      SKILLS[id] = up; try { r = _cs.apply(this, arguments); } finally { SKILLS[id] = S; }
    } else r = _cs.apply(this, arguments);
    // echo: a free second cast
    const echo = treeMods().stat.echo;
    if (echo && !castSkill._echoing && S && S.kind !== 'buff' && S.kind !== 'petbuff' && S.kind !== 'sumbuff' && S.kind !== 'summon' && Math.random() < echo) {
      G.pending.push({ t: 0.3, fn: () => { castSkill._echoing = true; try { UI.float(P.x, P.y + 2.6, P.z, '🔁 Echo!', '#c8b8ff'); _cs.call(this, P, id, lv, { ang: P.rot, x: aim.x, z: aim.z }); } finally { castSkill._echoing = false; } } });
    }
    return r;
  };
  // "every Nth skill is free"
  const _us = useSlot;
  useSlot = function (i) {
    const id = P.slots[i], cd0 = id ? (P.cds[id] || 0) : 0, mp0 = P.mp;
    const r = _us.apply(this, arguments);
    const fr = P.tree && treeMods().stat.free;
    if (fr && id && (P.cds[id] || 0) > cd0) { P._freeN = (P._freeN || 0) + 1; if (P._freeN >= fr) { P._freeN = 0; P.cds[id] = 0; P.mp = Math.max(P.mp, mp0); UI.float(P.x, P.y + 2.6, P.z, '🌊 Free cast!', '#7fd4ff'); } }
    return r;
  };
}
// fold element/type damage into the spell-power multiplier used by castSkill
{
  const _sm = spellMult;
  spellMult = function (id) { const S = SKILLS[id]; let m = _sm.apply(this, arguments); if (S && P && P.tree) m *= treeDmgMult(skillAt(id, 1)); return m; };
}

// ---------------- the tree UI ----------------
function treeCanAdd(n) {
  const T = treeOf(), r = T[n.id] || 0;
  if (r >= n.max) return 'Maxed';
  if (treeSpent() >= treePtsTotal()) return 'No points';
  if (!P.xt && treeSpentBelow(n.tier) < TREE_GATES[n.tier]) return `Needs ${TREE_GATES[n.tier]} points below`;
  if (n.kind === 'choice') { if (!(T[n.needs] > 0)) return 'Needs the Enhanced rank'; if (T[n.other]) return 'Other upgrade chosen'; }
  if (n.kind === 'key' && (TREE_NODES[P.cls] || []).some(k => k.kind === 'key' && k.id !== n.id && T[k.id])) return 'One key passive only';
  return '';
}
// removing a point must not strand anything above it
function treeCanRemove(n) {
  const T = treeOf(); if (!T[n.id]) return false;
  if (n.kind === 'enh' && T[n.id] === 1 && (T[n.id.replace(/_e$/, '_a')] || T[n.id.replace(/_e$/, '_b')])) return false;
  T[n.id]--;
  let ok = true; if (!P.xt) for (const m of TREE_NODES[P.cls]) if (T[m.id] && treeSpentBelow(m.tier) < TREE_GATES[m.tier]) { ok = false; break; }
  T[n.id]++; return ok;
}
function treeNodeDesc(n) {
  if (n.kind === 'enh') return `+8% damage per rank (+${(treeOf()[n.id] || 0) * 8}% now).${P.skills[n.skill] ? '' : ' <i>(you don\'t know this skill yet)</i>'}`;
  if (n.kind === 'choice') return n.desc;
  if (n.kind === 'key') return n.desc;
  const L = { atk: 'attack', def: 'defence', hp: 'max HP', mp: 'max MP', crit: 'crit chance', aspd: 'attack speed', spd: 'move speed', cdr: 'shorter cooldowns', mpcost: 'cheaper skills', drain: 'lifesteal', petAtk: 'beast & summon damage', petHp: 'beast & summon HP', sumDur: 'summon duration', effDur: 'status-effect duration', lowHp: 'attack below half HP',
    k_melee: 'melee skill damage', k_proj: 'projectile skill damage', k_ground: 'area skill damage', k_nova: 'nova skill damage', k_dash: 'dash skill damage', k_zone: 'field damage', k_blink: 'blink damage', el_fire: 'fire damage', el_water: 'water damage', el_earth: 'earth damage', el_wind: 'wind damage', el_light: 'light damage', el_dark: 'dark damage', el_arcane: 'arcane damage' };
  return Object.entries(n.eff).map(([k, v]) => `+${k === 'crit' || k === 'drain' ? (v * 100).toFixed(1) : Math.round(v * 100)}% ${L[k] || k}`).join(', ') + ' per rank';
}
UI.skillTreeList = function () {
  const d = h('div', 'list streewrap'), T = treeOf(), nodes = TREE_NODES[P.cls] || [], free = treePtsTotal() - treeSpent();
  d.appendChild(h('p', '', `<b>${free}</b> skill-tree point${free === 1 ? '' : 's'} to spend <small class="dim">· ${treeSpent()} spent · 1 point per level. Higher clusters unlock as you spend points lower down. Each skill can take ONE of its two upgrades.</small>`));
  const keySel = nodes.find(n => n.kind === 'key' && T[n.id]);
  const chosen = nodes.filter(n => n.kind === 'choice' && T[n.id]).map(n => `${n.icon} ${n.name}`);
  d.appendChild(h('div', 'baginfo', `🧬 Build: ${keySel ? `<b>${keySel.icon} ${keySel.name}</b>` : '<i>no key passive yet</i>'}${chosen.length ? ' · ' + chosen.join(' · ') : ''}`));
  const refresh = () => { _treeCache = null; UI.openMenu('tree'); };
  const add = n => { const why = treeCanAdd(n); if (why) return UI.msg(why, '#ff9a9a'); T[n.id] = (T[n.id] || 0) + 1; AUDIO.sfx('equip', 0.5); refresh(); };
  const sub = n => { if (!treeCanRemove(n)) return UI.msg('Other points depend on this one.', '#ff9a9a'); T[n.id]--; if (!T[n.id]) delete T[n.id]; refresh(); };
  const nodeBtn = (n, extra = '') => {
    const r = T[n.id] || 0, why = treeCanAdd(n), on = r > 0;
    const wrap = h('div', 'tnode' + (on ? ' on' : '') + (why && !on ? ' locked' : '') + extra);
    const b = this.btn(`<span class="ti">${n.icon}</span><b>${esc(n.name)}</b> <span class="tr">${r}/${n.max}</span><small>${treeNodeDesc(n)}</small>`, () => add(n), 'menuitem');
    if (why && why !== 'Maxed' && !on) b.title = why;
    wrap.appendChild(b);
    if (r && treeCanRemove(n)) wrap.appendChild(this.btn('−', () => sub(n), 'small tminus'));
    return wrap;
  };
  TREE_NAMES.forEach((nm, tier) => {
    const tn = nodes.filter(n => n.tier === tier); if (!tn.length) return;
    const open = treeSpentBelow(tier) >= TREE_GATES[tier];
    const sec = h('div', 'tcluster' + (open ? '' : ' closed'));
    sec.appendChild(h('h3', '', `${nm} <small class="dim">${open ? '' : `🔒 spend ${TREE_GATES[tier] - treeSpentBelow(tier)} more point(s) below`}</small>`));
    const ups = tn.filter(n => n.kind === 'enh');
    for (const e of ups) {
      const g = h('div', 'tgroup'); g.appendChild(nodeBtn(e));
      const ch = h('div', 'tchoices');
      for (const c of tn.filter(n => n.kind === 'choice' && n.needs === e.id)) ch.appendChild(nodeBtn(c, ' tchoice'));
      g.appendChild(ch); sec.appendChild(g);
    }
    const ps = tn.filter(n => n.kind === 'passive' || n.kind === 'key');
    if (ps.length) { const pg = h('div', 'tpass'); for (const p of ps) pg.appendChild(nodeBtn(p, p.kind === 'key' ? ' tkey' : '')); sec.appendChild(pg); }
    d.appendChild(sec);
  });
  const cost = Math.round(200 + P.lv * P.lv * 4);
  d.appendChild(this.btn(`↺ Reset skill tree · ${fmtNum(cost)}g`, () => { if (!treeSpent()) return; if (P.gold < cost) return UI.msg('Not enough gold.', '#ff9a9a'); P.gold -= cost; P.tree = {}; UI.msg('Skill tree reset — all points refunded.', '#8fe38f'); refresh(); }, 'small'));
  return d;
};
// ---------------- the tree as a real tree: hubs on a trunk, branches of nodes ----------------
function treeLayout(nodes) {
  const pos = {}, hubs = [], links = [], W = 1000, band = 560, top = 190;
  TREE_NAMES.forEach((nm, tier) => {
    const tn = nodes.filter(n => n.tier === tier); if (!tn.length) return;
    const hy = top + hubs.length * band, hub = { tier, x: W / 2, y: hy, nm };
    hubs.push(hub);
    if (hubs.length > 1) links.push({ a: hubs[hubs.length - 2], b: hub, trunk: true, tier });
    const ups = tn.filter(n => n.kind === 'enh');
    ups.forEach((e, k) => {
      const side = k % 2 ? 1 : -1, row = Math.floor(k / 2), rows = Math.ceil(ups.length / 2);
      const ey = hy + (rows === 1 ? 0 : (row - (rows - 1) / 2) * 280);
      pos[e.id] = { x: W / 2 + side * 190, y: ey };
      links.push({ a: hub, b: pos[e.id], to: e.id });
      tn.filter(n => n.kind === 'choice' && n.needs === e.id).forEach((c, j) => { pos[c.id] = { x: W / 2 + side * 380, y: ey + (j ? 66 : -66) }; links.push({ a: pos[e.id], b: pos[c.id], to: c.id }); });
    });
    const ps = tn.filter(n => n.kind === 'passive' || n.kind === 'key');
    ps.forEach((p, k) => {
      const key = p.kind === 'key', n = ps.length, x = W / 2 + (k - (n - 1) / 2) * (key ? 200 : 92), y = hy + (key ? 120 : 118);
      pos[p.id] = { x, y }; links.push({ a: hub, b: pos[p.id], to: p.id });
    });
  });
  return { pos, hubs, links, H: top + (hubs.length - 1) * band + 260, W };
}
UI.skillTreeTab = function () {
  if (this._treeView === 'list') { const d = this.skillTreeList(); d.insertBefore(this.btn('🌳 Show as a tree', () => { this._treeView = 'tree'; UI.openMenu('tree'); }, 'small'), d.children[2] || null); return d; }
  const d = h('div', 'list streewrap'), T = treeOf(), nodes = TREE_NODES[P.cls] || [], free = treePtsTotal() - treeSpent();
  const refresh = () => { _treeCache = null; UI.openMenu('tree'); };
  const add = n => { const why = treeCanAdd(n); if (why) return UI.msg(why, '#ff9a9a'); T[n.id] = (T[n.id] || 0) + 1; AUDIO.sfx('equip', 0.5); refresh(); };
  const sub = n => { if (!treeCanRemove(n)) return UI.msg('Other points depend on this one.', '#ff9a9a'); T[n.id]--; if (!T[n.id]) delete T[n.id]; refresh(); };
  d.appendChild(h('p', '', `<b>${free}</b> skill-tree point${free === 1 ? '' : 's'} to spend <small class="dim">· ${treeSpent()} spent · 1 per level. Tap a node to see it, tap again to add a point. Branches higher up unlock as you spend points lower down; each skill takes ONE of its two upgrades.</small>`));
  const keySel = nodes.find(n => n.kind === 'key' && T[n.id]), chosen = nodes.filter(n => n.kind === 'choice' && T[n.id]).map(n => `${n.icon} ${n.name}`);
  d.appendChild(h('div', 'baginfo', `🧬 Build: ${keySel ? `<b>${keySel.icon} ${keySel.name}</b>` : '<i>no key passive yet</i>'}${chosen.length ? ' · ' + chosen.join(' · ') : ''}`));
  // the selected node's card
  const sel = nodes.find(n => n.id === this._treeSel);
  const card = h('div', 'tcard');
  if (sel) {
    const r = T[sel.id] || 0, why = treeCanAdd(sel);
    const kindLbl = { enh: 'Skill rank', choice: 'Skill upgrade — pick one of two', passive: 'Passive', key: 'Key passive — pick one' }[sel.kind];
    card.innerHTML = `<span class="ti big">${sel.icon}</span><div><b>${esc(sel.name)}</b> <span class="tr">${r}/${sel.max}</span><small class="dim">${kindLbl} · ${TREE_NAMES[sel.tier]}</small><small>${treeNodeDesc(sel)}</small>${why && why !== 'Maxed' ? `<small class="warn">🔒 ${why}</small>` : ''}</div>`;
    const acts = h('div', 'acts');
    acts.appendChild(this.btn('＋ Add point', () => add(sel), why ? 'small' : 'gold small'));
    if (r && treeCanRemove(sel)) acts.appendChild(this.btn('－ Remove', () => sub(sel), 'small'));
    card.appendChild(acts);
  } else card.innerHTML = '<div><small class="dim">Select a node to see what it does.</small></div>';
  d.appendChild(card);
  // the tree itself
  const L = treeLayout(nodes), wrap = h('div', 'ttree');
  wrap.style.height = (L.H * 0.6) + 'px';
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${L.W} ${L.H}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.classList.add('tlines');
  for (const l of L.links) {
    const lit = l.trunk ? treeSpentBelow(l.tier) >= TREE_GATES[l.tier] : (T[l.to] || 0) > 0;
    const path = document.createElementNS(NS, 'path'), mx = (l.a.x + l.b.x) / 2;
    path.setAttribute('d', l.trunk ? `M${l.a.x},${l.a.y} L${l.b.x},${l.b.y}` : `M${l.a.x},${l.a.y} C${mx},${l.a.y} ${mx},${l.b.y} ${l.b.x},${l.b.y}`);
    path.setAttribute('class', (l.trunk ? 'trunk' : 'branch') + (lit ? ' lit' : ''));
    svg.appendChild(path);
  }
  wrap.appendChild(svg);
  const place = (el, x, y) => { el.style.left = (x / L.W * 100) + '%'; el.style.top = (y / L.H * 100) + '%'; };
  for (const hb of L.hubs) {
    const open = treeSpentBelow(hb.tier) >= TREE_GATES[hb.tier];
    const e = h('div', 'thub' + (open ? ' open' : ''), `<span>${TREE_NAMES[hb.tier].split(' ')[0]}</span><small>${TREE_NAMES[hb.tier].split(' ').slice(1).join(' ')}${open ? '' : ` · 🔒${TREE_GATES[hb.tier]}`}</small>`);
    place(e, hb.x, hb.y); wrap.appendChild(e);
  }
  for (const n of nodes) {
    const p = L.pos[n.id]; if (!p) continue;
    const r = T[n.id] || 0, why = treeCanAdd(n);
    const b = h('button', `tn tn-${n.kind}` + (r ? ' on' : '') + (r >= n.max ? ' max' : '') + (!r && why && why !== 'No points' ? ' locked' : '') + (!r && !why ? ' avail' : '') + (this._treeSel === n.id ? ' sel' : ''), `<span class="ti">${n.icon}</span><i>${r}/${n.max}</i><em>${esc(n.name)}</em>`);
    b.dataset.nav = 1; b.title = `${n.name} — ${treeNodeDesc(n).replace(/<[^>]+>/g, '')}`;
    b.onclick = () => { if (this._treeSel === n.id) { if (!treeCanAdd(n)) add(n); else UI.msg(treeCanAdd(n), '#ff9a9a'); } else { this._treeSel = n.id; refresh(); } };
    place(b, p.x, p.y); wrap.appendChild(b);
  }
  const sc = h('div', 'ttreescroll'); sc.appendChild(wrap); d.appendChild(sc);
  const cost = Math.round(200 + P.lv * P.lv * 4), row = h('div', 'acts');
  row.appendChild(this.btn('☰ Show as a list', () => { this._treeView = 'list'; UI.openMenu('tree'); }, 'small'));
  row.appendChild(this.btn(`↺ Reset skill tree · ${fmtNum(cost)}g`, () => { if (!treeSpent()) return; if (P.gold < cost) return UI.msg('Not enough gold.', '#ff9a9a'); P.gold -= cost; P.tree = {}; UI.msg('Skill tree reset — all points refunded.', '#8fe38f'); refresh(); }, 'small'));
  d.appendChild(row);
  return d;
};
{
  const _mt = UI.menuTabs; UI.menuTabs = function () { const t = _mt.call(this); const i = t.findIndex(x => x[0] === 'skills'); t.splice(i + 1, 0, ['tree', '🌳 Skill Tree']); return t; };
  const _om = UI.openMenu;
  UI.openMenu = function (tab) {
    if (tab === 'tree') { this.open(`${esc(P.name)}`, this.skillTreeTab(), { tabs: this.menuTabs(), tab: 'tree', wide: true, pause: true, id: 'menu' }); this.curTab = tab; return; }
    return _om.apply(this, arguments);
  };
}
