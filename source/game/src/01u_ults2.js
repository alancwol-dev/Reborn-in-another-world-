// ============================================================================
//  ULTIMATES II — four more ultimates for every class, awakening at levels
//  75, 80, 90 and 100. You still have two ultimate slots: choose which two
//  to carry in Skills → Ultimates.
// ============================================================================
const ULT2 = {
  fighter: {
    ult_worldbreaker: [75, { name: 'Worldbreaker', kind: 'ground', mp: 55, cd: 70, pow: 16, r: 11, range: 14, delay: 0.9, element: 'earth', eff: { stun: 3, knock: 8 }, icon: '🌋', desc: 'Hurl yourself skyward and crash down at a point, splitting the earth for 11m.' }],
    ult_avatar_blades: [80, { name: 'Avatar of Blades', kind: 'buff', mp: 50, cd: 90, buff: { str: 1.2, aspd: 0.5, crit: 0.3 }, dur: 15, icon: '⚔️', desc: 'Become a living weapon: +120% attack, +50% attack speed and +30% crit for 15s.' }],
    ult_dragonfire_slash: [90, { name: 'Dragonfire Slash', kind: 'melee', mp: 60, cd: 75, pow: 18, r: 14, arc: 2.2, element: 'fire', eff: { burn: 6, knock: 10 }, icon: '🐉', desc: 'One swing that releases a 14m wave of dragonfire in front of you.' }],
    ult_thousand_suns: [100, { name: 'Judgement of a Thousand Suns', kind: 'nova', mp: 70, cd: 95, pow: 4, r: 12, hits: 6, element: 'light', eff: { stun: 1 }, icon: '☀️', desc: 'Six blazing sunbursts explode around you across 12m.' }],
  },
  archer: {
    ult_moonpiercer: [75, { name: 'Moonpiercer', kind: 'proj', mp: 55, cd: 65, pow: 30, n: 1, speed: 70, pierce: true, size: 1.2, explode: 6, element: 'dark', eff: { weaken: 6 }, icon: '🌙', desc: 'A single black arrow that pierces everything in its path and bursts at the end.' }],
    ult_hunters_trance: [80, { name: 'Hunter\'s Trance', kind: 'buff', mp: 45, cd: 85, buff: { crit: 0.6, aspd: 0.6, spd: 0.4 }, dur: 15, icon: '🧿', desc: '+60% crit, +60% attack speed and +40% speed for 15s.' }],
    ult_tempest_rain: [90, { name: 'Tempest Rain', kind: 'ground', mp: 60, cd: 75, pow: 1.8, r: 14, range: 26, hits: 16, element: 'wind', eff: { stun: 0.3 }, icon: '⛈️', desc: 'Sixteen volleys of storm arrows over a 14m area.' }],
    ult_phoenix_volley: [100, { name: 'Phoenix Volley', kind: 'proj', mp: 70, cd: 90, pow: 12, n: 3, spread: 0.3, speed: 40, explode: 7, element: 'fire', eff: { burn: 6 }, icon: '🐦‍🔥', desc: 'Three phoenix arrows that explode in huge fireballs.' }],
  },
  mage: {
    ult_heavens_wrath: [75, { name: 'Heaven\'s Wrath', kind: 'ground', mp: 65, cd: 70, pow: 26, r: 12, range: 26, delay: 1.2, element: 'light', eff: { stun: 2 }, icon: '✨', desc: 'A colossal pillar of holy light smites a 12m area.' }],
    ult_black_sun: [80, { name: 'Black Sun', kind: 'proj', mp: 70, cd: 85, pow: 3, n: 1, speed: 5, pierce: true, tick: 0.2, life: 6, size: 4, element: 'dark', eff: { slow: 5, weaken: 4 }, icon: '🌑', desc: 'Launch a slow black sun that devours everything it passes over.' }],
    ult_storm_ages: [90, { name: 'Storm of the Ages', kind: 'ground', mp: 75, cd: 80, pow: 2.8, r: 14, range: 26, hits: 12, element: 'wind', eff: { stun: 0.5 }, icon: '🌩️', desc: 'Twelve lightning strikes tear through a 14m area.' }],
    ult_genesis: [100, { name: 'Genesis', kind: 'nova', mp: 80, cd: 100, pow: 8, r: 15, hits: 3, element: 'earth', eff: { stun: 2, knock: 10 }, icon: '🌍', desc: 'Remake the world around you: three cataclysmic shockwaves across 15m.' }],
  },
  beastmaster: {
    ult_alpha_roar: [75, { name: 'Roar of the Alpha', kind: 'nova', mp: 50, cd: 70, pow: 6, r: 14, hits: 1, eff: { stun: 4, weaken: 8 }, icon: '🦁', desc: 'A roar that freezes every enemy within 14m in terror for 4s.' }],
    ult_beast_god: [80, { name: 'Awaken the Beast God', kind: 'petbuff', mp: 55, cd: 90, buff: { str: 1.5, def: 1, aspd: 0.6, spd: 0.4 }, dur: 20, icon: '👑', desc: 'Your beasts become gods: +150% attack, double defence, much faster, for 20s.' }],
    ult_spirit_pack: [90, { name: 'Spirit Pack', kind: 'summon', mp: 60, cd: 80, sum: 'spirit_wolf', n: 6, dur: 20, pow: 1, icon: '🐺', desc: 'Six spirit wolves burst out to hunt beside you for 20s.' }],
    ult_world_serpent: [100, { name: 'World Serpent', kind: 'ground', mp: 70, cd: 95, pow: 5, r: 13, range: 22, hits: 5, element: 'earth', eff: { poison: 6, knock: 6 }, icon: '🐍', desc: 'A colossal serpent erupts from the ground five times, crushing and poisoning.' }],
  },
  summoner: {
    ult_dragon_court: [75, { name: 'Dragon Court', kind: 'summon', mp: 70, cd: 90, sum: 'spirit_drake', n: 3, dur: 25, pow: 1.6, hpMul: 2.5, icon: '🐲', desc: 'Three spirit drakes answer your call for 25s.' }],
    ult_soul_harvest: [80, { name: 'Soul Harvest', kind: 'nova', mp: 55, cd: 75, pow: 6, r: 14, hits: 1, element: 'dark', eff: { drain: 0.4, weaken: 6 }, icon: '💀', desc: 'Reap every soul within 14m, healing for 40% of the damage.' }],
    ult_spirit_storm: [90, { name: 'Spirit Storm', kind: 'ground', mp: 65, cd: 80, pow: 2.5, r: 13, range: 24, hits: 10, element: 'light', icon: '👻', desc: 'Ten waves of shrieking spirits sweep a 13m area.' }],
    ult_eternal_pact: [100, { name: 'Eternal Pact', kind: 'sumbuff', mp: 60, cd: 95, buff: { str: 2.5, spd: 0.5 }, dur: 15, icon: '♾️', desc: 'Your summons deal +250% damage and move faster for 15s.' }],
  },
};
const ULT_ALL = {}, ULT_UNLOCK = {};
for (const cls in ULT2) {
  ULT_ALL[cls] = CLASS_ULTS[cls].slice();
  for (const id in ULT2[cls]) { const [lv, def] = ULT2[cls][id]; SKILLS[id] = Object.assign({ cls, ult: true }, def); ULT_UNLOCK[id] = lv; ULT_ALL[cls].push(id); }
  for (const id of CLASS_ULTS[cls]) ULT_UNLOCK[id] = ULT_LEVEL;
}
// CLASS_ULTS[cls] now means "the two ultimates in your slots" (defaults: the level-70 pair)
for (const cls in ULT_ALL) Object.defineProperty(CLASS_ULTS, cls, {
  enumerable: true, configurable: true,
  get() { const all = ULT_ALL[cls], s = (typeof P !== 'undefined' && P && P.cls === cls && P.ultSlots) || []; const out = [0, 1].map(i => s[i] && P.skills && P.skills[s[i]] && all.includes(s[i]) ? s[i] : null); if (!out[0]) out[0] = all.find(id => id !== out[1]); if (!out[1]) out[1] = all.find(id => id !== out[0]); return out; },
});
