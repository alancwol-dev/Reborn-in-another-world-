// ============================================================================
//  DUNGEON RESETS
//  • Completing a dungeon (beating its floor-100 guardian) resets it: next
//    time you come to its entrance, every floor is unconquered again and the
//    run starts from floor 1. Completions are counted per dungeon.
//  • If you fall while a boss is alive in your dungeon or raid, that boss
//    recovers to full health and its fight starts over (adds, shields, phases
//    and enrage are cleared).
// ============================================================================
function dunCompleteCheck(id) {
  const pr = dunProg(id);
  if (!pr.bosses.includes(DUN_MAX)) return false;
  pr.clears = (pr.clears || 0) + 1; pr.bosses = [];
  UI.toast(`🔄 Dungeon completed ×${pr.clears} — it has reset to floor 1`, '#ffd34a');
  UI.msg(`🔄 You conquered all ${DUN_MAX} floors, so the dungeon has reshaped itself. Every guardian has returned — the next run starts from floor 1. (Completions: ${pr.clears})`, '#ffd34a');
  return true;
}
{
  const _dm = dungeonMenu;
  dungeonMenu = function (s) {
    if (s && s.id) dunCompleteCheck(s.id);
    const r = _dm.apply(this, arguments);
    const pr = s && s.id ? dunProg(s.id) : null, d = document.querySelector('#modal .list');
    if (pr && pr.clears && d) d.insertBefore(h('p', 'dim', `🏆 Completed ${pr.clears} time${pr.clears === 1 ? '' : 's'}. Beating floor ${DUN_MAX} resets the dungeon.`), d.children[1] || null);
    return r;
  };
  const _ed = enterDungeon;
  enterDungeon = function (s, f) {
    if (s && s.id && dunCompleteCheck(s.id) && f > 1) f = 1;
    return _ed.call(this, s, f);
  };
}
// a boss that defeats you recovers fully
function resetDungeonBosses() {
  if (!G.dun || NET.isGuest()) return;
  const A = G.dun.raid;
  let named = null;
  for (const e of G.ents) {
    if (e.dead || e.mirror || e.team !== 'enemy') continue;
    if (A && (e.raidAdd || e.ward)) { e.dead = true; e.silent = true; continue; }
    if (!e.boss && !e.raid) continue;
    if (A && e === A.boss && A.enr) e.atk /= 1.8;
    if (e._enraged) { e._enraged = false; e.cdMul = (e.cdMul || 1) / 0.65; e.spd /= 1.15; }
    if (e._howlT > 0) { e._howlT = 0; if (e._atk0) e.atk = e._atk0; if (e._spd0) e.spd = e._spd0; }
    e.hp = e.maxHp; e.status = {}; e._guard = 0; e.raidShield = false; e.raidVuln = 0; e.target = null; e.charge = 0;
    if (e.homeX != null) { e.x = e.homeX; e.z = e.homeZ; }
    emit(e.x, (e.y || DUN_Y) + 1.5, e.z, 40, [0.5, 1, 0.6], { speed: 3, up: 4, life: 1 });
    named = named || e.name;
  }
  if (A && A.state === 0 && A.started) { A.enr = 0; A.fightT = 0; A.p1 = A.p2 = A.p3 = 0; A.crystals = null; A.mi = 0; A.cd = 6; RAID_TG.length = 0; }
  if (typeof ETG !== 'undefined') ETG.length = 0;
  G.pending = G.pending.filter(p => !p.boss);
  if (named) setTimeout(() => UI.msg(`💀 ${named} recovered to full health. The fight starts over.`, '#ff9a6a'), 400);
}
{
  const _pd = playerDie;
  playerDie = function () { try { resetDungeonBosses(); } catch (err) { console.error(err); } return _pd.apply(this, arguments); };
}
