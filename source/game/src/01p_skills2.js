// ============================================================================
//  SKILLS II — six new techniques for every class (found as skill books, in
//  Arcane Library stock and from each library's Class Trainer), plus CHAINS:
//  a chain skill can be pressed again within a short window to unleash its
//  follow-up moves (stage 2, then a finisher). Follow-ups cost a little MP,
//  have no cooldown of their own and grow with the starter's skill level.
// ============================================================================
const CHAIN_WIN = 2.6;
// follow-up stages (never learned on their own)
const CHAIN_STAGES = {
  // ---- fighter ----
  ps_rising: { name: 'Rising Cut', kind: 'melee', mp: 4, pow: 2.0, r: 3.4, arc: 1.8, eff: { knock: 3 }, icon: '⤴️' },
  ps_crash: { name: 'Crashing Finale', kind: 'nova', mp: 6, pow: 3.0, r: 4, hits: 1, element: 'earth', eff: { stun: 1.2, knock: 6 }, icon: '💢' },
  rb_cleave: { name: 'Sky Cleave', kind: 'melee', mp: 5, pow: 2.6, r: 3.8, arc: 2.4, element: 'wind', eff: { knock: 5 }, icon: '🌤️' },
  rb_meteor: { name: 'Meteor Drop', kind: 'nova', mp: 8, pow: 4.2, r: 4.8, hits: 1, element: 'earth', eff: { stun: 1.8 }, icon: '☄️' },
  df_twin: { name: 'Twin Fang', kind: 'melee', mp: 5, pow: 1.5, r: 3.2, arc: 1.6, hits: 2, element: 'fire', eff: { burn: 3 }, icon: '🦷' },
  df_roar: { name: 'Dragon\'s Roar', kind: 'nova', mp: 8, pow: 2.6, r: 5.5, hits: 2, element: 'fire', eff: { burn: 5, weaken: 4 }, icon: '🐲' },
  // ---- archer ----
  ms_volley: { name: 'Follow-up Volley', kind: 'proj', mp: 4, pow: 1.1, n: 7, spread: 0.9, speed: 28, icon: '🎯' },
  ms_snipe: { name: 'Kill Shot', kind: 'proj', mp: 6, pow: 4.5, n: 1, pierce: true, speed: 44, execute: true, icon: '🔺' },
  ts_triple: { name: 'Triple Volley', kind: 'proj', mp: 4, pow: 1.4, n: 3, spread: 0.3, speed: 32, icon: '🏹' },
  ts_ballista: { name: 'Ballista Bolt', kind: 'proj', mp: 7, pow: 4.0, n: 1, pierce: true, speed: 40, explode: 3, eff: { knock: 6 }, icon: '💥' },
  sd_arrows: { name: 'Phantom Arrows', kind: 'proj', mp: 5, pow: 1.0, n: 10, spread: 6.28, speed: 26, element: 'dark', icon: '👻' },
  sd_fall: { name: 'Nightfall', kind: 'ground', mp: 8, pow: 3.2, r: 4.5, range: 16, delay: 0.4, element: 'dark', eff: { weaken: 5, slow: 3 }, icon: '🌑' },
  // ---- mage ----
  fb_wave: { name: 'Flame Wave', kind: 'melee', mp: 6, pow: 2.2, r: 5.5, arc: 2.6, element: 'fire', eff: { burn: 4 }, icon: '🌊' },
  fb_inferno: { name: 'Inferno', kind: 'ground', mp: 10, pow: 1.3, r: 4.5, range: 16, hits: 5, element: 'fire', eff: { burn: 5 }, icon: '🔥' },
  as_chain: { name: 'Chain Lightning', kind: 'proj', mp: 5, pow: 1.6, n: 3, spread: 0.5, speed: 46, pierce: true, element: 'wind', eff: { stun: 0.4 }, icon: '⚡' },
  as_clap: { name: 'Thunderclap', kind: 'nova', mp: 9, pow: 3.2, r: 6, hits: 1, element: 'wind', eff: { stun: 2, knock: 6 }, icon: '🌩️' },
  fs_shatter: { name: 'Shatter', kind: 'nova', mp: 6, pow: 2.4, r: 5, hits: 1, element: 'water', eff: { slow: 4 }, icon: '💠' },
  fs_glacier: { name: 'Glacial Spear', kind: 'proj', mp: 9, pow: 4.4, n: 1, speed: 34, pierce: true, size: 0.9, element: 'water', eff: { stun: 1.5 }, icon: '🧊' },
  // ---- beastmaster ----
  lf_crack: { name: 'Whip Crack', kind: 'melee', mp: 4, pow: 1.8, r: 4.5, arc: 1.0, eff: { stun: 0.8 }, icon: '💥' },
  lf_hunt: { name: 'Pack Ambush', kind: 'nova', mp: 7, pow: 1.6, r: 5.5, hits: 2, eff: { weaken: 4 }, icon: '🐾' },
  pl_rend: { name: 'Rend', kind: 'melee', mp: 5, pow: 1.1, r: 3.2, arc: 1.6, hits: 3, eff: { poison: 4 }, icon: '🩸' },
  pl_howl: { name: 'Savage Howl', kind: 'nova', mp: 8, pow: 1.8, r: 6, hits: 1, eff: { stun: 1.8 }, icon: '🐺' },
  ac_sic: { name: 'Sic \'Em!', kind: 'petbuff', mp: 5, buff: { str: 0.45, aspd: 0.5 }, dur: 6, icon: '📯' },
  ac_ambush: { name: 'Stampede', kind: 'nova', mp: 9, pow: 2.4, r: 6.5, hits: 3, element: 'earth', eff: { knock: 5 }, icon: '🦬' },
  // ---- summoner ----
  sb_rend: { name: 'Soul Rend', kind: 'nova', mp: 5, pow: 2.0, r: 4.5, hits: 1, element: 'dark', eff: { drain: 0.3 }, icon: '💜' },
  sb_harvest: { name: 'Soul Harvest', kind: 'heal', mp: 7, pow: 2.2, icon: '🌙' },
  sc_rend: { name: 'Soul Tear', kind: 'proj', mp: 5, pow: 1.4, n: 4, spread: 0.6, speed: 28, element: 'dark', eff: { weaken: 3 }, icon: '🕸️' },
  sc_harvest: { name: 'Spirit Eruption', kind: 'nova', mp: 9, pow: 3.6, r: 6, hits: 1, element: 'dark', eff: { stun: 1.4, drain: 0.2 }, icon: '💀' },
  vr_surge: { name: 'Rift Surge', kind: 'ground', mp: 6, pow: 1.4, r: 4.5, range: 16, hits: 3, element: 'dark', eff: { slow: 3 }, icon: '🌀' },
  vr_collapse: { name: 'Rift Collapse', kind: 'ground', mp: 10, pow: 5.0, r: 5.5, range: 16, delay: 0.7, element: 'dark', eff: { stun: 2 }, icon: '🕳️' },
};
for (const k in CHAIN_STAGES) SKILLS[k] = Object.assign({ cls: 'chain', cd: 0, desc: 'A chain follow-up.' }, CHAIN_STAGES[k]);
// existing starter skills that now chain
const CHAIN_LINKS = {
  power_slash: ['ps_rising', 'ps_crash'], multishot: ['ms_volley', 'ms_snipe'], fireball: ['fb_wave', 'fb_inferno'],
  lash_flurry: ['lf_crack', 'lf_hunt'], spirit_bolt: ['sb_rend', 'sb_harvest'],
};
Object.assign(SKILLS, {
  // ---- fighter ----
  rising_blade: { name: 'Rising Blade', cls: 'fighter', kind: 'melee', mp: 12, cd: 6, pow: 1.8, r: 3.2, arc: 1.4, book: true, chain: ['rb_cleave', 'rb_meteor'], icon: '🗡️', desc: 'An upward slash that launches a three-hit combo.' },
  dragon_fang: { name: 'Dragon Fang', cls: 'fighter', kind: 'dash', mp: 14, cd: 8, pow: 1.8, dist: 8, element: 'fire', eff: { burn: 2 }, book: true, chain: ['df_twin', 'df_roar'], icon: '🐉', desc: 'Lunge through enemies in a burst of flame.' },
  ground_slam: { name: 'Ground Slam', cls: 'fighter', kind: 'nova', mp: 18, cd: 9, pow: 2.4, r: 4.5, hits: 1, element: 'earth', eff: { stun: 1.4, knock: 4 }, book: true, icon: '🔨', desc: 'Slam the ground, stunning everything around you.' },
  leap_strike: { name: 'Leap Strike', cls: 'fighter', kind: 'dash', mp: 12, cd: 7, pow: 2.6, dist: 11, invuln: 0.35, eff: { knock: 6 }, book: true, icon: '🦘', desc: 'Leap a long way, crashing into anything you hit.' },
  bloodlust: { name: 'Bloodlust', cls: 'fighter', kind: 'buff', mp: 20, cd: 26, buff: { str: 0.3, crit: 0.2, spd: 0.15 }, dur: 12, book: true, icon: '🩸', desc: '+30% attack, +20% crit and faster movement for 12s.' },
  shield_wall: { name: 'Shield Wall', cls: 'fighter', kind: 'buff', mp: 18, cd: 28, buff: { def: 1.0 }, dur: 8, party: true, book: true, icon: '🧱', desc: 'Double your defence (and your companions\') for 8s.' },
  // ---- archer ----
  twin_shot: { name: 'Twin Shot', cls: 'archer', kind: 'proj', mp: 8, cd: 5, pow: 1.6, n: 2, spread: 0.12, speed: 34, book: true, chain: ['ts_triple', 'ts_ballista'], icon: '🏹', desc: 'Two quick arrows that open a volley combo.' },
  shadow_step: { name: 'Shadow Step', cls: 'archer', kind: 'dash', mp: 12, cd: 9, pow: 1.4, dist: 8, invuln: 0.5, element: 'dark', book: true, chain: ['sd_arrows', 'sd_fall'], icon: '🌘', desc: 'Vanish through enemies, then rain phantom arrows.' },
  marking_shot: { name: 'Hunter\'s Mark', cls: 'archer', kind: 'proj', mp: 8, cd: 6, pow: 1.6, n: 1, speed: 38, eff: { weaken: 8, slow: 2 }, book: true, icon: '🎯', desc: 'Marks a target: it deals less damage and slows.' },
  snare_trap: { name: 'Snare Trap', cls: 'archer', kind: 'ground', mp: 14, cd: 10, pow: 0.8, r: 3.2, range: 12, eff: { stun: 2.2, slow: 4 }, book: true, icon: '🪤', desc: 'Spring a trap that roots everything in the area.' },
  sunfire_arrow: { name: 'Sunfire Arrow', cls: 'archer', kind: 'proj', mp: 16, cd: 7, pow: 2.6, n: 1, speed: 32, explode: 3.2, element: 'light', eff: { burn: 4 }, book: true, icon: '🌞', desc: 'A blazing arrow of sunlight that bursts on impact.' },
  wind_step: { name: 'Wind Step', cls: 'archer', kind: 'buff', mp: 14, cd: 22, buff: { spd: 0.4, aspd: 0.3 }, dur: 10, book: true, icon: '🍃', desc: 'Move 40% and shoot 30% faster for 10s.' },
  // ---- mage ----
  arc_spark: { name: 'Arc Spark', cls: 'mage', kind: 'proj', mp: 8, cd: 4, pow: 1.6, n: 1, speed: 46, element: 'wind', eff: { stun: 0.3 }, school: 'wind', book: true, chain: ['as_chain', 'as_clap'], icon: '✴️', desc: 'A crackling spark that builds into a lightning combo.' },
  frost_spiral: { name: 'Frost Spiral', cls: 'mage', kind: 'proj', mp: 12, cd: 6, pow: 1.2, n: 6, spread: 6.28, speed: 22, element: 'water', eff: { slow: 3 }, school: 'water', book: true, chain: ['fs_shatter', 'fs_glacier'], icon: '❄️', desc: 'Ice shards spiral outwards; chain into Shatter and a Glacial Spear.' },
  blizzard: { name: 'Blizzard', cls: 'mage', kind: 'ground', mp: 32, cd: 14, pow: 0.8, r: 5.5, range: 16, hits: 7, element: 'water', eff: { slow: 4 }, school: 'water', book: true, icon: '🌨️', desc: 'A long freezing storm at the target area.' },
  arcane_missiles: { name: 'Arcane Missiles', cls: 'mage', kind: 'proj', mp: 12, cd: 4, pow: 1.0, n: 5, spread: 0.45, speed: 30, school: 'arcane', book: true, icon: '🔮', desc: 'Five bolts of raw arcane force.' },
  life_bloom: { name: 'Life Bloom', cls: 'mage', kind: 'heal', mp: 24, cd: 14, pow: 2.6, element: 'light', school: 'light', book: true, icon: '🌸', desc: 'A powerful heal for you and nearby allies.' },
  magma_burst: { name: 'Magma Burst', cls: 'mage', kind: 'nova', mp: 24, cd: 10, pow: 2.2, r: 5, hits: 2, element: 'fire', eff: { burn: 4, knock: 4 }, school: 'fire', book: true, icon: '🌋', desc: 'Erupt molten rock all around you.' },
  // ---- beastmaster ----
  predator_lunge: { name: 'Predator Lunge', cls: 'beastmaster', kind: 'dash', mp: 10, cd: 7, pow: 1.6, dist: 9, eff: { knock: 3 }, book: true, chain: ['pl_rend', 'pl_howl'], icon: '🐆', desc: 'Pounce like a hunting cat, then rend and howl.' },
  alpha_command: { name: 'Alpha Command', cls: 'beastmaster', kind: 'nova', mp: 12, cd: 10, pow: 1.0, r: 4.5, hits: 1, eff: { weaken: 3 }, book: true, chain: ['ac_sic', 'ac_ambush'], icon: '📯', desc: 'A command shout; chain to send your beasts into a frenzy and a stampede.' },
  serpent_whip: { name: 'Serpent Whip', cls: 'beastmaster', kind: 'proj', mp: 9, cd: 5, pow: 1.6, n: 1, speed: 30, pierce: true, eff: { poison: 6 }, book: true, icon: '🐍', desc: 'A venomous lash that poisons everything in a line.' },
  feral_bond: { name: 'Feral Bond', cls: 'beastmaster', kind: 'petbuff', mp: 20, cd: 26, buff: { str: 0.4, def: 0.3, spd: 0.2 }, dur: 14, book: true, icon: '🤝', desc: 'Beasts gain +40% attack, +30% defence and speed.' },
  trample: { name: 'Trample', cls: 'beastmaster', kind: 'nova', mp: 18, cd: 10, pow: 1.4, r: 5, hits: 2, element: 'earth', eff: { knock: 7 }, book: true, icon: '🐘', desc: 'The ground shakes as if a herd charged through.' },
  thorn_lash: { name: 'Thorn Lash', cls: 'beastmaster', kind: 'melee', mp: 12, cd: 6, pow: 1.9, r: 4.8, arc: 2.2, element: 'earth', eff: { slow: 3, poison: 3 }, book: true, icon: '🌿', desc: 'A wide thorned whip sweep that slows and poisons.' },
  // ---- summoner ----
  soul_chains: { name: 'Soul Chains', cls: 'summoner', kind: 'proj', mp: 10, cd: 7, pow: 1.4, n: 1, speed: 30, element: 'dark', eff: { stun: 1.5 }, book: true, chain: ['sc_rend', 'sc_harvest'], icon: '⛓️', desc: 'Bind a foe with spirit chains, then tear and erupt.' },
  void_rift: { name: 'Void Rift', cls: 'summoner', kind: 'ground', mp: 16, cd: 10, pow: 1.6, r: 3.5, range: 16, element: 'dark', book: true, chain: ['vr_surge', 'vr_collapse'], icon: '🌌', desc: 'Tear open a rift; chain to widen it and collapse it.' },
  summon_twin_wolves: { name: 'Twin Wolves', cls: 'summoner', kind: 'summon', mp: 26, cd: 18, sum: 'spirit_wolf', n: 2, dur: 30, pow: 0.75, book: true, icon: '🐺', desc: 'Call two spirit wolves at once.' },
  summon_imps: { name: 'Imp Swarm', cls: 'summoner', kind: 'summon', mp: 30, cd: 24, sum: 'spirit_imp', n: 3, dur: 18, pow: 0.6, book: true, icon: '😈', desc: 'Three fire imps that pelt enemies for 18s.' },
  empower_spirits: { name: 'Empower Spirits', cls: 'summoner', kind: 'sumbuff', mp: 18, cd: 20, buff: { str: 0.8 }, dur: 8, book: true, icon: '💫', desc: 'Summons deal +80% damage for 8s.' },
  spirit_nova: { name: 'Spirit Nova', cls: 'summoner', kind: 'nova', mp: 18, cd: 9, pow: 2.0, r: 5, hits: 2, element: 'dark', eff: { weaken: 4 }, book: true, icon: '🔆', desc: 'A ring of spirit energy bursts out from you.' },
});
for (const id in CHAIN_LINKS) SKILLS[id].chain = CHAIN_LINKS[id];
for (const id in SKILLS) { const S = SKILLS[id]; if (!S.chain) continue; for (const st of S.chain) SKILLS[st].chainOf = id; S.desc += ` ⛓ Chain: press again for ${S.chain.map(st => SKILLS[st].name).join(' → ')}.`; }
