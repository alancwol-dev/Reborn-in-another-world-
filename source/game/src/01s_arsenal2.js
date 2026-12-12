// ============================================================================
//  ARSENAL II — 14 new mage spells, new techniques for every class, ten new
//  weapon types, and the ECLIPSE ARTS: a top tier of skills for every class
//  that only Ignis the Night Jester teaches (they never drop, are never sold
//  in libraries and no trainer knows them).
// ============================================================================
Object.assign(SKILLS, {
  // ---- mage: fire ----
  scorching_ray: { name: 'Scorching Ray', cls: 'mage', kind: 'proj', mp: 14, cd: 4, pow: 2.6, n: 1, speed: 62, pierce: true, size: 0.38, element: 'fire', eff: { burn: 3 }, school: 'fire', book: true, icon: '🔆', desc: 'A searing beam that burns through every enemy in a line.' },
  phoenix_dive: { name: 'Phoenix Dive', cls: 'mage', kind: 'dash', mp: 16, cd: 9, pow: 2.4, dist: 10, invuln: 0.35, element: 'fire', eff: { burn: 4 }, school: 'fire', book: true, icon: '🐦‍🔥', desc: 'Become a firebird and dive through your foes.' },
  // ---- water ----
  tidal_wave: { name: 'Tidal Wave', cls: 'mage', kind: 'melee', mp: 18, cd: 8, pow: 2.6, r: 7, arc: 2.6, element: 'water', eff: { knock: 8, slow: 3 }, school: 'water', book: true, icon: '🌊', desc: 'A crashing wave sweeps away everything in front of you.' },
  hailstorm: { name: 'Hailstorm', cls: 'mage', kind: 'ground', mp: 26, cd: 12, pow: 0.85, r: 5, range: 16, hits: 8, element: 'water', eff: { slow: 3 }, school: 'water', book: true, icon: '🧊', desc: 'Hailstones the size of fists pound an area.' },
  // ---- earth ----
  boulder: { name: 'Rolling Boulder', cls: 'mage', kind: 'proj', mp: 18, cd: 9, pow: 1.6, n: 1, speed: 9, pierce: true, tick: 0.35, life: 3, size: 1.5, element: 'earth', eff: { knock: 4 }, school: 'earth', book: true, icon: '🪨', desc: 'A huge boulder that rolls through and flattens enemies.' },
  crystal_prison: { name: 'Crystal Prison', cls: 'mage', kind: 'ground', mp: 20, cd: 12, pow: 1.8, r: 3, range: 14, element: 'earth', eff: { stun: 3 }, school: 'earth', book: true, icon: '💠', desc: 'Encase enemies in crystal, holding them for 3s.' },
  // ---- wind ----
  lightning_strike: { name: 'Lightning Strike', cls: 'mage', kind: 'ground', mp: 14, cd: 5, pow: 4.2, r: 2.4, range: 18, delay: 0.15, element: 'wind', eff: { stun: 1.2 }, school: 'wind', book: true, chain: ['ls_fork', 'ls_storm'], icon: '⚡', desc: 'Call a bolt of lightning down on the target.' },
  cyclone: { name: 'Cyclone', cls: 'mage', kind: 'nova', mp: 20, cd: 9, pow: 1.2, r: 5, hits: 4, element: 'wind', eff: { knock: 3 }, school: 'wind', book: true, icon: '🌀', desc: 'A spinning wall of wind shreds everything around you.' },
  // ---- light ----
  radiant_burst: { name: 'Radiant Burst', cls: 'mage', kind: 'nova', mp: 20, cd: 9, pow: 2.6, r: 6, hits: 1, element: 'light', eff: { stun: 0.8 }, school: 'light', book: true, icon: '🌟', desc: 'Explode with holy light, dazzling everything nearby.' },
  prism_beam: { name: 'Prism Beam', cls: 'mage', kind: 'proj', mp: 12, cd: 3.5, pow: 1.7, n: 3, spread: 0.18, speed: 56, pierce: true, element: 'light', school: 'light', book: true, icon: '🔷', desc: 'Three piercing rays split through a prism.' },
  // ---- dark ----
  soul_siphon: { name: 'Soul Siphon', cls: 'mage', kind: 'proj', mp: 12, cd: 4, pow: 2.4, n: 1, speed: 26, element: 'dark', eff: { drain: 0.5 }, school: 'dark', book: true, icon: '👻', desc: 'Rip out a piece of the target\'s soul, healing you for half the damage.' },
  black_hole: { name: 'Black Hole', cls: 'mage', kind: 'ground', mp: 34, cd: 16, pow: 0.7, r: 5, range: 16, hits: 8, delay: 0.3, element: 'dark', eff: { slow: 4, weaken: 5 }, school: 'dark', book: true, icon: '⚫', desc: 'A collapsing star that grinds down everything caught in it.' },
  // ---- arcane ----
  arcane_barrage: { name: 'Arcane Barrage', cls: 'mage', kind: 'proj', mp: 16, cd: 5, pow: 0.9, n: 9, spread: 0.9, speed: 32, school: 'arcane', book: true, icon: '💫', desc: 'Nine bolts of raw arcane force in a wide fan.' },
  mana_bomb: { name: 'Mana Bomb', cls: 'mage', kind: 'ground', mp: 30, cd: 14, pow: 5.5, r: 4.5, range: 15, delay: 1.2, school: 'arcane', book: true, icon: '🔮', desc: 'Plant a sphere of mana that detonates after a moment.' },

  // ---- fighter ----
  sunder: { name: 'Sunder', cls: 'fighter', kind: 'melee', mp: 12, cd: 6, pow: 2.8, r: 3, arc: 1.2, eff: { weaken: 6 }, book: true, icon: '🪓', desc: 'A blow that cracks armour: the target deals less damage.' },
  titan_slam: { name: 'Titan Slam', cls: 'fighter', kind: 'ground', mp: 20, cd: 10, pow: 3.2, r: 4, range: 9, delay: 0.35, element: 'earth', eff: { stun: 1.5 }, book: true, icon: '🏔️', desc: 'Smash the ground at a point in front of you.' },
  blade_dance: { name: 'Blade Dance', cls: 'fighter', kind: 'melee', mp: 18, cd: 8, pow: 0.85, r: 3.4, arc: 3, hits: 5, book: true, icon: '💃', desc: 'Five flowing cuts all around you.' },
  counter_stance: { name: 'Counter Stance', cls: 'fighter', kind: 'buff', mp: 14, cd: 18, buff: { def: 0.8, str: 0.2 }, dur: 6, book: true, icon: '🤺', desc: '+80% defence and +20% attack for 6s.' },
  warlord_banner: { name: 'Warlord\'s Banner', cls: 'fighter', kind: 'buff', mp: 24, cd: 30, buff: { str: 0.25, def: 0.25 }, dur: 15, party: true, book: true, icon: '🚩', desc: 'You and your companions gain +25% attack and defence.' },
  storm_rush: { name: 'Storm Rush', cls: 'fighter', kind: 'dash', mp: 12, cd: 7, pow: 1.6, dist: 10, element: 'wind', book: true, chain: ['sr_spin', 'sr_break'], icon: '🌬️', desc: 'Rush forward on the wind.' },
  // ---- archer ----
  rain_of_fire: { name: 'Rain of Fire', cls: 'archer', kind: 'ground', mp: 20, cd: 9, pow: 0.75, r: 4.5, range: 18, hits: 6, element: 'fire', eff: { burn: 3 }, book: true, icon: '🌋', desc: 'Flaming arrows rain down on an area.' },
  piercing_gale: { name: 'Piercing Gale', cls: 'archer', kind: 'proj', mp: 12, cd: 5, pow: 1.8, n: 3, spread: 0.3, speed: 40, pierce: true, element: 'wind', book: true, icon: '🌬️', desc: 'Three wind arrows that pierce every enemy.' },
  thunder_arrow: { name: 'Thunder Arrow', cls: 'archer', kind: 'proj', mp: 16, cd: 7, pow: 2.4, n: 1, speed: 36, explode: 3.5, element: 'wind', eff: { stun: 1 }, book: true, icon: '🌩️', desc: 'An arrow that bursts into a stunning thunderclap.' },
  hunters_focus: { name: 'Hunter\'s Focus', cls: 'archer', kind: 'buff', mp: 16, cd: 22, buff: { crit: 0.5, aspd: 0.2 }, dur: 10, book: true, icon: '🧿', desc: '+50% critical chance and faster shots for 10s.' },
  venom_volley: { name: 'Venom Volley', cls: 'archer', kind: 'proj', mp: 14, cd: 6, pow: 0.9, n: 7, spread: 0.8, speed: 30, eff: { poison: 5 }, book: true, icon: '🐍', desc: 'A fan of seven poisoned arrows.' },
  tumble_shot: { name: 'Tumble Shot', cls: 'archer', kind: 'dash', mp: 10, cd: 7, pow: 0.8, dist: 6, invuln: 0.4, book: true, chain: ['tsh_fan', 'tsh_rain'], icon: '🤸', desc: 'Tumble away, then shoot back.' },
  // ---- beastmaster ----
  stampede: { name: 'Stampede', cls: 'beastmaster', kind: 'nova', mp: 22, cd: 12, pow: 1.3, r: 6, hits: 4, element: 'earth', eff: { knock: 5 }, book: true, icon: '🦬', desc: 'Spirit beasts thunder through everything around you.' },
  venom_fangs: { name: 'Venom Fangs', cls: 'beastmaster', kind: 'petbuff', mp: 16, cd: 20, buff: { str: 0.35, aspd: 0.3 }, dur: 12, book: true, icon: '🦷', desc: 'Your beasts bite harder (+35%) and faster.' },
  whip_cyclone: { name: 'Whip Cyclone', cls: 'beastmaster', kind: 'nova', mp: 14, cd: 7, pow: 1.2, r: 4.2, hits: 3, book: true, icon: '➰', desc: 'Spin your whip around you three times.' },
  call_of_the_wild: { name: 'Call of the Wild', cls: 'beastmaster', kind: 'buff', mp: 22, cd: 28, buff: { str: 0.25, def: 0.25, spd: 0.3 }, dur: 15, party: true, book: true, icon: '🌲', desc: 'You and your beasts gain attack, defence and speed.' },
  beast_bolas: { name: 'Hunting Bolas', cls: 'beastmaster', kind: 'proj', mp: 10, cd: 6, pow: 1.3, n: 1, speed: 26, eff: { stun: 2.5, slow: 3 }, book: true, icon: '🪢', desc: 'Tangle an enemy\'s legs — perfect for contracts.' },
  // ---- summoner ----
  phantom_legion: { name: 'Phantom Pack', cls: 'summoner', kind: 'summon', mp: 30, cd: 22, sum: 'spirit_wolf', n: 4, dur: 12, pow: 0.6, book: true, icon: '🐺', desc: 'Four phantom wolves rush out for 12s.' },
  grave_bolt: { name: 'Grave Bolt', cls: 'summoner', kind: 'proj', mp: 10, cd: 3, pow: 2.2, n: 2, spread: 0.15, speed: 30, element: 'dark', eff: { drain: 0.2 }, book: true, icon: '🪦', desc: 'Two bolts of grave-cold that steal life.' },
  spirit_ward: { name: 'Spirit Ward', cls: 'summoner', kind: 'buff', mp: 18, cd: 24, buff: { def: 0.6 }, dur: 10, party: true, book: true, icon: '🛡️', desc: 'Spirits shield you and your allies: +60% defence.' },
  wraith_storm: { name: 'Wraith Storm', cls: 'summoner', kind: 'ground', mp: 24, cd: 11, pow: 0.8, r: 4.5, range: 16, hits: 6, element: 'dark', eff: { weaken: 4 }, book: true, icon: '🌫️', desc: 'Shrieking wraiths circle the target area.' },
  soul_burst: { name: 'Soul Burst', cls: 'summoner', kind: 'nova', mp: 18, cd: 8, pow: 2.2, r: 5, hits: 1, element: 'dark', book: true, icon: '💥', desc: 'Detonate the spirit energy around you.' },
});
// chain follow-ups for the new chain starters
const CHAIN2 = {
  ls_fork: { name: 'Forked Lightning', kind: 'proj', mp: 5, pow: 1.6, n: 5, spread: 1.2, speed: 50, pierce: true, element: 'wind', eff: { stun: 0.3 }, icon: '🌩️' },
  ls_storm: { name: 'Thunderstorm', kind: 'ground', mp: 9, pow: 1.4, r: 5, range: 18, hits: 6, element: 'wind', eff: { stun: 0.5 }, icon: '⛈️' },
  sr_spin: { name: 'Gale Spin', kind: 'nova', mp: 5, pow: 1.2, r: 4, hits: 3, element: 'wind', icon: '🌀' },
  sr_break: { name: 'Earthbreaker', kind: 'nova', mp: 8, pow: 3.4, r: 5, hits: 1, element: 'earth', eff: { stun: 1.5 }, icon: '💢' },
  tsh_fan: { name: 'Return Fire', kind: 'proj', mp: 4, pow: 1.2, n: 6, spread: 0.7, speed: 34, icon: '🏹' },
  tsh_rain: { name: 'Hailing Arrows', kind: 'ground', mp: 7, pow: 1.0, r: 4, range: 16, hits: 5, icon: '☔' },
};
for (const k in CHAIN2) SKILLS[k] = Object.assign({ cls: 'chain', cd: 0, desc: 'A chain follow-up.' }, CHAIN2[k]);
for (const id of ['lightning_strike', 'storm_rush', 'tumble_shot']) { const S = SKILLS[id]; for (const st of S.chain) SKILLS[st].chainOf = id; S.desc += ` ⛓ Chain: press again for ${S.chain.map(st => SKILLS[st].name).join(' → ')}.`; }

// ---------------- ECLIPSE ARTS — Ignis only ----------------
const ECLIPSE_ARTS = {
  fighter: {
    eclipse_cleave: { name: 'Eclipse Cleave', kind: 'melee', mp: 30, cd: 10, pow: 5.5, r: 5, arc: 3.4, element: 'dark', eff: { knock: 8, weaken: 5 }, icon: '🌑', desc: 'A black crescent that cleaves everything before you.' },
    avatar_of_war: { name: 'Avatar of War', kind: 'buff', mp: 40, cd: 45, buff: { str: 0.8, def: 0.5, aspd: 0.3, crit: 0.2 }, dur: 15, icon: '👹', desc: '+80% attack, +50% defence, faster swings and +20% crit for 15s.' },
    heavens_fall: { name: 'Heaven\'s Fall', kind: 'ground', mp: 45, cd: 20, pow: 8, r: 6, range: 14, delay: 0.8, element: 'light', eff: { stun: 2 }, icon: '⚔️', desc: 'A giant blade of light falls from the sky.' },
    crimson_tempest: { name: 'Crimson Tempest', kind: 'nova', mp: 40, cd: 16, pow: 1.6, r: 6, hits: 8, element: 'fire', eff: { burn: 5 }, icon: '🌪️', desc: 'Eight blazing spins in a storm of fire.' },
  },
  archer: {
    eclipse_arrow: { name: 'Eclipse Arrow', kind: 'proj', mp: 30, cd: 10, pow: 6.5, n: 1, speed: 50, pierce: true, explode: 4, element: 'dark', eff: { weaken: 5 }, icon: '🌑', desc: 'A black arrow that pierces everything and bursts at the end.' },
    thousand_arrows: { name: 'Thousand Arrows', kind: 'ground', mp: 45, cd: 20, pow: 0.9, r: 6, range: 20, hits: 12, icon: '🌧️', desc: 'The sky goes dark with arrows.' },
    phantom_volley: { name: 'Phantom Volley', kind: 'proj', mp: 36, cd: 14, pow: 1.8, n: 16, spread: 6.28, speed: 30, pierce: true, element: 'dark', icon: '👻', desc: 'Sixteen phantom arrows tear outwards in every direction.' },
    starfall_shot: { name: 'Starfall Shot', kind: 'proj', mp: 28, cd: 9, pow: 2.6, n: 5, spread: 0.5, speed: 38, explode: 3, element: 'light', eff: { burn: 3 }, icon: '🌠', desc: 'Five falling-star arrows that explode on impact.' },
  },
  mage: {
    starfall: { name: 'Starfall', kind: 'ground', mp: 50, cd: 18, pow: 2.2, r: 6, range: 18, hits: 7, delay: 0.4, element: 'light', eff: { stun: 0.5 }, school: 'light', icon: '🌠', desc: 'Stars rain from the heavens onto an area.' },
    eclipse_nova: { name: 'Eclipse Nova', kind: 'nova', mp: 45, cd: 16, pow: 5, r: 8, hits: 1, element: 'dark', eff: { weaken: 6, slow: 3 }, school: 'dark', icon: '🌑', desc: 'Become an eclipse for an instant, scorching all around you.' },
    cataclysm: { name: 'Cataclysm', kind: 'ground', mp: 60, cd: 24, pow: 10, r: 7, range: 18, delay: 1.5, element: 'fire', eff: { burn: 6, stun: 2 }, school: 'fire', icon: '☄️', desc: 'Drop a burning moon on your enemies.' },
    absolute_zero: { name: 'Absolute Zero', kind: 'nova', mp: 50, cd: 22, pow: 3, r: 9, hits: 1, element: 'water', eff: { stun: 3.5, slow: 6 }, school: 'water', icon: '🥶', desc: 'Freeze the world around you solid.' },
    singularity: { name: 'Singularity', kind: 'proj', mp: 45, cd: 18, pow: 1.3, n: 1, speed: 6, pierce: true, tick: 0.25, life: 5, size: 2.6, element: 'dark', eff: { slow: 4 }, school: 'arcane', icon: '🕳️', desc: 'A drifting point of nothing that devours what it touches.' },
  },
  beastmaster: {
    alpha_eclipse: { name: 'Alpha Eclipse', kind: 'petbuff', mp: 40, cd: 40, buff: { str: 1.0, def: 0.6, aspd: 0.4 }, dur: 15, icon: '🌑', desc: 'Your beasts become eclipse-touched: double damage, +60% defence, faster.' },
    spirit_stampede: { name: 'Spirit Stampede', kind: 'nova', mp: 40, cd: 16, pow: 1.8, r: 7, hits: 5, element: 'earth', eff: { knock: 6 }, icon: '🐘', desc: 'A herd of eclipse spirits tramples everything around you.' },
    apex_howl: { name: 'Apex Howl', kind: 'nova', mp: 35, cd: 22, pow: 1.2, r: 8, hits: 1, eff: { stun: 3.5, weaken: 6 }, icon: '🐺', desc: 'A howl that freezes every enemy in terror.' },
    eclipse_lash: { name: 'Eclipse Lash', kind: 'melee', mp: 28, cd: 9, pow: 1.6, r: 5.5, arc: 2.6, hits: 4, element: 'dark', eff: { drain: 0.2 }, icon: '➰', desc: 'Four sweeping lashes of shadow that steal life.' },
  },
  summoner: {
    eclipse_legion: { name: 'Eclipse Legion', kind: 'summon', mp: 55, cd: 45, sum: 'spirit_skeleton', n: 6, dur: 25, pow: 0.9, hpMul: 1.8, icon: '💀', desc: 'Raise six eclipse knights for 25s.' },
    soul_eclipse: { name: 'Soul Eclipse', kind: 'ground', mp: 45, cd: 18, pow: 6, r: 6, range: 16, delay: 0.6, element: 'dark', eff: { weaken: 6 }, icon: '🌑', desc: 'A black sun burns souls at the target.' },
    pact_overload: { name: 'Pact Overload', kind: 'sumbuff', mp: 35, cd: 30, buff: { str: 1.5 }, dur: 10, icon: '⚡', desc: 'Summons deal +150% damage for 10s.' },
    reaper_call: { name: 'Reaper\'s Call', kind: 'summon', mp: 60, cd: 50, sum: 'spirit_drake', n: 2, dur: 25, pow: 1.3, hpMul: 2, icon: '🐉', desc: 'Two eclipse drakes answer your call.' },
  },
};
for (const cls in ECLIPSE_ARTS) for (const id in ECLIPSE_ARTS[cls]) SKILLS[id] = Object.assign({ cls, jester: true, eclipseArt: true }, ECLIPSE_ARTS[cls][id], { desc: '🌑 Eclipse art. ' + ECLIPSE_ARTS[cls][id].desc });

// spell power: mages hit much harder with their spells (and Eclipse arts are stronger still)
function spellMult(id) {
  const S = SKILLS[id]; if (!S) return 1;
  const base = S.chainOf ? SKILLS[S.chainOf] : S;
  let m = 1;
  if (P.cls === 'mage' && base && base.cls === 'mage') m = 1.45 + Math.min(0.45, (P.stats.int || 0) * 0.0018);
  if (base && base.eclipseArt) m *= 1.15;
  return m;
}

// ---------------- new weapons ----------------
Object.assign(WEAPON_DEFS, {
  rapier: { icon: '🤺', label: 'Rapier', atk: 0.8, oneH: true, kind: 'thrust', range: 3.4, cd: 0.36, knock: 0.6, crit: 0.18, desc: 'Lightning-quick lunges, +18% crit.', names: ['Foil', 'Rapier', 'Duelling Rapier', 'Estoc', 'Swiftsting', 'Dragon Rapier', 'Starpiercer', 'Seraph Rapier', 'Void Rapier'] },
  twinblades: { icon: '⚔️', label: 'Twin Blades', atk: 0.75, kind: 'melee', range: 2.5, cd: 0.5, arc: 1.4, hits: 2, knock: 0.8, desc: 'Two-handed pair. Every swing hits twice.', names: ['Twin Knives', 'Twin Blades', 'Paired Sabres', 'Wind & Fire', 'Twin Fangs', 'Dragon Twins', 'Sun & Moon', 'Seraph Twins', 'Void Twins'] },
  chakram: { icon: '⭕', label: 'Chakram', atk: 0.9, oneH: true, kind: 'boomerang', hold: 'throw', cd: 0.7, range: 15, speed: 26, size: 0.45, element: 'wind', desc: 'A wind-edged ring that flies out and back.', names: ['Ring Blade', 'Chakram', 'War Chakram', 'Gale Ring', 'Razor Halo', 'Dragon Chakram', 'Sun Wheel', 'Seraph Chakram', 'Void Chakram'] },
  blowgun: { icon: '🎋', label: 'Blowgun', atk: 0.55, kind: 'proj', cd: 0.42, range: 16, speed: 38, size: 0.2, col: [0.5, 0.9, 0.3], eff: { poison: 4 }, effChance: 0.5, desc: 'Quick darts; half of them poison.', names: ['Reed Pipe', 'Blowgun', 'Hunter\'s Pipe', 'Viper Pipe', 'Jungle Fang', 'Dragon Pipe', 'Nightshade', 'Seraph Pipe', 'Void Pipe'] },
  lantern: { icon: '🏮', label: 'Spirit Lantern', atk: 1.1, kind: 'proj', hold: 'cast', cd: 0.8, range: 16, speed: 16, size: 0.5, element: 'fire', explode: 1.6, eff: { burn: 2 }, effChance: 0.35, desc: 'Lobs bursting will-o\'-wisps that may burn.', names: ['Candle Lamp', 'Spirit Lantern', 'Wisp Lantern', 'Ember Lamp', 'Soulfire Lantern', 'Dragonflame Lamp', 'Sunlantern', 'Seraph Lantern', 'Void Lantern'] },
  runeblade: { icon: '🗡️', label: 'Runeblade', atk: 1.05, oneH: true, kind: 'melee', range: 2.8, cd: 0.6, arc: 1.3, knock: 1.2, element: 'light', desc: 'A spellsword: rune-lit cuts of light.', names: ['Etched Blade', 'Runeblade', 'Glyph Sword', 'Sigil Edge', 'Arcblade', 'Dragonrune', 'Starrune', 'Seraph Runeblade', 'Void Runeblade'] },
  harpoon: { icon: '🔱', label: 'Harpoon', atk: 1.25, kind: 'thrust', range: 4.4, cd: 0.75, knock: 2, eff: { slow: 2 }, effChance: 0.4, desc: 'Two-handed. The longest reach; may slow.', names: ['Gig', 'Harpoon', 'Whaling Harpoon', 'Barbed Harpoon', 'Leviathan Hook', 'Dragon Harpoon', 'Tidecaller', 'Seraph Harpoon', 'Void Harpoon'] },
  bolas: { icon: '🪢', label: 'Bolas', atk: 0.8, oneH: true, kind: 'proj', hold: 'throw', cd: 0.7, range: 14, speed: 24, size: 0.35, col: [0.75, 0.6, 0.4], eff: { stun: 1 }, effChance: 0.3, desc: 'Weighted cords that may tangle a foe.', names: ['Stones & Cord', 'Bolas', 'Hunting Bolas', 'Iron Bolas', 'Snare Bolas', 'Dragon Bolas', 'Sky Bolas', 'Seraph Bolas', 'Void Bolas'] },
  censer: { icon: '🪔', label: 'Censer', atk: 0.9, kind: 'proj', hold: 'cast', cd: 0.65, range: 17, speed: 18, size: 0.45, element: 'dark', eff: { drain: 0.08 }, desc: 'Swings out soul-smoke that steals life.', names: ['Thurible', 'Censer', 'Smoke Censer', 'Spirit Censer', 'Soul Censer', 'Dragon Censer', 'Moon Censer', 'Seraph Censer', 'Void Censer'] },
  idol: { icon: '🗿', label: 'Spirit Idol', atk: 0.55, oneH: true, kind: 'proj', hold: 'cast', cd: 0.55, range: 17, speed: 30, size: 0.3, n: 2, spread: 0.2, element: 'light', desc: 'Its carved eyes fire twin rays.', names: ['Carved Idol', 'Spirit Idol', 'Totem Idol', 'Watcher Idol', 'Oracle Idol', 'Dragon Idol', 'Sun Idol', 'Seraph Idol', 'Void Idol'] },
});
CLASS_WEAPONS.fighter.push('rapier', 'twinblades');
CLASS_WEAPONS.archer.push('chakram', 'blowgun');
CLASS_WEAPONS.mage.push('lantern', 'runeblade');
CLASS_WEAPONS.beastmaster.push('harpoon', 'bolas');
if (CLASS_WEAPONS.summoner) CLASS_WEAPONS.summoner.push('censer', 'idol');
for (const k of ['rapier', 'twinblades', 'chakram', 'blowgun', 'lantern', 'runeblade', 'harpoon', 'bolas', 'censer', 'idol']) {
  const W = WEAPON_DEFS[k]; if (W.oneH) ONE_HANDED[k] = true; WEAPON_NAMES[k] = W.names; WEAPON_ATTACK[k] = { attack: 'custom', range: W.range || 3, cd: W.cd };
}
