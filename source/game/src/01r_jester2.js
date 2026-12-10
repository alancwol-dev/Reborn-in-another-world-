// ============================================================================
//  DATA — Ignis's expanded wares: a themed Eclipse armour line and two relic
//  weapons for every class, Eclipse mounts, more companions and a jester
//  summon for Summoners. All of it is sold only by Ignis.
// ============================================================================
const ECLIPSE_LINES = {
  fighter: { line: 'Night Knight', stat: ['str', 'vit'], head: ['Grinning Helm', '⛑️'], body: ['Midnight Cuirass', '🥋'], feet: ['Bellstep Greaves', '🥾'], acc: ['Gallows Medal', '🎖️'], shield: ['Last-Laugh Bulwark', '🛡️'],
    relics: [['greatsword', 'Guillotine of the Final Act'], ['warhammer', 'The Jester\'s Gavel']] },
  archer: { line: 'Moonshadow', stat: ['agi', 'str'], head: ['Hooded Masque', '🎭'], body: ['Shadowweave Jerkin', '🥋'], feet: ['Silent-Step Boots', '🥾'], acc: ['Crescent Quiver-Charm', '🌙'],
    relics: [['longbow', 'The Crescent Grin'], ['repeater', 'Bell-Bolt Repeater']] },
  mage: { line: 'Abyssal Magus', stat: ['int', 'vit'], head: ['Starless Cowl', '🧙'], body: ['Robe of a Thousand Jokes', '🥋'], feet: ['Voidwalk Slippers', '🥿'], acc: ['Orrery Pendant', '🪐'],
    relics: [['staff', 'Staff of the Starless Stage'], ['orb', 'Orb of Mirth and Ruin']] },
  beastmaster: { line: 'Ringmaster', stat: ['str', 'agi'], head: ['Ringmaster\'s Top Hat', '🎩'], body: ['Lion-Tamer\'s Coat', '🧥'], feet: ['Big-Top Boots', '🥾'], acc: ['Whistle of Command', '📯'], shield: ['Hoop of Flame', '⭕'],
    relics: [['whip', 'The Ringmaster\'s Lash'], ['claws', 'Claws of the Big Top']] },
  summoner: { line: 'Puppeteer', stat: ['int', 'agi'], head: ['Puppeteer\'s Veil', '🎭'], body: ['Stringbound Vestments', '🥋'], feet: ['Marionette Sandals', '🩴'], acc: ['Strings of Fate', '🧵'],
    relics: [['tome', 'The Puppeteer\'s Folio'], ['bell', 'Curtain-Call Bell']] },
};
// Eclipse set bonus: count of Eclipse pieces worn (weapon included)
const eclipseFull = () => 5 + (CLASS_SHIELD[P.cls] ? 1 : 0); // weapon, head, body, feet, charm (+ shield)
const eclipseSetTiers = () => [[2, '+8% attack'], [3, '+12% defence, +6% max HP'], [4, '+5% crit, +3% lifesteal'], [eclipseFull(), '+10% attack & move speed (full set)']];
// mounts (any class)
Object.assign(MOUNTS, {
  nightmare_steed: { name: 'Nightmare Steed', base: 'deer', col: 0x1a0e24, size: 1.75, speed: 2.3, jester: true, icon: '🐴', desc: 'A black horse with a mane of violet flame. Sold only by Ignis.', emis: [0.3, 0.06, 0.45] },
  moonfang: { name: 'Moonfang', base: 'wolf', col: 0x3a2a58, size: 2.1, speed: 2.35, jester: true, icon: '🐺', desc: 'A huge wolf of midnight fur that runs without a sound.', emis: [0.18, 0.08, 0.35] },
  harlequin_drake: { name: 'Harlequin Drake', base: 'drake', col: 0x5a1a7a, size: 2.1, speed: 2.5, jester: true, icon: '🐉', desc: 'A chequered violet drake that flies faster than any other mount.', fly: true, emis: [0.35, 0.08, 0.5] },
});
for (const k of ['nightmare_steed', 'moonfang', 'harlequin_drake']) { const Mt = MOUNTS[k], B = MONSTERS[Mt.base]; MONSTERS['mount_' + k] = Object.assign({}, B, { name: Mt.name, base: Mt.base, col: Mt.col, size: Mt.size, passive: true, companion: true, drops: [], emis: Mt.emis, fly: Mt.fly || false, flyH: Mt.fly ? 1.2 : 0 }); }
// companions (any class)
Object.assign(COMPANIONS, {
  bell_imp: { name: 'Bell Imp', base: 'wisp', col: 0x8a3ad0, size: 0.45, price: 0, icon: '🔔', jester: true, desc: 'A giggling imp in a tiny jester hat. Finds extra gold (+15%) and extra XP (+5%).', fly: true, range: 4.5, gold: 0.15, xp: 0.05, emis: [0.3, 0.1, 0.45] },
  shadow_fox: { name: 'Shadow Fox', base: 'wolf', col: 0x2a1a30, size: 0.42, price: 0, icon: '🦊', jester: true, desc: 'A sly fox of living shadow. Fetches from very far away and digs up extra gold (+25%).', range: 6, gold: 0.25, emis: [0.15, 0.04, 0.25] },
  eclipse_owl: { name: 'Eclipse Owl', base: 'hawk', col: 0x3a2a4a, size: 0.42, price: 0, icon: '🦉', jester: true, desc: 'An owl with eyes like two eclipses. Its wisdom grants +15% XP.', fly: true, range: 5, xp: 0.15, emis: [0.2, 0.1, 0.35] },
});
for (const k of ['bell_imp', 'shadow_fox', 'eclipse_owl']) { const C = COMPANIONS[k], B = MONSTERS[C.base]; MONSTERS['pet_' + k] = Object.assign({}, B, { name: C.name, base: C.base, col: C.col, size: C.size, passive: true, companion: true, beastSkills: false, drops: [], emis: C.emis, fly: C.fly || B.fly, flyH: C.fly ? 1.3 : B.flyH }); }
// summoner: the Harlequin Marionette (taught only by Ignis)
MONSTERS.spirit_harlequin = Object.assign({}, MONSTERS.bandit, { name: 'Harlequin Marionette', base: 'bandit', col: 0x6a2a9a, size: 1.15, emis: [0.3, 0.08, 0.45], spirit: true, noContract: true, passive: false, beastSkills: false, drops: [], noElement: true, skin: 0xf4f0f8, hair: 0x1a0e24, outfit: 0x6a2a9a, outfit2: 0x1a0e24, hat: null, armorTier: 4 });
SKILLS.summon_harlequin = { name: 'Harlequin Marionette', cls: 'summoner', kind: 'summon', jester: true, mp: 40, cd: 30, sum: 'spirit_harlequin', n: 2, dur: 30, pow: 1.5, hpMul: 2.4, taunt: true, icon: '🃏', desc: 'Two life-sized jester puppets dance into battle — tough, hard-hitting, and they draw enemies away from you.' };
