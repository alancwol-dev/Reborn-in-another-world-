// ============================================================================
//  ULTIMATES II — awakening the new ultimates as you level, and choosing
//  which two fill your ultimate slots (Skills → Ultimates).
// ============================================================================
function checkNewUlts(silent) {
  if (!P || !ULT_ALL[P.cls]) return;
  for (const id of ULT_ALL[P.cls]) {
    const lv = ULT_UNLOCK[id] || ULT_LEVEL; if (P.lv < lv || P.skills[id]) continue;
    P.skills[id] = { lv: 1, xp: 0 };
    if (!silent && lv > ULT_LEVEL) { ultBanner('NEW ULTIMATE', SKILLS[id].name); UI.msg(`🌟 Level ${lv}! You awakened the ultimate ${SKILLS[id].icon} ${SKILLS[id].name}. Put it in an ultimate slot from Skills → Ultimates.`, '#ffd34a'); }
  }
}
{
  const _cu = checkUltUnlock;
  checkUltUnlock = function (silent) { const r = _cu.apply(this, arguments); checkNewUlts(silent); return r; };
  const _gx = gainXP;
  gainXP = function () { const lv0 = P.lv, r = _gx.apply(this, arguments); if (P.lv !== lv0 && P.lv >= ULT_LEVEL) setTimeout(() => { checkUltUnlock(); UI.buildHUD(); }, 700); return r; };
  // the Ultimates section of the Skills tab
  const _st = UI.skillsTab;
  UI.skillsTab = function () {
    const d = _st.apply(this, arguments);
    if (!ULT_ALL[P.cls]) return d;
    checkNewUlts(true);
    const box = h('div', 'list');
    box.appendChild(h('h3', '', '🌟 Ultimates'));
    box.appendChild(h('p', 'dim', `You have two ultimate slots (${keyLabel(kbBind('ult1'))} / ${keyLabel(kbBind('ult2'))}). New ultimates awaken at levels ${[...new Set(ULT_ALL[P.cls].map(id => ULT_UNLOCK[id]))].join(', ')}. Choose which two to carry.`));
    const cur = CLASS_ULTS[P.cls];
    for (const id of ULT_ALL[P.cls]) {
      const S = SKILLS[id], known = !!P.skills[id], slot = cur.indexOf(id);
      const r = h('div', 'row' + (known ? '' : ' off'), `<span class="big">${known ? S.icon : '🔒'}</span><div><b>${esc(S.name)}</b>${slot >= 0 && known ? ` <span style="display:inline-block;margin-left:6px;padding:0 7px;border-radius:8px;background:#5a4410;color:#ffd34a;font-size:11px">Slot ${slot + 1}</span>` : ''}<small>${esc(S.desc)}</small><small class="dim">${known ? `${S.mp} MP · ${S.cd}s cooldown` : `Awakens at level ${ULT_UNLOCK[id]}`}</small></div>`);
      if (known) for (const i of [0, 1]) if (slot !== i) r.appendChild(this.btn(`Slot ${i + 1}`, () => {
        P.ultSlots = CLASS_ULTS[P.cls].slice(); const other = 1 - i;
        if (P.ultSlots[other] === id) P.ultSlots[other] = P.ultSlots[i];
        P.ultSlots[i] = id; UI.buildHUD(); AUDIO.sfx('equip', 0.5); UI.openMenu('skills');
      }, 'small'));
      box.appendChild(r);
    }
    d.appendChild(box);
    return d;
  };
}
