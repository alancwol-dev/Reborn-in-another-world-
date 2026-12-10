// ============================================================================
//  CRAFTING UI — smithing, alchemy and farm plots, plus the world-boss bar.
// ============================================================================
const needHTML = need => Object.entries(need).map(([k, n]) => { const have = countItem(P, k); return `<span class="${have >= n ? 'have' : 'miss'}">${ITEMS[k].icon} ${ITEMS[k].name} ${have}/${n}</span>`; }).join(' ');
const skillBar = k => { const c = craftSkill(k), S = CRAFT_SKILLS[k]; return `<div class="craftlv">${S.icon} <b>${S.name} Lv ${c.lv}</b><div class="bar xp"><div style="width:${Math.round(c.xp / craftXpNeed(c.lv) * 100)}%"></div></div><small>${c.xp}/${craftXpNeed(c.lv)} XP</small></div>`; };
Object.assign(UI, {
  smithPanel(tab = this._smithTab || 'forge') {
    this._smithTab = tab;
    const d = h('div', 'list craft');
    d.appendChild(h('div', '', skillBar('smith')));
    const tabs = h('div', 'subtabs');
    tabs.appendChild(this.btn('🔥 Smelt & tan', () => this.smithPanel('smelt'), tab === 'smelt' ? 'on' : ''));
    tabs.appendChild(this.btn('⚒️ Forge gear', () => this.smithPanel('forge'), tab === 'forge' ? 'on' : ''));
    tabs.appendChild(this.btn('🕳️ Dungeon sets', () => this.smithPanel('sets'), tab === 'sets' ? 'on' : ''));
    d.appendChild(tabs);
    if (tab === 'sets') {
      const lock = craftSkill('smith').lv < SET_FORGE_LV, tier = setForgeTier();
      d.appendChild(h('p', 'dim', `Forge the six dungeon sets from alloys you smelt out of dungeon materials (see Smelt & tan). Pieces come out at <b>${TIERS[tier].name}</b> tier — it rises with your Smithing level. Wear 2 and 4 pieces of one set for bonuses.${lock ? ` <b>🔒 Needs Smithing level ${SET_FORGE_LV}.</b>` : ''}`));
      const slots = [['weapon', 'Weapon'], ['body', 'Armour'], ['head', 'Helm'], ['feet', 'Boots'], ['acc', 'Charm']];
      if (CLASS_SHIELD[P.cls]) slots.splice(1, 0, ['shield', 'Shield']);
      for (const theme in DUN_SETS) {
        const S = DUN_SETS[theme], ti = Object.keys(DUN_SETS).indexOf(theme);
        d.appendChild(h('h3', '', `<span style="color:${S.col}">${S.name}</span> <small class="dim">2pc: ${S.txt[0]} · 4pc: ${S.txt[1]}</small>`));
        for (const [slot, label] of slots) for (const wt of slot === 'weapon' ? CLASS_WEAPONS[P.cls] : [null]) {
          const need = setForgeNeed(theme, slot), ok = !lock && hasMats(need);
          const name = slot === 'weapon' ? `${S.name} ${(DUN_SET_WEAPON[wt] || [])[ti] || WEAPON_DEFS[wt].label}` : `${S.name} ${DUN_SET_SLOT[slot][ti]}`;
          const icon = slot === 'weapon' ? WEAPON_DEFS[wt].icon : slot === 'shield' ? '🛡️' : slot === 'acc' ? '💍' : ARMOR_SLOTS[slot].icon;
          const row = h('div', 'row' + (ok ? '' : ' off'), `<span class="big">${icon}</span><div><b>${esc(name)}</b><small>${needHTML(need)}</small></div>`);
          row.appendChild(this.btn('Forge', () => { doSmithSet(theme, slot, wt); this.smithPanel('sets'); }, 'small' + (ok ? ' gold' : '')));
          d.appendChild(row);
        }
      }
    } else if (tab === 'smelt') {
      d.appendChild(h('p', 'dim', 'Turn ore into ingots and hides into leather. Coal and leather are sold at weapon and armour shops.'));
      for (const r of SMELT) {
        const O = ITEMS[r.out], lock = craftSkill('smith').lv < r.lv, ok = !lock && hasMats(r.need);
        const row = h('div', 'row' + (ok ? '' : ' off'), `<span class="big">${O.icon}</span><div><b>${O.name}${r.n > 1 ? ' ×' + r.n : ''}</b><small>${lock ? `🔒 Smithing level ${r.lv}` : needHTML(r.need)}</small></div>`);
        row.appendChild(this.qty(lock ? 0 : maxCraft(r.need), n => { quietRepeat(n, () => hasMats(r.need), () => doSmelt(r), d => `🔥 Made ${d * r.n} × ${ITEMS[r.out].name}.`); this.smithPanel('smelt'); }, { label: 'Make', key: 'sm:' + r.out }));
        d.appendChild(row);
      }
    } else {
      d.appendChild(h('p', 'dim', 'Forge weapons, armour and shields. Higher Smithing makes “Fine” pieces more often (+15% and a bonus stat). Tiers above Dragonbone are made at a city smith\'s Master Forge.'));
      const slots = [['weapon', 'Weapon'], ['body', 'Armour'], ['head', 'Helm'], ['feet', 'Boots']];
      if (CLASS_SHIELD[P.cls]) slots.splice(1, 0, ['shield', 'Shield']);
      for (const st of SMITH_TIERS) {
        const T = TIERS[st.tier], lock = craftSkill('smith').lv < st.lv;
        d.appendChild(h('h3', '', `${T.name} ${lock ? `<small>🔒 Smithing level ${st.lv}</small>` : ''}`));
        for (const [slot, label] of slots) {
          const wtypes = slot === 'weapon' ? CLASS_WEAPONS[P.cls] : [null];
          for (const wt of wtypes) {
            const need = smithNeed(slot, st), ok = !lock && hasMats(need);
            const name = slot === 'weapon' ? `${T.name} ${WEAPON_NAMES[wt][st.tier]}` : slot === 'shield' ? SHIELD_NAMES[st.tier] : `${T.name} ${ARMOR_SLOTS[slot].name}`;
            const icon = slot === 'weapon' ? WEAPON_DEFS[wt].icon : ARMOR_SLOTS[slot].icon;
            const row = h('div', 'row' + (ok ? '' : ' off'), `<span class="big">${icon}</span><div><b>${esc(name)}</b><small>${lock ? '' : needHTML(need)}</small></div>`);
            row.appendChild(this.btn('Forge', () => { doSmith(slot, wt, st); this.smithPanel('forge'); }, 'small' + (ok ? ' gold' : '')));
            d.appendChild(row);
          }
        }
      }
    }
    this.open('⚒️ Anvil & Furnace', d, { pause: true, id: 'smith', wide: true });
    this._reopen = () => this.smithPanel();
  },
  alchemyPanel() {
    const d = h('div', 'list craft');
    d.appendChild(h('div', '', skillBar('alch')));
    d.appendChild(h('p', 'dim', 'Brew potions and elixirs from herbs and monster parts. Higher Alchemy sometimes yields a bonus dose. Grow your own herbs on a farm plot!'));
    for (const r of BREWS) {
      const O = ITEMS[r.out], lock = craftSkill('alch').lv < r.lv, ok = !lock && hasMats(r.need);
      const row = h('div', 'row' + (ok ? '' : ' off'), `<span class="big">${O.icon}</span><div><b>${O.name}${r.n > 1 ? ' ×' + r.n : ''}</b><small>${O.desc}</small><small>${lock ? `🔒 Alchemy level ${r.lv}` : needHTML(r.need)}</small></div>`);
      row.appendChild(this.qty(lock ? 0 : maxCraft(r.need), n => { const before = countItem(P, r.out); quietRepeat(n, () => hasMats(r.need), () => doBrew(r), () => `⚗️ Brewed ${countItem(P, r.out) - before} × ${ITEMS[r.out].name}.`); this.alchemyPanel(); }, { label: 'Brew', key: 'br:' + r.out }));
      d.appendChild(row);
    }
    this.open('⚗️ Alchemy Table', d, { pause: true, id: 'alch', wide: true });
    this._reopen = () => this.alchemyPanel();
  },
  plotPanel(id, x, z) {
    const d = h('div', 'list craft'), i = plotInfo(id);
    d.appendChild(h('div', '', skillBar('farm')));
    if (!i.empty) {
      const hrs = Math.ceil(i.left);
      d.appendChild(h('div', 'row', `<span class="big">${ITEMS[i.C.seed].icon}</span><div><b>${i.C.name}</b><small>${i.ripe ? '✅ Ready to harvest!' : `${Math.round(i.p * 100)}% grown · about ${hrs} game hour${hrs === 1 ? '' : 's'} left (${Math.ceil(hrs / 2)} real min)`}${i.f.watered ? ' · 💧 watered' : ''}</small></div>`));
      if (i.ripe) d.appendChild(this.btn('🧺 Harvest', () => { harvestPlot(id, x, z); this.closeAll(); }, 'gold'));
      else { if (!i.f.watered) d.appendChild(this.btn('💧 Water (grows 30% faster)', () => { waterPlot(id); this.plotPanel(id, x, z); })); d.appendChild(this.btn('Dig up (lose the crop)', () => { delete farmState()[id]; this.plotPanel(id, x, z); }, 'danger')); }
    } else {
      d.appendChild(h('p', 'dim', 'Plant seeds from your bag. Seeds are sold at General Stores and sometimes found in chests. Harvests can return seeds.'));
      let any = false;
      for (const k in CROPS) {
        const C = CROPS[k], n = countItem(P, C.seed); if (!n) continue; any = true;
        const lock = craftSkill('farm').lv < C.lv;
        const row = h('div', 'row' + (lock ? ' off' : ''), `<span class="big">${ITEMS[C.seed].icon}</span><div><b>${ITEMS[C.seed].name} ×${n}</b><small>${lock ? `🔒 Farming level ${C.lv}` : `→ ${C.n[0]}–${C.n[1]} ${ITEMS[C.item].name} in ~${C.hours} game hours`}</small></div>`);
        row.appendChild(this.btn('Plant', () => { plantCrop(id, C.seed); this.closeAll(); }, 'small gold'));
        d.appendChild(row);
      }
      if (!any) d.appendChild(h('p', '', 'You have no seeds. Buy some at a General Store.'));
    }
    this.open('🌾 Farm Plot', d, { pause: true, id: 'plot' });
  },
  bossBar() {
    let el = document.getElementById('bossbar');
    let b = null, bd = 45 * 45;
    if (G.started && G.scene === 'world') for (const e of G.ents) if (e.boss && !e.dead) { const d = dist2(e.x, e.z, P.x, P.z); if (d < bd) { bd = d; b = e; } }
    if (!b) { if (el) el.style.display = 'none'; return; }
    if (!el) { el = document.createElement('div'); el.id = 'bossbar'; el.innerHTML = '<b></b><div class="bb"><div></div></div><small></small>'; document.body.appendChild(el); }
    el.style.display = 'block';
    el.querySelector('b').textContent = `💀 ${b.name}`;
    el.querySelector('.bb div').style.width = clamp(b.hp / b.maxHp * 100, 0, 100) + '%';
    el.querySelector('small').textContent = `Lv ${b.lv} world boss · ${Math.max(0, Math.round(b.hp))} / ${b.maxHp}`;
  },
});
