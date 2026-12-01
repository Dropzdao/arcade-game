// LUMEN DRIFT — deterministic scenes for screenshots. A `?shot=` URL drives
// the game into a fixed, seeded state and freezes it, so the four screenshots
// are real renders of the game's own code, replayable from the same seed.
//
//   ?shot=start&seed=1  — title screen over a calm arena
//   ?shot=play&seed=1   — mid-wave action, ship flying, orbs and shards out
//   ?shot=surge&seed=1  — a crowded later wave with a live combo
//   ?shot=end&seed=1    — game over with a final score on screen
import { CONFIG } from './config.js';
import { createWorld, startGame, spawnShard, updateWorld } from './world.js';

const SHOT_SEED = 1;

// Run the world forward `seconds` of play with a gentle autopilot input so
// the scene looks alive: the ship drifts toward the nearest orb, but veers
// away from any shard closing in, so the shot rarely ends in a crash.
function autopilotInput(world) {
  return {
    thrust() {
      let best = null;
      let bestDist = Infinity;
      for (const orb of world.orbs) {
        const d = Math.hypot(orb.x - world.ship.x, orb.y - world.ship.y);
        if (d < bestDist) {
          bestDist = d;
          best = orb;
        }
      }
      let dx = 0;
      let dy = 0;
      if (best && bestDist > 20) {
        dx += (best.x - world.ship.x) / bestDist;
        dy += (best.y - world.ship.y) / bestDist;
      }
      for (const shard of world.shards) {
        const d = Math.hypot(shard.x - world.ship.x, shard.y - world.ship.y);
        if (d < 150 && d > 1) {
          const push = (150 - d) / 150 * 2.2;
          dx -= ((shard.x - world.ship.x) / d) * push;
          dy -= ((shard.y - world.ship.y) / d) * push;
        }
      }
      const len = Math.hypot(dx, dy);
      if (len < 0.05) return null;
      return { x: dx / len, y: dy / len };
    },
    mouse: { inside: false, movedAt: -Infinity, x: 0, y: 0 },
  };
}

function simulate(world, seconds) {
  const input = autopilotInput(world);
  const step = 1 / 60;
  let elapsed = 0;
  while (elapsed < seconds) {
    updateWorld(world, input, step, world.time);
    elapsed += step;
  }
}

function settleTitle(world) {
  // A calm arena behind the title: a few shards drifting, orbs glowing.
  for (let i = 0; i < 4; i++) spawnShard(world);
  simulate(world, 1.5);
}

function settlePlay(world) {
  startGame(world);
  simulate(world, 6);
  if (world.state !== 'playing') {
    // The autopilot crashed into a shard: rebuild and run a shorter scene.
    const fresh = createWorld(world.seed);
    startGame(fresh);
    simulate(fresh, 3);
    Object.assign(world, fresh);
  }
}

function settleSurge(world) {
  startGame(world);
  // Jump to a later wave, a hot combo and a crowded field.
  world.wave = 4;
  world.score = 12450;
  world.combo = 9;
  world.bestCombo = 9;
  world.multiplier = 3;
  world.comboTimer = CONFIG.COMBO_WINDOW_SECONDS;
  world.orbsCollectedThisWave = 5;
  world.orbsNeededThisWave = 14;
  for (let i = 0; i < 11; i++) spawnShard(world);
  simulate(world, 4);
  if (world.state !== 'playing') {
    // The surge wiped the autopilot out: restore a live crowded scene.
    world.state = 'playing';
    world.lives = 3;
    world.ship.invuln = 1.5;
    world.score = 12450;
    world.combo = 9;
    world.bestCombo = 9;
    world.multiplier = 3;
  }
  // Keep the combo visibly alive for the shot.
  world.comboTimer = CONFIG.COMBO_WINDOW_SECONDS;
}

function settleEnd(world) {
  startGame(world);
  simulate(world, 5);
  world.score = 8730;
  world.bestCombo = 7;
  world.lives = 0;
  world.state = 'over';
  world.time += 0.4;
}

// Build the world for a named shot, or null when the name is unknown.
export function buildShotWorld(kind, seed = SHOT_SEED) {
  const world = createWorld(seed);
  if (kind === 'start') settleTitle(world);
  else if (kind === 'play') settlePlay(world);
  else if (kind === 'surge') settleSurge(world);
  else if (kind === 'end') settleEnd(world);
  else return null;
  return world;
}

// Parse the shot from the page URL; returns null for normal play.
export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') || SHOT_SEED);
  return { kind: shot, seed: Number.isFinite(seed) ? seed : SHOT_SEED };
}
