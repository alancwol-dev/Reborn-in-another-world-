// ============================================================================
//  AUDIO HOOKS — attach sounds to gameplay and UI without touching each system
// ============================================================================
{
  const wrap = (name, after, before) => {
    let orig; try { orig = eval(name); } catch (e) { return; }
    if (typeof orig !== 'function') return;
    const w = function (...a) { const pre = before ? before(...a) : undefined; const r = orig.apply(this, a); try { after && after(r, a, pre); } catch (e) { } return r; };
    eval(`${name} = w`);
  };
  let lastCrit = false;
  wrap('dmgNumber', null, (x, y, z, v, col, big) => { lastCrit = !!big; });
  wrap('applyHit', (d, [src, tgt, base, opt = {}]) => {
    if (!(d > 0) || !tgt) return;
    if (tgt === P) { AUDIO.sfx('hurt', 0.9, null, { gap: 120 }); return; }
    const v = tgt.boss ? 1 : 0.75;
    AUDIO.sfx(lastCrit ? 'crit' : 'hit', v, tgt, { gap: 45 });
    if (opt.element && opt.element !== 'none' && Math.random() < 0.3) AUDIO.cast(opt.element, tgt, 0.25);
  });
  wrap('tryBlock', (r, [tgt]) => { if (r) AUDIO.sfx('block', 0.9, tgt); });
  wrap('slashFx', (r, [x, y, z, dir, range, col]) => { AUDIO.sfx(col && col[0] === 0.9 && col[2] === 0.4 ? 'whip' : range > 3 ? 'swingHeavy' : 'swing', 0.7, { x, z }, { gap: 60 }); });
  wrap('fireProj', (r, [owner, x, y, z, ang, o = {}]) => {
    if (owner && owner.kind === 'mon') return; // monster voices already cover their shots
    AUDIO.sfx(o.arrow ? 'bow' : 'bolt', owner === P ? 0.7 : 0.5, { x, z }, { gap: 50 });
  });
  wrap('killEnt', (r, [e]) => {
    if (!e || e.pet) return AUDIO.sfx('poof', 0.6, e);
    if (e.boss) AUDIO.sfx('die_boss', 1.3, e, { range: 80 });
    else AUDIO.sfx(MONSTERS[e.type] && MONSTERS[e.type].humanoid ? 'die_hum' : 'die_mon', e.elite ? 1 : 0.7, e);
  });
  wrap('castSkill', (r, [caster, id]) => {
    const S = SKILLS[id]; if (!S) return;
    if (S.ult) return; // ultFx has its own
    AUDIO.cast(S.element || (S.kind === 'heal' ? 'light' : 'none'), caster === P ? null : caster, caster === P ? 0.8 : 0.55);
  });
  wrap('ultFx', (r, [caster]) => AUDIO.sfx('ult', 1.2, caster === P ? null : caster, { range: 80 }));
  wrap('gainXP', (r, a, before) => { if (P.lv > before) AUDIO.sfx('levelup', 1); }, () => P.lv);
  wrap('pickupLoot', (r, [l], pre) => { if (pre.g) AUDIO.sfx('coin', 0.8); if (pre.n !== l.items.length) AUDIO.sfx('pickup', 0.8, null, { gap: 70 }); }, l => ({ g: l.gold > 0, n: l.items.length }));
  wrap('finishContract', (r, a, pre) => { AUDIO.sfx(P.pets.length > pre ? 'contract' : 'fail', 1); }, () => P.pets.length);
  wrap('tryContract', () => { if (G.contract) AUDIO.cast('light', null, 0.5); });
  wrap('evolvePet', ok => { if (ok) AUDIO.sfx('evolve', 1); });
  wrap('openChest', () => AUDIO.sfx('chest', 1));
  wrap('enterHouse', () => AUDIO.sfx('door', 1));
  wrap('leaveScene', () => AUDIO.sfx('door', 1));
  wrap('enterRealm', () => AUDIO.sfx('evolve', 0.6));
  wrap('achUnlock', () => AUDIO.sfx('ach', 0.9, null, { gap: 400 }));
  wrap('plantCrop', () => AUDIO.sfx('plant', 1));
  wrap('waterPlot', () => AUDIO.sfx('water', 1));
  wrap('harvestPlot', () => AUDIO.sfx('harvest', 1));
  wrap('doSmith', ok => { if (ok !== undefined) AUDIO.sfx('craft', 1); });
  wrap('doSmelt', () => AUDIO.sfx('craft', 0.8, null, { gap: 300 }));
  wrap('doBrew', () => AUDIO.sfx('brew', 0.8, null, { gap: 300 }));
  wrap('makeBoss', () => AUDIO.sfx('roar', 1.3, null, { range: 999 }));
  wrap('playerDie', () => AUDIO.sfx('death', 1));
  wrap('useItem', (r, [i], pre) => {
    if (!pre) return; const I = ITEMS[pre]; if (!I) return;
    if (pre.includes('potion') || pre.includes('elixir') || pre === 'antidote') AUDIO.sfx('potion', 0.9); else if (I.cat === 'food' || I.heal) AUDIO.sfx('eat', 0.9);
  }, i => { const it = P.inv[i]; return it && typeof it.id === 'string' && ITEMS[it.id] && !it.uid ? it.id : null; });
  wrap('equipItem', () => AUDIO.sfx('equip', 0.9));
  wrap('readBook', () => AUDIO.sfx('contract', 0.6));
  // UI: clicks, panel open/close, notifications, errors
  const btn0 = UI.btn;
  UI.btn = function (label, fn, cls = '') { const b = btn0.call(this, label, fn, cls); b.addEventListener('click', () => AUDIO.ui('click'), true); return b; };
  const close0 = UI.closeAll; UI.closeAll = function (...a) { if (this.modal && this.modal.style.display === 'flex') AUDIO.ui('close'); return close0.apply(this, a); };
  const toast0 = UI.toast; UI.toast = function (...a) { AUDIO.ui('toast'); return toast0.apply(this, a); };
  const msg0 = UI.msg; UI.msg = function (text, col, ...rest) { if (col === '#ff9a9a') AUDIO.ui('error', 0.7); return msg0.call(this, text, col, ...rest); };
}
