// ============================================================================
//  DATA — five new biomes: Emerald Jungle, Cinderreach Wastes (volcanic),
//  Prismveil Highlands (crystal), Redrock Canyons (badlands) and Sakura Vale.
//  Terrain/props are wired in 02_world; monsters, weather and ambience here
//  and in 06p_biomes.
// ============================================================================
const BIOMES_EXTRA = {
  jungle: { name: 'Emerald Jungle', grass: hexRGB(0x2f6a2a), grass2: hexRGB(0x3f7c26), fog: [-0.03, 0.03, -0.03], icon: '🌴' },
  volcanic: { name: 'Cinderreach Wastes', grass: hexRGB(0x3c3533), grass2: hexRGB(0x2a2522), fog: [0.06, -0.02, -0.06], icon: '🌋' },
  crystal: { name: 'Prismveil Highlands', grass: hexRGB(0x6fa8b8), grass2: hexRGB(0x9a86cc), fog: [0.02, 0.02, 0.07], icon: '💎' },
  badlands: { name: 'Redrock Canyons', grass: hexRGB(0x9a3a1e), grass2: hexRGB(0xae4a26), fog: [0.06, 0.01, -0.05], icon: '🏜️' },
  blossom: { name: 'Sakura Vale', grass: hexRGB(0x7aa850), grass2: hexRGB(0x92b85e), fog: [0.04, 0.0, 0.03], icon: '🌸' },
};
const BIOME_CENTERS_EXTRA = [
  ['jungle', 20, 430], ['jungle', -330, 470],
  ['volcanic', 460, -330],
  ['crystal', -300, -230],
  ['badlands', 270, 300],
  ['blossom', -250, 150],
];
// leaf colours for tinted trees (blended by luminance onto the normal tree)
const TREE_TINTS = { jungle: [0.16, 0.42, 0.12], sakura: [1.0, 0.6, 0.78], sakura2: [1.0, 0.82, 0.9], prism: [0.55, 0.85, 0.95], prism2: [0.78, 0.62, 0.98], ash: [0.2, 0.18, 0.17] };
const EXTRA_SPAWNS = {
  jungle: [['spider', 3], ['serpent', 2.5], ['hawk', 1.5], ['boar', 1.5], ['slime', 2], ['deer', 1]],
  volcanic: [['drake', 2.5], ['golem', 3], ['scorpion', 2], ['slime', 2], ['wisp', 1]],
  crystal: [['wisp', 3], ['golem', 2.5], ['slime', 2.5], ['hawk', 1.2], ['rabbit', 1]],
  badlands: [['scorpion', 3.5], ['boar', 2.5], ['wolf', 2], ['hawk', 1.2], ['serpent', 1]],
  blossom: [['deer', 2.5], ['rabbit', 3], ['wolf', 2], ['wisp', 1.5], ['slime', 2], ['hawk', 1]],
};
const EXTRA_ELEMS = { jungle: ['earth', 'water', 'wind', 'earth'], volcanic: ['fire', 'fire', 'fire', 'earth', 'dark'], crystal: ['light', 'light', 'wind', 'water'], badlands: ['fire', 'earth', 'earth', 'wind'], blossom: ['light', 'wind', 'water', 'light'] };
Object.assign(BIOME_WEATHER, {
  jungle: [['clear', 30], ['rain', 40], ['storm', 18], ['fog', 12]],
  volcanic: [['clear', 55], ['sandstorm', 25], ['storm', 10], ['fog', 10]],
  crystal: [['clear', 60], ['fog', 25], ['snow', 10], ['rain', 5]],
  badlands: [['clear', 65], ['sandstorm', 25], ['storm', 10]],
  blossom: [['clear', 60], ['rain', 28], ['fog', 12]],
});
BOSSES.push(
  { id: 'b_jungle1', biome: 'jungle', type: 'serpent', element: 'earth', name: 'Vinecoil, the Jungle Wyrm', scale: 2.3, x: 20, z: 300 },
  { id: 'b_volcanic1', biome: 'volcanic', type: 'drake', element: 'fire', name: 'Pyrrhos the Cinder Tyrant', scale: 2.3, x: 320, z: -230 },
  { id: 'b_crystal1', biome: 'crystal', type: 'golem', element: 'light', name: 'The Prism Colossus', scale: 2.2, x: -210, z: -160 },
  { id: 'b_badlands1', biome: 'badlands', type: 'scorpion', element: 'fire', name: 'Redsting, Lord of the Mesas', scale: 2.5, x: 210, z: 190 },
  { id: 'b_blossom1', biome: 'blossom', type: 'wolf', element: 'light', name: 'Hanakaze, the Petal Wolf', scale: 2.2, x: -175, z: 105 },
);
