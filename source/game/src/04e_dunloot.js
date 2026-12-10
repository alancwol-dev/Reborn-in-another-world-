// ============================================================================
//  DUNGEON REWARDS — difficulty curve, themed armour sets with set bonuses,
//  dungeon-only ability books, and Mythic beast evolutions (Beastmaster
//  end-game) whose codices are found only in the guardians' hoards deep down.
// ============================================================================

// ---------------- difficulty curve ----------------
// floor 1 is gentle (Lv ~3); every floor is harder: floor 50 ≈ Lv 63, floor 70 ≈ Lv 92, floor 100 ≈ Lv 140
dunLv = (D, f) => Math.round(2 + f * 1.05 + f * f * 0.0035 + (D.idx % 3));
// first floors are softer still, the deepest ones meaner
function dunToughness(f) { return f <= 8 ? 0.5 + f * 0.0625 : f > 30 ? 1 + (f - 30) * 0.01 : 1; }
{
  const _sfm = spawnFloorMonsters;
  spawnFloorMonsters = function (D, f) {
    const before = new Set(G.ents); _sfm(D, f);
    const k = dunToughness(f);
    if (k !== 1) for (const e of G.ents) if (!before.has(e) && e.dun && !e.boss) { e.maxHp = Math.round(e.maxHp * k); e.hp = e.maxHp; e.atk *= k; e.def *= Math.sqrt(k); }
  };
}

// ---------------- dungeon ability books ----------------
Object.assign(SKILLS, {
  // fighter
  dun_graverend: { name: 'Grave Rend', cls: 'fighter', kind: 'melee', dungeon: true, mp: 18, cd: 6, pow: 3.4, r: 3.6, arc: 2.2, element: 'dark', eff: { drain: 0.35, weaken: 4 }, icon: '⚰️', desc: 'A wide cleave of grave-cold steel that steals 35% of the damage as life and weakens foes.' },
  dun_titanbreaker: { name: 'Titanbreaker', cls: 'fighter', kind: 'nova', dungeon: true, mp: 30, cd: 14, pow: 5.5, r: 6, hits: 1, element: 'earth', eff: { stun: 2.5, knock: 8 }, icon: '🔨', desc: 'Slam the ground hard enough to stun everything within 6m for 2.5s.' },
  dun_phantomrush: { name: 'Phantom Rush', cls: 'fighter', kind: 'dash', dungeon: true, mp: 16, cd: 7, pow: 3.2, dist: 13, element: 'wind', eff: { knock: 6 }, icon: '👤', desc: 'Become a blur and tear through everything in a 13m line.' },
  // archer
  dun_soulpiercer: { name: 'Soulpiercer', cls: 'archer', kind: 'proj', dungeon: true, mp: 18, cd: 6, pow: 4.2, n: 1, speed: 40, pierce: true, element: 'dark', eff: { weaken: 6 }, icon: '🏹', desc: 'A black arrow that passes through every enemy in its path and weakens them.' },
  dun_frostfall: { name: 'Frostfall Volley', cls: 'archer', kind: 'ground', dungeon: true, mp: 26, cd: 12, pow: 1.6, r: 7, range: 24, hits: 6, element: 'water', eff: { slow: 5 }, icon: '🌨️', desc: 'Six volleys of ice-tipped arrows on a 7m area; slows all they strike.' },
  dun_sunspear: { name: 'Sunspear', cls: 'archer', kind: 'proj', dungeon: true, mp: 30, cd: 15, pow: 9, n: 1, speed: 34, pierce: true, element: 'light', eff: { stun: 1.2 }, icon: '☀️', desc: 'Charge a spear of sunlight that pierces everything for massive damage.' },
  // mage
  dun_abyssorb: { name: 'Abyssal Orb', cls: 'mage', kind: 'proj', dungeon: true, mp: 22, cd: 5, pow: 4.4, n: 1, speed: 16, element: 'dark', eff: { drain: 0.2, weaken: 6 }, icon: '🔮', desc: 'A slow orb of void that drains life and weakens its target.' },
  dun_glacialspire: { name: 'Glacial Spire', cls: 'mage', kind: 'ground', dungeon: true, mp: 34, cd: 13, pow: 6.5, r: 6, range: 22, hits: 1, delay: 0.5, element: 'water', eff: { stun: 2.2, slow: 6 }, icon: '🧊', desc: 'Raise a spire of ice under your foes: huge damage and a 2s freeze.' },
  dun_solarflare: { name: 'Solar Flare', cls: 'mage', kind: 'nova', dungeon: true, mp: 40, cd: 16, pow: 3.2, r: 9, hits: 3, element: 'fire', eff: { burn: 5 }, icon: '🌞', desc: 'Burn like a small sun: three blasts across 9m that set everything alight.' },
  // beastmaster
  dun_packfrenzy: { name: 'Pack Frenzy', cls: 'beastmaster', kind: 'petbuff', dungeon: true, mp: 30, cd: 30, buff: { str: 0.6, spd: 0.35 }, dur: 14, icon: '🐺', desc: 'Your beasts go into a frenzy: +60% damage and +35% speed for 14s.' },
  dun_thornlash: { name: 'Thornlash', cls: 'beastmaster', kind: 'melee', dungeon: true, mp: 16, cd: 5, pow: 3.0, r: 5, arc: 2.6, element: 'earth', eff: { poison: 5, slow: 3 }, icon: '🌵', desc: 'A long whip of living thorns that poisons and slows a wide arc.' },
  dun_primalroar: { name: 'Primal Roar', cls: 'beastmaster', kind: 'nova', dungeon: true, mp: 24, cd: 16, pow: 2.2, r: 8, hits: 1, element: 'wind', eff: { stun: 2, weaken: 6 }, icon: '🦁', desc: 'A roar that stuns and weakens everything within 8m.' },
  // beasts (taught with a Beast Tome; one per element)
  dun_b_fire: { name: 'Magma Torrent', cls: 'beast', element: 'fire', kind: 'nova', dungeon: true, cd: 9, pow: 3.2, r: 5, hits: 2, eff: { burn: 4 }, icon: '🌋', desc: 'Vents molten rock around itself twice.' },
  dun_b_water: { name: 'Abyssal Tide', cls: 'beast', element: 'water', kind: 'ground', dungeon: true, cd: 9, pow: 2.4, r: 5, range: 14, hits: 3, eff: { slow: 4 }, icon: '🌊', desc: 'Drowns an area under black water three times.' },
  dun_b_earth: { name: 'Crystal Barrage', cls: 'beast', element: 'earth', kind: 'proj', dungeon: true, cd: 7, pow: 2.2, n: 5, spread: 0.5, speed: 22, eff: { stun: 0.6 }, icon: '💎', desc: 'Fires a fan of five razor crystals.' },
  dun_b_wind: { name: 'Razor Gale', cls: 'beast', element: 'wind', kind: 'ground', dungeon: true, cd: 8, pow: 1.3, r: 5, range: 14, hits: 6, eff: { knock: 2 }, icon: '🌪️', desc: 'Whips up a gale full of blades.' },
  dun_b_light: { name: 'Halo Lance', cls: 'beast', element: 'light', kind: 'proj', dungeon: true, cd: 8, pow: 5, n: 1, speed: 36, pierce: true, eff: { stun: 1 }, icon: '✨', desc: 'A piercing lance of holy light.' },
  dun_b_dark: { name: 'Soul Feast', cls: 'beast', element: 'dark', kind: 'nova', dungeon: true, cd: 10, pow: 2.6, r: 6, hits: 2, eff: { drain: 0.5 }, icon: '🩸', desc: 'Tears at every soul nearby, healing itself for half the damage.' },
});
const DUN_CLASS_BOOKS = { fighter: ['dun_graverend', 'dun_titanbreaker', 'dun_phantomrush'], archer: ['dun_soulpiercer', 'dun_frostfall', 'dun_sunspear'], mage: ['dun_abyssorb', 'dun_glacialspire', 'dun_solarflare'], beastmaster: ['dun_packfrenzy', 'dun_thornlash', 'dun_primalroar'] };
function dunBook(rich) {
  if (P.cls === 'beastmaster' && Math.random() < 0.4) { const els = Object.keys(EL).filter(k => k !== 'none'); const el = (P.pets[(Math.random() * P.pets.length) | 0] || {}).element || els[(Math.random() * els.length) | 0]; return makeBook('beast', 'dun_b_' + el); }
  const cls = Math.random() < (rich ? 0.8 : 0.65) ? P.cls : Object.keys(DUN_CLASS_BOOKS)[(Math.random() * 4) | 0], l = DUN_CLASS_BOOKS[cls];
  const b = makeBook('skill', l[(Math.random() * l.length) | 0]); b.name = '✦ ' + b.name; b.value *= 3; b.desc = 'Dungeon tome. ' + b.desc; return b;
}

// ---------------- themed armour sets ----------------
const DUN_SETS = {
  crypt: { name: 'Gravewarden', col: '#b48aff', stats: ['str', 'vit'], b2: { atk: 0.10 }, b4: { maxHp: 0.20, drain: 0.04 }, txt: ['+10% attack', '+20% max HP'] },
  cavern: { name: 'Deepforge', col: '#ff9a5a', stats: ['vit', 'str'], b2: { def: 0.15 }, b4: { atk: 0.10, def: 0.15 }, txt: ['+15% defence', '+10% attack, +15% defence'] },
  frost: { name: 'Rimeguard', col: '#8fd8ff', stats: ['int', 'vit'], b2: { maxMp: 0.20 }, b4: { def: 0.15, mpRegen: 0.5 }, txt: ['+20% max MP', '+15% defence, +50% MP regen'] },
  tomb: { name: 'Sunbound', col: '#ffd34a', stats: ['agi', 'int'], b2: { crit: 0.05 }, b4: { atk: 0.12, crit: 0.08 }, txt: ['+5% crit', '+12% attack, +8% crit'] },
  sunken: { name: 'Tidecaller', col: '#5ad8c8', stats: ['int', 'agi'], b2: { hpRegen: 0.3 }, b4: { maxHp: 0.15, atk: 0.15 }, txt: ['+30% HP regen', '+15% max HP, +15% attack'] },
  grove: { name: 'Wildheart', col: '#8fe38f', stats: ['agi', 'str'], b2: { spd: 0.08 }, b4: { atk: 0.12, aspd: 0.08 }, txt: ['+8% move speed', '+12% attack, faster attacks'] },
};
const DUN_SET_SLOT = { head: ['Crown', 'Helm', 'Visage', 'Hood', 'Circlet', 'Mask'], body: ['Mail', 'Plate', 'Raiment', 'Wraps', 'Harness', 'Vestments'], feet: ['Greaves', 'Treads', 'Boots', 'Sandals', 'Striders', 'Walkers'], acc: ['Sigil', 'Talisman', 'Amulet', 'Scarab', 'Pearl', 'Seed'], shield: ['Aegis', 'Bulwark', 'Ward', 'Shield', 'Barrier', 'Buckler'] };
function makeDunArmor(theme, slot, tier) {
  const S = DUN_SETS[theme], it = makeArmor(slot, tier), ti = Object.keys(DUN_SETS).indexOf(theme);
  it.name = `${S.name} ${DUN_SET_SLOT[slot][ti]}`; it.set = theme; it.def = Math.round((it.def || 0) * 1.3); if (it.block) it.block = Math.min(0.45, it.block + 0.04);
  it.bonus = {}; S.stats.forEach((k, i) => it.bonus[k] = Math.round((2 + tier * 1.6) * (i ? 0.6 : 1)));
  it.value = Math.round(it.value * 2.5); it.dun = true;
  it.desc = `${typeof equipDesc === "function" ? equipDesc(it) + " · " : ""}${S.name} set (dungeon). 2 pieces: ${S.txt[0]}. 4 pieces: ${S.txt[1]}.`;
  return it;
}
function setCounts(p) { const c = {}; for (const k in p.eq) { const it = p.eq[k]; if (it && it.set) c[it.set] = (c[it.set] || 0) + 1; } return c; }
{
  const _ps = pStats;
  pStats = function (p = P) {
    const st = _ps(p), c = setCounts(p);
    for (const t in c) {
      const S = DUN_SETS[t]; if (!S) continue;
      for (const b of [c[t] >= 2 && S.b2, c[t] >= 4 && S.b4]) if (b) for (const k in b) {
        if (k === 'crit') st.crit = Math.min(0.7, st.crit + b[k]); else if (k === 'aspd') st.aspd = Math.min(0.68, st.aspd + b[k]);
        else if (k === 'drain') st.drain = (st.drain || 0) + b[k]; else if (k === 'spd') st.spd *= 1 + b[k];
        else if (st[k] != null) st[k] = k === 'maxHp' || k === 'maxMp' ? Math.round(st[k] * (1 + b[k])) : st[k] * (1 + b[k]);
      }
    }
    return st;
  };
}

// ---------------- Mythic beast evolutions ----------------
const MYTHIC = {
  slime: ['Mythic Slime — The Endless', { heartwood: 2, glacial_heart: 2, abyss_eye: 2, dragon_scale: 4 }],
  wolf: ['Mythic Fenrir — Devourer of Suns', { death_sigil: 3, rime_pelt: 10, dragon_scale: 4 }],
  boar: ['Mythic Behemoth — Worldbreaker', { magma_core: 6, troll_hide: 8, dragon_scale: 4 }],
  bear: ['Mythic Ursa — Keeper of the Ages', { heartwood: 4, troll_hide: 6, dragon_scale: 4 }],
  golem: ['Mythic Colossus — Living Citadel', { basilisk_eye: 3, obsidian_shard: 12, glacial_heart: 2 }],
  wisp: ['Mythic Spirit — Voice of the Stars', { ectoplasm: 15, pixie_dust: 10, sun_ruby: 2 }],
  spider: ['Mythic Arachne — Weaver of Fate', { death_sigil: 3, spider_silk: 30, abyss_eye: 1 }],
  scorpion: ['Mythic Sandreaper — Pharaoh\'s Wrath', { sun_ruby: 3, scarab_shell: 20, obsidian_shard: 8 }],
  serpent: ['Mythic Serpent — Ouroboros', { abyss_eye: 3, pearl: 10, basilisk_eye: 2 }],
  hawk: ['Mythic Roc — Sky Sovereign', { sun_ruby: 2, pixie_dust: 12, glacial_heart: 2 }],
  yeti: ['Mythic Titan — Heart of Winter', { glacial_heart: 4, rime_pelt: 12, revenant_shard: 10 }],
  drake: ['Mythic Dragon — The First Flame', { magma_core: 8, dragon_scale: 6, sun_ruby: 3 }],
};
for (const t in MYTHIC) if (EVO_CHAIN[t]) { const last = EVO_CHAIN[t][EVO_CHAIN[t].length - 1]; EVO_CHAIN[t].push({ to: MYTHIC[t][0], lv: Math.max(70, last.lv + 10), mats: MYTHIC[t][1], mythic: true }); }
const isMythic = (type, ev) => { const C = EVO_CHAIN[type]; return !!C && evoStage(ev) >= C.length && C[C.length - 1].mythic; };
// mythic stage names keep their own title (no element prefix)
{ const _en = evoName; evoName = function (type, element, stage) { const S = evoStep(type, stage); if (S && S.mythic) return `${EL[element] ? EL[element].name + ' ' : ''}${S.to.split(' — ')[0]}`; return _en(type, element, stage); }; }
// mythic beasts are far stronger
{ const _ms = monStats; monStats = function (type, lv, ev, wild) { const st = _ms(type, lv, ev, wild); if (isMythic(type, ev)) { st.maxHp = Math.round(st.maxHp * 1.35); st.atk *= 1.4; st.def *= 1.25; } return st; }; }
// signature mythic ultimates (one per element) — used instead of the normal beast ultimate, at any player level
Object.assign(SKILLS, {
  myth_fire: { name: 'Sunfall Cataclysm', cls: 'pet', kind: 'ground', ult: true, mythic: true, cd: 28, pow: 6, r: 13, range: 20, hits: 5, element: 'fire', eff: { burn: 8 }, icon: '🌞', desc: 'Drops a falling sun on a 13m area: five colossal blasts and lasting flames.' },
  myth_water: { name: 'Leviathan\'s Maw', cls: 'pet', kind: 'nova', ult: true, mythic: true, cd: 28, pow: 7, r: 14, hits: 3, element: 'water', eff: { stun: 2.5, slow: 8 }, icon: '🐋', desc: 'Summons a spectral leviathan that crushes everything within 14m three times.' },
  myth_earth: { name: 'World Sunder', cls: 'pet', kind: 'nova', ult: true, mythic: true, cd: 28, pow: 18, r: 15, hits: 1, element: 'earth', eff: { stun: 3.5, knock: 12 }, icon: '🌍', desc: 'Cracks the world itself — one titanic 15m blow that stuns for 3.5s.' },
  myth_wind: { name: 'Eye of the Storm', cls: 'pet', kind: 'ground', ult: true, mythic: true, cd: 28, pow: 2.8, r: 12, range: 20, hits: 14, element: 'wind', eff: { knock: 3, slow: 3 }, icon: '🌀', desc: 'A 12m hurricane that strikes fourteen times.' },
  myth_light: { name: 'Celestial Judgement', cls: 'pet', kind: 'ground', ult: true, mythic: true, cd: 28, pow: 30, r: 10, range: 20, hits: 1, delay: 0.9, element: 'light', eff: { stun: 2 }, icon: '👼', desc: 'The heavens open: a single annihilating beam over 10m.' },
  myth_dark: { name: 'Eclipse', cls: 'pet', kind: 'nova', ult: true, mythic: true, cd: 28, pow: 5, r: 14, hits: 4, element: 'dark', eff: { drain: 0.6, weaken: 10 }, icon: '🌑', desc: 'Swallows the light for 14m: four draining waves that heal the beast for most of the damage.' },
});
{
  const _cpu = castPetUlt;
  castPetUlt = function (e, t, forced) {
    if (!isMythic(e.type, e.evolved)) return _cpu(e, t, forced);
    const id = 'myth_' + (e.element || 'earth'), aim = t ? { ang: Math.atan2(t.x - e.x, t.z - e.z), x: t.x, z: t.z } : { ang: e.rot, x: e.x, z: e.z };
    e.ultCd = SKILLS[id].cd; e.attackT = 1; castSkill(e, id, 3 + Math.floor(e.lv / 8), aim);
    UI.float(e.x, e.y + 3.2, e.z, `${SKILLS[id].icon} ${SKILLS[id].name}!`, '#ff8af0'); UI.shakeT = Math.max(UI.shakeT || 0, 0.5);
    emit(e.x, e.y + 1.5, e.z, 60, EL[e.element || 'earth'].col, { speed: 6, up: 5, life: 1.2, size: 0.3 });
  };
  const _put = petUltTick;
  petUltTick = function (e, dt) {
    if (!isMythic(e.type, e.evolved) || P.cls !== 'beastmaster' || P.lv >= ULT_LEVEL) return _put(e, dt);
    if (!e.target || e.target.dead || G.scene !== 'world') return;
    e.ultCd = (e.ultCd ?? 6) - dt; if (e.ultCd > 0) return;
    if (dist2(e.target.x, e.target.z, e.x, e.z) > 14 * 14) return;
    castPetUlt(e, e.target);
  };
}
// mythic codex: its own book; ordinary codices stop before the mythic stage
function makeMythicCodex(type) {
  const S = EVO_CHAIN[type][EVO_CHAIN[type].length - 1];
  return { uid: _equipUid++, cat: 'book', kind: 'mythic', id: type, name: `Mythic Codex: ${MONSTERS[type].name}`, icon: '📜', value: 5000,
    desc: `Beastmaster only. Reveals the hidden final evolution: ${S.to} (Lv ${S.lv}). Requires the whole ${MONSTERS[type].name} path to be known. Mythic beasts gain a signature ultimate usable at any level.` };
}
{
  const _rb = readBook;
  readBook = function (i) {
    const b = P.inv[i];
    if (b && b.kind === 'evo' && P.cls === 'beastmaster') {
      const C = EVO_CHAIN[b.id], known = evoStage(P.evoKnown[b.id]), normalMax = C.length - (C[C.length - 1].mythic ? 1 : 0);
      if (known >= normalMax) { UI.msg(`You know every ordinary stage of the ${MONSTERS[b.id].name} path. The last, Mythic stage is written only in a Mythic Codex — guarded in the boss hoards of dungeon floors 70 and deeper.`, '#ff8af0'); return; }
    }
    if (b && b.kind === 'mythic') {
      if (P.cls !== 'beastmaster') { UI.msg('Only a Beastmaster can understand this codex. Collectors would pay a fortune for it.', '#ff9a9a'); return; }
      const C = EVO_CHAIN[b.id], known = evoStage(P.evoKnown[b.id]);
      if (known >= C.length) { UI.msg('You already know this Mythic evolution.', '#ffd34a'); return; }
      if (known < C.length - 1) { UI.msg(`You must first learn the whole ${MONSTERS[b.id].name} path (${known}/${C.length - 1} stages known).`, '#ff9a9a'); return; }
      P.evoKnown[b.id] = C.length; P.inv.splice(i, 1); achEvent('book'); achEvent('mythicCodex');
      const S = C[C.length - 1]; ultBanner('MYTHIC', S.to);
      UI.toast(`📜 Mythic evolution learned: ${S.to}`, '#ff8af0');
      UI.msg(`Needs Lv ${S.lv} and ${Object.entries(S.mats).map(([k, n]) => `${n}× ${ITEMS[k].name}`).join(', ')}.`, '#ff8af0'); UI.refresh(); return;
    }
    return _rb(i);
  };
  const _ep = evolvePet;
  evolvePet = function (pd) { const ok = _ep(pd); if (ok && isMythic(pd.type, pd.evolved)) { achEvent('mythic'); UI.msg(`${pd.name} has become Mythic! It now wields ${SKILLS['myth_' + pd.element].icon} ${SKILLS['myth_' + pd.element].name}.`, '#ff8af0'); } return ok; };
}

// ---------------- extra chest loot ----------------
function dunExtraLoot(items, f, lv, rich, hoard, theme) {
  const tier = clamp(Math.floor(lv / 7) + (hoard ? 2 : rich ? 1 : 0), 1, MAX_TIER - 1);
  const slots = ['head', 'body', 'feet', 'acc'].concat(CLASS_SHIELD[P.cls] ? ['shield'] : []);
  const nArmor = hoard ? 2 : rich ? (Math.random() < 0.55 ? 1 : 0) : Math.random() < 0.14 ? 1 : 0;
  for (let k = 0; k < nArmor; k++) items.push([makeDunArmor(theme, slots[(Math.random() * slots.length) | 0], tier)]);
  if (Math.random() < (hoard ? 0.7 : rich ? 0.14 : 0.035)) items.push([dunBook(rich || hoard)]);
  if (hoard && f >= 70 && Math.random() < (f >= 90 ? 1 : f >= 80 ? 0.85 : 0.7)) { // anything Mythic: floors 70+ only
    const own = P.pets.map(p => p.type).filter(t => MYTHIC[t]), all = Object.keys(MYTHIC);
    const t = own.length && Math.random() < 0.7 ? own[(Math.random() * own.length) | 0] : all[(Math.random() * all.length) | 0];
    items.push([makeMythicCodex(t)]); UI.toast('📜 A Mythic Codex lies among the treasure!', '#ff8af0');
  }
}
for (const a of [
  { id: 'dunset', icon: '🛡️', name: 'Delver\'s Regalia', desc: 'Wear 4 pieces of one dungeon armour set.', goal: 4, prog: A => Math.max(0, ...Object.values(setCounts(P))), gold: 3000, cat: 'Exploration' },
  { id: 'mythic_codex', icon: '📜', name: 'Forbidden Knowledge', desc: 'Read a Mythic Codex.', goal: 1, prog: A => A.s.mythicCodex || 0, gold: 5000, cat: 'Beasts' },
  { id: 'mythic', icon: '🌟', name: 'Myth Made Flesh', desc: 'Evolve a beast to its Mythic form.', goal: 1, prog: A => A.s.mythic || 0, gold: 20000, cat: 'Beasts' },
]) { ACHIEVEMENTS.push(a); ACH[a.id] = a; }
