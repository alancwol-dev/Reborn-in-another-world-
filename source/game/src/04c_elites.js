// ============================================================================
//  ELITE ENEMIES — two ranks (Elite, Champion) with big health pools, harder
//  hits and random affixes that change how they fight.
// ============================================================================
const ELITE_RANKS = {
  1: { name: 'Elite', hp: 2.3, atk: 1.25, def: 1.35, xp: 3, gold: 3, lv: 3, scale: 1.3, affixes: 1, col: [1, 0.78, 0.25], icon: '💀' },
  2: { name: 'Champion', hp: 3.8, atk: 1.45, def: 1.6, xp: 7, gold: 7, lv: 5, scale: 1.5, affixes: 2, col: [1, 0.3, 0.2], icon: '👑' },
};
const ELITE_AFFIXES = {
  mighty: { name: 'Mighty', icon: '💪', desc: 'Hits 30% harder.' },
  armored: { name: 'Armored', icon: '🛡️', desc: 'Much tougher armour and extra health.' },
  swift: { name: 'Swift', icon: '💨', desc: 'Moves and attacks faster.' },
  vampiric: { name: 'Vampiric', icon: '🩸', desc: 'Heals for part of the damage it deals.' },
  frenzied: { name: 'Frenzied', icon: '⚡', desc: 'Attacks far more often.' },
  enraged: { name: 'Enraged', icon: '😡', desc: 'Goes berserk below 35% health.' },
  thorns: { name: 'Thorned', icon: '🌵', desc: 'Reflects some damage back at attackers.' },
  volatile: { name: 'Volatile', icon: '💥', desc: 'Explodes shortly after dying.' },
  warding: { name: 'Warding', icon: '🔷', desc: 'Regularly shields itself for a few seconds. Wait it out.' },
  stormcaller: { name: 'Stormcaller', icon: '🌩️', desc: 'Calls strikes down on your position.' },
  mired: { name: 'Miring', icon: '🟣', desc: 'Leaves harmful pools on the ground.' },
  regen: { name: 'Regenerating', icon: '💚', desc: 'Regenerates health when not being hit.' },
};
const AFFIX_IDS = Object.keys(ELITE_AFFIXES), AFFIX_LATE = ['volatile', 'warding', 'stormcaller', 'mired'];

function rollEliteRank(M, lv, opt) {
  if (opt === 2) return 2;
  if (opt === true || opt === 1) return 1;
  if (opt === false || M.passive || lv < 6) return 0;
  const D = DIFF();
  if (Math.random() >= D.elite) return 0;
  const champCh = lv >= 15 ? (D === DIFFICULTY.nightmare ? 0.35 : D === DIFFICULTY.hard ? 0.25 : 0.18) : 0;
  return Math.random() < champCh ? 2 : 1;
}
function rollAffixes(rank, lv = 1) {
  const pool = AFFIX_IDS.filter(a => lv >= 12 || !AFFIX_LATE.includes(a)), out = [], f = (typeof G !== 'undefined' && G.dun && G.dun.floor) || 0;
  if (f >= 40) out.push(pool.splice(pool.indexOf(AFFIX_LATE[(Math.random() * 4) | 0]), 1)[0]);   // deep elites always bring a trick
  for (let i = 0; i < ELITE_RANKS[rank].affixes; i++) out.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]);
  return out;
}
// multiply a monStats() result for an elite of this rank / these affixes
function eliteStats(st, rank, aff) {
  const R_ = ELITE_RANKS[rank]; if (!R_) return st;
  st.maxHp = Math.round(st.maxHp * R_.hp * (aff.includes('armored') ? 1.2 : 1));
  st.atk *= R_.atk * (aff.includes('mighty') ? 1.3 : 1);
  st.def *= R_.def * (aff.includes('armored') ? 1.7 : 1);
  st.xp = Math.round(st.xp * R_.xp);
  return st;
}
function applyEliteToEnt(e, rank, aff) {
  const R_ = ELITE_RANKS[rank]; if (!R_) return;
  e.elite = rank; e.affix = aff;
  e.cdMul = (aff.includes('frenzied') ? 0.6 : 1) * (aff.includes('swift') ? 0.85 : 1);
  if (aff.includes('swift')) e.spd *= 1.35;
  e.baseName = e.name;
  e.name = `${R_.name} ${e.name}`;
  const s = R_.scale * (e.model.scl ? e.model.scl[0] : 1); e.model.scl = [s, s, s]; e.r *= R_.scale;
}
function affixMask(aff) { let m = 0; if (aff) for (const a of aff) m |= 1 << AFFIX_IDS.indexOf(a); return m; }
function maskAffix(m) { return AFFIX_IDS.filter((_, i) => m & (1 << i)); }

// per-frame elite behaviour (host / single-player)
function eliteTick(e, dt) {
  const a = e.affix; if (!a) return;
  e.sinceHit = (e.sinceHit || 0) + dt;
  if (a.includes('regen') && e.sinceHit > 3 && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.02 * dt);
  if (a.includes('enraged') && !e.raged && e.hp < e.maxHp * 0.35) {
    e.raged = true; e.atk *= 1.5; e.spd *= 1.25; e.cdMul = (e.cdMul || 1) * 0.8;
    UI.float(e.x, e.y + 2.4 + e.r, e.z, '😡 ENRAGED!', '#ff5040');
    emit(e.x, e.y + 1, e.z, 40, [1, 0.25, 0.15], { speed: 5, up: 3, life: 0.8, size: 0.25 });
  }
}
// vampiric / thorns ride on top of the normal damage pipeline
{
  const _applyHit = applyHit;
  applyHit = function (src, tgt, base, opt = {}) {
    const d = _applyHit(src, tgt, base, opt);
    if (tgt && tgt.affix) tgt.sinceHit = 0;
    if (d > 0 && !(src && src.visual)) {
      if (src && src.affix && src.affix.includes('vampiric') && !src.dead) { src.hp = Math.min(src.maxHp, src.hp + d * 0.4); if (Math.random() < 0.4) emit(src.x, src.y + 1, src.z, 6, [0.9, 0.1, 0.15], { speed: 1.5, up: 2, life: 0.6 }); }
      if (tgt && tgt.affix && tgt.affix.includes('thorns') && !tgt.mirror && src && !opt.thorns && (src === P || src.pet || src.kind === 'remote') && !src.dead)
        _applyHit(tgt, src, src === P ? Math.min(d * 0.15, pStats().maxHp * 0.012) : d * 0.1, { element: 'none', noCrit: true, thorns: true });
    }
    return d;
  };
}
function eliteBadge(e) {
  if (!e.elite) return '';
  const R_ = ELITE_RANKS[e.elite];
  return `<div class="elitetag r${e.elite}">${R_.icon} ${R_.name}${(e.affix || []).map(a => ` · ${ELITE_AFFIXES[a].icon}${ELITE_AFFIXES[a].name}`).join('')}</div>`;
}

// merge new world enemies into the spawn tables
for (const b in SPAWN_TABLE_ADD) if (SPAWN_TABLE[b]) SPAWN_TABLE[b].push(...SPAWN_TABLE_ADD[b]);
