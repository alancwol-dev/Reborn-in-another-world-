// ============================================================================
//  WEAPON ARSENAL — 29 weapon types across the four classes, each with its own
//  feel: attack speed, reach, arc, projectiles, piercing, stuns, slams, lifesteal…
//  Heavier weapons roll higher attack; quicker ones roll lower but swing faster.
// ============================================================================
// kind: melee (arc swing) · thrust (narrow line, hits all) · slam (area in front) · proj (projectiles) · boomerang
const WEAPON_DEFS = {
  // ---- fighter ----
  sword: { icon: '🗡️', label: 'Sword', atk: 1, oneH: true },
  axe: { icon: '🪓', label: 'Axe', atk: 1.2, oneH: true, kind: 'melee', range: 2.6, cd: 0.68, arc: 1.15, knock: 2.2, desc: 'Heavy chopping swings.', names: ['Hatchet', 'Axe', 'Battleaxe', 'Bearded Axe', 'Cleaver', 'Reaver', 'Waraxe', 'Seraph Axe', 'Voidaxe'] },
  mace: { icon: '🔨', label: 'Mace', atk: 1.1, oneH: true, kind: 'melee', range: 2.3, cd: 0.62, arc: 1.0, knock: 1.5, eff: { stun: 0.7 }, effChance: 0.2, desc: '20% chance to stun.', names: ['Club', 'Mace', 'Flanged Mace', 'Morningstar', 'Crusher', 'Skullbreaker', 'Bonecrusher', 'Seraph Mace', 'Voidmace'] },
  spear: { icon: '🔱', label: 'Spear', atk: 1.05, oneH: true, kind: 'thrust', range: 3.8, cd: 0.6, knock: 1.2, desc: 'Long reach; pierces every foe in a line.', names: ['Pike', 'Spear', 'War Spear', 'Partisan', 'Lance', 'Dragoon Spear', 'Glaive', 'Seraph Spear', 'Voidspear'] },
  greatsword: { icon: '⚔️', label: 'Greatsword', atk: 1.55, kind: 'melee', range: 3.1, cd: 0.95, arc: 1.7, knock: 4, desc: 'Two-handed. Huge sweeping arcs.', names: ['Claymore', 'Greatsword', 'Zweihander', 'Flamberge', 'Executioner', 'Dragonslayer', 'Titanblade', 'Seraph Greatsword', 'Void Greatsword'] },
  warhammer: { icon: '⚒️', label: 'Warhammer', atk: 1.7, kind: 'slam', range: 2.4, radius: 2.8, cd: 1.1, knock: 5, eff: { stun: 0.9 }, effChance: 0.45, desc: 'Two-handed. Shockwave slams that often stun.', names: ['Maul', 'Warhammer', 'Great Maul', 'Earthshaker', 'Doomhammer', 'Mountainbreaker', 'Titan Maul', 'Seraph Hammer', 'Voidhammer'] },
  katana: { icon: '🗡️', label: 'Katana', atk: 1.0, kind: 'melee', range: 2.7, cd: 0.48, arc: 1.25, knock: 1, crit: 0.1, desc: 'Two-handed. Lightning-fast cuts, +10% crit.', names: ['Tachi', 'Katana', 'Uchigatana', 'Moonblade', 'Sakura Edge', 'Dragonfang', 'Kusanagi', 'Seraph Katana', 'Void Katana'] },
  halberd: { icon: '🪓', label: 'Halberd', atk: 1.4, kind: 'melee', range: 3.9, cd: 0.85, arc: 1.35, knock: 3, desc: 'Two-handed. Very long reach.', names: ['Bardiche', 'Halberd', 'Poleaxe', 'Voulge', 'Guisarme', 'Dragon Halberd', 'Titan Halberd', 'Seraph Halberd', 'Void Halberd'] },
  dagger: { icon: '🔪', label: 'Dagger', atk: 0.62, oneH: true, kind: 'melee', range: 1.9, cd: 0.3, arc: 0.9, knock: 0.3, crit: 0.12, desc: 'Very fast stabs, +12% crit.', names: ['Knife', 'Dagger', 'Dirk', 'Stiletto', 'Kris', 'Fang Dagger', 'Assassin\'s Blade', 'Seraph Dagger', 'Void Dagger'] },
  // ---- archer ----
  bow: { icon: '🏹', label: 'Bow', atk: 1 },
  longbow: { icon: '🏹', label: 'Longbow', atk: 1.45, kind: 'proj', cd: 0.82, range: 32, speed: 42, size: 0.3, arrow: true, pierce: true, scale: 1.3, desc: 'Slow, powerful arrows that pierce and fly far.', names: ['Yew Longbow', 'Longbow', 'Warbow', 'Hunter\'s Longbow', 'Eagle Longbow', 'Dragonbone Longbow', 'Titan Longbow', 'Seraph Longbow', 'Void Longbow'] },
  shortbow: { icon: '🏹', label: 'Shortbow', atk: 0.6, kind: 'proj', cd: 0.3, range: 15, speed: 32, size: 0.25, arrow: true, scale: 0.75, desc: 'Rapid-fire arrows at short range.', names: ['Hunting Bow', 'Shortbow', 'Composite Bow', 'Horsebow', 'Swiftbow', 'Wyvern Bow', 'Gale Bow', 'Seraph Shortbow', 'Void Shortbow'] },
  crossbow: { icon: '🎯', label: 'Crossbow', atk: 1.7, kind: 'proj', cd: 0.95, range: 26, speed: 48, size: 0.3, arrow: true, pierce: true, hold: 'cast', desc: 'Heavy bolts that pierce.', names: ['Light Crossbow', 'Crossbow', 'Arbalest', 'Heavy Crossbow', 'Siege Crossbow', 'Dragon Arbalest', 'Titan Arbalest', 'Seraph Crossbow', 'Void Crossbow'] },
  repeater: { icon: '🎯', label: 'Repeater', atk: 0.45, kind: 'proj', cd: 0.7, range: 20, speed: 40, size: 0.25, arrow: true, n: 3, spread: 0.12, hold: 'cast', desc: 'Fires three bolts at once.', names: ['Hand Repeater', 'Repeater', 'Chu-ko-nu', 'Gatling Crossbow', 'Stormbolt', 'Dragon Repeater', 'Titan Repeater', 'Seraph Repeater', 'Void Repeater'] },
  sling: { icon: '🪨', label: 'Sling', atk: 0.95, kind: 'proj', cd: 0.5, range: 17, speed: 30, size: 0.28, col: [0.7, 0.66, 0.6], eff: { stun: 0.6 }, effChance: 0.25, hold: 'throw', desc: '25% chance to stun.', names: ['Shepherd\'s Sling', 'Sling', 'Staff Sling', 'War Sling', 'Thunder Sling', 'Dragon Sling', 'Titan Sling', 'Seraph Sling', 'Void Sling'] },
  knives: { icon: '🔪', label: 'Throwing Knives', atk: 0.5, kind: 'proj', cd: 0.6, range: 13, speed: 34, size: 0.22, n: 3, spread: 0.22, col: [0.85, 0.88, 0.92], hold: 'throw', desc: 'A fan of three knives.', names: ['Darts', 'Throwing Knives', 'Kunai', 'Shuriken', 'Fang Knives', 'Wyrm Knives', 'Storm Kunai', 'Seraph Knives', 'Void Knives'] },
  javelin: { icon: '🗡️', label: 'Javelin', atk: 1.5, kind: 'proj', cd: 0.85, range: 22, speed: 34, size: 0.35, arrow: true, pierce: true, hold: 'throw', desc: 'Heavy thrown spears that pierce.', names: ['Dart Spear', 'Javelin', 'Pilum', 'War Javelin', 'Skewer', 'Dragon Javelin', 'Titan Javelin', 'Seraph Javelin', 'Void Javelin'] },
  // ---- mage ----
  staff: { icon: '🪄', label: 'Staff', atk: 1 },
  wand: { icon: '🪄', label: 'Wand', atk: 0.5, kind: 'proj', cd: 0.3, range: 16, speed: 30, size: 0.25, col: [0.9, 0.6, 1], hold: 'cast', desc: 'Fast, light magic darts.', names: ['Twig Wand', 'Wand', 'Rune Wand', 'Crystal Wand', 'Starwand', 'Dragon Wand', 'Archwand', 'Seraph Wand', 'Void Wand'] },
  orb: { icon: '🔮', label: 'Orb', atk: 1.3, kind: 'proj', cd: 1.0, range: 16, speed: 14, size: 0.6, col: [0.6, 0.4, 1], explode: 3, hold: 'cast', desc: 'Slow orbs that explode on impact.', names: ['Glass Orb', 'Orb', 'Seer\'s Orb', 'Arcane Orb', 'Storm Orb', 'Dragon Eye', 'Titan Orb', 'Seraph Orb', 'Void Orb'] },
  tome: { icon: '📖', label: 'Tome', atk: 0.45, kind: 'proj', cd: 0.75, range: 18, speed: 24, size: 0.3, n: 3, spread: 0.18, col: [1, 0.85, 0.5], hold: 'cast', desc: 'Casts three runes at once.', names: ['Primer', 'Tome', 'Grimoire', 'Codex', 'Spellbook', 'Dragon Codex', 'Tome of Ages', 'Seraph Tome', 'Void Tome'] },
  scepter: { icon: '✴️', label: 'Scepter', atk: 1.0, kind: 'proj', cd: 0.65, range: 20, speed: 34, size: 0.32, element: 'light', pierce: true, hold: 'cast', desc: 'Piercing beams of light.', names: ['Rod of Light', 'Scepter', 'Holy Scepter', 'Sunscepter', 'Radiant Scepter', 'Dragon Scepter', 'Titan Scepter', 'Seraph Scepter', 'Void Scepter'] },
  rod: { icon: '⚡', label: 'Thunder Rod', atk: 0.8, kind: 'proj', cd: 0.45, range: 18, speed: 46, size: 0.3, element: 'wind', eff: { stun: 0.3 }, effChance: 0.3, hold: 'cast', desc: 'Crackling lightning bolts that can stun.', names: ['Copper Rod', 'Thunder Rod', 'Storm Rod', 'Tempest Rod', 'Skyfire Rod', 'Dragon Rod', 'Titan Rod', 'Seraph Rod', 'Void Rod'] },
  scythe: { icon: '🌙', label: 'Scythe', atk: 1.2, kind: 'melee', range: 3.2, cd: 0.75, arc: 2.0, knock: 1.5, element: 'dark', drain: 0.12, desc: 'A battle-mage\'s reaper: wide dark sweeps that steal 12% life.', names: ['Sickle', 'Scythe', 'War Scythe', 'Reaper', 'Soulreaper', 'Dragon Scythe', 'Titan Scythe', 'Seraph Scythe', 'Void Scythe'] },
  crystal: { icon: '❄️', label: 'Frost Crystal', atk: 0.85, kind: 'proj', cd: 0.6, range: 17, speed: 26, size: 0.35, element: 'water', eff: { slow: 2.5 }, effChance: 1, hold: 'cast', desc: 'Ice shards that slow.', names: ['Frost Shard', 'Frost Crystal', 'Ice Prism', 'Glacier Crystal', 'Rime Heart', 'Dragon Ice', 'Titan Crystal', 'Seraph Crystal', 'Void Crystal'] },
  // ---- beastmaster ----
  whip: { icon: '➰', label: 'Whip', atk: 1, oneH: true },
  claws: { icon: '🐾', label: 'Claws', atk: 0.6, oneH: true, kind: 'melee', range: 2.0, cd: 0.42, arc: 1.1, knock: 0.4, hits: 2, desc: 'Rapid double rakes.', names: ['Hand Claws', 'Claws', 'Tiger Claws', 'Bear Claws', 'Razor Claws', 'Dragon Claws', 'Titan Claws', 'Seraph Claws', 'Void Claws'] },
  boomerang: { icon: '🪃', label: 'Boomerang', atk: 1.0, oneH: true, kind: 'boomerang', cd: 0.85, range: 14, speed: 26, size: 0.35, hold: 'throw', desc: 'Pierces everything on the way out and back.', names: ['Throwing Stick', 'Boomerang', 'Kylie', 'War Boomerang', 'Razorang', 'Dragon Boomerang', 'Titan Boomerang', 'Seraph Boomerang', 'Void Boomerang'] },
  flail: { icon: '⛓️', label: 'Flail', atk: 1.3, oneH: true, kind: 'melee', range: 3.0, cd: 0.85, arc: 1.9, knock: 2.5, desc: 'Wide, heavy chain swings.', names: ['Chain', 'Flail', 'Morning Flail', 'Ball & Chain', 'Wrecker', 'Dragon Flail', 'Titan Flail', 'Seraph Flail', 'Void Flail'] },
};
CLASS_WEAPONS.fighter = ['sword', 'axe', 'mace', 'spear', 'dagger', 'greatsword', 'warhammer', 'katana', 'halberd'];
CLASS_WEAPONS.archer = ['bow', 'longbow', 'shortbow', 'crossbow', 'repeater', 'sling', 'knives', 'javelin'];
CLASS_WEAPONS.mage = ['staff', 'wand', 'orb', 'tome', 'scepter', 'rod', 'crystal', 'scythe'];
CLASS_WEAPONS.beastmaster = ['whip', 'sword', 'claws', 'axe', 'spear', 'flail', 'boomerang', 'dagger'];
for (const k in WEAPON_DEFS) { const W = WEAPON_DEFS[k]; if (W.oneH) ONE_HANDED[k] = true; if (W.names) WEAPON_NAMES[k] = W.names; if (W.kind) WEAPON_ATTACK[k] = { attack: 'custom', range: W.range || 3, cd: W.cd }; }
// heavier weapons roll higher attack; every weapon shows its style in its description
{
  const _mw = makeWeapon;
  makeWeapon = function (type, tier, rnd) {
    const it = _mw(type, tier, rnd), W = WEAPON_DEFS[type];
    if (W) { it.icon = W.icon; if (W.atk !== 1) { it.atk = Math.max(1, Math.round(it.atk * W.atk)); it.value = Math.round(it.value * (0.8 + W.atk * 0.2)); } if (W.desc) it.wdesc = W.desc; }
    return it;
  };
}
