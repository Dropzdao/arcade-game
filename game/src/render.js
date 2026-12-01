// LUMEN DRIFT — everything the player sees: the neon arena, the skiff, the
// orbs and shards, the particles, and the HUD (score top centre, lives top
// left, wave top right) plus the title and game-over overlays. All art is
// drawn with canvas paths; there are no image assets.
import { CONFIG } from './config.js';
import { orbIsHot } from './world.js';

const TAU = Math.PI * 2;

export function render(ctx, world) {
  ctx.save();
  if (world.shakeTimer > 0) {
    const mag = CONFIG.SHAKE_PIXELS * (world.shakeTimer / CONFIG.SHAKE_SECONDS);
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }
  drawBackground(ctx, world);
  drawOrbs(ctx, world);
  drawShards(ctx, world);
  drawParticles(ctx, world);
  if (world.state !== 'over') drawShip(ctx, world);
  drawFloaters(ctx, world);
  ctx.restore();
  drawHud(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'paused') drawPaused(ctx, world);
  if (world.state === 'over') drawGameOver(ctx, world);
  if (world.state === 'playing' && world.waveBannerTimer > 0) drawWaveBanner(ctx, world);
}

function drawBackground(ctx, world) {
  const { WIDTH, HEIGHT } = CONFIG;
  const grad = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 80, WIDTH / 2, HEIGHT / 2, 900);
  grad.addColorStop(0, '#0a0a28');
  grad.addColorStop(1, CONFIG.COLORS.background);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = CONFIG.COLORS.grid;
  ctx.lineWidth = 1;
  for (let x = 0; x <= WIDTH; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, CONFIG.HUD_HEIGHT);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }
  for (let y = CONFIG.HUD_HEIGHT; y <= HEIGHT; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  for (const star of world.stars) {
    const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(star.twinkle * 2));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = CONFIG.COLORS.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, world) {
  const ship = world.ship;
  if (ship.invuln > 0 && Math.floor(world.time * 14) % 2 === 0) return; // blink while invulnerable
  const { COLORS } = CONFIG;

  // Engine trail: fading dots along the recent path.
  for (let i = 0; i < ship.trail.length; i++) {
    const point = ship.trail[i];
    const fade = 1 - i / ship.trail.length;
    ctx.globalAlpha = fade * 0.5;
    ctx.fillStyle = COLORS.ship;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 3 + fade * 5, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Engine flame, flickering with speed.
  const speed = Math.hypot(ship.vx, ship.vy);
  const flame = 10 + Math.min(speed / 40, 14) + Math.sin(world.time * 40) * 2;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.fillStyle = COLORS.flame;
  ctx.beginPath();
  ctx.moveTo(-14, -5);
  ctx.lineTo(-14 - flame, 0);
  ctx.lineTo(-14, 5);
  ctx.closePath();
  ctx.fill();

  // The skiff: a sleek arrow with a glowing hull and bright core.
  ctx.shadowColor = COLORS.ship;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.ship;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-14, -13);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-14, 13);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.shipCore;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-8, -6);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-8, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawOrbs(ctx, world) {
  const { COLORS } = CONFIG;
  for (const orb of world.orbs) {
    const hot = orbIsHot(world, orb);
    const pulse = 1 + Math.sin(orb.phase) * 0.18;
    const radius = CONFIG.ORB_RADIUS * orb.pulse * pulse;
    const color = hot ? COLORS.orbHot : COLORS.orb;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = COLORS.orbRing;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, radius + 9, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, radius, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(orb.x - radius * 0.3, orb.y - radius * 0.3, radius * 0.32, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function shardPath(ctx, x, y, radius, rotation, points) {
  ctx.beginPath();
  for (let i = 0; i < points; i++) {
    const angle = rotation + (i / points) * TAU;
    const r = radius * (i % 2 === 0 ? 1 : 0.62);
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawShards(ctx, world) {
  const { COLORS } = CONFIG;
  for (const shard of world.shards) {
    ctx.save();
    ctx.shadowColor = COLORS.shard;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.shard;
    shardPath(ctx, shard.x, shard.y, shard.radius, shard.rotation, shard.points);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.shardCore;
    shardPath(ctx, shard.x, shard.y, shard.radius * 0.45, -shard.rotation * 1.4, shard.points);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const fade = 1 - p.age / p.life;
    ctx.globalAlpha = fade;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * fade + 0.5, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  for (const f of world.floaters) {
    const fade = 1 - f.age / CONFIG.FLOATER_SECONDS;
    ctx.globalAlpha = fade;
    ctx.fillStyle = f.label ? CONFIG.COLORS.gold : CONFIG.COLORS.text;
    const rise = (f.age / CONFIG.FLOATER_SECONDS) * CONFIG.FLOATER_RISE;
    ctx.fillText(f.text, f.x, f.y - rise);
    if (f.label) {
      ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(f.label, f.x, f.y - rise + 16);
      ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    }
  }
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5c7a' : 'rgba(255, 92, 122, 0.18)';
  ctx.shadowColor = '#ff5c7a';
  ctx.shadowBlur = filled ? 10 : 0;
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  const { COLORS, WIDTH } = CONFIG;
  ctx.save();
  ctx.fillStyle = 'rgba(5, 5, 16, 0.72)';
  ctx.fillRect(0, 0, WIDTH, CONFIG.HUD_HEIGHT);
  ctx.strokeStyle = 'rgba(125, 249, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, CONFIG.HUD_HEIGHT);
  ctx.lineTo(WIDTH, CONFIG.HUD_HEIGHT);
  ctx.stroke();

  // Lives: hearts in the top-left corner.
  for (let i = 0; i < CONFIG.START_LIVES; i++) {
    drawHeart(ctx, 34 + i * 34, 32, 22, i < world.lives);
  }

  // Score: big and centred at the top.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = COLORS.ship;
  ctx.shadowBlur = 12;
  ctx.fillText(String(world.score).padStart(6, '0'), WIDTH / 2, 42);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('S C O R E', WIDTH / 2, 58);

  // Combo multiplier, under the score while it lasts — only mid-game.
  if (world.state === 'playing' && world.multiplier > 1) {
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(`COMBO x${world.multiplier}`, WIDTH / 2, 82);
  }

  // Wave number, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, WIDTH - 28, 40);
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText(`${world.orbsCollectedThisWave} / ${world.orbsNeededThisWave} ORBS`, WIDTH - 28, 58);
  ctx.restore();
}

function drawWaveBanner(ctx, world) {
  const alpha = Math.min(1, world.waveBannerTimer / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = CONFIG.COLORS.ship;
  ctx.font = 'bold 54px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = CONFIG.COLORS.ship;
  ctx.shadowBlur = 24;
  ctx.fillText(`WAVE ${world.wave}`, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 40);
  ctx.restore();
}

function neonTitle(ctx, text, x, y, size, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `bold ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.shadowColor = color;
  ctx.shadowBlur = 30;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.85;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawTitle(ctx, world) {
  const { COLORS, WIDTH, HEIGHT } = CONFIG;
  ctx.save();
  ctx.fillStyle = 'rgba(5, 5, 16, 0.45)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  neonTitle(ctx, 'LUMEN DRIFT', WIDTH / 2, 250, 84, COLORS.ship);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = '22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Pilot your light-skiff through the void. Harvest lumen. Dodge the shards.', WIDTH / 2, 300);
  ctx.fillStyle = COLORS.orb;
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS or MOUSE to fly  •  Gold orbs near shards pay double', WIDTH / 2, 348);
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Chain pickups to raise your combo — a near miss feeds it too.', WIDTH / 2, 378);
  const blink = 0.55 + 0.45 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('CLICK or press SPACE to launch', WIDTH / 2, 470);
  ctx.restore();
}

function drawPaused(ctx, world) {
  const { COLORS, WIDTH, HEIGHT } = CONFIG;
  ctx.save();
  ctx.fillStyle = CONFIG.PAUSE_DIM;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  neonTitle(ctx, 'PAUSED', WIDTH / 2, HEIGHT / 2 - 10, 64, COLORS.ship);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press P to keep flying', WIDTH / 2, HEIGHT / 2 + 40);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  const { COLORS, WIDTH, HEIGHT } = CONFIG;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 2, 8, 0.62)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  neonTitle(ctx, 'GAME OVER', WIDTH / 2, 250, 76, COLORS.danger);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dimText;
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('F I N A L   S C O R E', WIDTH / 2, 310);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 72px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = COLORS.ship;
  ctx.shadowBlur = 20;
  ctx.fillText(String(world.score), WIDTH / 2, 390);
  ctx.shadowBlur = 0;
  ctx.font = '22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`Wave reached: ${world.wave}    •    Best combo: x${world.bestCombo}`, WIDTH / 2, 448);
  const blink = 0.55 + 0.45 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press R or CLICK to fly again', WIDTH / 2, 520);
  ctx.restore();
}
