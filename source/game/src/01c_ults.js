// ============================================================================
//  LEVEL 70 ULTIMATES — two huge area attacks per class, and elemental
//  ultimate attacks for a Beastmaster's contracted beasts.
// ============================================================================
const ULT_LEVEL = 70;
Object.assign(SKILLS, {
  // fighter
  ult_cataclysm: { name: 'Cataclysm Cleave', cls: 'fighter', kind: 'nova', ult: true, mp: 40, cd: 55, pow: 14, r: 12, hits: 1, element: 'earth', eff: { stun: 2, knock: 9 }, icon: '☄️', desc: 'Leap and drive your blade into the ground, shattering everything within 12m.' },
  ult_tempest: { name: 'Thousand-Blade Tempest', cls: 'fighter', kind: 'nova', ult: true, mp: 45, cd: 75, pow: 2.6, r: 10, hits: 10, element: 'wind', icon: '🌪️', desc: 'Become a storm of steel: ten sweeping strikes across 10m.' },
  // archer
  ult_starfall: { name: 'Starfall Barrage', cls: 'archer', kind: 'ground', ult: true, mp: 40, cd: 55, pow: 2.4, r: 12, range: 26, hits: 12, element: 'light', icon: '🌠', desc: 'Call down twelve volleys of starlit arrows on a 12m area.' },
  ult_arrowstorm: { name: 'Hundred-Arrow Storm', cls: 'archer', kind: 'proj', ult: true, mp: 45, cd: 70, pow: 5, n: 36, spread: 7, speed: 30, pierce: true, icon: '🎇', desc: 'Loose 36 piercing arrows in every direction at once.' },
  // mage
  ult_meteor: { name: 'Meteor Storm', cls: 'mage', kind: 'ground', ult: true, mp: 60, cd: 60, pow: 4, r: 13, range: 28, hits: 8, element: 'fire', eff: { burn: 4 }, icon: '☄️', desc: 'Rain eight meteors over a 13m area, setting it ablaze.' },
  ult_zero: { name: 'Absolute Zero', cls: 'mage', kind: 'nova', ult: true, mp: 60, cd: 80, pow: 10, r: 14, hits: 1, element: 'water', eff: { stun: 3, slow: 6 }, icon: '❄️', desc: 'Freeze the world around you solid — 14m, enemies frozen for 3s.' },
  // beastmaster
  ult_wildhunt: { name: 'The Wild Hunt', cls: 'beastmaster', kind: 'wildhunt', ult: true, mp: 50, cd: 60, buff: { str: 1.0, spd: 0.3 }, dur: 15, icon: '🐾', desc: 'Every beast unleashes its elemental ultimate at once, then fights with double strength for 15s.' },
  ult_stampede: { name: 'Primal Stampede', cls: 'beastmaster', kind: 'nova', ult: true, mp: 45, cd: 70, pow: 4, r: 11, hits: 4, element: 'earth', eff: { knock: 6 }, icon: '🦬', desc: 'Summon a spectral stampede that tramples everything within 11m four times.' },
  // beasts: one ultimate per element
  pult_fire: { name: 'Inferno Burst', cls: 'pet', kind: 'nova', ult: true, cd: 40, pow: 10, r: 9, hits: 1, element: 'fire', eff: { burn: 5 }, icon: '🔥', desc: 'Erupts in a 9m pillar of flame.' },
  pult_water: { name: 'Tidal Wave', cls: 'pet', kind: 'ground', ult: true, cd: 40, pow: 4.5, r: 10, range: 16, hits: 2, element: 'water', eff: { slow: 5, knock: 7 }, icon: '🌊', desc: 'Crashes a great wave over a 10m area.' },
  pult_earth: { name: 'Tectonic Quake', cls: 'pet', kind: 'nova', ult: true, cd: 40, pow: 9, r: 11, hits: 1, element: 'earth', eff: { stun: 1.5 }, icon: '🌋', desc: 'Splits the ground for 11m, stunning everything.' },
  pult_wind: { name: 'Cyclone', cls: 'pet', kind: 'ground', ult: true, cd: 40, pow: 2, r: 9, range: 16, hits: 7, element: 'wind', eff: { knock: 3 }, icon: '🌀', desc: 'Spins up a 9m cyclone that strikes seven times.' },
  pult_light: { name: 'Judgement Ray', cls: 'pet', kind: 'ground', ult: true, cd: 40, pow: 15, r: 7, range: 16, hits: 1, delay: 0.7, element: 'light', icon: '✴️', desc: 'Calls a blinding pillar of light down on a 7m area.' },
  pult_dark: { name: 'Void Collapse', cls: 'pet', kind: 'ground', ult: true, cd: 40, pow: 3.6, r: 9, range: 16, hits: 3, element: 'dark', eff: { drain: 0.3, weaken: 6 }, icon: '🕳️', desc: 'Opens a 9m void that drains life and weakens foes.' },
});
const CLASS_ULTS = { fighter: ['ult_cataclysm', 'ult_tempest'], archer: ['ult_starfall', 'ult_arrowstorm'], mage: ['ult_meteor', 'ult_zero'], beastmaster: ['ult_wildhunt', 'ult_stampede'] };
const PET_ULT = el => 'pult_' + (el || 'earth');
