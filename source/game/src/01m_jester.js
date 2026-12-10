// ============================================================================
//  DATA — Ignis the Night Jester: a hidden merchant who appears only after
//  you beat the Final Act beyond floor 100, and sells Eclipse-grade gear and beasts (above Mythic).
// ============================================================================
const ECLIPSE_COL = '#c070ff';
const ECLIPSE_PREFIX = ['Last Laugh', 'Moonless', 'Harlequin\'s', 'Nightfall', 'Jester\'s Grin', 'Grim Masque', 'Midnight Bell'];
const JESTER_LINES = [
  'Ah-ha! A guest! Do sit — no, not on my throne.',
  'Every bell on my hat rang for a fool who bought nothing. Ring one for me?',
  'Mythic? Mythic is what I give the children. Look here instead…',
  'I only come when the dark is bored. Lucky you — it is VERY bored.',
  'Prices? Laughable! …Mine, I mean. Laughably high.',
  'Hush now. The dungeon is listening, and it does not tip.',
  'Tick-tock, delver. When you leave this floor, I leave this world.',
];
Object.assign(ITEMS, {
  eclipse_sigil: { name: 'Eclipse Sigil', cat: 'consumable', value: 20000, icon: '🌑', desc: 'Beastmaster: ascend one of your MYTHIC beasts to ECLIPSE — far stronger, cloaked in a crown of black flame. Use it from your bag.' },
  eclipse_pact: { name: 'Eclipse Pact', cat: 'consumable', value: 20000, icon: '🃏', desc: 'Summoner: a pact signed with the Night Jester. Your summons permanently gain +35% damage, +35% health and last 25% longer. Use it from your bag.' },
});
// two Eclipse companions (every class) — only Ignis sells them
Object.assign(COMPANIONS, {
  umbral_pup: { name: 'Umbral Pup', base: 'wolf', col: 0x2a1838, size: 0.5, price: 0, icon: '🐺', jester: true, desc: 'A pup made of midnight with eyes like lanterns. Fetches from very far away and finds extra gold (+20%).', range: 5, gold: 0.2, emis: [0.18, 0.05, 0.28] },
  moonmoth: { name: 'Moonmoth', base: 'hawk', col: 0x7a3ab0, size: 0.48, price: 0, icon: '🦋', jester: true, desc: 'A great violet moth that drifts after loot. Its glow brings wisdom (+10% XP) and it fetches from far away.', fly: true, range: 5, xp: 0.1, emis: [0.25, 0.1, 0.35] },
});
for (const k of ['umbral_pup', 'moonmoth']) { const C = COMPANIONS[k], B = MONSTERS[C.base]; MONSTERS['pet_' + k] = Object.assign({}, B, { name: C.name, base: C.base, col: C.col, size: C.size, passive: true, companion: true, beastSkills: false, drops: [], emis: C.emis, fly: C.fly || B.fly, flyH: C.fly ? 1.3 : B.flyH }); }
// the hidden "Final Act" boss that guards Ignis (beyond floor 100)
dmob('abyss_harlequin', 'yeti', 'The Grinning Abyss', 0x2a1238, 1.3, [3, 2.2, 2, 1.1], 'dark', [], { adorn: ['horns', 'runes', 'shroud'], emis: [0.22, 0.04, 0.36] });
