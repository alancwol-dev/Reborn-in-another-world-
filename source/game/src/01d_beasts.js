// ============================================================================
//  MORE BEASTS & EVOLUTION CHAINS — six new monster kinds, and 3–4 evolution
//  stages for every contractable beast.
// ============================================================================
Object.assign(MONSTERS, {
  spider: { name: 'Giant Spider', hp: 55, atk: 9, def: 3, spd: 5.0, size: 1.1, xp: 18, range: 1.9, aggro: 12, cd: 1.2, drops: [['spider_silk', 0.7], ['venom_sac', 0.4], ['crystal', 0.15]], col: 0x3a3a44, pack: [1, 3], beastSkills: true },
  scorpion: { name: 'Sand Scorpion', hp: 80, atk: 11, def: 8, spd: 4.0, size: 1.2, xp: 24, range: 2.2, aggro: 10, cd: 1.4, drops: [['chitin', 0.7], ['venom_sac', 0.4], ['crystal', 0.15]], col: 0xb08a50, pack: [1, 2], beastSkills: true },
  serpent: { name: 'Great Serpent', hp: 70, atk: 10, def: 4, spd: 4.6, size: 1.2, xp: 22, range: 2.4, aggro: 11, cd: 1.3, drops: [['serpent_scale', 0.7], ['venom_sac', 0.3], ['raw_meat', 0.5]], col: 0x4a7a3a, pack: [1, 1], beastSkills: true },
  hawk: { name: 'Storm Hawk', hp: 40, atk: 9, def: 2, spd: 6.5, size: 1.0, xp: 18, range: 2.0, aggro: 15, cd: 1.2, fly: true, flyH: 1.5, drops: [['hawk_feather', 0.8], ['raw_meat', 0.4], ['crystal', 0.15]], col: 0x8a6a4a, pack: [1, 2], beastSkills: true },
  yeti: { name: 'Yeti', hp: 160, atk: 15, def: 8, spd: 3.6, size: 1.6, xp: 38, range: 2.6, aggro: 10, cd: 1.7, drops: [['yeti_fur', 0.8], ['raw_meat', 1, 1, 2], ['crystal', 0.2]], col: 0xe8ecf0, pack: [1, 1], beastSkills: true },
  drake: { name: 'Drake', hp: 140, atk: 14, def: 9, spd: 4.2, size: 1.4, xp: 36, range: 2.4, aggro: 12, cd: 1.5, drops: [['drake_scale', 0.7], ['crystal', 0.35], ['raw_meat', 0.5]], col: 0x7a4a3a, pack: [1, 1], beastSkills: true },
});
Object.assign(ITEMS, {
  spider_silk: { name: 'Spider Silk', cat: 'material', value: 12, icon: '🕸️', desc: 'Strong, fine thread.' },
  venom_sac: { name: 'Venom Sac', cat: 'material', value: 16, icon: '🧪', desc: 'Handle with care. Alchemists prize it.' },
  chitin: { name: 'Chitin Plate', cat: 'material', value: 18, icon: '🦂', desc: 'A hard shell plate.' },
  serpent_scale: { name: 'Serpent Scale', cat: 'material', value: 16, icon: '🐍', desc: 'Iridescent and tough.' },
  hawk_feather: { name: 'Storm Feather', cat: 'material', value: 14, icon: '🪶', desc: 'Crackles faintly with static.' },
  yeti_fur: { name: 'Yeti Fur', cat: 'material', value: 24, icon: '🦍', desc: 'Impossibly warm.' },
  drake_scale: { name: 'Drake Scale', cat: 'material', value: 30, icon: '🐲', desc: 'Hot to the touch. Dragons start somewhere.' },
});
// first evolutions (with per-element names) for the new beasts
Object.assign(EVOLUTIONS, {
  spider: { to: 'Widow', lv: 12, mats: { spider_silk: 8, venom_sac: 3, crystal: 3 }, names: { fire: 'Ember Widow', water: 'Tide Widow', earth: 'Stone Widow', wind: 'Gale Widow', light: 'Silver Widow', dark: 'Shadow Widow' } },
  scorpion: { to: 'Deathstalker', lv: 14, mats: { chitin: 8, venom_sac: 3, crystal: 3 }, names: { fire: 'Magma Stalker', water: 'Brine Stalker', earth: 'Dune Stalker', wind: 'Sirocco Stalker', light: 'Sunstalker', dark: 'Nightstalker' } },
  serpent: { to: 'Naga', lv: 14, mats: { serpent_scale: 8, venom_sac: 2, crystal: 3 }, names: { fire: 'Salamander Naga', water: 'Tide Naga', earth: 'Jade Naga', wind: 'Sky Naga', light: 'Golden Naga', dark: 'Venom Naga' } },
  hawk: { to: 'Roc', lv: 15, mats: { hawk_feather: 10, crystal: 4 }, names: { fire: 'Flame Roc', water: 'Rain Roc', earth: 'Crag Roc', wind: 'Thunder Roc', light: 'Dawn Roc', dark: 'Raven Roc' } },
  yeti: { to: 'Frost Ogre', lv: 16, mats: { yeti_fur: 6, raw_meat: 6, crystal: 4 }, names: { fire: 'Ember Ogre', water: 'Frost Ogre', earth: 'Rime Ogre', wind: 'Blizzard Ogre', light: 'Aurora Ogre', dark: 'Gloom Ogre' } },
  drake: { to: 'Wyvern', lv: 16, mats: { drake_scale: 6, crystal: 4 }, names: { fire: 'Fire Wyvern', water: 'Sea Wyvern', earth: 'Rock Wyvern', wind: 'Storm Wyvern', light: 'Holy Wyvern', dark: 'Shadow Wyvern' } },
});
// full chains: stage 1 comes from EVOLUTIONS; later stages add the element in front of the name
const EVO_CHAIN = {
  slime: [{ to: 'Slime Monarch', lv: 24, mats: { slime_gel: 20, crystal: 6, wisp_essence: 3 } }, { to: 'Ooze Sovereign', lv: 40, mats: { crystal: 10, golem_core: 2, mithril_ore: 3 } }, { to: 'Primordial Slime God', lv: 58, mats: { dragon_scale: 2, mithril_ingot: 2, crystal: 15 } }],
  wolf: [{ to: 'Fenrir', lv: 25, mats: { wolf_fang: 12, bear_claw: 4, crystal: 6 } }, { to: 'Storm-Born Fenrir', lv: 40, mats: { crystal: 10, hawk_feather: 6, mithril_ore: 4 } }, { to: 'Primordial Fenrir', lv: 58, mats: { dragon_scale: 2, mithril_ingot: 2, crystal: 15 } }],
  boar: [{ to: 'Iron Behemoth', lv: 28, mats: { boar_tusk: 12, iron_ingot: 4, crystal: 6 } }, { to: 'Titan Boar', lv: 46, mats: { dragon_scale: 1, steel_ingot: 4, crystal: 10 } }],
  bear: [{ to: 'Elder Ursa', lv: 30, mats: { bear_claw: 10, bear_hide: 6, crystal: 6 } }, { to: 'Ursa Major', lv: 45, mats: { yeti_fur: 6, crystal: 10, mithril_ore: 4 } }, { to: 'Primordial Ursa', lv: 60, mats: { dragon_scale: 2, mithril_ingot: 2, crystal: 15 } }],
  golem: [{ to: 'Colossus', lv: 35, mats: { golem_core: 5, steel_ingot: 4, crystal: 8 } }, { to: 'Ancient Colossus', lv: 52, mats: { golem_core: 8, mithril_ingot: 3, dragon_scale: 1 } }],
  wisp: [{ to: 'Great Spirit', lv: 30, mats: { wisp_essence: 12, mana_flower: 6, crystal: 6 } }, { to: 'Elemental Avatar', lv: 48, mats: { wisp_essence: 20, glowcap: 4, crystal: 12 } }],
  spider: [{ to: 'Brood Queen', lv: 28, mats: { spider_silk: 15, venom_sac: 6, crystal: 6 } }, { to: 'Arachne Empress', lv: 46, mats: { spider_silk: 25, dragon_scale: 1, crystal: 12 } }],
  scorpion: [{ to: 'Emperor Scorpion', lv: 30, mats: { chitin: 14, venom_sac: 6, crystal: 6 } }, { to: 'Sandreaper', lv: 48, mats: { chitin: 20, dragon_scale: 1, crystal: 12 } }],
  serpent: [{ to: 'Leviathan Wyrm', lv: 32, mats: { serpent_scale: 14, venom_sac: 5, crystal: 6 } }, { to: 'World Serpent', lv: 52, mats: { serpent_scale: 25, dragon_scale: 2, crystal: 12 } }],
  hawk: [{ to: 'Thunderbird', lv: 32, mats: { hawk_feather: 18, wisp_essence: 4, crystal: 6 } }, { to: 'Phoenix Roc', lv: 50, mats: { hawk_feather: 25, dragon_scale: 1, crystal: 12 } }],
  yeti: [{ to: 'Snow Titan', lv: 34, mats: { yeti_fur: 12, frost_lily: 4, crystal: 6 } }, { to: 'Glacier King', lv: 52, mats: { yeti_fur: 20, dragon_scale: 1, crystal: 12 } }],
  drake: [{ to: 'Dragon', lv: 34, mats: { drake_scale: 12, crystal: 8 } }, { to: 'Elder Dragon', lv: 50, mats: { drake_scale: 20, dragon_scale: 2, crystal: 12 } }, { to: 'Primordial Dragon', lv: 68, mats: { dragon_scale: 4, mithril_ingot: 4, crystal: 20 } }],
};
for (const t in EVO_CHAIN) EVO_CHAIN[t].unshift(EVOLUTIONS[t]);
const evoStage = v => (v === true ? 1 : (+v || 0));
const evoMax = type => (EVO_CHAIN[type] || []).length;
function evoStep(type, stage) { return (EVO_CHAIN[type] || [])[stage - 1]; }   // requirements to reach `stage`
function evoName(type, element, stage) {
  if (stage <= 1) { const E = EVOLUTIONS[type]; return E.names[element] || `${EL[element]?.name || ''} ${E.to}`.trim(); }
  const S = evoStep(type, stage); return `${EL[element]?.name || ''} ${S.to}`.trim();
}
// where the new beasts live
const SPAWN_TABLE_ADD = ({
  forest: [['spider', 1.5]], swamp: [['spider', 2], ['serpent', 2]], desert: [['scorpion', 3], ['serpent', 1], ['drake', 0.6]],
  plains: [['hawk', 1.5], ['serpent', 0.5]], mountain: [['hawk', 1.5], ['drake', 1.5], ['yeti', 0.6]], snow: [['yeti', 2.5], ['hawk', 0.6]],
});
