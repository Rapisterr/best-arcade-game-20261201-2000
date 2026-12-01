// NOVA SWARM — tuning, palette and constants. One clear job: every number the
// game balances on lives here, so the rest of the code reads as intent.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PALETTE = {
  bgTop: '#070a1e',
  bgBottom: '#020208',
  grid: 'rgba(80, 120, 255, 0.07)',
  player: '#2ee6ff',
  playerCore: '#eafcff',
  bullet: '#7df3ff',
  enemyShot: '#ff4d6d',
  drifter: '#ff5d8f',
  weaver: '#b388ff',
  tank: '#ffb020',
  dart: '#ff3d3d',
  sentinel: '#ff2d95',
  shard: '#ffe066',
  text: '#eef4ff',
  dim: '#8fa3c8',
  gold: '#ffd166',
  green: '#7dff5e',
  danger: '#ff3355',
};

export const PLAYER = {
  radius: 16,
  speed: 420,          // px per second
  accel: 2600,
  fireInterval: 0.16,  // seconds between shots
  rapidInterval: 0.085,
  bulletSpeed: 780,
  invulnTime: 2.0,
  maxLives: 3,
};

export const COMBO = {
  window: 2.5,         // seconds to keep the chain alive
  step: 5,             // kills per multiplier step
  maxMult: 8,
};

export const SCORE = {
  drifter: 100,
  weaver: 150,
  dart: 200,
  tank: 300,
  sentinel: 2000,
  shard: 25,
  waveClear: 500,
};

export const WAVES = {
  baseCount: 6,        // enemies in wave 1
  perWave: 3,          // extra enemies each wave
  spawnInterval: 0.55, // seconds between spawns
  sentinelEvery: 5,    // a Sentinel captains every 5th wave
};

export const POWERUPS = {
  dropChance: 0.09,
  duration: 9,         // seconds a timed power-up lasts
};

// Enemy roster: shape, colour, hit points, speed, score key.
export const ENEMY_TYPES = {
  drifter: { hp: 1, speed: 70, radius: 18, color: PALETTE.drifter, sides: 3 },
  weaver: { hp: 1, speed: 120, radius: 16, color: PALETTE.weaver, sides: 4 },
  dart: { hp: 1, speed: 260, radius: 12, color: PALETTE.dart, sides: 3 },
  tank: { hp: 3, speed: 46, radius: 26, color: PALETTE.tank, sides: 6 },
  sentinel: { hp: 24, speed: 34, radius: 52, color: PALETTE.sentinel, sides: 8 },
};
