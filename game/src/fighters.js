// The fighter roster. Every fighter is data: silhouette, colours, weapon,
// frame data and a special move. The renderer draws each one from these
// numbers, so a new fighter is a new entry here, not new code.
//
// Frame data is in frames at 60fps: startup (before the hit lands), active
// (the hit is out), recovery (before the fighter can act again). A jab is
// fast and short; a heavy is slow, long and hard; a sweep is low and knocks
// down; an uppercut launches; a special costs 50 meter.

/**
 * One move: name, reach in pixels from the fighter's front, damage out of
 * 100 health, frame data, height (high/mid/low), knockback and launch.
 */
function move(name, range, damage, startup, active, recovery, height, knockback, launch = 0) {
  return { name, range, damage, startup, active, recovery, height, knockback, launch };
}

export const FIGHTERS = [
  {
    id: 'bima',
    name: 'BIMA',
    title: 'Macan Api',
    epithet: 'The fire tiger of the highlands',
    colors: { skin: '#e8a06a', gi: '#c33d21', trim: '#f2c14e', hair: '#7a1f0e', accent: '#ff7a2f', glow: '#ff9a3d' },
    build: { height: 1.04, bulk: 1.22, head: 'tiger', weapon: 'claw' },
    stats: { speed: 0.95, jump: 0.95, power: 1.12 },
    moves: {
      jab: move('Tiger Jab', 78, 5, 5, 3, 8, 'mid', 60),
      heavy: move('Ember Hook', 104, 11, 12, 4, 18, 'mid', 190),
      sweep: move('Tail Sweep', 96, 8, 10, 4, 20, 'low', 150),
      upper: move('Rising Fang', 82, 10, 9, 5, 22, 'high', 120, 1),
      special: move('Fireball Pounce', 999, 13, 14, 0, 26, 'mid', 240),
    },
    special: { name: 'Macan Blaze', kind: 'projectile', speed: 640, color: '#ff7a2f', size: 26 },
    ai: { aggression: 0.72, patience: 0.3, zoning: 0.25 },
  },
  {
    id: 'aruna',
    name: 'ARUNA',
    title: 'Garuda Bayu',
    epithet: 'The wind garuda of the dawn sky',
    colors: { skin: '#f0d0b0', gi: '#1f8fa8', trim: '#eaf6f6', hair: '#123a4d', accent: '#7fe3d0', glow: '#7fe3d0' },
    build: { height: 1.0, bulk: 0.92, head: 'garuda', weapon: 'fan' },
    stats: { speed: 1.1, jump: 1.08, power: 0.95 },
    moves: {
      jab: move('Feather Jab', 72, 4, 4, 3, 7, 'mid', 50),
      heavy: move('Gale Fan', 118, 10, 13, 4, 19, 'mid', 170),
      sweep: move('Wind Sweep', 100, 7, 9, 4, 18, 'low', 140),
      upper: move('Sky Rise', 78, 9, 8, 5, 21, 'high', 110, 1),
      special: move('Cyclone Fan', 999, 12, 15, 0, 24, 'mid', 220),
    },
    special: { name: 'Garuda Cyclone', kind: 'projectile', speed: 700, color: '#7fe3d0', size: 24 },
    ai: { aggression: 0.6, patience: 0.45, zoning: 0.55 },
  },
  {
    id: 'nara',
    name: 'NARA',
    title: 'Angler Abyss',
    epithet: 'The lantern fish of the deep trench',
    colors: { skin: '#9fd8c9', gi: '#2b3a6e', trim: '#c9f27a', hair: '#16224d', accent: '#c9f27a', glow: '#8fe3ff' },
    build: { height: 0.98, bulk: 1.0, head: 'angler', weapon: 'trident' },
    stats: { speed: 1.0, jump: 1.0, power: 1.0 },
    moves: {
      jab: move('Lure Jab', 84, 5, 6, 3, 9, 'mid', 60),
      heavy: move('Trench Thrust', 128, 12, 15, 4, 22, 'mid', 200),
      sweep: move('Current Sweep', 98, 8, 11, 4, 19, 'low', 150),
      upper: move('Rising Tide', 80, 10, 9, 5, 22, 'high', 120, 1),
      special: move('Abyss Bolt', 999, 13, 16, 0, 26, 'mid', 230),
    },
    special: { name: 'Abyss Bolt', kind: 'projectile', speed: 680, color: '#8fe3ff', size: 24 },
    ai: { aggression: 0.55, patience: 0.55, zoning: 0.65 },
  },
  {
    id: 'koral',
    name: 'KORAL',
    title: 'Coral Crab',
    epithet: 'The reef crusher with a smile',
    colors: { skin: '#f2a35e', gi: '#e86a7a', trim: '#ffd9a0', hair: '#8a2f3d', accent: '#ff9a5e', glow: '#ff8a7a' },
    build: { height: 0.94, bulk: 1.3, head: 'crab', weapon: 'pincer' },
    stats: { speed: 0.88, jump: 0.9, power: 1.18 },
    moves: {
      jab: move('Claw Snap', 80, 6, 6, 3, 9, 'mid', 70),
      heavy: move('Reef Crush', 100, 13, 14, 4, 21, 'mid', 220),
      sweep: move('Sand Sweep', 94, 9, 11, 4, 20, 'low', 160),
      upper: move('Coral Rise', 84, 11, 9, 5, 23, 'high', 130, 1),
      special: move('Bubble Rush', 999, 14, 16, 0, 28, 'mid', 260),
    },
    special: { name: 'Bubble Rush', kind: 'rush', speed: 900, color: '#ff8a7a', size: 30 },
    ai: { aggression: 0.75, patience: 0.25, zoning: 0.2 },
  },
  {
    id: 'gear',
    name: 'GEAR',
    title: 'Clockwork',
    epithet: 'The brass automaton that never tires',
    colors: { skin: '#c9a86a', gi: '#8a6d2f', trim: '#f2d06a', hair: '#4a3a1a', accent: '#ffd94e', glow: '#ffd94e' },
    build: { height: 1.06, bulk: 1.25, head: 'gear', weapon: 'hammer' },
    stats: { speed: 0.9, jump: 0.92, power: 1.15 },
    moves: {
      jab: move('Piston Jab', 76, 6, 6, 3, 9, 'mid', 70),
      heavy: move('Hammer Fall', 106, 13, 15, 4, 23, 'mid', 230),
      sweep: move('Gear Sweep', 98, 9, 11, 4, 21, 'low', 160),
      upper: move('Spring Upper', 82, 11, 9, 5, 23, 'high', 130, 1),
      special: move('Overdrive Rush', 999, 14, 16, 0, 28, 'mid', 260),
    },
    special: { name: 'Overdrive Rush', kind: 'rush', speed: 950, color: '#ffd94e', size: 30 },
    ai: { aggression: 0.7, patience: 0.35, zoning: 0.2 },
  },
  {
    id: 'volt',
    name: 'VOLT',
    title: 'Storm Sprite',
    epithet: 'The lightning that learned to dance',
    colors: { skin: '#e8d8ff', gi: '#5b2fa8', trim: '#ffd94e', hair: '#2a1650', accent: '#b78cff', glow: '#c9a6ff' },
    build: { height: 0.96, bulk: 0.88, head: 'storm', weapon: 'bolt' },
    stats: { speed: 1.14, jump: 1.1, power: 0.92 },
    moves: {
      jab: move('Spark Jab', 70, 4, 4, 3, 7, 'mid', 50),
      heavy: move('Thunder Kick', 116, 10, 13, 4, 19, 'mid', 170),
      sweep: move('Static Sweep', 98, 7, 9, 4, 18, 'low', 140),
      upper: move('Storm Rise', 76, 9, 8, 5, 21, 'high', 110, 1),
      special: move('Chain Lightning', 999, 12, 14, 0, 24, 'mid', 210),
    },
    special: { name: 'Chain Lightning', kind: 'projectile', speed: 760, color: '#c9a6ff', size: 22 },
    ai: { aggression: 0.62, patience: 0.4, zoning: 0.6 },
  },
  {
    id: 'sari',
    name: 'SARI',
    title: 'Frost Wolf',
    epithet: 'The winter wolf of the high temple',
    colors: { skin: '#dceef5', gi: '#3d7ea8', trim: '#eaf6ff', hair: '#1d4258', accent: '#a8dcff', glow: '#a8dcff' },
    build: { height: 1.0, bulk: 0.94, head: 'wolf', weapon: 'blade' },
    stats: { speed: 1.08, jump: 1.06, power: 0.97 },
    moves: {
      jab: move('Frost Jab', 74, 4, 4, 3, 7, 'mid', 50),
      heavy: move('Glacier Slash', 122, 11, 14, 4, 20, 'mid', 180),
      sweep: move('Snow Sweep', 100, 7, 10, 4, 19, 'low', 140),
      upper: move('Howling Rise', 78, 10, 9, 5, 22, 'high', 120, 1),
      special: move('Blizzard Edge', 999, 12, 15, 0, 25, 'mid', 220),
    },
    special: { name: 'Blizzard Edge', kind: 'projectile', speed: 720, color: '#a8dcff', size: 24 },
    ai: { aggression: 0.58, patience: 0.5, zoning: 0.55 },
  },
  {
    id: 'bara',
    name: 'BARA',
    title: 'Ember Bear',
    epithet: 'The forge bear who hugs volcanoes',
    colors: { skin: '#e8b06a', gi: '#a83d21', trim: '#f2c14e', hair: '#5e1f0e', accent: '#ff6a2f', glow: '#ff6a2f' },
    build: { height: 1.08, bulk: 1.32, head: 'bear', weapon: 'fist' },
    stats: { speed: 0.88, jump: 0.9, power: 1.2 },
    moves: {
      jab: move('Paw Jab', 78, 6, 6, 3, 9, 'mid', 70),
      heavy: move('Forge Slam', 102, 14, 15, 4, 23, 'mid', 240),
      sweep: move('Ember Sweep', 96, 9, 11, 4, 20, 'low', 160),
      upper: move('Volcano Rise', 84, 11, 10, 5, 24, 'high', 130, 1),
      special: move('Magma Charge', 999, 15, 17, 0, 30, 'mid', 280),
    },
    special: { name: 'Magma Charge', kind: 'rush', speed: 880, color: '#ff6a2f', size: 32 },
    ai: { aggression: 0.78, patience: 0.22, zoning: 0.15 },
  },
  {
    id: 'kage',
    name: 'KAGE',
    title: 'Shadow Ninja',
    epithet: 'The night that cuts without a sound',
    colors: { skin: '#c9b8e8', gi: '#3d2b5e', trim: '#b78cff', hair: '#1d1230', accent: '#8a5cff', glow: '#8a5cff' },
    build: { height: 0.98, bulk: 0.9, head: 'ninja', weapon: 'katana' },
    stats: { speed: 1.16, jump: 1.12, power: 0.93 },
    moves: {
      jab: move('Shadow Cut', 72, 4, 4, 3, 7, 'mid', 50),
      heavy: move('Moon Slash', 120, 11, 13, 4, 19, 'mid', 180),
      sweep: move('Night Sweep', 100, 7, 9, 4, 18, 'low', 140),
      upper: move('Mist Rise', 76, 9, 8, 5, 21, 'high', 110, 1),
      special: move('Shadow Kunai', 999, 12, 13, 0, 23, 'mid', 210),
    },
    special: { name: 'Shadow Kunai', kind: 'projectile', speed: 820, color: '#8a5cff', size: 20 },
    ai: { aggression: 0.66, patience: 0.42, zoning: 0.5 },
  },
  {
    id: 'sakura',
    name: 'SAKURA',
    title: 'Blossom Dancer',
    epithet: 'The spring dancer with petals like blades',
    colors: { skin: '#f5d0c0', gi: '#e86a9a', trim: '#ffe9f2', hair: '#5e1f3d', accent: '#ff9ec2', glow: '#ff9ec2' },
    build: { height: 0.98, bulk: 0.88, head: 'blossom', weapon: 'ribbon' },
    stats: { speed: 1.12, jump: 1.08, power: 0.94 },
    moves: {
      jab: move('Petal Jab', 72, 4, 4, 3, 7, 'mid', 50),
      heavy: move('Bloom Kick', 118, 10, 13, 4, 19, 'mid', 170),
      sweep: move('Petal Sweep', 100, 7, 9, 4, 18, 'low', 140),
      upper: move('Spring Rise', 76, 9, 8, 5, 21, 'high', 110, 1),
      special: move('Petal Storm', 999, 12, 14, 0, 24, 'mid', 210),
    },
    special: { name: 'Petal Storm', kind: 'projectile', speed: 740, color: '#ff9ec2', size: 24 },
    ai: { aggression: 0.6, patience: 0.45, zoning: 0.55 },
  },
];

/** Find a fighter by id; falls back to the first fighter. */
export function fighterById(id) {
  return FIGHTERS.find((f) => f.id === id) || FIGHTERS[0];
}

/** The five candidate pairings, each with its stage. */
export const CANDIDATES = [
  { key: 'c1', title: 'SILAT STORM', p1: 'bima', p2: 'aruna', stage: 'rooftop' },
  { key: 'c2', title: 'ABYSS DUEL', p1: 'nara', p2: 'koral', stage: 'reef' },
  { key: 'c3', title: 'CLOCKWORK BRAWL', p1: 'gear', p2: 'volt', stage: 'clocktower' },
  { key: 'c4', title: 'FROST vs EMBER', p1: 'sari', p2: 'bara', stage: 'temple' },
  { key: 'c5', title: 'SHADOW vs BLOOM', p1: 'kage', p2: 'sakura', stage: 'garden' },
];

/** Find a candidate pairing by key; falls back to c1. */
export function candidateByKey(key) {
  return CANDIDATES.find((c) => c.key === key) || CANDIDATES[0];
}
