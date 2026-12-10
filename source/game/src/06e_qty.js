// ============================================================================
//  QUANTITY PICKER  —  [ − ] [ 12 ] [ + ] [ Max ] [ Sell 12 · 240g ]
//  Used for buying, selling, crafting and spending attribute points.
// ============================================================================
function bagRoomFor(id) {
  if (!isStack(id)) return Math.max(0, bagCap(P) - P.inv.length);
  let room = 0; for (const it of P.inv) if (it.id === id) room += STACK_MAX - it.n;
  return room + Math.max(0, bagCap(P) - P.inv.length) * STACK_MAX;
}
function maxCraft(need) { let m = Infinity; for (const [k, n] of Object.entries(need)) m = Math.min(m, Math.floor(countItem(P, k) / n)); return m === Infinity ? 0 : m; }
Object.assign(UI, {
  _qtyMem: {},
  // key remembers the last amount typed for this row while the panel is open
  qty(max, go, o = {}) {
    max = Math.max(0, Math.floor(max));
    const wrap = h('div', 'qty' + (max < 1 ? ' off' : ''));
    const key = o.key, mem = key && this._qtyMem[key];
    let n = Math.min(max, Math.max(1, mem || o.start || 1));
    const minus = h('button', 'qb', '−'), plus = h('button', 'qb', '+'), inp = h('input', 'qn');
    inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = 1; inp.max = Math.max(1, max); inp.value = max ? n : 0;
    const mx = h('button', 'qb qmax', 'Max'), ok = h('button', 'btn small ' + (o.cls ?? 'gold'));
    [minus, plus, mx, ok].forEach(b => b.dataset.nav = 1);
    const paint = () => {
      inp.value = max ? n : 0;
      ok.innerHTML = `${o.label || 'OK'} <b>${max ? n : 0}</b>${o.each ? ` <span class="qt">${fmtNum((max ? n : 0) * o.each)}${o.unit ?? 'g'}</span>` : ''}`;
      minus.disabled = n <= 1 || !max; plus.disabled = n >= max; ok.disabled = !max; mx.disabled = !max || n >= max;
      if (key) this._qtyMem[key] = n;
      AUDIO.ui('tick');
    };
    const set = v => { n = Math.max(1, Math.min(max, Math.floor(+v || 1))); paint(); };
    // hold to repeat, speeding up the longer it is held
    const hold = (b, d) => {
      let t = null, rate = 0;
      const step = () => { set(n + d * (rate > 14 ? 25 : rate > 8 ? 5 : 1)); rate++; t = setTimeout(step, rate < 3 ? 260 : 70); };
      const stop = () => { clearTimeout(t); t = null; rate = 0; };
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (b.disabled) return; step(); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stop));
      b.onclick = e => { e.stopPropagation(); if (e.detail === 0) set(n + d); }; // keyboard / pad activation
    };
    hold(minus, -1); hold(plus, 1);
    mx.onclick = e => { e.stopPropagation(); set(max); };
    inp.addEventListener('input', () => { if (inp.value !== '') { n = Math.max(1, Math.min(max, Math.floor(+inp.value || 1))); ok.querySelector('b').textContent = n; const q = ok.querySelector('.qt'); if (q) q.textContent = fmtNum(n * o.each) + (o.unit ?? 'g'); } });
    inp.addEventListener('change', () => set(inp.value));
    inp.addEventListener('focus', () => inp.select());
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { set(inp.value); ok.click(); } if (e.key === 'Escape') inp.blur(); });
    inp.onclick = e => e.stopPropagation();
    ok.onclick = e => { e.stopPropagation(); if (!max) return; if (key) delete this._qtyMem[key]; go(n); };
    wrap.append(minus, inp, plus, mx, ok); paint();
    return wrap;
  },
});
// repeat a craft n times with one summary line instead of n chat messages
function quietRepeat(n, ok, fn, summary) {
  const m = UI.msg; let done = 0; UI.msg = () => { };
  try { for (; done < n && ok(); done++) fn(); } finally { UI.msg = m; }
  if (done) { UI.msg(summary(done), '#ffb070'); AUDIO.sfx('craft'); }
  return done;
}
function fmtNum(v) { return Math.round(v).toLocaleString('en-GB'); }
