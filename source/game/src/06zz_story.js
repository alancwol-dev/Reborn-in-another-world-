// ============================================================================
//  CLASS STORIES — every class has its own nine-chapter tale. Follow it or
//  ignore it whenever you like (Quests tab → Class story → Follow / Pause):
//  while paused nothing is tracked and nothing nags you. Each chapter pays
//  gold, XP and a skill-tree point; the last chapter leads to Ignis and
//  teaches an Eclipse art.
//  Also: the Eclipse arts tab in Ignis's shop.
// ============================================================================
const CS = (title, text, obj, gold, xp, items) => ({ title, text, obj, gold, xp, items });
const CLASS_STORIES = {
  fighter: { name: 'The Oathbound Blade', icon: '⚔️', ch: [
    CS('The Mark on Your Palm', 'You woke in this world with a sigil burned into your sword hand: a blade wrapped in a broken chain. An old soldier in Stonepeak\'s guild is said to know every mark of the old Orders. Ask her about it.', ['talk', 'stonepeak'], 300, 200),
    CS('Trial of Steel', '"That\'s the mark of the Oathbound," she says, "a knightly order that died a hundred years ago. If it chose you, prove it. Fight." Defeat 25 monsters.', ['kill', 25], 500, 400, [['hp_potion', 5]]),
    CS('Bandits with a Crest', 'The bandits on the roads have started wearing a crest: the same broken chain, painted over in red. Someone is using the Order\'s name. Defeat 10 bandits and find out who.', ['killType', 'bandit', 10], 900, 800),
    CS('A Name Remembered', 'A dying bandit whispers a name: Sir Kaelen, the last Oathbound knight, who broke his oath to live forever. To face him you must grow stronger. Reach level 20.', ['level', 20], 1200, 0),
    CS('Coliseum of Oaths', 'The old soldier says the Oathbound swore their vows in the sand of the Stonepeak Coliseum. Stand where they stood: survive 5 waves.', ['arena', 5], 2000, 2000),
    CS('The Hollow Halls', 'Kaelen\'s men flee into the dungeons, where Kaelen is said to feed on the dark beneath. Follow them down and defeat a floor-20 guardian.', ['guardian', 20], 4000, 4000, [['gem_ruby_2', 1]]),
    CS('The Hollow Knight', 'Kaelen\'s hunger has woken something huge in the wilds: a beast bound to his broken oath. Destroy it before it grows. Defeat a world boss.', ['boss'], 6000, 6000),
    CS('Beyond the Oath', 'With his beast gone, Kaelen retreats to the deep places. Go deeper than any knight before you: defeat a floor-40 guardian.', ['guardian', 40], 12000, 12000, [['gem_diamond_2', 1]]),
    CS('The Jester\'s Bargain', 'Kaelen\'s last words: "The Jester taught me to live without an oath. He will teach you too." Ignis the Night Jester appears to those who conquer the deep. Find him.', ['jester'], 20000, 20000),
  ] },
  archer: { name: 'The Last Ranger', icon: '🏹', ch: [
    CS('A Lodge in the Woods', 'You can read tracks you have never seen before, as if the forest is speaking. In Elderwood they say the old Ranger Lodge once trained people like you. Ask the guild.', ['talk', 'elderwood'], 300, 200),
    CS('The Wolf Trails', 'The guild\'s last ranger, Maren, gives you her bow-string as a test. "The wolves have been driven mad. Thin the packs." Defeat 12 wolves.', ['killType', 'wolf', 12], 500, 400, [['hp_potion', 5]]),
    CS('Hides for the Lodge', 'The lodge is in ruins. Maren wants to rebuild it. Bring her 6 Deer Hides for the new walls.', ['collect', 'deer_hide', 6], 700, 600),
    CS('Signs in the Snow', 'Maren has seen the madness spreading north. Track it to Frosthollow.', ['visit', 'frosthollow'], 900, 900),
    CS('The Marked Beasts', 'In the north you find beasts with a black mark on their brow: something is leading them. The strongest carry it most. Defeat 3 elite monsters.', ['elite', 3], 1500, 1500),
    CS('A Steady Hand', 'Maren says the thing behind the mark is old and patient. "You need more than talent." Reach level 30.', ['level', 30], 2500, 0),
    CS('The Hollow Stag', 'The trail ends at a dungeon whose depths smell of rot and pine. The marked beasts come from below. Defeat a floor-20 guardian.', ['guardian', 20], 4000, 4000, [['gem_emerald_2', 1]]),
    CS('The Heart of the Blight', 'The Hollow Stag itself walks the wilds now, a giant with a forest on its back. Bring it down. Defeat a world boss.', ['boss'], 8000, 8000, [['gem_diamond_2', 1]]),
    CS('The Arrow That Laughed', 'In the Stag\'s heart you find a jester\'s bell. Maren goes pale: "Ignis. The Night Jester. He sells to anyone — even the Stag." Find him deep in a dungeon.', ['jester'], 20000, 20000),
  ] },
  mage: { name: 'The Seventh Grimoire', icon: '🔮', ch: [
    CS('Words You Shouldn\'t Know', 'Spells come to you as if you studied them in your last life. The librarians of Sunreach keep the oldest books. Ask the guild there about your gift.', ['talk', 'sunreach'], 300, 200),
    CS('Practice Makes Perfect', 'An archivist, Old Ysolde, laughs: "A gift is nothing without practice." Raise any skill to level 4.', ['skillLv', 4], 500, 400, [['mp_potion', 5]]),
    CS('A Wider Library', 'Ysolde tells you of the Six Grimoires, one for each element, and a seventh that no one has ever found. Learn 6 skills.', ['learn', 6], 800, 700),
    CS('The First Seal', 'The Grimoires were sealed in the dungeons. Reach floor 10 of any dungeon.', ['floor', 10], 1200, 1200),
    CS('Wisps of the Seventh', 'The wisps of this world are leftover magic from the Seventh Grimoire. Gather what they hold: defeat 12 wisps.', ['killType', 'wisp', 12], 1800, 1800),
    CS('Masters Who Went Mad', 'Mages who chased the Seventh before you became the dungeons\' strongest monsters. Defeat 4 elites and learn from their mistakes.', ['elite', 4], 2500, 2500),
    CS('The Seventh Seal', 'Ysolde\'s notes point to the deepest seal of all. Defeat a floor-30 guardian.', ['guardian', 30], 6000, 6000, [['gem_amethyst_2', 1]]),
    CS('What the Seal Held', 'Behind the seal: nothing but a giant, starving beast of raw magic, now loose in the world. Defeat a world boss.', ['boss'], 9000, 9000, [['gem_diamond_2', 1]]),
    CS('The Book Was a Jester', 'A note in the empty vault, in looping handwriting: "Borrowed. — I." The Seventh Grimoire was never a book. It was taken by Ignis the Night Jester. Find him.', ['jester'], 20000, 20000),
  ] },
  beastmaster: { name: 'Voice of the Wild', icon: '🐺', ch: [
    CS('The Language of Beasts', 'Animals in this world understand you, and you them. An Elderwood guild hunter has heard of people like you. Ask the guild.', ['talk', 'elderwood'], 300, 200),
    CS('Testing the Bond', '"A Beastmaster leads," says the hunter, Torv. "Show the wild who you are." Defeat 8 boars.', ['killType', 'boar', 8], 500, 400, [['pet_treat', 5]]),
    CS('A Pack of Your Own', 'Torv says no Beastmaster walks alone. Bind two beasts to you.', ['pets', 2], 800, 700),
    CS('The White North', 'Torv\'s old teacher lives in Frosthollow, where the beasts are biggest. Travel there.', ['visit', 'frosthollow'], 1000, 1000),
    CS('Kings of the Snow', 'The teacher sends you to calm the yetis, but they won\'t be calmed: something is driving them. Defeat 6 yetis.', ['killType', 'yeti', 6], 1500, 1500),
    CS('Growing Together', 'A Beastmaster grows with their beasts. Evolve one of your beasts.', ['evolved', 1], 2500, 2500, [['gem_emerald_2', 1]]),
    CS('The Silent Den', 'The yetis were fleeing something beneath the ice. Go down: defeat a floor-25 guardian.', ['guardian', 25], 5000, 5000),
    CS('The Beast Without a Voice', 'You meet a beast your gift cannot reach: silent, eclipse-touched, enormous. Defeat a world boss.', ['boss'], 8000, 8000, [['gem_diamond_2', 1]]),
    CS('He Sells Beasts in Cages', 'Torv has seen eclipse-touched beasts before: in cages, in the shop of Ignis the Night Jester. Find him and demand to know why.', ['jester'], 20000, 20000),
  ] },
  summoner: { name: 'The Veil Between', icon: '🃏', ch: [
    CS('Voices Behind the Veil', 'The dead talk to you here, and some of them want to help. The guild of Frosthollow keeps records of every spirit-caller. Ask them.', ['talk', 'frosthollow'], 300, 200),
    CS('Restless Dead', 'A spirit named Wren, once a summoner herself, offers to guide you. "First, send the restless ones to rest." Defeat 30 monsters.', ['kill', 30], 500, 400, [['mp_potion', 5]]),
    CS('Lights in the Dark', 'Wisps are spirits that forgot their names. Free them: defeat 10 wisps.', ['killType', 'wisp', 10], 800, 700),
    CS('Down Where the Veil Is Thin', 'Wren says the veil is thinnest deep underground. Reach floor 15 of a dungeon.', ['floor', 15], 1200, 1200),
    CS('A Bigger Choir', 'To hold the veil open you need more voices. Learn 6 skills.', ['learn', 6], 1500, 1500),
    CS('Torn Souls', 'Something is tearing spirits in half and stuffing them into monsters, making elites. Defeat 4 elites to free what they hold.', ['elite', 4], 2500, 2500),
    CS('The Tear', 'Wren finds the tear in the veil, deep in a dungeon. Defeat a floor-30 guardian.', ['guardian', 30], 6000, 6000, [['gem_amethyst_2', 1]]),
    CS('What Came Through', 'Something huge has come through the tear and walks the world. Send it back. Defeat a world boss.', ['boss'], 9000, 9000, [['gem_diamond_2', 1]]),
    CS('The Puppeteer', 'The thing that came through had strings: a marionette\'s strings, tied with bells. Wren whispers his name: Ignis. Find the Night Jester.', ['jester'], 20000, 20000),
  ] },
};
const CSTORY_CUSTOM = { skillLv: o => `Raise any skill to Lv ${o[1]}`, learn: o => `Know ${o[1]} skills`, pets: o => `Have ${o[1]} beasts`, evolved: o => `Evolve ${o[1]} beast`, jester: () => 'Meet Ignis the Night Jester (he appears after you clear a dungeon)' };
const cstoryObjText = o => CSTORY_CUSTOM[o[0]] ? CSTORY_CUSTOM[o[0]](o) : objText(o);
const cstory = () => { P.cstory = P.cstory || { i: 0, prog: 0, on: false }; return P.cstory; };
const cstoryDef = () => CLASS_STORIES[P.cls];
function cstoryCurrent() { const st = cstory(), D = cstoryDef(); return D && st.on && st.i < D.ch.length ? D.ch[st.i] : null; }
function cstoryComplete() {
  const st = cstory(), D = cstoryDef(), c = D.ch[st.i];
  P.gold += c.gold || 0; if (c.xp) gainXP(c.xp); for (const [id, n] of c.items || []) if (ITEMS[id]) addItem(P, id, n);
  P.treeBonus = (P.treeBonus || 0) + 1;
  st.i++; st.prog = 0; AUDIO.sfx('ach', 0.8);
  UI.toast(`${D.icon} ${D.name}: “${c.title}” complete! +${fmtNum(c.gold)}g · +1 skill-tree point`, '#ffd34a');
  if (st.i >= D.ch.length) {
    // the finale: Ignis teaches an Eclipse art of your class for free
    const arts = Object.keys(ECLIPSE_ARTS[P.cls] || {}).filter(id => !P.skills[id]);
    if (arts.length) { const id = rnd1(arts); addItem(P, makeBook('skill', id)); UI.msg(`🃏 Ignis grins: "A gift, for a story well told." He hands you the Eclipse art ${SKILLS[id].icon} ${SKILLS[id].name}.`, ECLIPSE_COL); }
    ultBanner('LEGEND', D.name); UI.msg(`${D.icon} You have finished ${D.name}.`, '#ffd34a');
  } else UI.msg(`${D.icon} Next chapter — ${D.ch[st.i].title}. Read it in Quests → Class story.`, '#ffd34a');
}
function cstoryEvent(kind, d = {}) {
  if (kind === 'poll' && !cstory().asked && cstoryDef() && G.started) { cstory().asked = true; const D = cstoryDef(); UI.msg(`${D.icon} Your class has its own story: “${D.name}”. Follow it from Quests → Class story whenever you like, or ignore it.`, '#ffd34a'); }
  const c = cstoryCurrent(); if (!c) return;
  const o = c.obj, st = cstory(); let hit = false;
  if (kind === 'kill') {
    if (o[0] === 'kill') { st.prog++; hit = st.prog >= o[1]; }
    if (o[0] === 'killType' && (d.type === o[1] || (MONSTERS[d.type] && MONSTERS[d.type].base === o[1]))) { st.prog++; hit = st.prog >= o[2]; }
    if (o[0] === 'elite' && d.elite) { st.prog++; hit = st.prog >= o[1]; }
    if (o[0] === 'boss' && d.boss && !String(d.boss).startsWith('dun')) hit = true;
  }
  if (kind === 'dunBoss' && o[0] === 'guardian' && d.floor >= o[1]) hit = true;
  if (kind === 'arena' && o[0] === 'arena' && d.wave >= o[1]) hit = true;
  if (kind === 'talk' && o[0] === 'talk' && d.city === o[1]) hit = true;
  if (kind === 'jester' && o[0] === 'jester') hit = true;
  if (kind === 'poll') {
    if (o[0] === 'visit') { const ct = insideCity(P.x, P.z); hit = G.scene === 'world' && ct && ct.id === o[1]; }
    if (o[0] === 'floor') hit = (achData().s.dunDeep || 0) >= o[1];
    if (o[0] === 'level') hit = P.lv >= o[1];
    if (o[0] === 'collect') { st.prog = Math.min(o[2], countItem(P, o[1])); if (st.prog >= o[2]) { removeItem(P, o[1], o[2]); hit = true; } }
    if (o[0] === 'skillLv') { st.prog = Math.max(0, ...Object.values(P.skills).map(s => s.lv)); hit = st.prog >= o[1]; }
    if (o[0] === 'learn') { st.prog = Object.keys(P.skills).length; hit = st.prog >= o[1]; }
    if (o[0] === 'pets') { st.prog = (P.pets || []).length; hit = st.prog >= o[1]; }
    if (o[0] === 'evolved') { st.prog = (P.pets || []).filter(p => p.evolved).length; hit = st.prog >= o[1]; }
  }
  if (hit) cstoryComplete();
}
{
  const _qe = questEvent;
  questEvent = function (kind, d) { const r = _qe.apply(this, arguments); try { cstoryEvent(kind, d || {}); } catch (e) { console.error(e); } return r; };
  // achEvent routes kills and dungeon bosses through questEvent already (see 06j); the jester shop marks a meeting
  const _js = UI.jesterShop;
  UI.jesterShop = function (tab) {
    try { cstoryEvent('jester'); } catch (e) { }
    if (tab !== 'arts') {
      // add the Eclipse arts tab button to whatever the shop draws
      const _open = this.open;
      this.open = function (title, d, opts) { this.open = _open; const t = d.querySelector('.subtabs'); if (t) t.appendChild(UI.btn('🌑 Eclipse arts', () => UI.jesterShop('arts'), '')); return _open.call(this, title, d, opts); };
      try { return _js.apply(this, arguments); } finally { this.open = _open; }
    }
    // the arts tab: draw the shop's weapons tab (for its header and tabs) then swap in the arts list
    const _open = this.open;
    this.open = function (title, d, opts) {
      this.open = _open;
      const tabs = d.querySelector('.subtabs');
      if (tabs) { for (const b of tabs.querySelectorAll('button')) b.classList.remove('on'); const ab = UI.btn('🌑 Eclipse arts', () => UI.jesterShop('arts'), 'on'); tabs.appendChild(ab); while (tabs.nextSibling) tabs.nextSibling.remove(); }
      UI._jTab = 'arts';
      const vc = UI._jCls && ECLIPSE_ARTS[UI._jCls] ? UI._jCls : (ECLIPSE_ARTS[P.cls] ? P.cls : 'fighter');
      const ct = h('div', 'subtabs');
      for (const c in ECLIPSE_ARTS) if (CLASSES[c]) ct.appendChild(UI.btn(`${CLASSES[c].icon} ${CLASSES[c].name}${c === P.cls ? ' (you)' : ''}`, () => { UI._jCls = c; UI.jesterShop('arts'); }, 'small' + (vc === c ? ' on' : '')));
      d.appendChild(ct);
      d.appendChild(h('p', 'dim', 'The Eclipse arts are the highest tier of skills in the world, and Ignis is the only one who teaches them. They never drop, and no library or trainer knows them. Each one is a book you read to learn it (your own class only).'));
      for (const id in ECLIPSE_ARTS[vc]) {
        const S = SKILLS[id], price = jesterPrice(70000), known = vc === P.cls && P.skills[id];
        const r = h('div', 'row' + (known ? ' off' : ''), `<span class="big">${S.icon}</span><div><b style="color:${ECLIPSE_COL}">${esc(S.name)}</b><small>${esc(S.desc)} · ${S.mp} MP · ${S.cd}s cooldown</small></div><span class="price">${known ? 'Known' : fmtNum(price) + 'g'}</span>`);
        if (!known) r.appendChild(UI.btn('Buy', () => { if (P.gold < price) return UI.msg('"Ha! Your purse is lighter than my bells!" — not enough gold.', '#ff9a9a'); if (addItem(P, makeBook('skill', id))) return UI.msg('Bag full.', '#ff9a9a'); P.gold -= price; AUDIO.sfx('buy'); achEvent('jesterBuy'); UI.toast(`🌑 ${S.name} — read the book to learn it.`, ECLIPSE_COL); UI.jesterShop('arts'); }, P.gold >= price ? 'gold small' : 'small'));
        d.appendChild(r);
      }
      return _open.call(this, title, d, opts);
    };
    try { return _js.call(this, 'beasts'); } finally { this.open = _open; }
  };
  // the Quests tab: a Class story section at the top
  const _qt = UI.questsTab;
  UI.questsTab = function () {
    const d = _qt.call(this), D = cstoryDef(); if (!D) return d;
    const st = cstory(), box = h('div', 'list');
    box.appendChild(h('h4', '', `${D.icon} Class story — ${D.name}`));
    if (st.i >= D.ch.length) box.appendChild(h('p', '', `👑 Complete. You have finished ${D.name}.`));
    else {
      const c = D.ch[st.i], o = c.obj, g = objGoal(o) > 1 ? objGoal(o) : (['skillLv', 'learn', 'pets', 'evolved'].includes(o[0]) ? o[1] : 1);
      box.appendChild(h('div', 'row', `<span class="big">📖</span><div><b>Chapter ${st.i + 1}/${D.ch.length}: ${esc(c.title)}</b><small>${esc(c.text)}</small><small>Objective: ${cstoryObjText(o)}${g > 1 ? ` (${st.prog}/${g})` : ''} · Reward ${fmtNum(c.gold)}g${c.xp ? `, ${fmtNum(c.xp)} XP` : ''}, +1 skill-tree point</small></div>`));
      box.appendChild(h('p', 'dim', st.on ? 'Following — progress is tracked. Pause any time; you lose nothing.' : '⏸ Paused — nothing is tracked and you won\'t be reminded. Follow it whenever you like.'));
      box.appendChild(this.btn(st.on ? '⏸ Pause class story' : '▶ Follow class story', () => { st.on = !st.on; st.asked = true; UI.msg(st.on ? `${D.icon} Following ${D.name}.` : `${D.icon} ${D.name} paused.`, '#ffd34a'); UI.openMenu('quests'); }, st.on ? 'small' : 'gold small'));
    }
    if (st.i > 0) box.appendChild(this.btn('📚 Read the story so far', () => {
      const j = h('div', 'list'); D.ch.slice(0, st.i).forEach((c, k) => j.appendChild(h('div', 'row', `<span class="big">✅</span><div><b>${k + 1}. ${esc(c.title)}</b><small>${esc(c.text)}</small></div>`)));
      j.appendChild(this.btn('← Back', () => UI.openMenu('quests'), 'small')); this.open(`${D.icon} ${D.name}`, j, { pause: true, id: 'cstory' });
    }, 'small'));
    d.insertBefore(box, d.firstChild);
    return d;
  };
}
// once per character: offer the class story, never forced
{
  const _sg = typeof startNewGame === 'function' ? startNewGame : null;
  if (_sg) startNewGame = function () {
    const r = _sg.apply(this, arguments);
    setTimeout(() => { try { if (!P || !cstoryDef()) return; const st = cstory(); if (st.asked) return; st.asked = true; const D = cstoryDef();
      UI.msg(`${D.icon} Your class has its own story: “${D.name}”. Follow it from Quests → Class story whenever you like, or ignore it.`, '#ffd34a'); } catch (e) { } }, 6000);
    return r;
  };
}
