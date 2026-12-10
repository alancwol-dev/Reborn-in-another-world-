// ============================================================================
//  Basic attacks for the new weapon types (sword, bow, staff and whip keep
//  their original attacks).
// ============================================================================
{
  const _pa = playerAttack;
  playerAttack = function () {
    const wt = P.eq.weapon && P.eq.weapon.wtype, W = WEAPON_DEFS[wt];
    if (!W || !W.kind) return _pa();
    if (P.atkCd > 0 || G.scene !== 'world') return;
    const st = pStats(); P.atkCd = W.cd * (1 - st.aspd); P.attackT = 1;
    tpsFaceAim();
    const dir = P.rot, atk = st.atk, el = W.element || 'none';
    NET.reportFx('atk', '', dir, G.aim[0], G.aim[2], 1);
    const eff = () => W.eff && Math.random() < (W.effChance ?? 1) ? W.eff : undefined;
    const hit = (t, mul = 1) => {
      const crit = W.crit && Math.random() < W.crit;
      applyHit(P, t, atk * mul * (crit ? 1.6 : 1), { knock: W.knock || 1, dir, element: el, eff: eff() });
      if (crit) UI.float(t.x, t.y + 2.2, t.z, 'Critical!', '#ffd34a');
      if (W.drain) healEnt(P, atk * mul * W.drain, true);
    };
    if (W.kind === 'melee') {
      const swing = k => { slashFx(P.x, P.y, P.z, dir + (k ? 0.3 : 0), W.range, el !== 'none' ? EL[el].col : type === 'claws' ? [1, 0.8, 0.6] : [1, 1, 1]); for (const t of targetsNear(P.x, P.z, W.range, 'ally')) { const a = Math.atan2(t.x - P.x, t.z - P.z); if (Math.abs(angDiff(dir, a)) < W.arc) hit(t); } };
      const type = wt; swing(0); for (let k = 1; k < (W.hits || 1); k++) G.pending.push({ t: 0.12 * k, fn: () => swing(k) });
    } else if (W.kind === 'thrust') {
      slashFx(P.x, P.y, P.z, dir, W.range, [0.9, 0.9, 1]);
      for (const t of targetsNear(P.x, P.z, W.range + 0.5, 'ally')) { const a = Math.atan2(t.x - P.x, t.z - P.z), d = Math.hypot(t.x - P.x, t.z - P.z); if (Math.abs(Math.sin(angDiff(dir, a)) * d) < 0.9 + t.r && Math.cos(angDiff(dir, a)) > 0) hit(t); }
    } else if (W.kind === 'slam') {
      const cx = P.x + Math.sin(dir) * W.range, cz = P.z + Math.cos(dir) * W.range;
      G.pending.push({ t: 0.18, fn: () => {
        emit(cx, groundY(cx, cz) + 0.2, cz, 26, [0.8, 0.7, 0.55], { speed: 5, up: 3, life: 0.6, size: 0.25 }); G.fx.push({ x: cx, z: cz, r: W.radius, t: 0.4, max: 0.4, col: [1, 0.8, 0.5] }); UI.shakeT = Math.max(UI.shakeT || 0, 0.18);
        for (const t of targetsNear(cx, cz, W.radius, 'ally')) hit(t);
      } });
    } else if (W.kind === 'proj' || W.kind === 'boomerang') {
      const n = W.n || 1, col = W.col || (el !== 'none' ? EL[el].col : undefined);
      for (let k = 0; k < n; k++) {
        const a = dir + (k - (n - 1) / 2) * (W.spread || 0), e = eff();
        fireProj(P, P.x + Math.sin(a) * 0.6, P.y + 1.25, P.z + Math.cos(a) * 0.6, a, { speed: W.speed, dmg: atk, size: W.size, arrow: !!W.arrow, range: W.range, pierce: W.pierce || W.kind === 'boomerang', element: el, col, eff: e, explode: W.explode });
      }
      if (W.kind === 'boomerang') G.pending.push({ t: W.range / W.speed, fn: () => { const ex = P.x + Math.sin(dir) * W.range, ez = P.z + Math.cos(dir) * W.range, back = Math.atan2(P.x - ex, P.z - ez); fireProj(P, ex, P.y + 1.25, ez, back, { speed: W.speed, dmg: atk * 0.8, size: W.size, range: W.range, pierce: true, col: [0.85, 0.65, 0.4] }); } });
    }
  };
}
