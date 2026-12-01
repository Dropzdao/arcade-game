// LUMEN DRIFT — the world: the skiff, the lumen orbs, the void shards, the
// waves, the score and the combo. Pure state plus one update step; it knows
// nothing about the canvas or the DOM, so shots.js can drive it headlessly.
import { CONFIG } from './config.js';
import { makeRandom } from './random.js';

const TAU = Math.PI * 2;

export function createWorld(seed) {
  const random = makeRandom(seed);
  const world = {
    seed,
    random,
    time: 0,
    state: 'title', // title | playing | paused | over
    score: 0,
    bestCombo: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    lives: CONFIG.START_LIVES,
    wave: 1,
    orbsCollectedThisWave: 0,
    orbsNeededThisWave: CONFIG.ORBS_PER_WAVE,
    shardTimer: 1.2,
    waveBannerTimer: 0,
    shakeTimer: 0,
    ship: null,
    orbs: [],
    shards: [],
    particles: [],
    floaters: [],
    stars: [],
    events: [],
  };
  resetShip(world);
  seedStars(world);
  seedWave(world, 1);
  return world;
}

function resetShip(world) {
  world.ship = {
    x: CONFIG.WIDTH / 2,
    y: CONFIG.HEIGHT / 2 + 60,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    invuln: 0,
    trail: [],
  };
}

function seedStars(world) {
  for (let i = 0; i < 90; i++) {
    world.stars.push({
      x: world.random.range(0, CONFIG.WIDTH),
      y: world.random.range(0, CONFIG.HEIGHT),
      size: world.random.range(0.6, 2.2),
      twinkle: world.random.range(0, TAU),
    });
  }
}

// Fill the arena with this wave's orbs and reset the wave counters.
function seedWave(world, wave) {
  world.wave = wave;
  world.orbsCollectedThisWave = 0;
  world.orbsNeededThisWave = CONFIG.ORBS_PER_WAVE + (wave - 1) * CONFIG.ORBS_PER_WAVE_STEP;
  world.waveBannerTimer = CONFIG.WAVE_BANNER_SECONDS;
  const count = world.orbsNeededThisWave + 2;
  for (let i = 0; i < count; i++) spawnOrb(world);
}

export function spawnOrb(world) {
  const margin = 90;
  const orb = {
    x: world.random.range(margin, CONFIG.WIDTH - margin),
    y: world.random.range(CONFIG.HUD_HEIGHT + margin, CONFIG.HEIGHT - margin),
    phase: world.random.range(0, TAU),
    driftAngle: world.random.angle(),
    driftSpeed: world.random.range(4, CONFIG.ORB_DRIFT),
    pulse: world.random.range(0.8, 1.2),
  };
  world.orbs.push(orb);
  return orb;
}

export function spawnShard(world) {
  const edge = world.random.int(0, 3);
  const margin = 40;
  let x;
  let y;
  if (edge === 0) { x = world.random.range(0, CONFIG.WIDTH); y = -margin; }
  else if (edge === 1) { x = CONFIG.WIDTH + margin; y = world.random.range(0, CONFIG.HEIGHT); }
  else if (edge === 2) { x = world.random.range(0, CONFIG.WIDTH); y = CONFIG.HEIGHT + margin; }
  else { x = -margin; y = world.random.range(0, CONFIG.HEIGHT); }
  const speed = CONFIG.SHARD_BASE_SPEED + (world.wave - 1) * CONFIG.SHARD_SPEED_PER_WAVE;
  const angleToCentre = Math.atan2(CONFIG.HEIGHT / 2 - y, CONFIG.WIDTH / 2 - x);
  const weaver = world.random.chance(0.45);
  const shard = {
    x,
    y,
    vx: Math.cos(angleToCentre) * speed * world.random.range(0.8, 1.25),
    vy: Math.sin(angleToCentre) * speed * world.random.range(0.8, 1.25),
    radius: world.random.range(15, 26),
    spin: world.random.range(-2.4, 2.4),
    rotation: world.random.angle(),
    kind: weaver ? 'weaver' : 'dart',
    wobblePhase: world.random.range(0, TAU),
    wobbleSpeed: world.random.range(1.5, 3.5),
    minDist: Infinity,
    nearAwarded: false,
    points: world.random.int(3, 6),
  };
  world.shards.push(shard);
  return shard;
}

function addScore(world, base, x, y, label) {
  const gained = Math.round(base * world.multiplier);
  world.score += gained;
  world.floaters.push({ x, y, text: `+${gained}`, label, age: 0 });
  return gained;
}

function bumpCombo(world) {
  world.combo += 1;
  world.comboTimer = CONFIG.COMBO_WINDOW_SECONDS;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  world.multiplier = 1 + Math.min(
    Math.floor(world.combo / CONFIG.COMBO_STEP),
    CONFIG.COMBO_MAX_MULTIPLIER - 1,
  );
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = world.random.angle();
    const v = world.random.range(speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      age: 0,
      life: world.random.range(0.35, 0.8),
      size: world.random.range(1.5, 4),
      color,
    });
  }
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// An orb is "hot" when a shard lurks close: harvesting it pays double.
export function orbIsHot(world, orb) {
  for (const shard of world.shards) {
    if (distance(orb.x, orb.y, shard.x, shard.y) < CONFIG.HOT_ORB_RANGE) return true;
  }
  return false;
}

export function startGame(world) {
  world.state = 'playing';
  world.score = 0;
  world.combo = 0;
  world.bestCombo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.lives = CONFIG.START_LIVES;
  world.orbs = [];
  world.shards = [];
  world.particles = [];
  world.floaters = [];
  world.shardTimer = 1.4;
  world.shakeTimer = 0;
  resetShip(world);
  seedWave(world, 1);
  world.events.push('start');
}

function endGame(world) {
  world.state = 'over';
  world.events.push('over');
  burst(world, world.ship.x, world.ship.y, CONFIG.COLORS.ship, CONFIG.PARTICLE_COUNT_HIT, 260);
}

function loseLife(world) {
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.shakeTimer = CONFIG.SHAKE_SECONDS;
  world.ship.invuln = CONFIG.INVULN_SECONDS;
  burst(world, world.ship.x, world.ship.y, CONFIG.COLORS.shard, CONFIG.PARTICLE_COUNT_HIT, 300);
  world.events.push('hit');
  if (world.lives <= 0) endGame(world);
}

// One fixed step of the simulation. `input` is the object from input.js
// (only thrust/mouse are read); `now` is the game's clock in seconds.
export function updateWorld(world, input, dt, now) {
  world.time += dt;
  if (world.waveBannerTimer > 0) world.waveBannerTimer -= dt;
  if (world.shakeTimer > 0) world.shakeTimer -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }
  for (const star of world.stars) star.twinkle += dt;

  // Particles and floating score text always animate, even on the title.
  for (const p of world.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 1.6 * dt;
    p.vy *= 1 - 1.6 * dt;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);
  for (const f of world.floaters) f.age += dt;
  world.floaters = world.floaters.filter((f) => f.age < CONFIG.FLOATER_SECONDS);

  if (world.state !== 'playing') {
    driftOrbs(world, dt);
    return;
  }

  steerShip(world, input, dt, now);
  driftOrbs(world, dt);
  moveShards(world, dt);
  spawnShards(world, dt);
  collectOrbs(world);
  checkShardHits(world);
  checkWaveClear(world);
}

function steerShip(world, input, dt, now) {
  const ship = world.ship;
  const thrust = input ? input.thrust() : null;
  if (thrust) {
    ship.vx += thrust.x * CONFIG.SHIP_ACCEL * dt;
    ship.vy += thrust.y * CONFIG.SHIP_ACCEL * dt;
    ship.angle = Math.atan2(thrust.y, thrust.x);
  } else if (input && input.mouse && input.mouse.inside && now - input.mouse.movedAt < 1.5) {
    const dx = input.mouse.x - ship.x;
    const dy = input.mouse.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      const pull = Math.min(1, dist / 220);
      ship.vx += (dx / dist) * CONFIG.SHIP_ACCEL * 0.7 * pull * dt;
      ship.vy += (dy / dist) * CONFIG.SHIP_ACCEL * 0.7 * pull * dt;
      ship.angle = Math.atan2(dy, dx);
    }
  }
  const damp = Math.max(0, 1 - CONFIG.SHIP_DAMPING * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * CONFIG.SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * CONFIG.SHIP_MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const margin = CONFIG.SHIP_RADIUS + 4;
  ship.x = Math.max(margin, Math.min(CONFIG.WIDTH - margin, ship.x));
  ship.y = Math.max(CONFIG.HUD_HEIGHT + margin, Math.min(CONFIG.HEIGHT - margin, ship.y));
  if (ship.invuln > 0) ship.invuln -= dt;
  ship.trail.unshift({ x: ship.x, y: ship.y });
  if (ship.trail.length > 14) ship.trail.pop();
}

function driftOrbs(world, dt) {
  for (const orb of world.orbs) {
    orb.phase += dt * 2;
    orb.x += Math.cos(orb.driftAngle) * orb.driftSpeed * dt;
    orb.y += Math.sin(orb.driftAngle) * orb.driftSpeed * dt;
    if (orb.x < 50 || orb.x > CONFIG.WIDTH - 50) orb.driftAngle = Math.PI - orb.driftAngle;
    if (orb.y < CONFIG.HUD_HEIGHT + 50 || orb.y > CONFIG.HEIGHT - 50) orb.driftAngle = -orb.driftAngle;
  }
}

function moveShards(world, dt) {
  const ship = world.ship;
  for (const shard of world.shards) {
    if (shard.kind === 'weaver') {
      shard.wobblePhase += shard.wobbleSpeed * dt;
      const perp = Math.atan2(shard.vy, shard.vx) + Math.PI / 2;
      shard.x += (shard.vx + Math.cos(perp) * Math.sin(shard.wobblePhase) * 70) * dt;
      shard.y += (shard.vy + Math.sin(perp) * Math.sin(shard.wobblePhase) * 70) * dt;
    } else {
      shard.x += shard.vx * dt;
      shard.y += shard.vy * dt;
    }
    shard.rotation += shard.spin * dt;
    const dist = distance(shard.x, shard.y, ship.x, ship.y);
    shard.minDist = Math.min(shard.minDist, dist);
    if (!shard.nearAwarded && shard.minDist < CONFIG.NEAR_MISS_RADIUS && dist > CONFIG.NEAR_MISS_CLEAR) {
      shard.nearAwarded = true;
      bumpCombo(world);
      addScore(world, CONFIG.NEAR_MISS_VALUE, ship.x, ship.y - 30, 'NEAR MISS');
      world.events.push('near');
    }
  }
  world.shards = world.shards.filter(
    (s) => s.x > -80 && s.x < CONFIG.WIDTH + 80 && s.y > -80 && s.y < CONFIG.HEIGHT + 80,
  );
}

function spawnShards(world, dt) {
  world.shardTimer -= dt;
  const interval = Math.max(
    CONFIG.SHARD_SPAWN_MIN,
    CONFIG.SHARD_SPAWN_SECONDS - (world.wave - 1) * 0.22,
  );
  const cap = Math.min(CONFIG.SHARD_MAX_ALIVE, 5 + world.wave * 2);
  if (world.shardTimer <= 0 && world.shards.length < cap) {
    spawnShard(world);
    world.shardTimer = interval * world.random.range(0.7, 1.3);
  }
}

function collectOrbs(world) {
  const ship = world.ship;
  for (let i = world.orbs.length - 1; i >= 0; i--) {
    const orb = world.orbs[i];
    if (distance(orb.x, orb.y, ship.x, ship.y) < CONFIG.ORB_RADIUS + CONFIG.SHIP_RADIUS) {
      const hot = orbIsHot(world, orb);
      bumpCombo(world);
      addScore(world, hot ? CONFIG.HOT_ORB_VALUE : CONFIG.ORB_VALUE, orb.x, orb.y - 18, hot ? 'HOT ORB' : null);
      burst(world, orb.x, orb.y, hot ? CONFIG.COLORS.orbHot : CONFIG.COLORS.orb, CONFIG.PARTICLE_COUNT_PICKUP, 180);
      world.orbs.splice(i, 1);
      world.orbsCollectedThisWave += 1;
      world.events.push(hot ? 'hot' : 'pickup');
      spawnOrb(world);
    }
  }
}

function checkShardHits(world) {
  const ship = world.ship;
  if (ship.invuln > 0) return;
  for (const shard of world.shards) {
    const hitRadius = shard.radius * 0.72 + CONFIG.SHIP_RADIUS * 0.62;
    if (distance(shard.x, shard.y, ship.x, ship.y) < hitRadius) {
      loseLife(world);
      return;
    }
  }
}

function checkWaveClear(world) {
  if (world.orbsCollectedThisWave >= world.orbsNeededThisWave) {
    world.events.push('wave');
    seedWave(world, world.wave + 1);
  }
}
