// render.js — paints one frame of the battle: backdrop, cores, wraiths,
// shots, particles and the skiff, then the HUD on top.

import { COLORS, drawShip, drawDrifter, drawDart, drawWeaver, drawBulwark, drawSplitter, drawCore } from './sprites.js';
import { drawBackdrop, drawHud } from './hud.js';

const ENEMY_DRAW = {
  drifter: (ctx, e, tick) => drawDrifter(ctx, e, tick),
  dart: (ctx, e) => drawDart(ctx, e),
  weaver: (ctx, e, tick) => drawWeaver(ctx, e, tick),
  bulwark: (ctx, e) => drawBulwark(ctx, e),
  splitter: (ctx, e, tick) => drawSplitter(ctx, e, tick),
};

export function drawBattle(ctx, world, hiScore) {
  drawBackdrop(ctx, null, world.tick);

  for (const c of world.cores) drawCore(ctx, c, world.tick);

  for (const e of world.enemies) ENEMY_DRAW[e.kind](ctx, e, world.tick);

  // Player shots: bright cyan bolts. Enemy ash pellets: orange orbs.
  ctx.fillStyle = COLORS.bullet;
  for (const b of world.bullets) {
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, 3.2, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const b of world.enemyBullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.enemyBullet;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3d6';
    ctx.fill();
  }

  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / 30);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // Score popups float up from each kill.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pp of world.popups) {
    ctx.globalAlpha = Math.min(1, pp.life / 22);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.globalAlpha = 1;

  const p = world.player;
  if (p.alive) {
    const blink = world.tick < p.invulnUntil && Math.floor(world.tick / 5) % 2 === 0;
    const shield = world.power.kind === 'shield';
    drawShip(ctx, p.x, p.y, shield, blink);
  }

  drawHud(ctx, world, hiScore);
}
