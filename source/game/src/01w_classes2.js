// ============================================================================
//  CLASSES II — Alchemist, Shadowblade, Assassin and Chronomancer: stats,
//  weapons, skills, chains, ultimates, Eclipse arts, talents, prestige paths
//  and armour lines. Mechanics live in 04k, outfits in 03k2, skill trees and
//  stories in 06zzz.
// ============================================================================
const NEW_CLASSES = ['alchemist', 'shadowblade', 'assassin', 'chronomancer'];
Object.assign(CLASSES, {
  alchemist: {
    name: 'Alchemist', icon: '⚗️', desc: 'Throws volatile flasks, floods the ground with gas and builds clockwork turrets and a golem. Set gas alight with fire for a huge blast. Potions heal you 50% more.',
    base: { vit: 6, str: 2, agi: 5, int: 8 }, grow: { vit: 2, str: 0, agi: 2, int: 2 },
    attack: 'bolt', range: 15, cd: 0.7, outfit: 0x6a4a2c, accent: 0xd89a3a, weaponType: 'flask',
    pool: ['acid_flask', 'miasma', 'clock_turret', 'volatile_flask', 'healing_draught', 'frost_flask'],
  },
  shadowblade: {
    name: 'Shadowblade', icon: '🌒', desc: 'Wields a cursed katana. Blinks behind enemies, splits into shadow clones that copy your attacks, and drinks life with every cut. Hits harder when badly hurt.',
    base: { vit: 6, str: 7, agi: 6, int: 2 }, grow: { vit: 2, str: 2, agi: 2, int: 0 },
    attack: 'melee', range: 2.8, cd: 0.5, outfit: 0x241c34, accent: 0xa02a4a, weaponType: 'katana',
    pool: ['umbral_slash', 'shadow_blink', 'shadow_clone', 'crimson_drain', 'night_wave', 'blood_pact'],
  },
  assassin: {
    name: 'Assassin', icon: '🗡️', desc: 'Twin daggers, thrown knives and poison. Strike from stealth or from behind for bonus damage, build combo points with every hit, then spend them on a finisher.',
    base: { vit: 5, str: 4, agi: 9, int: 3 }, grow: { vit: 1, str: 1, agi: 4, int: 0 },
    attack: 'melee', range: 2.2, cd: 0.36, outfit: 0x35404a, accent: 0x4ac08a, weaponType: 'twindaggers',
    pool: ['twin_fangs', 'knife_fan', 'vanish', 'eviscerate', 'venom_coat', 'ambush_step'],
  },
  chronomancer: {
    name: 'Chronomancer', icon: '⏳', desc: 'Bends time: slow or stop enemies, rewind your own wounds, and repeat your last spell for free. Every spell you cast shortens your other cooldowns.',
    base: { vit: 5, str: 1, agi: 5, int: 10 }, grow: { vit: 1, str: 0, agi: 1, int: 4 },
    attack: 'bolt', range: 16, cd: 0.65, outfit: 0x1e3350, accent: 0xe0c070, weaponType: 'hourglass',
    pool: ['time_bolt', 'slow_field', 'rewind', 'echo_cast', 'haste', 'sand_burst'],
  },
});
// ---------------- class-only weapons ----------------
const NEW_WEAPONS = {
  flask: { icon: '⚗️', label: 'Flask Bandolier', atk: 0.85, kind: 'proj', hold: 'throw', cd: 0.7, range: 14, speed: 20, size: 0.34, col: [0.55, 1, 0.35], explode: 1.8, eff: { poison: 3 }, effChance: 0.35, desc: 'Lobs bursting flasks that may poison.', names: ['Cracked Vials', 'Flask Bandolier', 'Acid Vials', 'Volatile Set', 'Quicksilver Flasks', 'Dragon\'s Bile', 'Philosopher\'s Set', 'Seraph Vials', 'Void Vials'] },
  handcannon: { icon: '💣', label: 'Hand Cannon', atk: 1.7, kind: 'proj', hold: 'cast', cd: 1.05, range: 20, speed: 40, size: 0.4, element: 'fire', explode: 1.6, desc: 'Slow, booming shots. Sets gas clouds alight.', names: ['Fire Lance', 'Hand Cannon', 'Blunderbuss', 'Thunder Mouth', 'Grapeshot', 'Dragon Cannon', 'Titan Mortar', 'Seraph Cannon', 'Void Cannon'] },
  injector: { icon: '💉', label: 'Injector', atk: 0.9, kind: 'thrust', range: 3.2, cd: 0.5, knock: 0.5, eff: { poison: 5 }, effChance: 0.7, desc: 'A brass syringe-lance. Most stabs poison.', names: ['Needle', 'Injector', 'Plague Lance', 'Serum Spike', 'Venom Pump', 'Dragon Injector', 'Panacea Lance', 'Seraph Injector', 'Void Injector'] },
  wrench: { icon: '🔧', label: 'Great Wrench', atk: 1.15, kind: 'melee', range: 2.5, cd: 0.62, arc: 1.2, knock: 2, eff: { stun: 0.8 }, effChance: 0.25, desc: 'Can stun. Swinging it near your turrets and golem repairs them.', names: ['Spanner', 'Great Wrench', 'Pipe Wrench', 'Clockbreaker', 'Mainspring', 'Dragon Wrench', 'Titan Wrench', 'Seraph Wrench', 'Void Wrench'] },
  nodachi: { icon: '⚔️', label: 'Cursed Nodachi', atk: 1.45, kind: 'melee', range: 3.6, cd: 0.82, arc: 1.5, knock: 2, element: 'dark', drain: 0.08, desc: 'Two-handed. Long dark sweeps that steal 8% life.', names: ['Long Tachi', 'Nodachi', 'Mourning Blade', 'Widowmaker', 'Blackmoon', 'Dragon Nodachi', 'Night\'s End', 'Seraph Nodachi', 'Void Nodachi'] },
  kusarigama: { icon: '⛓️', label: 'Kusarigama', atk: 0.95, kind: 'boomerang', hold: 'throw', cd: 0.72, range: 9, speed: 24, size: 0.5, element: 'dark', eff: { slow: 2 }, effChance: 0.5, desc: 'A sickle on a chain: cuts on the way out and back, may slow.', names: ['Sickle & Chain', 'Kusarigama', 'Hooked Chain', 'Gallows Hook', 'Shade Sickle', 'Dragon Sickle', 'Eclipse Chain', 'Seraph Sickle', 'Void Sickle'] },
  twindaggers: { icon: '🗡️', label: 'Twin Daggers', atk: 0.5, kind: 'melee', range: 2.1, cd: 0.36, arc: 1.0, hits: 2, knock: 0.3, crit: 0.1, desc: 'One in each hand. Two quick stabs, +10% crit.', names: ['Paired Knives', 'Twin Daggers', 'Twin Dirks', 'Night & Day', 'Viper Pair', 'Dragon Fangs', 'Gemini', 'Seraph Pair', 'Void Pair'] },
  shuriken: { icon: '✴️', label: 'Shuriken', atk: 0.55, kind: 'proj', hold: 'throw', cd: 0.3, range: 14, speed: 36, size: 0.24, pierce: true, col: [0.8, 0.9, 1], desc: 'Rapid throwing stars that pierce.', names: ['Iron Stars', 'Shuriken', 'Hira Stars', 'Storm Stars', 'Moon Stars', 'Dragon Stars', 'Comet Stars', 'Seraph Stars', 'Void Stars'] },
  hiddenblade: { icon: '🔪', label: 'Hidden Blades', atk: 0.72, kind: 'melee', range: 1.9, cd: 0.32, arc: 0.8, knock: 0.2, crit: 0.08, backstab: 0.3, eff: { poison: 4 }, effChance: 0.3, desc: 'Wrist blades. +30% damage from behind; may poison.', names: ['Sleeve Spike', 'Hidden Blades', 'Wrist Fangs', 'Silent Edge', 'Whisper', 'Dragon Talon', 'Last Word', 'Seraph Talon', 'Void Talon'] },
  hourglass: { icon: '⏳', label: 'Hourglass', atk: 0.95, kind: 'proj', hold: 'cast', cd: 0.65, range: 17, speed: 24, size: 0.4, col: [1, 0.86, 0.45], eff: { slow: 2 }, effChance: 0.5, desc: 'Streams of golden sand that often slow.', names: ['Sand Timer', 'Hourglass', 'Dune Glass', 'Hourkeeper', 'Glass of Days', 'Dragon Glass', 'Aeon Glass', 'Seraph Glass', 'Void Glass'] },
  pendulum: { icon: '🕰️', label: 'Pendulum', atk: 1.05, kind: 'boomerang', hold: 'throw', cd: 0.85, range: 12, speed: 20, size: 0.55, element: 'light', desc: 'A heavy brass weight that swings out and back.', names: ['Plumb Bob', 'Pendulum', 'Clock Weight', 'Metronome', 'Grand Pendulum', 'Dragon Pendulum', 'Aeon Pendulum', 'Seraph Pendulum', 'Void Pendulum'] },
  chronoblade: { icon: '🗡️', label: 'Minute Hand', atk: 1.0, kind: 'melee', range: 3.0, cd: 0.58, arc: 1.2, knock: 1, element: 'light', eff: { slow: 2 }, effChance: 0.4, desc: 'A sword made from a great clock\'s hand. May slow.', names: ['Second Hand', 'Minute Hand', 'Hour Hand', 'Tower Hand', 'Noonblade', 'Dragon Hour', 'Aeon Hand', 'Seraph Hand', 'Void Hand'] },
};
Object.assign(WEAPON_DEFS, NEW_WEAPONS);
for (const k in NEW_WEAPONS) { const W = NEW_WEAPONS[k]; WEAPON_NAMES[k] = W.names; WEAPON_ATTACK[k] = { attack: 'custom', range: W.range || 3, cd: W.cd }; }
Object.assign(CLASS_WEAPONS, {
  alchemist: ['flask', 'handcannon', 'injector', 'wrench', 'crossbow', 'lantern', 'censer', 'mace', 'wand'],
  shadowblade: ['katana', 'nodachi', 'kusarigama', 'twinblades', 'scythe', 'rapier', 'runeblade', 'chakram', 'sword'],
  assassin: ['twindaggers', 'dagger', 'hiddenblade', 'shuriken', 'knives', 'claws', 'blowgun', 'twinblades', 'chakram'],
  chronomancer: ['hourglass', 'pendulum', 'chronoblade', 'staff', 'orb', 'tome', 'scepter', 'scythe', 'wand'],
});
// ---------------- skills ----------------
// kinds added by these classes (see 04k): zone, blink, rewind, repeat, mark, refresh
// flags: gas (fire sets it off), finisher (spends combo points), stealth (buff)
const NEW_SKILLS = {
  alchemist: {
    acid_flask: { name: 'Acid Flask', kind: 'proj', mp: 8, cd: 3, pow: 1.9, n: 1, speed: 20, explode: 2.6, element: 'earth', eff: { poison: 4, weaken: 3 }, icon: '🧪', desc: 'A flask that splashes acid: poisons and weakens.' },
    miasma: { name: 'Miasma', kind: 'zone', gas: true, mp: 14, cd: 9, pow: 0.45, r: 3.6, range: 14, dur: 7, element: 'earth', eff: { poison: 3 }, icon: '☁️', desc: 'A lingering poison cloud. Any fire sets the gas off in a big explosion.' },
    clock_turret: { name: 'Clockwork Turret', kind: 'summon', mp: 20, cd: 12, sum: 'clock_turret', n: 1, dur: 25, pow: 0.6, hpMul: 1.6, icon: '⚙️', desc: 'Bolt down a turret that fires on its own for 25s.' },
    volatile_flask: { name: 'Volatile Flask', kind: 'proj', mp: 12, cd: 5, pow: 2.5, n: 1, speed: 19, explode: 3, element: 'fire', eff: { burn: 3 }, icon: '🧨', desc: 'Explodes in flame, and ignites any gas it touches.' },
    healing_draught: { name: 'Healing Draught', kind: 'heal', mp: 18, cd: 14, pow: 1.9, icon: '🍶', desc: 'Drink and share a restoring brew.' },
    frost_flask: { name: 'Frost Flask', kind: 'proj', mp: 10, cd: 6, pow: 1.6, n: 1, speed: 20, explode: 3, element: 'water', eff: { slow: 4, stun: 0.5 }, icon: '🧊', desc: 'Bursts into freezing vapour that slows a group.' },
    flask_barrage: { name: 'Flask Barrage', kind: 'proj', mp: 18, cd: 8, pow: 1.3, n: 4, spread: 0.7, speed: 20, explode: 2, element: 'earth', eff: { poison: 3 }, book: true, chain: ['fb2_spark', 'fb2_boom'], icon: '🫙', desc: 'Throws a fan of four flasks.' },
    oil_slick: { name: 'Oil Slick', kind: 'zone', gas: true, mp: 12, cd: 10, pow: 0.15, r: 4.5, range: 14, dur: 9, eff: { slow: 2 }, book: true, icon: '🛢️', desc: 'A wide slick that slows enemies. Fire sets it ablaze.' },
    caustic_ray: { name: 'Caustic Spray', kind: 'melee', mp: 10, cd: 5, pow: 0.9, r: 5.5, arc: 1.1, hits: 3, element: 'earth', eff: { poison: 4 }, book: true, icon: '💦', desc: 'Sprays acid in a cone three times.' },
    clock_golem: { name: 'Clockwork Golem', kind: 'summon', mp: 38, cd: 34, sum: 'clock_golem', n: 1, dur: 40, pow: 1.1, hpMul: 4, taunt: true, book: true, icon: '🤖', desc: 'Wind up a brass golem that soaks up attacks for 40s.' },
    twin_turrets: { name: 'Twin Turrets', kind: 'summon', mp: 30, cd: 22, sum: 'clock_turret', n: 2, dur: 22, pow: 0.6, hpMul: 1.6, book: true, icon: '🔩', desc: 'Two turrets at once.' },
    overclock: { name: 'Overclock', kind: 'sumbuff', mp: 18, cd: 22, buff: { str: 0.6, aspd: 0.4 }, dur: 10, book: true, icon: '⚡', desc: 'Your machines fire faster and hit 60% harder for 10s.' },
    mutagen: { name: 'Mutagen', kind: 'buff', mp: 18, cd: 26, buff: { str: 0.35, aspd: 0.15, spd: 0.15 }, dur: 12, book: true, icon: '🧬', desc: 'Drink something unwise: +35% attack, faster hands and feet for 12s.' },
    iron_tonic: { name: 'Iron Tonic', kind: 'buff', mp: 16, cd: 24, buff: { def: 0.7 }, dur: 10, party: true, book: true, icon: '🛡️', desc: '+70% defence for you and your machines for 10s.' },
    quicksilver: { name: 'Quicksilver Roll', kind: 'dash', mp: 10, cd: 7, pow: 1.4, dist: 8, invuln: 0.4, eff: { slow: 3 }, book: true, chain: ['qs_slick', 'qs_flash'], icon: '💧', desc: 'Slip away in a splash of quicksilver.' },
    alchemical_fire: { name: 'Alchemist\'s Fire', kind: 'zone', mp: 20, cd: 11, pow: 0.7, r: 3.6, range: 15, dur: 6, element: 'fire', eff: { burn: 2 }, book: true, icon: '🔥', desc: 'Clinging fire that burns on the ground for 6s.' },
    transmute: { name: 'Transmute', kind: 'proj', mp: 16, cd: 9, pow: 3.4, n: 1, speed: 28, pierce: true, element: 'light', eff: { stun: 1.5 }, book: true, icon: '🪙', desc: 'Turns armour to soft gold: heavy damage and a stun.' },
    shock_coil: { name: 'Shock Coil', kind: 'nova', mp: 16, cd: 8, pow: 1.9, r: 5, hits: 2, element: 'wind', eff: { stun: 0.6 }, book: true, chain: ['sc2_arc', 'sc2_storm'], icon: '🌩️', desc: 'A coil on your belt discharges all around you.' },
  },
  shadowblade: {
    umbral_slash: { name: 'Umbral Slash', kind: 'melee', mp: 8, cd: 3.5, pow: 2.2, r: 3.4, arc: 1.7, element: 'dark', chain: ['us_cross', 'us_eclipse'], icon: '🌒', desc: 'A black crescent cut that opens a combo.' },
    shadow_blink: { name: 'Shadow Blink', kind: 'blink', mp: 10, cd: 6, pow: 1.9, r: 2.6, dist: 11, behind: true, invuln: 0.35, element: 'dark', icon: '💨', desc: 'Vanish and reappear behind the nearest enemy you aim at, cutting as you land.' },
    shadow_clone: { name: 'Shadow Clone', kind: 'summon', mp: 20, cd: 16, sum: 'shadow_clone', n: 1, dur: 18, pow: 0.7, mimic: 0.45, icon: '👥', desc: 'A clone of living shadow fights for 18s and copies your attack skills.' },
    crimson_drain: { name: 'Crimson Drain', kind: 'melee', mp: 12, cd: 7, pow: 2.4, r: 3.4, arc: 1.4, element: 'dark', eff: { drain: 0.45 }, icon: '🩸', desc: 'A deep cut that heals you for 45% of the damage.' },
    night_wave: { name: 'Night Wave', kind: 'proj', mp: 10, cd: 5, pow: 1.9, n: 1, speed: 26, pierce: true, size: 0.9, element: 'dark', icon: '🌊', desc: 'A wave of darkness flies from your blade and pierces everything.' },
    blood_pact: { name: 'Blood Pact', kind: 'buff', mp: 10, cd: 24, hpCost: 0.15, buff: { str: 0.45, drain: 0.06 }, dur: 12, icon: '📜', desc: 'Pay 15% of your health: +45% attack and 6% life steal for 12s.' },
    iai_draw: { name: 'Iai Draw', kind: 'dash', mp: 12, cd: 7, pow: 2.8, dist: 10, invuln: 0.3, element: 'dark', book: true, chain: ['ia_return', 'ia_bloom'], icon: '⚔️', desc: 'Draw, pass through everything in a line, sheathe.' },
    thousand_shades: { name: 'Thousand Shades', kind: 'melee', mp: 18, cd: 9, pow: 0.8, r: 3.8, arc: 3, hits: 6, element: 'dark', book: true, icon: '🌀', desc: 'Six cuts from six directions at once.' },
    dusk_field: { name: 'Dusk Field', kind: 'zone', mp: 18, cd: 13, pow: 0.5, r: 4.5, range: 12, dur: 7, element: 'dark', eff: { weaken: 2, drain: 0.1 }, book: true, icon: '🌫️', desc: 'Darkness pools on the ground, weakening enemies and feeding you.' },
    blink_strike: { name: 'Chain Blink', kind: 'blink', mp: 18, cd: 11, pow: 1.5, r: 2.8, dist: 13, behind: true, blinks: 4, invuln: 0.9, element: 'dark', book: true, icon: '✦', desc: 'Blink between up to four enemies, cutting each.' },
    shadow_host: { name: 'Shadow Host', kind: 'summon', mp: 34, cd: 30, sum: 'shadow_clone', n: 3, dur: 14, pow: 0.55, mimic: 0.3, book: true, icon: '👤', desc: 'Three clones at once.' },
    cursed_edge: { name: 'Cursed Edge', kind: 'buff', mp: 16, cd: 22, buff: { crit: 0.25, aspd: 0.25 }, dur: 10, book: true, icon: '🗡️', desc: '+25% crit and attack speed for 10s.' },
    veil_of_night: { name: 'Veil of Night', kind: 'buff', mp: 16, cd: 20, buff: { def: 0.7, spd: 0.2 }, dur: 8, book: true, icon: '🌃', desc: 'Half there: +70% defence and faster for 8s.' },
    soul_rend_cut: { name: 'Soulrend', kind: 'melee', mp: 14, cd: 8, pow: 3.6, r: 3.4, arc: 1.2, element: 'dark', execute: true, book: true, icon: '💀', desc: 'Triple damage to enemies below 30% health.' },
    shadow_bind: { name: 'Shadow Bind', kind: 'ground', mp: 14, cd: 10, pow: 1.2, r: 3.6, range: 14, element: 'dark', eff: { stun: 2, slow: 3 }, book: true, icon: '🕸️', desc: 'Their own shadows hold them for 2s.' },
    blood_moon: { name: 'Blood Moon', kind: 'nova', mp: 20, cd: 11, pow: 2.3, r: 5.5, hits: 2, element: 'dark', eff: { drain: 0.2 }, book: true, icon: '🌕', desc: 'A red ring bursts from you twice, stealing life.' },
    raven_cut: { name: 'Raven Cut', kind: 'proj', mp: 14, cd: 6, pow: 1.1, n: 5, spread: 0.6, speed: 30, pierce: true, element: 'dark', book: true, chain: ['rc_murder', 'rc_dive'], icon: '🐦‍⬛', desc: 'Five raven-shaped cuts fly out in a fan.' },
    last_breath: { name: 'Last Breath', kind: 'heal', mp: 20, cd: 24, pow: 2.4, book: true, icon: '🫁', desc: 'Breathe in the dark and close your wounds.' },
  },
  assassin: {
    twin_fangs: { name: 'Twin Fangs', kind: 'melee', mp: 6, cd: 2.5, pow: 1.1, r: 2.8, arc: 1.3, hits: 2, chain: ['tf_rake', 'tf_coil'], icon: '🐍', desc: 'Two quick stabs that open a combo.' },
    knife_fan: { name: 'Fan of Knives', kind: 'proj', mp: 9, cd: 4, pow: 0.85, n: 6, spread: 0.9, speed: 32, icon: '🔪', desc: 'Six knives in a wide fan.' },
    vanish: { name: 'Vanish', kind: 'buff', mp: 14, cd: 15, buff: { stealth: 1, spd: 0.3 }, dur: 7, icon: '👻', desc: 'Unseen for 7s: enemies lose you and you move faster. Your first strike deals double damage.' },
    eviscerate: { name: 'Eviscerate', kind: 'melee', mp: 10, cd: 5, pow: 2.2, r: 2.8, arc: 1.2, finisher: true, eff: { bleed: 4 }, icon: '🩸', desc: 'Finisher: +35% damage for each combo point spent.' },
    venom_coat: { name: 'Venom Coating', kind: 'buff', mp: 12, cd: 20, buff: { venom: 4, str: 0.15 }, dur: 12, icon: '☠️', desc: 'Every hit poisons and you deal +15% damage for 12s.' },
    ambush_step: { name: 'Ambush Step', kind: 'blink', mp: 9, cd: 7, pow: 1.5, r: 2.4, dist: 10, behind: true, invuln: 0.3, icon: '👣', desc: 'Step behind a target and stab it in the back.' },
    smoke_bomb: { name: 'Smoke Bomb', kind: 'zone', mp: 14, cd: 14, pow: 0.1, r: 4, range: 0, dur: 6, hide: true, eff: { slow: 2, weaken: 2 }, book: true, icon: '💣', desc: 'Smoke that hides you while you stand in it, and slows and weakens enemies.' },
    shadow_dance: { name: 'Blade Flurry', kind: 'melee', mp: 14, cd: 7, pow: 0.65, r: 3, arc: 2.6, hits: 7, book: true, icon: '💃', desc: 'Seven cuts in under a second.' },
    throat_slit: { name: 'Coup de Grâce', kind: 'melee', mp: 14, cd: 9, pow: 2.6, r: 2.6, arc: 1, finisher: true, execute: true, book: true, icon: '⚰️', desc: 'Finisher: triple damage below 30% health, and more per combo point.' },
    poison_knives: { name: 'Viper Knives', kind: 'proj', mp: 10, cd: 5, pow: 1.1, n: 3, spread: 0.25, speed: 34, pierce: true, eff: { poison: 6 }, book: true, chain: ['pk_burst', 'pk_bloom'], icon: '🐍', desc: 'Three piercing knives dripping with venom.' },
    death_mark: { name: 'Death Mark', kind: 'mark', mp: 16, cd: 18, range: 16, dur: 6, frac: 0.4, r: 3, book: true, icon: '🎯', desc: 'Mark an enemy. After 6s it takes 40% of the damage you dealt it again, in a burst.' },
    caltrops: { name: 'Caltrops', kind: 'zone', mp: 10, cd: 11, pow: 0.3, r: 4, range: 12, dur: 9, eff: { slow: 2, bleed: 2 }, book: true, icon: '📌', desc: 'Spikes that cut and slow everything crossing them.' },
    acrobatics: { name: 'Acrobat\'s Roll', kind: 'dash', mp: 7, cd: 5, pow: 0, dist: 7, invuln: 0.5, book: true, chain: ['ac2_fan', 'ac2_dive'], icon: '🤸', desc: 'Tumble out of danger, then strike back.' },
    adrenaline: { name: 'Adrenaline', kind: 'buff', mp: 14, cd: 22, buff: { aspd: 0.4, spd: 0.25, crit: 0.1 }, dur: 9, book: true, icon: '💓', desc: '+40% attack speed, +25% speed and +10% crit for 9s.' },
    cheat_death: { name: 'Cheat Death', kind: 'buff', mp: 16, cd: 26, buff: { def: 0.8 }, dur: 7, book: true, icon: '🃏', desc: 'Not today: +80% defence for 7s.' },
    garrote: { name: 'Garrote', kind: 'melee', mp: 12, cd: 9, pow: 1.5, r: 2.6, arc: 1, eff: { stun: 2, bleed: 5 }, book: true, icon: '🪢', desc: 'Chokes a target for 2s and leaves it bleeding.' },
    rain_of_blades: { name: 'Rain of Blades', kind: 'ground', mp: 18, cd: 10, pow: 0.7, r: 4.5, range: 16, hits: 7, eff: { bleed: 2 }, book: true, icon: '🌧️', desc: 'Throw a bagful of knives into the air and wait.' },
    shadow_double: { name: 'Body Double', kind: 'summon', mp: 20, cd: 24, sum: 'shadow_clone', n: 1, dur: 12, pow: 0.5, hpMul: 2.5, taunt: true, book: true, icon: '🪆', desc: 'A decoy that draws enemies to it for 12s.' },
  },
  chronomancer: {
    time_bolt: { name: 'Time Bolt', kind: 'proj', mp: 7, cd: 2.5, pow: 2.0, n: 1, speed: 32, pierce: true, element: 'light', eff: { slow: 2 }, chain: ['tb_second', 'tb_final'], icon: '⏱️', desc: 'A sliver of stolen seconds: pierces and slows.' },
    slow_field: { name: 'Slow Field', kind: 'zone', mp: 16, cd: 12, pow: 0.35, r: 5, range: 15, dur: 7, eff: { slow: 1.5 }, haste: { spd: 0.25, aspd: 0.25 }, icon: '🐌', desc: 'Time crawls for enemies inside and quickens for you.' },
    rewind: { name: 'Rewind', kind: 'rewind', mp: 22, cd: 24, back: 5, icon: '⏪', desc: 'Return your health and mana to their best of the last 5s, and clear poison, fire and frost.' },
    echo_cast: { name: 'Echo', kind: 'repeat', mp: 10, cd: 12, mul: 1, icon: '🔁', desc: 'Cast your last attack spell again at once, for free.' },
    haste: { name: 'Haste', kind: 'buff', mp: 16, cd: 22, buff: { aspd: 0.35, spd: 0.35 }, dur: 10, party: true, icon: '⏩', desc: 'You and your allies move and attack 35% faster for 10s.' },
    sand_burst: { name: 'Sand Burst', kind: 'nova', mp: 14, cd: 7, pow: 2.1, r: 5, hits: 1, element: 'earth', eff: { knock: 5, slow: 3 }, icon: '🏜️', desc: 'The sands of time blast everything back.' },
    stasis: { name: 'Stasis', kind: 'ground', mp: 20, cd: 14, pow: 1.4, r: 3.6, range: 16, element: 'light', eff: { stun: 3 }, book: true, icon: '🧊', desc: 'Stop time in a small area for 3s.' },
    time_bomb: { name: 'Time Bomb', kind: 'mark', mp: 18, cd: 15, range: 17, dur: 5, frac: 0.35, pow: 3, r: 5, element: 'light', book: true, icon: '⏲️', desc: 'Ticks on an enemy for 5s, then explodes for 35% of the damage you dealt it, and more.' },
    hourglass_storm: { name: 'Hourglass Storm', kind: 'ground', mp: 26, cd: 12, pow: 0.9, r: 5, range: 16, hits: 7, element: 'earth', eff: { slow: 2 }, book: true, icon: '⏳', desc: 'Burning sand scours an area seven times.' },
    aging_ray: { name: 'Withering Ray', kind: 'proj', mp: 14, cd: 6, pow: 2.8, n: 1, speed: 48, pierce: true, element: 'dark', eff: { weaken: 6, slow: 2 }, book: true, chain: ['ar_rust', 'ar_dust'], icon: '🥀', desc: 'Ages what it touches by decades: weakens and slows.' },
    phase_shift: { name: 'Phase Shift', kind: 'blink', mp: 12, cd: 8, pow: 1.6, r: 3.5, dist: 11, invuln: 0.5, element: 'light', book: true, chain: ['ps2_afterimage', 'ps2_return'], icon: '🌀', desc: 'Skip ahead a moment: blink forward and burst where you land.' },
    borrowed_time: { name: 'Borrowed Time', kind: 'refresh', mp: 24, cd: 40, cut: 8, book: true, icon: '⌛', desc: 'Every other skill cooldown drops by 8s.' },
    clockwork_orbs: { name: 'Orrery', kind: 'proj', mp: 16, cd: 7, pow: 1.0, n: 8, spread: 6.28, speed: 18, pierce: true, size: 0.5, element: 'light', eff: { slow: 2 }, book: true, icon: '🪐', desc: 'Eight small planets roll out in every direction.' },
    deja_vu: { name: 'Déjà Vu', kind: 'repeat', mp: 20, cd: 22, mul: 0.7, times: 3, book: true, icon: '♾️', desc: 'Your last attack spell repeats three times at 70% power.' },
    temporal_ward: { name: 'Temporal Ward', kind: 'buff', mp: 18, cd: 24, buff: { def: 0.6, shield: 1 }, dur: 9, book: true, icon: '🛡️', desc: 'Blows arrive late: +60% defence, and mana takes damage first, for 9s.' },
    restoration: { name: 'Restoration', kind: 'zone', mp: 24, cd: 18, pow: 0, r: 4.5, range: 0, dur: 6, heal: 0.035, element: 'light', book: true, icon: '💛', desc: 'Time runs backwards around you: heals you and nearby allies each half second.' },
    entropy: { name: 'Entropy', kind: 'zone', mp: 22, cd: 13, pow: 0.75, r: 4.2, range: 16, dur: 6, element: 'dark', eff: { weaken: 2 }, book: true, icon: '🕳️', desc: 'Everything inside falls apart.' },
    reapers_toll: { name: 'Reaper\'s Toll', kind: 'melee', mp: 18, cd: 9, pow: 3.4, r: 5, arc: 2.4, element: 'dark', execute: true, book: true, icon: '🌙', desc: 'The reaper behind the hourglass swings once. Triple damage below 30% health.' },
  },
};
const NEW_STAGES = {
  fb2_spark: { name: 'Spark Vial', kind: 'proj', mp: 5, pow: 1.8, n: 1, speed: 24, explode: 3, element: 'fire', eff: { burn: 3 }, icon: '✨' },
  fb2_boom: { name: 'Grand Finale', kind: 'ground', mp: 9, pow: 4.2, r: 5, range: 15, delay: 0.5, element: 'fire', eff: { burn: 4, knock: 6 }, icon: '💥' },
  qs_slick: { name: 'Mercury Pool', kind: 'zone', mp: 5, pow: 0.4, r: 3.4, range: 0, dur: 5, eff: { slow: 2 }, icon: '💧' },
  qs_flash: { name: 'Flash Powder', kind: 'nova', mp: 7, pow: 2.6, r: 5, hits: 1, element: 'light', eff: { stun: 1.5 }, icon: '📸' },
  sc2_arc: { name: 'Arc Discharge', kind: 'proj', mp: 5, pow: 1.5, n: 5, spread: 1.4, speed: 42, pierce: true, element: 'wind', eff: { stun: 0.3 }, icon: '⚡' },
  sc2_storm: { name: 'Overload', kind: 'nova', mp: 9, pow: 3.4, r: 6.5, hits: 1, element: 'wind', eff: { stun: 1.5, knock: 5 }, icon: '🌩️' },
  us_cross: { name: 'Cross Shadow', kind: 'melee', mp: 4, pow: 1.3, r: 3.6, arc: 1.9, hits: 2, element: 'dark', icon: '❌' },
  us_eclipse: { name: 'Falling Moon', kind: 'nova', mp: 7, pow: 3.2, r: 4.6, hits: 1, element: 'dark', eff: { drain: 0.2, weaken: 3 }, icon: '🌘' },
  ia_return: { name: 'Returning Cut', kind: 'dash', mp: 5, pow: 2.2, dist: 10, invuln: 0.25, element: 'dark', icon: '↩️' },
  ia_bloom: { name: 'Crimson Bloom', kind: 'nova', mp: 8, pow: 3.4, r: 5.5, hits: 1, element: 'dark', eff: { drain: 0.3 }, icon: '🌺' },
  rc_murder: { name: 'Murder of Ravens', kind: 'proj', mp: 5, pow: 1.0, n: 10, spread: 6.28, speed: 26, element: 'dark', icon: '🪶' },
  rc_dive: { name: 'Raven\'s Dive', kind: 'blink', mp: 8, pow: 3.6, r: 4, dist: 14, behind: true, invuln: 0.4, element: 'dark', icon: '🐦‍⬛' },
  tf_rake: { name: 'Raking Claws', kind: 'melee', mp: 3, pow: 0.9, r: 3, arc: 1.8, hits: 3, eff: { bleed: 3 }, icon: '🩸' },
  tf_coil: { name: 'Serpent\'s Coil', kind: 'nova', mp: 6, pow: 2.4, r: 4, hits: 1, finisher: true, eff: { poison: 5 }, icon: '🐍' },
  pk_burst: { name: 'Toxic Burst', kind: 'ground', mp: 5, pow: 1.9, r: 3.5, range: 16, eff: { poison: 5 }, icon: '☣️' },
  pk_bloom: { name: 'Nightshade Bloom', kind: 'zone', mp: 8, pow: 0.7, r: 4.2, range: 16, dur: 5, eff: { poison: 4, weaken: 2 }, icon: '🌸' },
  ac2_fan: { name: 'Mid-air Volley', kind: 'proj', mp: 4, pow: 1.0, n: 8, spread: 1.6, speed: 34, icon: '🎯' },
  ac2_dive: { name: 'Falcon Dive', kind: 'blink', mp: 7, pow: 3.0, r: 3, dist: 12, behind: true, finisher: true, invuln: 0.3, icon: '🦅' },
  tb_second: { name: 'Second Hand', kind: 'proj', mp: 4, pow: 1.3, n: 3, spread: 0.3, speed: 34, pierce: true, element: 'light', eff: { slow: 2 }, icon: '🕑' },
  tb_final: { name: 'Stroke of Midnight', kind: 'nova', mp: 9, pow: 3.4, r: 6, hits: 1, element: 'light', eff: { stun: 1.6 }, icon: '🕛' },
  ar_rust: { name: 'Rust', kind: 'melee', mp: 5, pow: 2.2, r: 6, arc: 1.8, element: 'dark', eff: { weaken: 6 }, icon: '🟤' },
  ar_dust: { name: 'To Dust', kind: 'ground', mp: 9, pow: 4.4, r: 4.5, range: 17, delay: 0.5, element: 'dark', execute: true, icon: '🌪️' },
  ps2_afterimage: { name: 'Afterimage', kind: 'nova', mp: 5, pow: 1.8, r: 4.5, hits: 2, element: 'light', eff: { slow: 3 }, icon: '👤' },
  ps2_return: { name: 'Paradox', kind: 'ground', mp: 9, pow: 4.0, r: 5, range: 16, delay: 0.4, element: 'light', eff: { stun: 1.5 }, icon: '💫' },
};
const NEW_ULTS = {
  alchemist: {
    ult_philosophers_fire: [70, { name: 'Philosopher\'s Fire', kind: 'ground', mp: 60, cd: 60, pow: 4, r: 12, range: 24, hits: 7, element: 'fire', eff: { burn: 5 }, icon: '🔥', desc: 'Seven blasts of never-ending fire over a 12m area.' }],
    ult_brass_colossus: [70, { name: 'Brass Colossus', kind: 'summon', mp: 65, cd: 85, sum: 'clock_colossus', n: 1, dur: 30, pow: 3, hpMul: 7, taunt: true, icon: '🤖', desc: 'Wind up a towering clockwork colossus for 30s.' }],
    ult_plague_dawn: [75, { name: 'Plague Dawn', kind: 'zone', gas: true, mp: 60, cd: 70, pow: 2.2, r: 12, range: 20, dur: 8, element: 'earth', eff: { poison: 5, weaken: 3 }, icon: '☣️', desc: 'A vast poison cloud. Set it alight for an enormous blast.' }],
    ult_turret_line: [80, { name: 'Artillery Line', kind: 'summon', mp: 60, cd: 80, sum: 'clock_turret', n: 6, dur: 22, pow: 1.1, hpMul: 2, icon: '⚙️', desc: 'Six heavy turrets at once.' }],
    ult_golden_touch: [90, { name: 'Golden Touch', kind: 'nova', mp: 65, cd: 80, pow: 9, r: 13, hits: 1, element: 'light', eff: { stun: 4 }, icon: '🪙', desc: 'Everything within 13m turns to gold for 4s.' }],
    ult_magnum_opus: [100, { name: 'Magnum Opus', kind: 'ground', mp: 80, cd: 100, pow: 34, r: 14, range: 24, delay: 1.3, element: 'fire', eff: { burn: 6, knock: 10 }, icon: '⚗️', desc: 'The perfect flask. One catastrophic explosion.' }],
  },
  shadowblade: {
    ult_moonless_night: [70, { name: 'Moonless Night', kind: 'nova', mp: 45, cd: 60, pow: 3, r: 11, hits: 7, element: 'dark', eff: { drain: 0.12 }, icon: '🌑', desc: 'The light goes out and seven cuts find everything within 11m.' }],
    ult_shadow_army: [70, { name: 'Shadow Army', kind: 'summon', mp: 50, cd: 80, sum: 'shadow_clone', n: 6, dur: 20, pow: 0.9, hpMul: 1.6, mimic: 0.35, icon: '👥', desc: 'Six clones that all copy your skills.' }],
    ult_severing_line: [75, { name: 'Severing Line', kind: 'melee', mp: 50, cd: 65, pow: 17, r: 15, arc: 0.8, element: 'dark', eff: { drain: 0.15 }, icon: '⚔️', desc: 'One cut, 15m long.' }],
    ult_demon_form: [80, { name: 'Demon Form', kind: 'buff', mp: 50, cd: 90, buff: { str: 1.1, drain: 0.12, aspd: 0.4, spd: 0.3 }, dur: 15, icon: '👹', desc: '+110% attack, 12% life steal and much faster for 15s.' }],
    ult_hundred_blinks: [90, { name: 'Hundred Steps', kind: 'blink', mp: 60, cd: 75, pow: 3.6, r: 4, dist: 18, behind: true, blinks: 12, invuln: 2.2, element: 'dark', icon: '💨', desc: 'Blink between enemies twelve times, untouchable.' }],
    ult_world_of_shadow: [100, { name: 'World of Shadow', kind: 'zone', mp: 70, cd: 95, pow: 2.5, r: 13, range: 18, dur: 8, element: 'dark', eff: { weaken: 3, slow: 2, drain: 0.08 }, icon: '🕳️', desc: 'Drag a 13m area into the dark for 8s.' }],
  },
  assassin: {
    ult_thousand_cuts: [70, { name: 'Death by a Thousand Cuts', kind: 'blink', mp: 45, cd: 60, pow: 4.5, r: 3, dist: 16, behind: true, blinks: 9, invuln: 1.8, eff: { bleed: 4 }, icon: '🩸', desc: 'Leap between enemies nine times, untouchable.' }],
    ult_knife_storm: [70, { name: 'Knife Storm', kind: 'proj', mp: 45, cd: 70, pow: 4.5, n: 40, spread: 7, speed: 30, pierce: true, eff: { poison: 4 }, icon: '🔪', desc: 'Forty poisoned knives in every direction.' }],
    ult_assassinate: [75, { name: 'Assassinate', kind: 'blink', mp: 50, cd: 65, pow: 12, r: 2.4, dist: 18, behind: true, finisher: true, execute: true, invuln: 0.6, icon: '💀', desc: 'Appear behind one target and end it. Triple damage below 30% health; spends combo points.' }],
    ult_living_shadow: [80, { name: 'Living Shadow', kind: 'buff', mp: 50, cd: 90, buff: { stealthful: 1, crit: 0.5, spd: 0.4, aspd: 0.4 }, dur: 14, icon: '👤', desc: 'For 14s every strike counts as a strike from stealth; +50% crit and much faster.' }],
    ult_black_lotus: [90, { name: 'Black Lotus', kind: 'zone', mp: 60, cd: 80, pow: 2.3, r: 12, range: 18, dur: 8, eff: { poison: 6, weaken: 3 }, icon: '🪷', desc: 'A 12m field of poison flowers.' }],
    ult_final_contract: [100, { name: 'Final Contract', kind: 'mark', mp: 70, cd: 100, range: 22, dur: 10, frac: 1, pow: 15, r: 8, icon: '📜', desc: 'Sign a target. After 10s it takes ALL the damage you dealt it again, in an 8m burst.' }],
  },
  chronomancer: {
    ult_time_stop: [70, { name: 'Time Stop', kind: 'nova', mp: 60, cd: 75, pow: 2, r: 16, hits: 1, element: 'light', eff: { stun: 5 }, icon: '⏸️', desc: 'Everything within 16m stops for 5s. You don\'t.' }],
    ult_sands_of_ruin: [70, { name: 'Sands of Ruin', kind: 'ground', mp: 60, cd: 65, pow: 3.4, r: 13, range: 26, hits: 9, element: 'earth', eff: { slow: 3 }, icon: '⏳', desc: 'Nine waves of burning sand over a 13m area.' }],
    ult_reapers_hour: [75, { name: 'The Reaper\'s Hour', kind: 'melee', mp: 60, cd: 70, pow: 17, r: 14, arc: 2.6, element: 'dark', execute: true, eff: { weaken: 6 }, icon: '💀', desc: 'The dark reaper steps out of the glass and swings once, 14m wide.' }],
    ult_grand_rewind: [80, { name: 'Grand Rewind', kind: 'rewind', mp: 50, cd: 100, back: 12, full: true, refresh: true, icon: '⏪', desc: 'Undo the last 12s: full health, and every skill is ready again.' }],
    ult_collapse: [90, { name: 'Collapsing Aeon', kind: 'zone', mp: 75, cd: 80, pow: 2.6, r: 13, range: 24, dur: 8, element: 'light', eff: { slow: 2, weaken: 2 }, haste: { spd: 0.4, aspd: 0.4 }, icon: '🌌', desc: 'A 13m field where the ages fall in on your enemies and speed you up.' }],
    ult_end_of_time: [100, { name: 'End of Time', kind: 'ground', mp: 90, cd: 105, pow: 9, r: 15, range: 26, hits: 4, delay: 0.8, element: 'light', eff: { stun: 2 }, icon: '🕛', desc: 'The clock strikes four times across 15m, and little is left.' }],
  },
};
const NEW_ECLIPSE = {
  alchemist: {
    eclipse_elixir: { name: 'Eclipse Elixir', kind: 'buff', mp: 35, cd: 36, buff: { str: 0.8, aspd: 0.3, crit: 0.2 }, dur: 12, icon: '🍷', desc: 'Ignis\'s own vintage: +80% attack, +30% attack speed, +20% crit for 12s.' },
    laughing_gas: { name: 'Laughing Gas', kind: 'zone', gas: true, mp: 40, cd: 18, pow: 1.2, r: 6, range: 16, dur: 8, element: 'dark', eff: { stun: 0.4, weaken: 2 }, icon: '😂', desc: 'Foes inside can\'t stop giggling. Flammable, naturally.' },
    jester_golem: { name: 'Jack-in-the-Box', kind: 'summon', mp: 55, cd: 45, sum: 'clock_golem', n: 2, dur: 30, pow: 1.5, hpMul: 4, taunt: true, icon: '🃏', desc: 'Two eclipse golems spring out.' },
    black_sulphur: { name: 'Black Sulphur', kind: 'proj', mp: 45, cd: 16, pow: 6, n: 1, speed: 18, explode: 6, element: 'fire', eff: { burn: 6, stun: 1 }, icon: '🧨', desc: 'A flask of burning night.' },
  },
  shadowblade: {
    eclipse_iai: { name: 'Eclipse Iai', kind: 'dash', mp: 32, cd: 12, pow: 6, dist: 15, invuln: 0.5, element: 'dark', eff: { drain: 0.2 }, icon: '🌑', desc: 'Cut a 15m line through the world.' },
    mirror_troupe: { name: 'Mirror Troupe', kind: 'summon', mp: 50, cd: 40, sum: 'shadow_clone', n: 4, dur: 20, pow: 0.9, mimic: 0.5, icon: '🎭', desc: 'Four masked clones that copy you well.' },
    gallows_dance: { name: 'Gallows Dance', kind: 'blink', mp: 45, cd: 18, pow: 2.1, r: 3.2, dist: 14, behind: true, blinks: 6, invuln: 1.3, element: 'dark', icon: '💃', desc: 'Blink and cut six times.' },
    hungering_dark: { name: 'Hungering Dark', kind: 'nova', mp: 40, cd: 18, pow: 1.9, r: 7, hits: 4, element: 'dark', eff: { drain: 0.3 }, icon: '🩸', desc: 'Four rings of shadow that feed you.' },
  },
  assassin: {
    punchline: { name: 'The Punchline', kind: 'blink', mp: 35, cd: 14, pow: 5, r: 2.6, dist: 15, behind: true, finisher: true, invuln: 0.5, element: 'dark', icon: '🤡', desc: 'Behind you! Spends combo points.' },
    card_trick: { name: 'Razor Cards', kind: 'proj', mp: 30, cd: 8, pow: 1.3, n: 13, spread: 1.4, speed: 34, pierce: true, element: 'dark', eff: { bleed: 3 }, icon: '🂡', desc: 'Thirteen razor-edged cards.' },
    curtain_fall: { name: 'Curtain Fall', kind: 'buff', mp: 35, cd: 24, buff: { stealth: 1, spd: 0.5, str: 0.5 }, dur: 8, icon: '🎪', desc: 'Step off stage for 8s: unseen, +50% speed and attack.' },
    death_by_laughter: { name: 'Death by Laughter', kind: 'mark', mp: 45, cd: 24, range: 18, dur: 6, frac: 0.7, pow: 5, r: 5, element: 'dark', icon: '💀', desc: 'After 6s the target takes 70% of your damage again.' },
  },
  chronomancer: {
    thirteenth_hour: { name: 'The Thirteenth Hour', kind: 'nova', mp: 50, cd: 22, pow: 4, r: 9, hits: 1, element: 'dark', eff: { stun: 3.5 }, icon: '🕐', desc: 'An hour that only Ignis keeps: everything within 9m stops.' },
    eclipse_sands: { name: 'Eclipse Sands', kind: 'zone', mp: 45, cd: 18, pow: 1.4, r: 6, range: 18, dur: 7, element: 'dark', eff: { slow: 2, weaken: 2 }, haste: { spd: 0.3, aspd: 0.3 }, icon: '⏳', desc: 'Black sand that grinds foes down and hurries you along.' },
    encore: { name: 'Encore!', kind: 'repeat', mp: 40, cd: 24, mul: 1.2, times: 3, icon: '🎭', desc: 'Your last attack spell repeats three times at 120% power.' },
    stolen_years: { name: 'Stolen Years', kind: 'proj', mp: 40, cd: 12, pow: 5, n: 1, speed: 36, pierce: true, size: 0.9, element: 'dark', eff: { drain: 0.5, weaken: 6 }, icon: '🥀', desc: 'Takes years from your foes and gives them to you.' },
  },
};
const NEW_DUNGEON = {
  alchemist: {
    dun_gravegas: { name: 'Grave Gas', kind: 'zone', gas: true, mp: 24, cd: 12, pow: 0.95, r: 5.5, range: 16, dur: 7, element: 'dark', eff: { weaken: 2, poison: 3 }, icon: '⚰️', desc: 'Crypt vapour that weakens, poisons, and burns beautifully.' },
    dun_siegeturret: { name: 'Siege Turret', kind: 'summon', mp: 36, cd: 28, sum: 'clock_turret', n: 1, dur: 30, pow: 2.2, hpMul: 4, icon: '🏰', desc: 'One very large turret.' },
    dun_aquaregia: { name: 'Aqua Regia', kind: 'proj', mp: 26, cd: 9, pow: 4.6, n: 1, speed: 20, explode: 4, element: 'water', eff: { weaken: 6, slow: 4 }, icon: '🥃', desc: 'The acid that melts kings\' gold.' },
  },
  shadowblade: {
    dun_gravewalk: { name: 'Gravewalk', kind: 'blink', mp: 18, cd: 8, pow: 4.2, r: 4, dist: 15, behind: true, invuln: 0.5, element: 'dark', eff: { stun: 1 }, icon: '👣', desc: 'Rise out of the ground behind your target.' },
    dun_soulfeast: { name: 'Soul Feast', kind: 'melee', mp: 22, cd: 9, pow: 1.3, r: 4.2, arc: 2.4, hits: 4, element: 'dark', eff: { drain: 0.3 }, icon: '🍽️', desc: 'Four hungry cuts that heal you for 30%.' },
    dun_duskblade: { name: 'Duskblade Wave', kind: 'proj', mp: 24, cd: 8, pow: 2.4, n: 3, spread: 0.5, speed: 28, pierce: true, size: 0.9, element: 'dark', icon: '🌘', desc: 'Three waves of darkness.' },
  },
  assassin: {
    dun_nightshade: { name: 'Nightshade Edge', kind: 'buff', mp: 22, cd: 24, buff: { venom: 8, str: 0.3, crit: 0.15 }, dur: 12, icon: '🌿', desc: 'Strong venom on every hit, +30% attack and +15% crit for 12s.' },
    dun_bonefan: { name: 'Bone Fan', kind: 'proj', mp: 20, cd: 7, pow: 1.3, n: 11, spread: 1.3, speed: 34, pierce: true, eff: { bleed: 4 }, icon: '🦴', desc: 'Eleven splinters of bone that leave wounds open.' },
    dun_silence: { name: 'Silence', kind: 'nova', mp: 24, cd: 15, pow: 2.6, r: 6.5, hits: 1, element: 'dark', eff: { stun: 2.2 }, icon: '🤫', desc: 'For two seconds, no one within 6.5m makes a sound.' },
  },
  chronomancer: {
    dun_fossilize: { name: 'Fossilise', kind: 'ground', mp: 30, cd: 13, pow: 5.4, r: 5, range: 18, delay: 0.5, element: 'earth', eff: { stun: 2.4 }, icon: '🦕', desc: 'A million years pass in the blink of an eye.' },
    dun_stoppedclock: { name: 'Stopped Clock', kind: 'zone', mp: 30, cd: 15, pow: 0.9, r: 5.5, range: 16, dur: 7, element: 'light', eff: { slow: 2, stun: 0.35 }, icon: '🕰️', desc: 'Foes inside stutter and freeze.' },
    dun_paradoxlance: { name: 'Paradox Lance', kind: 'proj', mp: 28, cd: 9, pow: 5, n: 1, speed: 44, pierce: true, size: 0.7, element: 'light', eff: { slow: 4 }, icon: '🔱', desc: 'It hits before it is thrown.' },
  },
};
for (const cls of NEW_CLASSES) {
  for (const id in NEW_SKILLS[cls]) SKILLS[id] = Object.assign({ cls }, NEW_SKILLS[cls][id]);
  for (const id in NEW_DUNGEON[cls]) SKILLS[id] = Object.assign({ cls, dungeon: true }, NEW_DUNGEON[cls][id]);
  ECLIPSE_ARTS[cls] = NEW_ECLIPSE[cls];
  for (const id in NEW_ECLIPSE[cls]) SKILLS[id] = Object.assign({ cls, jester: true, eclipseArt: true }, NEW_ECLIPSE[cls][id], { desc: '🌑 Eclipse art. ' + NEW_ECLIPSE[cls][id].desc });
  ULT_ALL[cls] = [];
  for (const id in NEW_ULTS[cls]) { const [lv, def] = NEW_ULTS[cls][id]; SKILLS[id] = Object.assign({ cls, ult: true }, def); ULT_UNLOCK[id] = lv; ULT_ALL[cls].push(id); }
  Object.defineProperty(CLASS_ULTS, cls, {
    enumerable: true, configurable: true,
    get() { const all = ULT_ALL[cls], s = (typeof P !== 'undefined' && P && P.cls === cls && P.ultSlots) || []; const out = [0, 1].map(i => s[i] && P.skills && P.skills[s[i]] && all.includes(s[i]) ? s[i] : null); if (!out[0]) out[0] = all.find(id => id !== out[1]); if (!out[1]) out[1] = all.find(id => id !== out[0]); return out; }
  });
}
for (const k in NEW_STAGES) SKILLS[k] = Object.assign({ cls: 'chain', cd: 0, desc: 'A chain follow-up.' }, NEW_STAGES[k]);
for (const cls of NEW_CLASSES) for (const id in NEW_SKILLS[cls]) { const S = SKILLS[id]; if (!S.chain) continue; for (const st of S.chain) SKILLS[st].chainOf = id; S.desc += ` ⛓ Chain: press again for ${S.chain.map(st => SKILLS[st].name).join(' → ')}.`; }
// ---------------- talents & prestige ----------------
Object.assign(TALENTS, {
  alchemist: [
    ['🧪 Volatiles', [TAL('al_mix', 'Strong Mixtures', '🧪', { atk: 0.05 }), TAL('al_crit', 'Unstable Brew', '💥', { crit: 0.025 }), TAL('al_boil', 'Rolling Boil', '🔥', { atk: 0.05 }), TAL('al_quick', 'Quick Hands', '⚡', { aspd: 0.04 }), TAL('al_opus', 'Great Work', '⚗️', { atk: 0.08 })]],
    ['⚙️ Clockwork', [TAL('al_gears', 'Fine Gears', '⚙️', { petAtk: 0.06 }), TAL('al_brass', 'Thick Brass', '🛡️', { petHp: 0.08 }), TAL('al_spring', 'Long Mainspring', '⏳', { sumDur: 0.08 }), TAL('al_cal', 'Calibration', '🎯', { petAtk: 0.06 }), TAL('al_artif', 'Artificer', '👑', { petAtk: 0.1, petHp: 0.06 })]],
    ['🍶 Remedies', [TAL('al_ton', 'Daily Tonic', '❤️', { hp: 0.06 }), TAL('al_dist', 'Distillation', '💧', { mp: 0.08 }), TAL('al_eff', 'Nothing Wasted', '♻️', { mpcost: 0.05 }), TAL('al_note', 'Lab Notes', '📓', { cdr: 0.04 }), TAL('al_pan', 'Panacea', '🌟', { hp: 0.06, def: 0.06 })]],
  ],
  shadowblade: [
    ['🌒 Edge', [TAL('sh_edge', 'Cursed Steel', '🗡️', { atk: 0.05 }), TAL('sh_iai', 'Quickdraw', '⚡', { aspd: 0.03 }), TAL('sh_crit', 'Killing Intent', '🎯', { crit: 0.025 }), TAL('sh_moon', 'Crescent Form', '🌙', { atk: 0.05 }), TAL('sh_mast', 'Blade of Night', '👑', { atk: 0.07, crit: 0.02 })]],
    ['🩸 Blood', [TAL('sh_leech', 'Thirst', '🧛', { drain: 0.015 }), TAL('sh_vit', 'Borrowed Life', '❤️', { hp: 0.05 }), TAL('sh_feed', 'Feeding Frenzy', '🩸', { drain: 0.015 }), TAL('sh_scar', 'Scar Tissue', '🛡️', { def: 0.06 }), TAL('sh_demon', 'Inner Demon', '👹', { atk: 0.05, drain: 0.015 })]],
    ['👥 Shade', [TAL('sh_step', 'Soft Steps', '💨', { spd: 0.03 }), TAL('sh_clone', 'Solid Shadows', '👥', { petAtk: 0.07 }), TAL('sh_last', 'Lingering Shades', '⏳', { sumDur: 0.08 }), TAL('sh_cd', 'Fleeting', '⏱️', { cdr: 0.04 }), TAL('sh_void', 'One with the Dark', '🌑', { cdr: 0.05, spd: 0.03 })]],
  ],
  assassin: [
    ['🗡️ Lethality', [TAL('as_sharp', 'Whetstone', '🗡️', { atk: 0.04 }), TAL('as_crit', 'Vital Points', '🎯', { crit: 0.03 }), TAL('as_deep', 'Deep Cuts', '🩸', { atk: 0.05 }), TAL('as_cold', 'Cold Blood', '❄️', { crit: 0.03 }), TAL('as_kill', 'Contract Killer', '💀', { atk: 0.06, crit: 0.02 })]],
    ['👻 Subtlety', [TAL('as_feet', 'Cat\'s Feet', '👣', { spd: 0.04 }), TAL('as_eva', 'Slippery', '🌀', { def: 0.05 }), TAL('as_cd', 'Preparation', '⏱️', { cdr: 0.04 }), TAL('as_purse', 'Cutpurse', '💰', { gold: 0.06 }), TAL('as_ghost', 'Ghost', '👻', { spd: 0.04, cdr: 0.04 })]],
    ['☠️ Venom', [TAL('as_fast', 'Flicker', '⚡', { aspd: 0.04 }), TAL('as_tox', 'Toxin Lore', '☠️', { atk: 0.04 }), TAL('as_tol', 'Tolerance', '❤️', { hp: 0.06 }), TAL('as_lee', 'Leech Venom', '🧛', { drain: 0.015 }), TAL('as_vip', 'Viper\'s Heart', '🐍', { aspd: 0.04, atk: 0.04 })]],
  ],
  chronomancer: [
    ['⏳ Sands', [TAL('ch_pow', 'Weight of Ages', '⏳', { atk: 0.05 }), TAL('ch_crit', 'Right Moment', '🎯', { crit: 0.025 }), TAL('ch_wear', 'Erosion', '🏜️', { atk: 0.05 }), TAL('ch_fast', 'Ticking', '⏱️', { aspd: 0.04 }), TAL('ch_aeon', 'Aeon', '🌌', { atk: 0.08 })]],
    ['⏩ Flow', [TAL('ch_cd', 'Overwound', '⌛', { cdr: 0.05 }), TAL('ch_mp', 'Deep Time', '💧', { mp: 0.08 }), TAL('ch_eff', 'Time Saved', '♻️', { mpcost: 0.05 }), TAL('ch_spd', 'Hurry', '💨', { spd: 0.03 }), TAL('ch_loop', 'Perfect Loop', '♾️', { cdr: 0.07 })]],
    ['💀 Reaper', [TAL('ch_hp', 'Long Life', '❤️', { hp: 0.06 }), TAL('ch_def', 'Foresight', '👁️', { def: 0.06 }), TAL('ch_dr', 'Stolen Hours', '🧛', { drain: 0.015 }), TAL('ch_xp', 'Hindsight', '📖', { xp: 0.03 }), TAL('ch_reap', 'The Reaper', '💀', { atk: 0.05, drain: 0.015 })]],
  ],
});
Object.assign(PRESTIGE, {
  alchemist: [['Plague Doctor', '🐦‍⬛', 'Master of toxins: +25% attack, −10% cooldowns, 3% lifesteal.', { atk: 0.25, cdr: 0.1, drain: 0.03 }], ['Artificer', '⚙️', 'Master of machines: turrets and golems +40% damage, +30% HP and last 20% longer.', { petAtk: 0.4, petHp: 0.3, sumDur: 0.2 }]],
  shadowblade: [['Blood Ronin', '🩸', 'Lives by the cut: +20% attack, 6% lifesteal, +10% attack speed.', { atk: 0.2, drain: 0.06, aspd: 0.1 }], ['Umbral Lord', '🌑', 'Commands the dark: clones +40% damage, −15% cooldowns, +10% attack.', { petAtk: 0.4, cdr: 0.15, atk: 0.1 }]],
  assassin: [['Nightblade', '🌃', 'Unseen and unstoppable: +15% crit, +15% attack, +10% speed.', { crit: 0.15, atk: 0.15, spd: 0.1 }], ['Venomancer', '🐍', 'Death by patience: +25% attack speed, +10% attack, 4% lifesteal.', { aspd: 0.25, atk: 0.1, drain: 0.04 }]],
  chronomancer: [['Timekeeper', '🕰️', 'Guards the hours: −25% cooldowns, +20% MP, +10% HP.', { cdr: 0.25, mp: 0.2, hp: 0.1 }], ['Reaper of Ages', '💀', 'Collects them: +28% attack, 5% lifesteal.', { atk: 0.28, drain: 0.05 }]],
});
// ---------------- Ignis's armour lines and relic weapons ----------------
Object.assign(ECLIPSE_LINES, {
  alchemist: { line: 'Mad Apothecary', stat: ['int', 'agi'], head: ['Beaked Goggles', '🥽'], body: ['Coat of Bottled Laughs', '🧥'], feet: ['Spill-Proof Boots', '🥾'], acc: ['Vial of Last Resort', '🧪'], relics: [['flask', 'The Jester\'s Cabinet'], ['handcannon', 'Confetti Cannon']] },
  shadowblade: { line: 'Masked Ronin', stat: ['str', 'agi'], head: ['Laughing Oni Mask', '👹'], body: ['Haori of the Dark Moon', '🥋'], feet: ['Soundless Tabi', '🥿'], acc: ['Cracked Inro', '🎴'], relics: [['katana', 'Smile of the New Moon'], ['nodachi', 'Curtain Cutter']] },
  assassin: { line: 'Sleight of Hand', stat: ['agi', 'str'], head: ['Card-Sharp\'s Cowl', '🎭'], body: ['Trickster\'s Leathers', '🥋'], feet: ['Backstage Slippers', '🥿'], acc: ['Ace Up the Sleeve', '🂡'], relics: [['twindaggers', 'Setup & Punchline'], ['shuriken', 'The Full Deck']] },
  chronomancer: { line: 'Last Act', stat: ['int', 'vit'], head: ['Crown of Stopped Clocks', '👑'], body: ['Robe of the Thirteenth Hour', '🥋'], feet: ['Slippers of Yesterday', '🥿'], acc: ['Ignis\'s Pocket Watch', '⏱️'], relics: [['hourglass', 'Ignis\'s Egg Timer'], ['pendulum', 'The Final Curtain Weight']] },
});
