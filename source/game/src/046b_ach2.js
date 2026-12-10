// ============================================================================
//  200 MORE ACHIEVEMENTS — tiered goals generated from the game's counters.
// ============================================================================
(() => {
  const add = (id, icon, name, desc, goal, prog, gold, cat) => ACHIEVEMENTS.push({ id, icon, name, desc, goal, prog, gold, cat });
  const S = k => A => A.s[k] || 0;
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  const tiers = (base, icon, title, descF, goals, prog, goldF, cat) => goals.forEach((g, i) => add(`${base}_${i + 1}`, icon, `${title} ${roman[i]}`, descF(g), g, prog, goldF(g, i), cat));
  const fmt = n => n.toLocaleString();
  // --- hunting each kind of foe (55) ---
  const foes = [['slime', '🟢', 'Slime'], ['wolf', '🐺', 'Wolf'], ['boar', '🐗', 'Boar'], ['bear', '🐻', 'Bear'], ['golem', '🗿', 'Golem'], ['wisp', '✨', 'Wisp'], ['deer', '🦌', 'Deer'], ['rabbit', '🐇', 'Rabbit'], ['bandit', '🗡️', 'Bandit'], ['bandit_archer', '🏹', 'Bandit Archer'], ['bandit_chief', '👺', 'Bandit Captain']];
  for (const [t, icon, nm] of foes) {
    const big = t === 'bandit_chief' ? [1, 5, 15, 40, 100] : t.startsWith('bandit') ? [5, 25, 75, 200, 500] : [10, 50, 150, 400, 1000];
    const pl = { Wolf: 'Wolves', Deer: 'Deer', 'Bandit Captain': 'Bandit Captains' }[nm] || nm + 's';
    tiers('hunt_' + t, icon, `${nm} Hunter`, g => `Defeat ${fmt(g)} ${g > 1 ? pl : nm}.`, big, S(t), (g, i) => 40 * (i + 1) * (i + 1), 'Hunting');
  }
  // --- elemental foes (24) ---
  for (const el of ELEMENTS) tiers('el_' + el, { fire: '🔥', water: '💧', earth: '🪨', wind: '🌪️', light: '☀️', dark: '🌑' }[el], `${EL[el].name} Breaker`, g => `Defeat ${fmt(g)} ${EL[el].name.toLowerCase()} monsters.`, [25, 100, 300, 750], S('el_' + el), (g, i) => 60 * (i + 1) * (i + 1), 'Hunting');
  // --- slaying in every biome (6) ---
  const biomes = { forest: '🌲', plains: '🌾', desert: '🏜️', snow: '❄️', mountain: '⛰️', swamp: '🐸' };
  for (const b in biomes) add('bio_' + b, biomes[b], `Warden of the ${b[0].toUpperCase() + b.slice(1)}`, `Defeat 50 monsters in the ${b === 'snow' ? 'snowfields' : b === 'mountain' ? 'mountains' : b}.`, 50, S('bio_' + b), 300, 'Hunting');
  // --- combat totals (12) ---
  tiers('kills', '⚔️', 'Battle-Hardened', g => `Defeat ${fmt(g)} monsters in total.`, [250, 500, 2500, 5000, 10000], A => P.kills, (g) => Math.round(g * 0.8), 'Combat');
  tiers('elites', '💀', 'Elite Bane', g => `Defeat ${fmt(g)} elite monsters.`, [5, 25, 100, 250], S('elite'), (g) => g * 40, 'Combat');
  tiers('nights', '🌙', 'Nightwalker', g => `Defeat ${fmt(g)} monsters at night.`, [100, 300, 1000], S('night'), (g) => g * 3, 'Combat');
  // --- world bosses (17) ---
  for (const B of BOSSES) add('boss_' + B.id, '👑', `Fell ${B.name.split(',')[0]}`, `Defeat the world boss ${B.name}.`, 1, S('boss_' + B.id), 2000, 'World Bosses');
  tiers('bosses', '🏆', 'Giant Slayer', g => `Defeat ${g} world bosses.`, [5, 15, 40], S('boss'), (g) => g * 500, 'World Bosses');
  // --- camps, chests, exploring (14) ---
  tiers('camps', '⛺', 'Bandit Breaker', g => `Clear ${g} bandit camp${g > 1 ? 's' : ''}.`, [1, 5, 15, 40], S('camp'), (g) => 300 + g * 60, 'Exploration');
  tiers('chests', '📦', 'Treasure Hunter', g => `Open ${g} chest${g > 1 ? 's' : ''} in camps, ruins and towers.`, [1, 10, 50, 150], S('chest'), (g) => 100 + g * 20, 'Exploration');
  tiers('walk', '🥾', 'Wanderer', g => `Travel ${fmt(g / 1000)} km on foot.`, [1000, 10000, 50000, 100000], A => Math.floor(A.s.walk || 0), (g) => Math.round(g / 20), 'Exploration');
  tiers('days2', '📅', 'Old Soul', g => `Live to see day ${g}.`, [3, 25, 50, 100], A => G.day, (g) => g * 25, 'Exploration');
  // --- growth (19) ---
  for (const L of [5, 15, 20, 30, 35, 40, 45, 50, 60, 75]) add('lvl_' + L, L >= 50 ? '🌠' : '⭐', `Level ${L}`, `Reach level ${L}.`, L, A => P.lv, L * 60, 'Growth');
  add('skills4', '📘', 'Versatile', 'Know 4 skills or spells.', 4, A => Object.keys(P.skills).length, 400, 'Growth');
  add('skills8', '📗', 'Polymath', 'Know 8 skills or spells.', 8, A => Object.keys(P.skills).length, 1200, 'Growth');
  add('skills12', '📙', 'Living Grimoire', 'Know 12 skills or spells.', 12, A => Object.keys(P.skills).length, 3000, 'Growth');
  add('master2', '🎓', 'Double Mastery', 'Raise two skills to level 10.', 2, A => Object.values(P.skills).filter(s => s.lv >= 10).length, 2500, 'Growth');
  add('master4', '🧠', 'Grandmaster', 'Raise four skills to level 10.', 4, A => Object.values(P.skills).filter(s => s.lv >= 10).length, 6000, 'Growth');
  tiers('books', '📚', 'Bookworm', g => `Read ${g} books.`, [15, 30], S('book'), (g) => g * 60, 'Growth');
  add('statpts', '💪', 'Well-Rounded', 'Have 40 in any single stat.', 40, A => Math.max(...Object.values(P.stats)), 800, 'Growth');
  add('statpts2', '🦾', 'Peak Form', 'Have 100 in any single stat.', 100, A => Math.max(...Object.values(P.stats)), 3000, 'Growth');
  // --- crafting & farming (21) ---
  for (const k of ['farm', 'smith', 'alch']) {
    const C = CRAFT_SKILLS[k];
    tiers('cl_' + k, C.icon, `${C.name} Adept`, g => `Reach ${C.name} level ${g}.`, [5, 10, 20, 30], A => (P.craft && P.craft[k] ? P.craft[k].lv : 1), (g) => g * 80, 'Crafting');
  }
  tiers('smiths', '⚒️', 'Hammer & Tongs', g => `Smelt or forge ${g} times.`, [10, 50, 200], S('smith'), (g) => g * 12, 'Crafting');
  tiers('brews', '⚗️', 'Potion Brewer', g => `Brew ${g} times.`, [10, 50, 200], S('brew'), (g) => g * 12, 'Crafting');
  tiers('harvests', '🧺', 'Harvest Home', g => `Harvest ${g} crops.`, [10, 50, 200], S('harvest'), (g) => g * 12, 'Crafting');
  // --- gathering, quests, beasts (13) ---
  tiers('gather2', '🌿', 'Forager', g => `Gather ${fmt(g)} times.`, [200, 500, 1500], S('gather'), (g) => g * 2, 'World');
  tiers('quests2', '📜', 'Guild Veteran', g => `Complete ${g} guild quests.`, [25, 50, 100], S('quest'), (g) => g * 40, 'World');
  tiers('contracts', '🤝', 'Beast Binder', g => `Form ${g} beast contracts.`, [5, 15], S('contract'), (g) => g * 100, 'Beasts');
  add('evolve3', '🌟', 'Evolution Master', 'Evolve 3 beasts.', 3, S('evolve'), 3000, 'Beasts');
  add('potions10', '🧪', 'Thirsty', 'Use 10 potions or meals.', 10, S('potion'), 100, 'World');
  add('potions100', '🍶', 'Connoisseur', 'Use 100 potions or meals.', 100, S('potion'), 800, 'World');
  add('potions500', '🏺', 'Bottomless Stomach', 'Use 500 potions or meals.', 500, S('potion'), 2500, 'World');
  // --- wealth, home, gear (17) ---
  tiers('gold', '💰', 'Coffers', g => `Hold ${fmt(g)} gold at once.`, [1000, 5000, 25000, 50000, 100000], A => P.gold, () => 0, 'Wealth & Home');
  add('houses2', '🏘️', 'Landlord', 'Own houses in two cities.', 2, A => Object.keys(P.houses || {}).length, 1500, 'Wealth & Home');
  add('houses4', '🏰', 'Lord of the Realm', 'Own a house in every city.', 4, A => Object.keys(P.houses || {}).length, 5000, 'Wealth & Home');
  tiers('decor2', '🛋️', 'Home Maker', g => `Place ${g} furniture or building pieces.`, [50, 100], S('place'), (g) => g * 15, 'Wealth & Home');
  const wtier = A => (P.eq.weapon ? P.eq.weapon.tier : 0);
  for (const t of [3, 4, 5, 6, 7, 8]) add('wtier_' + t, '🗡️', `${TIERS[t].name} Arms`, `Wield a ${TIERS[t].name}-tier weapon.`, t, wtier, t * 200, 'Wealth & Home');
  const setTier = A => Math.min(...['head', 'body', 'feet'].map(s => (P.eq[s] ? P.eq[s].tier : 0)));
  add('set4', '🛡️', 'Fully Armoured', 'Wear Mithril-tier (or better) helm, armour and boots together.', 4, setTier, 2000, 'Wealth & Home');
  add('set6', '💠', 'Adamant Guardian', 'Wear Adamantite-tier (or better) helm, armour and boots together.', 6, setTier, 6000, 'Wealth & Home');
  add('shield1', '🛡️', 'Shield Bearer', 'Equip a shield.', 1, A => (P.eq.shield ? 1 : 0), 150, 'Wealth & Home');
  // --- misc (3) ---
  add('coop', '🌐', 'Better Together', 'Play an online co-op session.', 1, S('coop'), 500, 'World');
  add('death1', '🪦', 'Not So Tough', 'Fall in battle for the first time.', 1, S('death'), 50, 'World');
  add('death10', '🔥', 'Phoenix', 'Get back up after falling 10 times.', 10, S('death'), 300, 'World');
  Object.assign(ACH, Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a])));
})();
