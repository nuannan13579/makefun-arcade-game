// hud.js — everything that is not a sprite: the ash-fall backdrop, the HUD
// (score across the top, wave at the left, lives in the right corner, the
// graze multiplier under the score), wave banners, the title screen and the
// game-over screen with the final score.

import { COLORS, drawShip } from './sprites.js';
import { VIEW_W, VIEW_H } from './world.js';

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// Drifting ash motes and far cinder spires: two parallax layers, all seeded.
export function drawBackdrop(ctx, rng, tick) {
  ctx.fillStyle = COLORS.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Distant spires.
  ctx.fillStyle = '#11162e';
  for (let i = 0; i < 7; i++) {
    const x = i * 150 + 30;
    const h = 90 + ((i * 67) % 120);
    ctx.beginPath();
    ctx.moveTo(x - 46, VIEW_H);
    ctx.lineTo(x, VIEW_H - h);
    ctx.lineTo(x + 46, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }
  // The heart-flame glow at the city's heart, bottom centre.
  const glow = ctx.createRadialGradient(VIEW_W / 2, VIEW_H + 40, 10, VIEW_W / 2, VIEW_H + 40, 340);
  glow.addColorStop(0, 'rgba(255, 150, 50, 0.35)');
  glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, VIEW_H - 340, VIEW_W, 340);
  // Falling ash, two speeds.
  for (let i = 0; i < 46; i++) {
    const speed = i % 3 === 0 ? 1.7 : 0.8;
    const x = (i * 173 + ((tick * speed) % 61)) % VIEW_W;
    const y = (i * 97 + tick * speed) % VIEW_H;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 170, 90, 0.8)' : 'rgba(190, 200, 220, 0.4)';
    ctx.fillRect(x, y, 3, 3);
  }
  void rng;
}

export function drawHud(ctx, world, hiScore) {
  // Score across the top, wave at the left, lives in the right corner.
  text(ctx, `SCORE ${world.score.toLocaleString('en-US')}`, VIEW_W / 2, 26, 26, COLORS.text);
  text(ctx, `HI ${Math.max(hiScore, world.score).toLocaleString('en-US')}`, VIEW_W / 2, 54, 14, COLORS.dim);
  text(ctx, `WAVE ${world.wave}`, 18, 28, 22, COLORS.text, 'left');
  if (world.multiplier > 1) {
    text(ctx, `GRAZE x${world.multiplier.toFixed(2).replace(/\.?0+$/, '')}`, VIEW_W / 2, 80, 16, '#ffd94a');
  }
  // Lives as little skiffs in the top-right corner.
  for (let i = 0; i < world.lives; i++) {
    ctx.save();
    ctx.translate(VIEW_W - 34 - i * 38, 30);
    ctx.scale(0.62, 0.62);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(6, 2);
    ctx.lineTo(17, 12);
    ctx.lineTo(7, 10);
    ctx.lineTo(4, 16);
    ctx.lineTo(-4, 16);
    ctx.lineTo(-7, 10);
    ctx.lineTo(-17, 12);
    ctx.lineTo(-6, 2);
    ctx.closePath();
    ctx.fillStyle = COLORS.ship;
    ctx.fill();
    ctx.restore();
  }
  text(ctx, `LIVES`, VIEW_W - 18, 58, 12, COLORS.dim, 'right');
  // Active power and its remaining time.
  if (world.power.kind && world.tick < world.power.until) {
    const label = world.power.kind === 'shield' ? 'AEGIS SHIELD' : world.power.kind === 'spread' ? 'TRIPLE CANNONS' : 'RAPID FIRE';
    const secs = world.power.until === Infinity ? '' : ` ${Math.ceil((world.power.until - world.tick) / 60)}s`;
    text(ctx, label + secs, 18, 58, 14, COLORS.core, 'left');
  }
  // Centre announcements (wave titles, power pickups, hull breaches).
  if (world.tick < world.announceUntil && world.announce) {
    const left = world.announceUntil - world.tick;
    ctx.globalAlpha = Math.min(1, left / 25);
    text(ctx, world.announce, VIEW_W / 2, 150, 30, '#ffe9c9');
    ctx.globalAlpha = 1;
  }
}

export function drawTitle(ctx, world, tick, hiScore) {
  drawBackdrop(ctx, null, tick);
  // A lone skiff circles the heart-flame on the title screen.
  const cx = VIEW_W / 2 + Math.cos(tick / 50) * 150;
  const cy = 470 + Math.sin(tick / 50) * 26;
  drawShip(ctx, cx, cy, false, false);
  text(ctx, 'EMBERFALL', VIEW_W / 2, 170, 92, '#ffb03a');
  text(ctx, 'THE LAST SKIFF OF EMBERHOLD', VIEW_W / 2, 232, 22, COLORS.text);
  text(ctx, 'Cinder wraiths rain from the ash sky to snuff the heart-flame.', VIEW_W / 2, 300, 19, COLORS.dim, 'center', 'normal');
  text(ctx, 'Hold the line. Skim their fire to feed your graze multiplier.', VIEW_W / 2, 330, 19, COLORS.dim, 'center', 'normal');
  text(ctx, 'ARROWS / WASD / MOUSE — MOVE      SPACE / CLICK — FIRE', VIEW_W / 2, 392, 18, COLORS.text);
  text(ctx, 'GOLD CORES GRANT TRIPLE CANNONS, RAPID FIRE OR AN AEGIS SHIELD', VIEW_W / 2, 420, 15, COLORS.core);
  if (Math.floor(tick / 32) % 2 === 0) {
    text(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', VIEW_W / 2, 560, 26, '#7dff8a');
  }
  if (hiScore > 0) text(ctx, `BEST SORTIE — ${hiScore.toLocaleString('en-US')}`, VIEW_W / 2, 610, 17, COLORS.dim);
  text(ctx, 'M — SOUND ON/OFF', VIEW_W / 2, 676, 13, COLORS.dim);
}

export function drawGameOver(ctx, world, tick, hiScore) {
  ctx.fillStyle = 'rgba(5, 6, 14, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'THE FLAME GOES DARK', VIEW_W / 2, 190, 52, '#ff4d5e');
  text(ctx, 'GAME OVER', VIEW_W / 2, 252, 30, COLORS.text);
  text(ctx, `FINAL SCORE  ${world.score.toLocaleString('en-US')}`, VIEW_W / 2, 330, 34, '#ffd94a');
  text(ctx, `WAVES HELD  ${world.wave}        WRAITHS DOWN  ${world.kills}`, VIEW_W / 2, 384, 20, COLORS.text);
  text(ctx, `BEST GRAZE MULTIPLIER  x${world.bestMultiplier.toFixed(2).replace(/\.?0+$/, '')}        GRAZES  ${world.grazeTotal}`, VIEW_W / 2, 420, 20, COLORS.text);
  if (world.downBy) text(ctx, `LAST HULL BREACH — ${world.downBy}`, VIEW_W / 2, 462, 16, COLORS.dim);
  if (world.score >= hiScore && world.score > 0) text(ctx, 'NEW BEST SORTIE!', VIEW_W / 2, 500, 20, '#7dff8a');
  if (Math.floor(tick / 32) % 2 === 0) {
    text(ctx, 'PRESS ENTER — FLY AGAIN', VIEW_W / 2, 566, 24, '#7dff8a');
  }
}
