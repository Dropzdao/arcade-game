// LUMEN DRIFT — tuning constants. One place for every number that shapes
// how the game feels: arena size, ship handling, scoring and wave pacing.
export const CONFIG = {
  // Arena (the canvas is fixed at this size; the page centres it).
  WIDTH: 1280,
  HEIGHT: 800,
  HUD_HEIGHT: 64,

  // The skiff the player pilots.
  SHIP_RADIUS: 16,
  SHIP_ACCEL: 2600,
  SHIP_MAX_SPEED: 460,
  SHIP_DAMPING: 2.6,
  SHIP_TURN_RATE: 9,
  INVULN_SECONDS: 2.0,

  // Lives and waves.
  START_LIVES: 3,
  ORBS_PER_WAVE: 6,
  ORBS_PER_WAVE_STEP: 2,
  WAVE_BANNER_SECONDS: 1.6,
  // The pause overlay dims the arena; the world itself freezes.
  PAUSE_DIM: 'rgba(5, 5, 16, 0.55)',

  // Orbs: the lumen the skiff harvests.
  ORB_RADIUS: 13,
  ORB_VALUE: 100,
  HOT_ORB_VALUE: 250,
  HOT_ORB_RANGE: 150,
  ORB_DRIFT: 14,

  // Shards: the void that hunts the skiff.
  SHARD_BASE_SPEED: 95,
  SHARD_SPEED_PER_WAVE: 16,
  SHARD_SPAWN_SECONDS: 2.4,
  SHARD_SPAWN_MIN: 0.7,
  SHARD_MAX_ALIVE: 26,

  // Scoring: risk pays. A near miss and a chained pickup feed the combo.
  COMBO_WINDOW_SECONDS: 4,
  COMBO_STEP: 4,
  COMBO_MAX_MULTIPLIER: 5,
  NEAR_MISS_VALUE: 50,
  NEAR_MISS_RADIUS: 66,
  NEAR_MISS_CLEAR: 96,

  // Juice: particles, shake and floating score text.
  PARTICLE_COUNT_PICKUP: 18,
  PARTICLE_COUNT_HIT: 42,
  SHAKE_SECONDS: 0.35,
  SHAKE_PIXELS: 9,
  FLOATER_RISE: 46,
  FLOATER_SECONDS: 0.9,

  // Colours: a dark neon arena, cyan lumen against red void.
  COLORS: {
    background: '#050510',
    grid: 'rgba(64, 80, 180, 0.10)',
    star: 'rgba(200, 220, 255, 0.55)',
    ship: '#7df9ff',
    shipCore: '#eaffff',
    flame: '#ffb347',
    orb: '#37f4d0',
    orbHot: '#ffd23f',
    orbRing: 'rgba(55, 244, 208, 0.35)',
    shard: '#ff3b5c',
    shardCore: '#ff8fa3',
    text: '#eaf6ff',
    dimText: '#8fa8c8',
    danger: '#ff3b5c',
    gold: '#ffd23f',
  },
};
