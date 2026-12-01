// LUMEN DRIFT — the entry point: owns the canvas, the frame loop and the
// state machine (title → playing → game over). It wires input, world, audio
// and render together, and freezes on a deterministic scene for screenshots.
import { CONFIG } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, startGame, updateWorld } from './world.js';
import { render } from './render.js';
import { buildShotWorld, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.WIDTH;
canvas.height = CONFIG.HEIGHT;

const input = createInput(canvas);
const audio = createAudio();
let world;
let shotMode = false;
let lastTime = performance.now() / 1000;

function bestScoreKey() {
  return 'lumen-drift-best';
}

function readBestScore() {
  try {
    return Number(window.localStorage.getItem(bestScoreKey())) || 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    if (score > readBestScore()) window.localStorage.setItem(bestScoreKey(), String(score));
  } catch {
    // Private mode or blocked storage: the score simply is not kept.
  }
}

// Drain the world's event queue into sounds.
function playEvents() {
  for (const event of world.events.splice(0)) {
    if (event === 'pickup' || event === 'hot') audio.pickup(world.combo);
    else if (event === 'near') audio.nearMiss();
    else if (event === 'hit') audio.hit();
    else if (event === 'wave') audio.waveClear();
    else if (event === 'over') {
      audio.gameOver();
      audio.stopMusic();
      saveBestScore(world.score);
    }
  }
}

function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, Math.max(0, now - lastTime));
  lastTime = now;

  if (world.state === 'title') {
    if (input.wasPressed(' ', 'Enter', 'mouse')) {
      audio.unlock();
      audio.startMusic();
      startGame(world);
    }
  } else if (world.state === 'playing') {
    if (input.wasPressed('m')) audio.toggleMute();
    if (input.wasPressed('p', 'Escape')) {
      world.state = 'paused';
      audio.stopMusic();
    }
  } else if (world.state === 'paused') {
    if (input.wasPressed('p', 'Escape')) {
      world.state = 'playing';
      audio.startMusic();
    }
  } else if (world.state === 'over') {
    if (input.wasPressed('r', 'R', ' ', 'Enter', 'mouse')) {
      audio.unlock();
      audio.startMusic();
      startGame(world);
    }
  }

  // Paused: the world freezes; only the frame is drawn.
  if (world.state !== 'paused') {
    updateWorld(world, input, dt, now);
    playEvents();
  }
  render(ctx, world);
  input.endFrame();
  requestAnimationFrame(frame);
}

function boot() {
  const shot = shotFromUrl();
  if (shot) {
    // Screenshot mode: a fixed seeded scene, one frame, no loop.
    const shotWorld = buildShotWorld(shot.kind, shot.seed);
    if (shotWorld) {
      world = shotWorld;
      shotMode = true;
      render(ctx, world);
      document.title = `LUMEN DRIFT — ${shot.kind}`;
      return;
    }
  }
  world = createWorld((Date.now() % 2147483647) || 1);
  requestAnimationFrame(frame);
}

// A tiny read-only handle for automated play-testing (and nothing else).
window.LUMEN = {
  get world() {
    return world;
  },
  get shotMode() {
    return shotMode;
  },
};

boot();
