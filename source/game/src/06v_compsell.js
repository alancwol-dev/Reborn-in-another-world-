// ============================================================================
//  SELL COMPANIONS — frees a slot (max 12). Ordinary companions sell back for
//  half their Pet Shop price; Ignis's Eclipse companions for 7,500g.
// ============================================================================
const compSellPrice = pd => { const C = COMPANIONS[pd.kind] || {}; return C.price ? Math.round(C.price * 0.5) : C.jester ? 7500 : 250; };
function sellCompanion(pd) {
  const L = compData(), i = L.indexOf(pd); if (i < 0) return;
  const C = COMPANIONS[pd.kind] || { icon: '🐾', name: 'companion' }, g = compSellPrice(pd), wasOut = pd.out;
  L.splice(i, 1); P.gold += g;
  if (wasOut && L.length) L[0].out = true; // the next companion steps up to follow you
  _homeKey = ''; PETC = null; AUDIO.sfx('buy', 0.8);
  UI.msg(`${C.icon} ${pd.name} went to a loving new home. +${fmtNum(g)}g`, '#ffd34a');
}
{
  // two-step confirm button (no browser pop-ups)
  const sellBtn = (ui, pd, after) => { const g = compSellPrice(pd); const b = ui.btn(`💰 Sell · ${fmtNum(g)}g`, () => { if (!b._armed) { b._armed = true; b.innerHTML = `Confirm sell ${esc(pd.name)}?`; b.classList.add('danger'); setTimeout(() => { if (b.isConnected) { b._armed = false; b.innerHTML = `💰 Sell · ${fmtNum(g)}g`; b.classList.remove('danger'); } }, 3000); return; } sellCompanion(pd); after(); }, 'small'); return b; };
  const _cl = UI.compList;
  UI.compList = function () {
    if (!this._compListSell) { this._compListSell = true; try { _cl.apply(this, arguments); } finally { this._compListSell = false; } }
    const rows = [...document.querySelectorAll('#modal .list > .row')], L = compData();
    rows.forEach((r, i) => { const pd = L[i]; if (pd) r.appendChild(sellBtn(this, pd, () => this.compList())); });
    const d = document.querySelector('#modal .list');
    if (d) d.insertBefore(h('div', 'baginfo', `Companions ${L.length}/12 · Selling one frees a slot. Ordinary companions sell for half their price; Eclipse companions for 7,500g.`), d.firstChild);
  };
  const _cp = UI.compPanel;
  UI.compPanel = function (pd) {
    const r = _cp.apply(this, arguments);
    const d = document.querySelector('#modal .list');
    if (d) { d.appendChild(sellBtn(this, pd, () => { if (compData().length) this.compList(); else this.closeAll(); })); if (compData().length === 1) d.appendChild(this.btn('📋 All companions', () => this.compList())); }
    return r;
  };
  // the Pet Shop links to selling when you're full
  const _ps = UI.petShop;
  UI.petShop = function (city) {
    const r = _ps.apply(this, arguments);
    const info = document.querySelector('#modal .baginfo');
    if (info && compData().length) { const b = this.btn('💰 Sell companions', () => this.compList(), 'small'); info.after(b); }
    return r;
  };
}
