// ============================================================================
//  DATA — cures for the new enemy status attacks (bleed, chill/freeze, curse)
// ============================================================================
Object.assign(ITEMS, {
  bandage: { name: 'Bandage', cat: 'consumable', value: 8, buy: 20, icon: '🩹', heal: 30, cures: ['bleed'], desc: 'Stops bleeding and restores 30 HP.' },
  warming_tonic: { name: 'Warming Tonic', cat: 'consumable', value: 16, buy: 40, icon: '🍵', heal: 20, cures: ['chill', 'freeze', 'slow'], ward: ['chill', 'freeze'], wardT: 30, desc: 'Thaws you out (even while frozen) and keeps the cold off for 30s.' },
  purifying_salts: { name: 'Purifying Salts', cat: 'consumable', value: 22, buy: 55, icon: '🧂', cures: ['poison', 'weaken'], ward: ['poison'], wardT: 30, desc: 'Purges poison and curses; poison can\'t take hold for 30s.' },
  panacea: { name: 'Panacea', cat: 'consumable', value: 90, buy: 260, icon: '⚗️', heal: 80, cures: ['all'], ward: ['all'], wardT: 45, desc: 'Cures every ailment and grants 45s of immunity to them.' },
});
ITEMS.antidote.desc = 'Cures poison, burning, bleeding, chill and slows.';
BREWS.push(
  { out: 'bandage', n: 3, need: { leather: 1, healing_herb: 1 }, lv: 1, xp: 4 },
  { out: 'bandage', n: 4, need: { spider_silk: 2, healing_herb: 1 }, lv: 2, xp: 5 },
  { out: 'warming_tonic', n: 2, need: { coal: 1, berries: 2, healing_herb: 1 }, lv: 3, xp: 6 },
  { out: 'warming_tonic', n: 3, need: { ember_stone: 1, berries: 2 }, lv: 5, xp: 8 },
  { out: 'purifying_salts', n: 2, need: { healing_herb: 2, frost_lily: 1 }, lv: 5, xp: 8 },
  { out: 'panacea', n: 1, need: { antidote: 2, glowcap: 1, wisp_essence: 1 }, lv: 10, xp: 18 },
);
