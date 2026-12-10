// ============================================================================
//  Dungeon crafting logic: set forging (armour, shields and weapons of the six
//  dungeon sets), new potion effects (attack speed, lifesteal, beast buffs).
// ============================================================================
const DUN_SET_WEAPON = { sword: ['Gravecleaver', 'Magmabrand', 'Rimefang', 'Sunsabre', 'Tideblade', 'Thornsword'], bow: ['Bonestring', 'Emberbow', 'Frostwind', 'Sunpiercer', 'Coralbow', 'Briarbow'], staff: ['Lichstaff', 'Cinderrod', 'Glacial Sceptre', 'Pharaoh\'s Rod', 'Tidecaller Staff', 'Rootstaff'], whip: ['Spinelash', 'Chainflame', 'Icelash', 'Scarab Lash', 'Eelwhip', 'Thornlash'] };
function makeDunWeapon(theme, wtype, tier) {
  const S = DUN_SETS[theme], ti = Object.keys(DUN_SETS).indexOf(theme), it = makeWeapon(wtype, tier);
  it.name = `${S.name} ${(DUN_SET_WEAPON[wtype] || [])[ti] || WEAPON_DEFS[wtype].label}`; it.set = theme; it.dun = true; it.atk = Math.round(it.atk * 1.25);
  it.bonus = {}; S.stats.forEach((k, i) => it.bonus[k] = Math.round((2 + tier * 1.6) * (i ? 0.6 : 1)));
  it.value = Math.round(it.value * 2.5);
  it.desc = `${typeof equipDesc === 'function' ? equipDesc(it) + ' · ' : ''}${S.name} set (dungeon). 2 pieces: ${S.txt[0]}. 4 pieces: ${S.txt[1]}.`;
  return it;
}
const setForgeTier = () => clamp(2 + Math.floor(craftSkill('smith').lv / 6), 2, MAX_TIER - 1);
function setForgeNeed(theme, slot) {
  const F = DUN_FORGE[theme], tier = setForgeTier(), units = (SMITH_UNITS[slot] || 2) + Math.max(0, tier - 3);
  const need = { [F.alloy]: units };
  for (const k in F.trim) need[k] = F.trim[k] * (slot === 'acc' ? 1 : 1 + (tier >= 5 ? 1 : 0));
  if (tier >= 6 && (slot === 'weapon' || slot === 'body')) need[F.rare] = 1;
  return need;
}
const SET_FORGE_LV = 10;
function doSmithSet(theme, slot, wtype) {
  if (craftSkill('smith').lv < SET_FORGE_LV) return UI.msg(`Set forging needs Smithing level ${SET_FORGE_LV}.`, '#ff9a9a');
  const need = setForgeNeed(theme, slot); if (!hasMats(need)) return UI.msg('Missing materials.', '#ff9a9a');
  takeMats(need);
  const tier = setForgeTier(), it = slot === 'weapon' ? makeDunWeapon(theme, wtype, tier) : makeDunArmor(theme, slot, tier);
  if (Math.random() < clamp((craftSkill('smith').lv - SET_FORGE_LV) * 0.02, 0, 0.4)) { it.name = 'Masterwork ' + it.name; if (it.atk) it.atk = Math.round(it.atk * 1.15); if (it.def) it.def = Math.round(it.def * 1.15); }
  if (addItem(P, it)) dropAtFeet(it, 1);
  craftXp('smith', 40 + tier * 10); achEvent('smith'); achEvent('forge');
  UI.toast(`⚒️ Forged ${it.name}!`, DUN_SETS[theme].col);
  return true;
}
// new potion effects; everything else is handled by the normal useItem
{
  const _ui = useItem;
  useItem = function (i) {
    const it = P.inv[i], I = it && ITEMS[it.id];
    if (I && I.cat === 'consumable') {
      const T = I.buffT || 60;
      if (I.buffAspd) addBuff(P.buffs, 'potion_aspd', { aspd: I.buffAspd }, T);
      if (I.buffDrain) addBuff(P.buffs, 'potion_drain', { drain: I.buffDrain }, T);
      if (I.petBuff) for (const e of G.ents) if (e.pet) addBuff(e.buffs, 'beast_feast', { str: I.petBuff }, T);
      if (I.buffAspd || I.buffDrain || I.petBuff) UI.float(P.x, P.y + 2.4, P.z, `${I.icon} ${I.name}`, '#ffd34a');
    }
    return _ui(i);
  };
  // lifesteal from potions and the Gravewarden set
  const _ps = pStats;
  pStats = function (p = P) { const st = _ps(p); let d = 0; for (const b of p.buffs || []) if (b.v && b.v.drain) d += b.v.drain; if (d) st.drain = (st.drain || 0) + d; return st; };
  const _ah = applyHit;
  applyHit = function (src, tgt, base, opt) {
    const r = _ah.apply(this, arguments);
    if (src === P && tgt && tgt !== P && tgt.team !== 'ally' && base > 0) { const d = pStats().drain; if (d > 0 && P.hp > 0) healEnt(P, base * d * 0.5, true); }
    return r;
  };
}
