// ============================================================================
//  GETTING TO KNOW PEOPLE — every townsperson has a trade, a temper, a past, a
//  dream and somebody they care about. Ask, listen and answer them well, and
//  those who trust you most will share a secret: a private quest that no guild
//  board will ever list. Each one leaves you with a keepsake.
// ============================================================================
const TRAITS = {
  cheerful: { name: 'Cheerful', icon: '😄', loves: 'witty', hates: 'bold', hi: ['There you are! The day just got better.', 'Ha! I was hoping you would wander by.'] },
  gruff: { name: 'Gruff', icon: '😤', loves: 'bold', hates: 'witty', hi: ['Hmph. You again. ...Good.', 'If you are here to chat, be quick. If you are here to help, sit down.'] },
  shy: { name: 'Shy', icon: '😊', loves: 'kind', hates: 'bold', hi: ['Oh! H-hello. I did not see you there.', 'You came back. I am glad. I mean, um. Hello.'] },
  dreamer: { name: 'Dreamer', icon: '🌙', loves: 'wise', hates: 'bold', hi: ['Did you notice the clouds today? One of them looked just like you.', 'I was miles away. It was lovely there. Hello.'] },
  gossip: { name: 'Gossip', icon: '🗣️', loves: 'witty', hates: 'wise', hi: ['You will NOT believe what I just heard.', 'Closer, closer. The walls have ears and one of them is mine.'] },
  scholar: { name: 'Bookish', icon: '📚', loves: 'wise', hates: 'witty', hi: ['Ah, a fresh pair of eyes. Tell me, what have you seen?', 'I was just reading about people like you.'] },
  brave: { name: 'Fearless', icon: '🔥', loves: 'bold', hates: 'kind', hi: ['Hero! Killed anything interesting?', 'One of these days I am coming with you.'] },
  gentle: { name: 'Gentle', icon: '🌿', loves: 'kind', hates: 'witty', hi: ['You look tired. Have you eaten?', 'Welcome back, dear. No new scars, I hope.'] },
};
const JOBS = [
  ['Baker', '🥖', 'I am up before the birds. Bread does not care how late you were dancing.'], ['Weaver', '🧵', 'Every cloth has one mistake in it. I put it there on purpose. Perfection is bad luck.'], ['Fisher', '🎣', 'The trick is to look like you do not want the fish.'],
  ['Herbalist', '🌿', 'Half of my trade is plants. The other half is telling people not to eat them.'], ['Bard', '🎵', 'I know four hundred songs. People only ever ask for three.'], ['Retired adventurer', '🛡️', 'Eleven years delving. I stopped when my knee did.'],
  ['Courier', '📮', 'I have worn through nineteen pairs of boots. I name them. This pair is Gerald.'], ['Stonemason', '⛏️', 'I built that wall over there. Go on, lean on it. It loves company.'], ['Beekeeper', '🐝', 'They know my voice. They do not like my singing, though.'],
  ['Candlemaker', '🕯️', 'When people light a candle they are always hoping for something. I like to think I help.'], ['Scribe', '🪶', 'I write letters for those who cannot. You learn a great deal about love and debt.'], ['Tailor', '✂️', 'I can tell a person\'s whole life from their left elbow.'],
  ['Gravekeeper', '⚱️', 'The quiet suits me. And nobody down there complains about the service.'], ['Lamplighter', '🏮', 'I am the last one home and the first to know who else is not.'], ['Shepherd', '🐑', 'Sheep are easy. It is the people who wander.'], ['Clocksmith', '⏱️', 'I repair clocks. Time I leave to others.'],
];
const ROLE_JOB = { inn: ['Innkeeper', '🛏️', 'You would be amazed what people leave behind in a room. Once it was a goat.'], tavern: ['Tavern keeper', '🍺', 'I pour, they talk. I could topple a kingdom with what I have heard.'], potion: ['Alchemist', '🧪', 'My eyebrows grew back. That is all I will say about last spring.'], armor: ['Armourer', '🛡️', 'I like it when my work comes back dented. It means the person came back too.'], weapon: ['Weaponsmith', '⚔️', 'Steel remembers every blow. So do I.'], guild: ['Guild clerk', '📜', 'I have written "missing" beside too many names. Do not make me write yours.'], general: ['Shopkeeper', '🧺', 'I sell a bit of everything because I could never choose.'], carpenter: ['Carpenter', '🪚', 'My grandfather\'s table is still standing. That is a better monument than a statue.'], estate: ['Estate agent', '🏠', 'I do not sell houses. I sell the first quiet evening in one.'], magic: ['Arcanist', '📚', 'Magic is only patience that has learned to glow.'], petshop: ['Pet keeper', '🐾', 'They choose you, you know. I just hold the door.'], stable: ['Stablehand', '🐴', 'Horses can hear a lie. They do not mind, but they hear it.'], arena: ['Arena master', '🏟️', 'Everyone comes to win. The good ones come to learn.'], merchant: ['Travelling merchant', '🐪', 'Home is wherever the camel stops.'] };
const HOBBIES = ['pressing flowers between old tax records', 'carving tiny boats that never sail', 'counting shooting stars', 'learning the lute, badly', 'collecting buttons from strangers', 'writing a novel about a very brave turnip', 'painting doors in odd colours', 'feeding a crow that thinks it owns me', 'growing the world\'s ugliest pumpkin', 'solving riddles in the bath', 'dancing when nobody is looking', 'baking pies shaped like people I dislike', 'keeping a diary for a cat', 'mapping every puddle in town'];
const PASTS = ['I was left on the temple steps in a basket of apples. I still cannot stand cider.', 'I came here to stay one night. That was twenty years ago. The rain had not stopped.', 'I ran away from a wedding. It was mine. I would do it again.', 'My family had a grand house once. Then we had a small one. Then we had each other, and that turned out to be the good part.', 'I was in the caravan that burned on the east road. Six of us walked out. I count us every winter.', 'I used to be a thief. Not a good one. I kept giving things back.', 'I fell from another world too, I think. I remember a tower of glass, and a song, and nothing else.', 'I was a soldier for a king nobody remembers. We guarded a door. We never asked what was behind it.', 'My mother could talk to rivers. I can only talk to people, and they answer less often.', 'I nearly drowned as a child. Something pushed me up. Something with hands.'];
const DREAMS = ['to see the sea, just once, and be unimpressed by it', 'to open a school where nobody is told to sit still', 'to hear my name in a song', 'to stand on top of the northern peaks and shout something rude', 'to be forgiven by one particular person', 'to plant an orchard that outlives me', 'to find out who my father was', 'to sleep a whole night without the dream about the well', 'to build a bell so loud the next world hears it', 'to dance at the midsummer fair with somebody who wants to be there'];
const TIES = [['my oldest friend', 'We have not agreed on anything in thirty years. I would be lost without'], ['my cousin', 'Family is family, even when it borrows your ladder. You have met'], ['the person I am avoiding', 'It is a long story with a short answer: I was wrong. Do not tell'], ['someone I admire', 'I would never say so aloud. But this town stands a little straighter because of'], ['my rival', 'One day I will beat them at cards. Until then I must be polite to'], ['someone I love, a little', 'Oh, please do not repeat this. I walk the long way home just to pass by']];
const WANTS = { sunbloom: 1, berries: 1, honey: 1, bread: 1, pearl: 1, crystal: 1, wolf_fang: 1, spider_silk: 1, frost_lily: 1, cactus_fruit: 1, mana_flower: 1, ancient_coin: 1, berry_tart: 1, trout: 1, golden_koi: 1, pumpkin_pie: 1 };
const CHATS = [
  ['I burned dinner, broke a plate and insulted a priest, all before noon. How is your day?', [['kind', 'Sit down. Let me fetch you something to eat.'], ['witty', 'Did the priest at least enjoy the dinner?'], ['bold', 'Then the worst is over. Go and take the afternoon back.']]],
  ['Do you ever miss the world you came from?', [['wise', 'I miss who I was there. But I am still finding out who I am here.'], ['kind', 'Sometimes. Talking with you helps.'], ['bold', 'No. This is my home and I will fight for it.']]],
  ['A child asked me today if monsters are born bad. I had no answer.', [['wise', 'Hunger and fear make most monsters. In people too.'], ['bold', 'Bad or not, they will not reach that child while I am here.'], ['witty', 'I have met some lovely slimes. Terrible conversationalists.']]],
  ['I had a chance to say something important yesterday, and I let it pass.', [['kind', 'It was not your last chance. Nobody gets it right the first time.'], ['bold', 'Then go and say it now. I will walk with you.'], ['wise', 'Silence said something too. Perhaps they heard it.']]],
  ['Everyone says I should take fewer risks at my age.', [['bold', 'Everyone sounds bored.'], ['kind', 'They say it because they want to keep you.'], ['witty', 'Which age is that? I would have guessed nineteen.']]],
  ['Look at this. I have finally finished it. It is a bit crooked, is it not?', [['witty', 'The rest of the world is crooked. That one is straight.'], ['kind', 'You made it with your own hands. It is wonderful.'], ['wise', 'The crooked part is how people will know it is yours.']]],
  ['If you could know the day you were going to die, would you want to?', [['wise', 'No. I would start living towards it instead of living.'], ['bold', 'Yes, so I could be busy that day.'], ['witty', 'Only if it came with the weather forecast.']]],
  ['Somebody has been stealing pies from windowsills. I have a suspect: you.', [['witty', 'I will only confess in the presence of a pie.'], ['bold', 'Show me the windowsill. I will catch your thief by nightfall.'], ['kind', 'Perhaps they are hungry. We could leave one out on purpose.']]],
  ['I envy you. You walk out of that gate and the story just begins.', [['kind', 'The best part is having someone to come back and tell.'], ['bold', 'Then walk out with me one day. I mean it.'], ['wise', 'You keep the lights on that I find my way home by. That is a story too.']]],
  ['My neighbour and I are arguing over a fence. It has been four years.', [['witty', 'By now the fence should be allowed a say.'], ['wise', 'I do not think it is about the fence.'], ['kind', 'Take them something warm. Do not mention the fence.']]],
  ['I heard howling last night. I did not sleep.', [['bold', 'Point me towards it. You will sleep tonight.'], ['kind', 'If it happens again, send for me. Whatever the hour.'], ['witty', 'That was me singing. I am so sorry.']]],
  ['Tell me something true.', [['wise', 'Most people are carrying more than they show you.'], ['kind', 'I look forward to seeing you.'], ['witty', 'I have no idea what half of these potions do.']]],
];
const T_REACT = { love: ['That is exactly what I needed to hear.', 'You understand me better than most.', 'Ha! Yes. Exactly that.'], ok: ['Hm. Perhaps you are right.', 'I will think about that.', 'Fair enough.'], bad: ['...I see. Never mind, then.', 'That is not quite how I would put it.', 'Let us talk about something else.'] };
// ---------------- who is who (the same person every time, worked out from town and name) ----------------
const _persona = {};
function persona(n) {
  const k = friendKey(n); if (_persona[k]) return _persona[k];
  const r = mulberry(townHash('soul:' + k)), pick = a => a[(r() * a.length) | 0], job = ROLE_JOB[n.role] || pick(JOBS), wants = Object.keys(WANTS).filter(i => ITEMS[i]);
  const p = { key: k, job, trait: pick(Object.keys(TRAITS)), hobby: pick(HOBBIES), past: pick(PASTS), dream: pick(DREAMS), tie: pick(TIES), want: pick(wants) };
  const mates = G.npcs.filter(q => q.city === n.city && q !== n && q.role !== 'merchant'); p.friend = mates.length ? mates[(r() * mates.length) | 0] : null;
  return (_persona[k] = p);
}
const knowOf = k => { P.know = P.know || {}; return P.know[k] || (P.know[k] = { t: {} }); };
const TOPICS = [
  ['job', 0, '🧰 "What do you do here?"', (n, p) => `"${p.job[2]}"`], ['hobby', 0, '🎨 "What do you do for fun?"', (n, p) => `"Do not laugh. I spend my evenings ${p.hobby}."`],
  ['tie', 1, '🤝 "Who are you close to?"', (n, p) => p.friend ? `"${p.tie[1]} ${p.friend.name}."` : '"I keep to myself, mostly."'], ['want', 1, '🎁 "What makes you happy?"', (n, p) => `"Simple things. ${ITEMS[p.want].icon} ${ITEMS[p.want].name}, for one. I could never have too many."`],
  ['past', 2, '🕰️ "How did you end up here?"', (n, p) => `"${p.past}"`], ['dream', 2, '🌠 "What do you dream of?"', (n, p) => `"You will think it silly. I want ${p.dream}."`],
];
// ---------------- keepsakes: small permanent gifts, one from each kind of secret ----------------
const KEEPSAKES = {
  locket: { name: 'Silver Locket', icon: '📿', eff: { hp: 0.03 }, txt: '+3% max HP' }, coin: { name: 'The Collector\'s Coin', icon: '🪙', eff: { gold: 0.05 }, txt: '+5% gold found' }, flower: { name: 'Pressed Flower', icon: '🌼', eff: { xp: 0.03 }, txt: '+3% XP' },
  fang: { name: 'Fang of the Taker', icon: '🦷', eff: { atk: 0.03 }, txt: '+3% attack' }, recipe: { name: 'Grandmother\'s Recipe', icon: '📖', eff: { hp: 0.02 }, txt: '+2% max HP' }, chart: { name: 'Star Chart', icon: '🌌', eff: { mp: 0.05 }, txt: '+5% max MP' },
  medal: { name: 'The Captain\'s Medal', icon: '🎖️', eff: { def: 0.04 }, txt: '+4% defence' }, seal: { name: 'Broken Seal', icon: '🔏', eff: { aspd: 0.02 }, txt: '+2% attack speed' }, key: { name: 'Rusted Key', icon: '🗝️', eff: { crit: 0.015 }, txt: '+1.5% crit chance' },
  dream: { name: 'Dreamcatcher', icon: '🕸️', eff: { mp: 0.03, xp: 0.02 }, txt: '+3% max MP, +2% XP' }, map: { name: 'The True Map', icon: '🗺️', eff: { spd: 0.03 }, txt: '+3% move speed' }, bell: { name: 'Little Brass Bell', icon: '🔔', eff: { atk: 0.02, crit: 0.01 }, txt: '+2% attack, +1% crit chance' },
};
{ const _pm = playerMods; playerMods = function () { const m = _pm.apply(this, arguments); if (P && P.keepsakes) for (const k in P.keepsakes) { const K = KEEPSAKES[k]; if (K) for (const e in K.eff) m[e] = (m[e] || 0) + K.eff[e]; } return m; }; }
// ---------------- secret quests ----------------
// step kinds: go (search a marked spot, optionally at night), foe (a named enemy waits at the spot), bring (items for the giver), meet (find someone), back (return to the giver)
// {n} giver · {f} their friend · {o} someone in another city · {c} that city
const SECRETS = [
  { id: 'locket', title: 'The Lost Locket', tell: 'There was a locket. My sister wore it the night she walked into the trees and did not come back. I have never told anyone where I saw her last. Will you look?', steps: [['go', 'Search the place {n} last saw her', 'Half buried in the moss: a silver locket. Inside is a picture of two laughing children.'], ['back', 'Bring the locket to {n}']], end: 'She kept it. All that time, she kept it. ...Take it with you. It should see the world she wanted to.' },
  { id: 'coin', title: 'Debts in the Dark', tell: 'I borrowed money from the wrong man. Every month the sum grows, and now he has started asking about my family. He camps outside town. I cannot go to the guard. Please.', steps: [['foe', 'Confront Grask the Collector', 'bandit_chief', 'Grask the Collector'], ['back', 'Tell {n} the debt is settled']], end: 'Gone? Truly gone? I had forgotten what a quiet evening sounds like. He made everyone carry one of these coins. Keep it, so that nobody else has to.' },
  { id: 'flower', title: 'The Letter Never Sent', tell: 'I wrote a letter eleven years ago. It is for {o}, in {c}. I have carried it to the post forty times. My hands are too cowardly. Yours are not.', steps: [['meet', 'Deliver the letter to {o} in {c}', '"...I know this handwriting." {o} reads it twice, then presses something small and yellow into your hand. "Give this back. {n} will understand."'], ['back', 'Take the reply to {n}']], end: 'A pressed flower. From the day we... oh. Oh, you wonderful fool, you actually went. Eleven years, and the answer was yes.' },
  { id: 'fang', title: 'The One That Got Away', tell: 'A beast took my brother. The hunters said they had killed it. They lied. I have heard it since. I know its voice, and I know where it sleeps.', steps: [['foe', 'Slay the beast that took {n}\'s brother', 'wolf', 'Old Greymaw, the Taker'], ['back', 'Return to {n}']], end: 'I thought I would feel glad. I feel light. Like I put down something I forgot I was holding. Keep the fang. Let it be on your side for once.' },
  { id: 'recipe', title: 'Grandmother\'s Recipe', tell: 'My grandmother\'s stew could mend a broken heart. She never wrote it down. But last night I dreamed her kitchen, and I saw what was on the table. Help me before I forget.', steps: [['bring', 'Bring the ingredients to {n}', { healing_herb: 6, mushroom: 5, berries: 5 }]], end: 'Taste it. ...Do you hear that? That is my grandmother telling me I put in too much herb. I wrote it down this time. This copy is yours.' },
  { id: 'chart', title: 'A Light That Should Not Be There', tell: 'I have charted the sky every night since I was nine. There is a star that is not on any map, and I think it is getting closer. I need someone to stand in the right place, at night, and look up.', steps: [['go', 'Stand at the marked place at night and look up', 'The star is there. It is not falling. It is waving. For a moment you smell rain on the streets of another world.', 1], ['back', 'Tell {n} what you saw']], end: 'It waved. You are quite sure it waved? Then there is somebody on the other side with a lantern. I will answer it. Here, take my chart. I shall need to draw a new one.' },
  { id: 'medal', title: 'The Last Watch', tell: 'I was not always what I am. I had a captain once, and I left the captain behind. There is no grave. Only a place. Take moonpetals there for me. I have tried, and my legs stop.', steps: [['bring', 'Bring moonpetals for {n} to bless', { mana_flower: 3 }], ['go', 'Lay the moonpetals at the old battlefield', 'You lay the flowers down. The wind stops. Somewhere a voice, very tired and very kind, says: "Stand down, soldier."'], ['back', 'Return to {n}']], end: '"Stand down." The captain said that every night at the end of the watch. Then it is over. I can stop standing there. Take the medal. I was never the one who earned it.' },
  { id: 'seal', title: 'The Counterfeit', tell: 'Someone is forging the town seal. False deeds, false debts. I found one in my own desk. I do not know whom to trust, except perhaps {f}. And, it turns out, you.', steps: [['meet2', 'Quietly question {f}', '{f} goes pale. "A stranger paid me to look away. I did not know. He works from a camp out there. I will show you on your map."'], ['foe', 'Stop the forger', 'bandit_chief', 'Vell Quickquill, the Forger'], ['back', 'Report to {n}']], end: 'Forty deeds! Half of this town nearly belonged to a man who does not exist. I have broken the false seal. Keep a piece, and remember that you kept a roof over our heads.' },
  { id: 'key', title: 'Three Holes and a Lie', tell: 'My father told me he buried our savings. On his last day he told me where. Then he laughed and said, "Or was it the other place?" There are three places. I have a shovel and no courage.', steps: [['go', 'Dig at the first spot', 'A boot. An old boot, with a note in it: "Not here."'], ['go', 'Dig at the second spot', 'A fish skeleton wearing a tiny hat. The note says: "Warmer."'], ['go', 'Dig at the third spot', 'An iron box! It holds gold, a rusted key and a drawing of a small child on someone\'s shoulders.'], ['back', 'Show {n} what you found']], end: 'He drew me. That old rogue, he drew me. Never mind the gold, we will share it. The key? No idea. Knowing him, it opens nothing. Keep it. He would find that very funny.', gold: 3 },
  { id: 'dream', title: 'The Sleepwalker', tell: 'I wake up outside. Every night, always in the same place, with mud on my feet. Something is calling me there. Please go before I do. Go when it is dark.', steps: [['foe', 'Face what waits there at night', 'wisp', 'The Whisper in the Dark', 1], ['back', 'Tell {n} it is safe to sleep']], end: 'I slept! I slept until noon and I missed three appointments! I made this from the thread I found on my window each morning. Hang it over your bed.' },
  { id: 'map', title: 'The True Map', tell: 'Every map of this land is wrong, and I can prove it. The guild calls me a crank. Three landmarks. Stand at each one and tell me what is really there.', steps: [['land', 'Survey the first landmark', 'You pace it out. The guild\'s map is off by two hundred steps.'], ['land', 'Survey the second landmark', 'According to the guild there is nothing here. You are standing on the nothing. It is quite large.'], ['land', 'Survey the third landmark', 'A stone marker, older than the kingdom, carved with the same shape you have been drawing all along.'], ['back', 'Bring your survey to {n}']], end: 'I was right! I was RIGHT! I am going to be insufferable for a month. The first true copy is for you. It will never lead you wrong.' },
  { id: 'bell', title: 'The Bell Under the Hill', tell: 'When I was small I heard a bell ringing underground. Nobody believed me. Last week it rang again, and this time it rang my name.', steps: [['go', 'Listen at the hill', 'You put your ear to the earth. Ding. And then, quite clearly, claws.'], ['foe', 'Stop whatever is ringing it', 'golem', 'The Bellkeeper'], ['back', 'Return to {n}']], end: 'So it was real. All those years of being called a liar. It is such a small bell, is it not? Ring it when you are frightened. Somebody will believe you.' },
];
function secretOf(n) { // who has something to hide: about two in five villagers, and half of the shopkeepers
  if (!n || n.role === 'merchant') return null; const h0 = townHash('secret:' + friendKey(n)); if (h0 % 100 >= (n.role === 'villager' ? 42 : 50)) return null;
  const S = P.secrets = P.secrets || { on: [], done: {} }, k = friendKey(n); if (S.done[k]) return SECRETS.find(s => s.id === S.done[k]) || null;
  return SECRETS[(h0 >>> 8) % SECRETS.length];
}
const secSt = () => P.secrets = P.secrets || { on: [], done: {} };
const secActive = n => secSt().on.find(q => q.k === friendKey(n));
const npcByKey = k => G.npcs.find(n => friendKey(n) === k);
const SECRET_HEARTS = 4;
function secretSpot(c, seed, land) {
  const r = mulberry(seed); if (land) { const L = [...ENV.groves, ...ENV.oases, ...ENV.ravines].map(q => [q.x, q.z]); L.push(...STRUCTS.filter(s => ['ruins', 'tower', 'shrine', 'watchtower'].includes(s.type)).map(s => [s.x + s.r + 3, s.z])); if (L.length) return L[(r() * L.length) | 0]; }
  for (let q = 0; q < 200; q++) { const a = r() * 6.283, d = (c.R || 60) + 35 + r() * 90, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (Math.abs(x) > WORLD_HALF - 40 || Math.abs(z) > WORLD_HALF - 40 || terrainHeight(x, z) < 0.6 || nearCity(x, z, CITY_R + 18) || structAt(x, z, 8)) continue; const rv = typeof riverAt === 'function' && riverAt(x, z); if (rv && rv.d < rv.w + 5) continue; return [Math.round(x), Math.round(z)]; }
  return [c.x, c.z + (c.R || 60) + 30];
}
function secStep(q) { return SECRETS.find(s => s.id === q.id).steps[q.i]; }
function secFill(q, s) { const f = npcByKey(q.f), o = npcByKey(q.o); return String(s).replace(/\{n\}/g, q.n).replace(/\{f\}/g, f ? f.name : 'a friend').replace(/\{o\}/g, o ? o.name : 'an old friend').replace(/\{c\}/g, o ? o.city.name : 'the next city'); }
function secPrepare(q) { // work out where the current step happens
  const st = secStep(q), kind = st[0], g = npcByKey(q.k), c = g ? g.city : CITIES[0]; q.x = q.z = null; q.night = 0;
  if (kind === 'go' || kind === 'foe' || kind === 'land') { const reuse = kind === 'foe' && q.id === 'bell' && q.lx != null, p = reuse ? [q.lx, q.lz] : secretSpot(c, townHash(q.k + ':' + q.id + ':' + q.i), kind === 'land'); q.x = p[0]; q.z = p[1]; q.lx = p[0]; q.lz = p[1]; q.night = (kind === 'go' ? st[3] : st[4]) ? 1 : 0; }
  secTrack(q);
}
function secTarget(q) { const st = secStep(q), k = st[0]; if (q.x != null) return { x: q.x, z: q.z }; const n = npcByKey(k === 'meet' ? q.o : k === 'meet2' ? q.f : q.k); return n ? { x: n.x, z: n.z, n } : null; }
function secTrack(q) { const t = secTarget(q); if (t) P.waypoint = { x: t.x, z: t.z, label: q.title, icon: '🤫' }; }
function secStart(n) {
  const S = secSt(), sec = secretOf(n), r = mulberry(townHash('who:' + friendKey(n))), p = persona(n), others = G.npcs.filter(o => o.city !== n.city && o.role !== 'merchant');
  const q = { id: sec.id, title: sec.title, k: friendKey(n), n: n.name, i: 0, f: p.friend ? friendKey(p.friend) : null, o: friendKey(others[(r() * others.length) | 0]) }; S.on.push(q); secPrepare(q);
  UI.toast(`🤫 Secret quest: ${q.title}`, '#ffb0e0'); UI.msg(`🤫 ${secFill(q, secStep(q)[1])}. It is marked with 🤫 on your minimap.`, '#ffb0e0'); AUDIO.sfx('ach', 0.6);
}
function secAdvance(q) { q.i++; const sec = SECRETS.find(s => s.id === q.id); if (q.i >= sec.steps.length) return; secPrepare(q); UI.msg(`🤫 ${q.title}: ${secFill(q, secStep(q)[1])}.`, '#ffb0e0'); AUDIO.sfx('ach', 0.5); }
function secFinish(q, n) {
  const S = secSt(), sec = SECRETS.find(s => s.id === q.id); S.on = S.on.filter(x => x !== q); S.done[q.k] = q.id;
  const gold = Math.round((250 + P.lv * 70) * (sec.gold || 1)), xp = Math.round(xpNeed(P.lv) * 0.3); P.gold += gold; gainXP(xp); addFriend(n, 150);
  P.keepsakes = P.keepsakes || {}; const K = KEEPSAKES[q.id], had = P.keepsakes[q.id]; P.keepsakes[q.id] = 1;
  let extra = ''; if (had) { const ids = ['gem_ruby_3', 'gem_sapphire_3', 'gem_topaz_3'].filter(i => ITEMS[i]), id = ids[townHash(q.k) % Math.max(1, ids.length)]; if (id) { addItem(P, id, 1); extra = `, ${ITEMS[id].icon} ${ITEMS[id].name}`; } }
  if (P.waypoint && P.waypoint.icon === '🤫') P.waypoint = null;
  AUDIO.sfx('ach', 1); UI.toast(had ? `💝 ${q.title} complete` : `💝 Keepsake: ${K.icon} ${K.name}`, '#ffb0e0'); UI.msg(`💝 Secret quest complete: ${q.title}. +${fmtNum(gold)}g, +${fmtNum(xp)} XP${had ? extra : `, ${K.icon} ${K.name} (${K.txt}, always active)`}.`, '#ffb0e0'); return sec.end;
}
// ---------------- the world side: searching spots and waiting foes ----------------
let _secPoll = 0;
function secretTick(dt) {
  if (!P || !P.secrets || G.scene !== 'world' || G.dun) return; const night = isNight(G.time);
  for (const q of P.secrets.on) { if (q.x == null) continue; const d2 = dist2(q.x, q.z, P.x, P.z); if (d2 > 60 * 60) continue; const y = groundY(q.x, q.z);
    if (!(q.night && !night) && Math.random() < dt * 14) { const a = Math.random() * 6.28, r = Math.random() * 1.3; emit(q.x + Math.cos(a) * r, y + 0.1, q.z + Math.sin(a) * r, 1, [1, 0.7, 0.9], { up: 2.2, speed: 0.2, life: 1.4, size: 0.13, grav: -0.6 }); }
    if (secStep(q)[0] === 'foe' && d2 < 22 * 22) {
      if (NET.isGuest()) { if (!q.tip) { q.tip = 1; UI.msg('🤫 This foe will only show itself in your own world, or when you are the host.', '#ffb0e0'); } continue; }
      if (q.night && !night) { if (!q.nt || G.day !== q.nt) { q.nt = G.day; UI.msg('🤫 Nothing stirs here by daylight. Come back after dark.', '#ffb0e0'); } continue; }
      if (!G.ents.some(e => e.secret === q.k && !e.dead)) { const st = secStep(q), M = MONSTERS[st[2]], e = spawnMonster(st[2], q.x, q.z, Math.max(3, Math.min(99, P.lv)), M.noElement ? null : 'dark', 'enemy', { elite: P.lv >= 12 ? 1 : false }); e.secret = q.k; e.name = st[3]; e.homeX = q.x; e.homeZ = q.z; e.maxHp = e.hp = Math.round(e.maxHp * (P.lv >= 12 ? 2 : 2.6)); e.target = P; UI.toast(`⚔️ ${st[3]}`, '#ff8a5a'); AUDIO.sfx('roar', 0.8); emit(q.x, y + 1, q.z, 40, [0.6, 0.3, 0.7], { speed: 4, up: 3, life: 0.9 }); }
    }
  }
  if ((_secPoll -= dt) > 0) return; _secPoll = 1;
  for (const e of G.ents) if (e.secret && !e.dead && dist2(e.x, e.z, P.x, P.z) > 90 * 90) e.dead = e.silent = true;
  if (P.waypoint && P.waypoint.icon === '🤫') { const q = P.secrets.on.find(x => x.title === P.waypoint.label), t = q && secTarget(q); if (t) { P.waypoint.x = t.x; P.waypoint.z = t.z; } else P.waypoint = null; }   // people move about
  // little marks over people's heads
  for (const n of G.npcs) { if (dist2(n.x, n.z, P.x, P.z) > 32 * 32) continue; const k = friendKey(n); let m = ''; for (const q of P.secrets.on) { const s = secStep(q)[0]; if (((s === 'back' || s === 'bring') && q.k === k) || (s === 'meet' && q.o === k) || (s === 'meet2' && q.f === k)) m = '❗ '; } if (!m && friendHearts(n) >= SECRET_HEARTS && secretOf(n) && !P.secrets.done[k] && !secActive(n)) m = '🤫 '; if (!m && friendHearts(n) >= 1 && knowOf(k).chat !== G.day) m = '💭 '; n.mark = m; }
}
{
  const _up = updateProjs; updateProjs = function (dt) { const r = _up.apply(this, arguments); try { if (G.started) { secSt(); secretTick(dt); } } catch (e) { console.error(e); } return r; };
  const _ke = killEnt; killEnt = function (e, src) { const r = _ke.apply(this, arguments); if (e && e.secret && e.dead && !e.silent) { const q = secSt().on.find(x => x.k === e.secret); if (q && secStep(q)[0] === 'foe') secAdvance(q); } return r; };
  const _fi = findInteract; findInteract = function () { if (P && P.secrets && G.scene === 'world' && !G.dun) for (const q of P.secrets.on) { const s = secStep(q)[0]; if (q.x != null && (s === 'go' || s === 'land') && dist2(q.x, q.z, P.x, P.z) < 2.8 * 2.8) return { type: 'secret', q, label: q.night && !isNight(G.time) ? '🤫 Nothing to see by day. Come back at night' : '🤫 Search here' }; } return _fi.apply(this, arguments); };
  const _di = doInteract; doInteract = function () { const it = G.interact; if (it && it.type === 'secret') { const q = it.q; if (q.night && !isNight(G.time)) { UI.msg('Come back after dark.', '#ffb0e0'); return; } const st = secStep(q); if (st[0] !== 'go' && st[0] !== 'land') return; emit(q.x, P.y + 0.5, q.z, 40, [1, 0.75, 0.9], { speed: 3, up: 4, life: 1 }); const txt = secFill(q, st[2]), t = q.title; secAdvance(q); const d = h('div', 'dialog'); d.appendChild(h('p', 'line', esc(txt))); const a = h('div', 'acts'); a.appendChild(UI.btn('Continue', () => UI.closeAll(), 'gold')); d.appendChild(a); UI.open(`🤫 ${esc(t)}`, d, { id: 'talk', pause: true }); return; } return _di.apply(this, arguments); };
}
// ---------------- talking ----------------
function townGreeting(n) {
  const p = persona(n), hh = friendHearts(n), T = TRAITS[p.trait], pool = [...T.hi]; if (hh < 1) return null;
  if (isNight(G.time)) pool.push('Out this late? Stay near the lamps with me a moment.', 'I like the town at night. It stops pretending to be busy.');
  if (G.weather && /rain|storm|snow/.test(G.weather.type || '')) pool.push('Come out of this weather before it takes a liking to you.');
  if (hh >= 3) pool.push(`${P.name}! I was just telling ${p.friend ? p.friend.name : 'someone'} about you. Only good things. Mostly.`, 'You know, I sleep better on the days you visit.');
  if (hh >= 6) pool.push('I do not say it enough. I am glad you fell out of the sky.');
  if (secSt().done[friendKey(n)]) pool.push('What you did for me... I still think about it every morning.');
  return pool[(Math.random() * pool.length) | 0];
}
UI.personLine = function (n) { const p = persona(n), kn = knowOf(p.key).t, b = []; b.push(kn.job || n.role !== 'villager' ? `${p.job[1]} ${p.job[0]}` : '❔ Trade unknown'); if (friendHearts(n) >= 1) b.push(`${TRAITS[p.trait].icon} ${TRAITS[p.trait].name}`); if (kn.want) b.push(`💖 ${ITEMS[p.want].icon} ${ITEMS[p.want].name}`); return b.join(' · '); };
UI.sayPanel = function (n, text, choices, title) {
  const d = h('div', 'dialog'); d.appendChild(h('div', 'speaker', this.personLine(n))); d.appendChild(h('p', 'line', esc(text))); d.appendChild(h('p', 'dim', heartsHTML(friendHearts(n))));
  const a = h('div', 'acts col'); for (const [label, fn, cls] of choices) a.appendChild(this.btn(esc(label), fn, cls || '')); d.appendChild(a); this.open(`💬 ${esc(title || n.name)}`, d, { id: 'talk', pause: true });
};
UI.knowPanel = function (n) {
  const p = persona(n), kn = knowOf(p.key), hh = friendHearts(n), ch = [], back = ['← Back', () => this.knowPanel(n)];
  if (kn.chat !== G.day) ch.push(['💭 Talk for a while (once a day)', () => { const c = CHATS[townHash(p.key + G.day) % CHATS.length]; this.sayPanel(n, `"${c[0]}"`, c[1].map(([tone, txt]) => [`"${txt}"`, () => { const T = TRAITS[p.trait], res = tone === T.loves ? 'love' : tone === T.hates ? 'bad' : 'ok', pts = { love: 35, ok: 15, bad: 3 }[res]; kn.chat = G.day; addFriend(n, pts); AUDIO.sfx(res === 'love' ? 'equip' : 'tick', 0.6); const rs = T_REACT[res]; this.sayPanel(n, `"${rs[(Math.random() * rs.length) | 0]}"  (+${pts} friendship)`, [back]); }])); }, 'gold']);
  for (const [id, need, label, fn] of TOPICS) { const known = kn.t[id]; if (hh < need) { ch.push([`🔒 ${label.replace(/^\S+ /, '')} (needs ${need} heart${need > 1 ? 's' : ''})`, () => UI.msg(`${n.name} does not know you well enough yet.`, '#ff9ac8'), 'off']); continue; } ch.push([`${label}${known ? ' ✓' : ''}`, () => { let t = fn(n, p); if (!known) { kn.t[id] = 1; addFriend(n, 15); t += '  (+15 friendship)'; } this.sayPanel(n, t, [back]); }]); }
  const sec = secretOf(n), done = secSt().done[p.key];
  if (hh < SECRET_HEARTS) ch.push([`🔒 "You can trust me." (needs ${SECRET_HEARTS} hearts)`, () => UI.msg(`${n.name} looks away. Not yet.`, '#ff9ac8'), 'off']);
  else if (done) ch.push(['🤫 "How are you, since then?"', () => this.sayPanel(n, '"Better. Truly. Because of you."', [back])]);
  else if (sec && !secActive(n)) ch.push(['🤫 "You can trust me. What is wrong?"', () => { const q0 = { k: p.key, n: n.name, f: p.friend ? friendKey(p.friend) : null, o: null }, r = mulberry(townHash('who:' + p.key)), others = G.npcs.filter(o => o.city !== n.city && o.role !== 'merchant'); q0.o = friendKey(others[(r() * others.length) | 0]); this.sayPanel(n, `"${secFill(q0, sec.tell)}"`, [['"I will do it."', () => { if (secSt().on.length >= 3) { UI.msg('You are already keeping three secrets. Finish one first.', '#ff9a9a'); return; } secStart(n); this.closeAll(); }, 'gold'], ['"I need time to think."', () => this.knowPanel(n)]], sec.title); }, 'gold']);
  else if (!sec && !kn.t.trust) ch.push(['🤫 "You can trust me."', () => { kn.t.trust = 1; addFriend(n, 40); const hid = G.npcs.filter(o => o.city === n.city && o !== n && secretOf(o) && !secSt().done[friendKey(o)]), w = hid[townHash(p.key) % Math.max(1, hid.length)]; this.sayPanel(n, w ? `"I know. I have no troubles of my own, thank the stars. But keep an eye on ${w.name}. Something is weighing on them, and they will not tell me what."` : '"I know. And I have no troubles worth the name. That is partly your doing."', [back]); }]);
  ch.push(['← Back', () => this.talk(n)]);
  this.sayPanel(n, hh >= 3 ? '"Ask me anything. Well. Nearly anything."' : hh >= 1 ? '"What would you like to know?"' : '"You want to know about me? That is new."', ch, `Getting to know ${n.name}`);
};
{
  const _talk = UI.talk;
  UI.talk = function (n) {
    _talk.call(this, n); const dlg = this.modal.querySelector('.dialog'), acts = dlg && dlg.querySelector('.acts'); if (!acts || !n.city) return;
    const sp = dlg.querySelector('.speaker'); if (sp && n.role !== 'merchant') sp.innerHTML = `${RACES[n.race].name !== 'Human' ? RACES[n.race].name + ' · ' : ''}${this.personLine(n)}`;
    const g = Math.random() < 0.75 ? townGreeting(n) : null, ln = dlg.querySelector('.line'); if (g && ln) ln.textContent = g;
    if (n.role === 'merchant') return;
    acts.insertBefore(this.btn('💬 Get to know', () => this.knowPanel(n)), acts.lastChild);
    const k = friendKey(n);
    for (const q of secSt().on.slice()) { const st = secStep(q), s = st[0];
      if (s === 'back' && q.k === k) acts.insertBefore(this.btn(`🤫 ${esc(q.title)}: tell ${esc(n.name)}`, () => { const end = secFinish(q, n); this.sayPanel(n, `"${end}"`, [['Goodbye for now', () => this.closeAll(), 'gold']], q.title); }, 'gold'), acts.firstChild);
      if (s === 'bring' && q.k === k) { const need = st[2], ok = Object.entries(need).every(([i, c]) => countItem(P, i) >= c); acts.insertBefore(this.btn(`🤫 Give ${Object.entries(need).map(([i, c]) => `${ITEMS[i].icon}${Math.min(c, countItem(P, i))}/${c}`).join(' ')}`, () => { if (!ok) { UI.msg('You do not have everything yet.', '#ff9a9a'); return; } for (const i in need) removeItem(P, i, need[i]); if (q.i === SECRETS.find(x => x.id === q.id).steps.length - 1) { const end = secFinish(q, n); this.sayPanel(n, `"${end}"`, [['Goodbye for now', () => this.closeAll(), 'gold']], q.title); } else { secAdvance(q); this.sayPanel(n, '"Thank you. Now, please, go where I cannot."', [['I will', () => this.closeAll(), 'gold']], q.title); } }, ok ? 'gold' : 'off'), acts.firstChild); }
      if ((s === 'meet' && q.o === k) || (s === 'meet2' && q.f === k)) acts.insertBefore(this.btn(`🤫 ${esc(q.title)}`, () => { const t = secFill(q, st[2]); secAdvance(q); addFriend(n, 30); this.sayPanel(n, t, [['Continue', () => this.closeAll(), 'gold']], q.title); }, 'gold'), acts.firstChild);
    }
  };
  // the gift they told you about counts as loved
  const _gp = UI.giftPanel; UI.giftPanel = function (n) { const p = n.city && n.role !== 'merchant' ? persona(n) : null, L = GIFT_LIKES[n.role] || GIFT_LIKES.villager; let add = false; if (p && knowOf(p.key).t.want && !L.includes(p.want)) { L.push(p.want); add = true; } const r = _gp.apply(this, arguments); if (add) L.splice(L.indexOf(p.want), 1); return r; };
  const _qt = UI.questsTab;
  UI.questsTab = function () {
    const d = _qt.apply(this, arguments), S = secSt(), top = h('div', 'list'); top.appendChild(h('h4', '', '🤫 Secret quests'));
    if (!S.on.length) top.appendChild(h('p', 'dim', `Become close to townsfolk (${SECRET_HEARTS} hearts) and some will trust you with a secret.`));
    for (const q of S.on) { const st = secStep(q), row = h('div', 'row', `<span class="big">🤫</span><div><b>${esc(q.title)}</b><small>For ${esc(q.n)} · step ${q.i + 1}/${SECRETS.find(s => s.id === q.id).steps.length}</small><small>${esc(secFill(q, st[1]))}${q.night ? ' (at night)' : ''}${st[0] === 'bring' ? ': ' + Object.entries(st[2]).map(([i, c]) => `${ITEMS[i].icon} ${ITEMS[i].name} ${Math.min(c, countItem(P, i))}/${c}`).join(', ') : ''}</small></div>`); row.appendChild(this.btn('📍 Track', () => { secTrack(q); UI.toast('🤫 Marked on your minimap', '#ffb0e0'); }, 'small')); top.appendChild(row); }
    const ks = Object.keys(P.keepsakes || {}).filter(k => KEEPSAKES[k]); if (ks.length) { top.appendChild(h('h4', '', `💝 Keepsakes (${ks.length}/${Object.keys(KEEPSAKES).length})`)); for (const k of ks) top.appendChild(h('div', 'row', `<span class="big">${KEEPSAKES[k].icon}</span><div><b>${KEEPSAKES[k].name}</b><small>${KEEPSAKES[k].txt}, always active</small></div>`)); }
    top.appendChild(this.btn('👥 People I know', () => this.peoplePanel())); d.insertBefore(top, d.firstChild); return d;
  };
  UI.peoplePanel = function () {
    const d = h('div', 'list'), L = G.npcs.filter(n => n.role !== 'merchant' && friendPts(n) > 0).sort((a, b) => friendPts(b) - friendPts(a));
    if (!L.length) d.appendChild(h('p', '', 'Nobody yet. Say hello to someone in town.'));
    for (const n of L.slice(0, 60)) { const p = persona(n), kn = knowOf(p.key).t, facts = [kn.tie && p.friend ? `Close to ${p.friend.name}` : '', kn.dream ? `Dreams ${p.dream}` : '', kn.hobby ? `Spends evenings ${p.hobby}` : ''].filter(Boolean); const row = h('div', 'row', `<span class="big">${kn.job || n.role !== 'villager' ? p.job[1] : '🙂'}</span><div><b>${esc(n.name)}</b><small>${n.city.name} · ${this.personLine(n)}</small><small>${heartsHTML(friendHearts(n))}</small>${facts.length ? `<small>${esc(facts.join(' · '))}</small>` : ''}</div>`); row.appendChild(this.btn('📍 Find', () => setWaypoint(n.x, n.z, n.name, '🙂'), 'small')); d.appendChild(row); }
    this.open('👥 People I know', d, { pause: true, id: 'people' });
  };
}
