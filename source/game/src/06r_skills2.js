// ============================================================================
//  SKILL CHAINS, faster skill growth and the Class Trainer
// ============================================================================
let CHAIN = null; // { slot, base, step, t }
{
  const _us = useSlot;
  useSlot = function (i) {
    const id = P.slots[i];
    if (CHAIN && CHAIN.slot === i && CHAIN.base === id && CHAIN.t > 0 && G.scene === 'world' && P.skills[id]) {
      const S = SKILLS[id], nid = S.chain[CHAIN.step], s = P.skills[id], sk = skillAt(nid, s.lv);
      if (P.mp < sk.mp) { UI.msg('Not enough MP!', '#6ab0ff'); return; }
      if (G.mounted) dismount();
      P.mp -= sk.mp; tpsFaceAim();
      NET.reportFx('sk', nid, P.rot, G.aim[0], G.aim[2], s.lv);
      castSkill(P, nid, s.lv, { ang: P.rot, x: G.aim[0], z: G.aim[2] });
      addSkillXp(id, 4);
      CHAIN.step++;
      const fin = CHAIN.step >= S.chain.length;
      UI.float(P.x, P.y + 2.6, P.z, `${fin ? '💥 ' : '⛓ '}${sk.name}${fin ? '!' : ''}`, fin ? '#ffb347' : '#ffd34a');
      if (fin) { CHAIN = null; AUDIO.sfx('ach', 0.35); } else CHAIN.t = CHAIN_WIN;
      return;
    }
    const cd0 = id ? (P.cds[id] || 0) : 0;
    const r = _us(i);
    if (id && SKILLS[id] && SKILLS[id].chain && (P.cds[id] || 0) > cd0) CHAIN = { slot: i, base: id, step: 0, t: CHAIN_WIN };
    else if (id && (P.cds[id] || 0) > cd0) CHAIN = null; // using another skill breaks the chain
    return r;
  };
  // chain window + "press again" glow on the hotbar
  let hint = null;
  const _up = updateProjs;
  updateProjs = function (dt) {
    const r = _up.apply(this, arguments);
    if (CHAIN) { CHAIN.t -= dt; if (CHAIN.t <= 0 || G.scene !== 'world' || P.slots[CHAIN.slot] !== CHAIN.base) CHAIN = null; }
    try {
      if (!hint) { hint = document.createElement('div'); hint.id = 'chainhint'; document.body.appendChild(hint); const st = document.createElement('style'); st.textContent = '#chainhint{position:fixed;left:50%;bottom:118px;transform:translateX(-50%);padding:4px 12px;border-radius:14px;background:rgba(40,25,5,.82);border:1px solid #ffd34a;color:#ffe9a8;font:600 13px system-ui;pointer-events:none;z-index:40;display:none;text-align:center}#chainhint .b{display:block;height:3px;margin-top:3px;background:#ffd34a;border-radius:2px}.slot.chain,.tb.chain{box-shadow:0 0 0 2px #ffd34a,0 0 14px #ffb347!important;animation:chainp .5s infinite alternate}@keyframes chainp{to{box-shadow:0 0 0 2px #fff2b0,0 0 22px #ffd34a}}'; document.head.appendChild(st); }
      if (CHAIN) {
        const nx = SKILLS[SKILLS[CHAIN.base].chain[CHAIN.step]], key = (typeof keyName === 'function' ? keyName('skill' + (CHAIN.slot + 1)) : String(CHAIN.slot + 1));
        hint.style.display = 'block'; hint.innerHTML = `⛓ [${esc(key || String(CHAIN.slot + 1))}] ${nx.icon} ${esc(nx.name)} <span class="b" style="width:${Math.max(0, CHAIN.t / CHAIN_WIN * 100)}%"></span>`;
      } else hint.style.display = 'none';
      document.querySelectorAll('#skillbar .slot[data-i]').forEach(el => el.classList.toggle('chain', !!CHAIN && +el.dataset.i === CHAIN.slot));
      for (let k = 1; k <= 4; k++) { const b = document.querySelector(`.tb[data-a="skill${k}"]`); if (b) b.classList.toggle('chain', !!CHAIN && CHAIN.slot === k - 1); }
    } catch (e) { }
    return r;
  };
}
// every kill trains the skills on your hotbar a little
function skillKillXp(e) {
  for (const id of P.slots) if (id && P.skills[id]) addSkillXp(id, e && (e.boss || e.elite) ? 6 : 2);
}
// Class Trainer: every Arcane Library also teaches four techniques of your class you don't know yet
{
  const _ss = UI.shopStock;
  UI.shopStock = function (type, city) {
    const out = _ss.apply(this, arguments);
    if (type === 'magic' && CLASSES[P.cls]) {
      const want = Object.keys(SKILLS).filter(k => SKILLS[k].cls === P.cls && SKILLS[k].book && !SKILLS[k].dungeon && !SKILLS[k].ult && !SKILLS[k].jester && !P.skills[k]);
      const rnd = mulberry((city.x | 0) * 7 + G.day * 3 + 11);
      for (let i = want.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [want[i], want[j]] = [want[j], want[i]]; }
      for (const id of want.slice(0, 4).reverse()) { const b = makeBook('skill', id); out.unshift({ obj: () => makeBook('skill', id), preview: b, price: b.value * 3 }); }
    }
    return out;
  };
}
