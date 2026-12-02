// sprites.js — every sprite is drawn from canvas paths, in the game's own
// ember-and-cyan palette. No image files: bold shapes, bright cores, and a
// dark rim so the nearest threat always reads first.

export const COLORS = {
  sky: '#0a0d1d',
  ship: '#39e6ff',
  shipCore: '#e8fbff',
  bullet: '#aef4ff',
  enemyBullet: '#ff9a3c',
  drifter: '#ff7847',
  dart: '#ff4d5e',
  weaver: '#ffb03a',
  bulwark: '#c94dff',
  splitter: '#ff6ec7',
  core: '#ffd94a',
  text: '#f2f6ff',
  dim: '#8fa3c8',
};

// The player's Aegis skiff: a swept cyan dart with a white heart-flame.
export function drawShip(ctx, x, y, shield, blink) {
  ctx.save();
  ctx.translate(x, y);
  if (shield) {
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 217, 74, 0.08)';
    ctx.fill();
  }
  ctx.globalAlpha = blink ? 0.35 : 1;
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
  ctx.strokeStyle = '#0b3550';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -2, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.shipCore;
  ctx.fill();
  // Engine flame, flickering with the tick.
  ctx.beginPath();
  ctx.moveTo(-4, 17);
  ctx.lineTo(0, 24 + Math.sin(performance.now() / 40) * 3);
  ctx.lineTo(4, 17);
  ctx.closePath();
  ctx.fillStyle = '#ffb03a';
  ctx.fill();
  ctx.restore();
}

// A round ember mote that fell off the ash storm; pulses as it sinks.
export function drawDrifter(ctx, e, tick) {
  const pulse = 1 + Math.sin(tick / 9 + e.phase) * 0.12;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(pulse, pulse);
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.drifter;
  ctx.fill();
  ctx.strokeStyle = '#5e1c05';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd9a0';
  ctx.fill();
  ctx.restore();
}

// A cinder dart: a narrow red spike that dives at the player.
export function drawDart(ctx, e) {
  const ang = Math.atan2(e.vy, e.vx) + Math.PI / 2;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(7, 10);
  ctx.lineTo(0, 5);
  ctx.lineTo(-7, 10);
  ctx.closePath();
  ctx.fillStyle = COLORS.dart;
  ctx.fill();
  ctx.strokeStyle = '#57060f';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe3e6';
  ctx.fill();
  ctx.restore();
}

// A weaver: an amber kite that zigzags and spits ash pellets.
export function drawWeaver(ctx, e, tick) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const tilt = Math.sin(tick / 7 + e.phase) * 0.25;
  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(15, 4);
  ctx.lineTo(6, 13);
  ctx.lineTo(-6, 13);
  ctx.lineTo(-15, 4);
  ctx.closePath();
  ctx.fillStyle = COLORS.weaver;
  ctx.fill();
  ctx.strokeStyle = '#5e3a05';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8, 2);
  ctx.lineTo(0, 8);
  ctx.lineTo(8, 2);
  ctx.strokeStyle = '#fff0c9';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

// A bulwark: a heavy violet bastion with a visible hull bar.
export function drawBulwark(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.beginPath();
  ctx.moveTo(-24, -16);
  ctx.lineTo(24, -16);
  ctx.lineTo(30, 6);
  ctx.lineTo(14, 20);
  ctx.lineTo(-14, 20);
  ctx.lineTo(-30, 6);
  ctx.closePath();
  ctx.fillStyle = COLORS.bulwark;
  ctx.fill();
  ctx.strokeStyle = '#2c0a45';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#f3d8ff';
  ctx.fill();
  ctx.restore();
  // Hull bar above the bastion.
  const w = 52;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(e.x - w / 2, e.y - 34, w, 6);
  ctx.fillStyle = '#7dff8a';
  ctx.fillRect(e.x - w / 2, e.y - 34, w * Math.max(0, e.hp / e.maxHp), 6);
}

// A splitter: a pink bloom that bursts into drifter motes when it dies.
export function drawSplitter(ctx, e, tick) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(Math.sin(tick / 11 + e.phase) * 0.3);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.splitter;
    ctx.fill();
    ctx.strokeStyle = '#5e0f3d';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe0f2';
  ctx.fill();
  ctx.restore();
}

// A power core dropped by a bulwark: a gold diamond stamped with its gift.
export function drawCore(ctx, c, tick) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(Math.sin(tick / 10 + c.phase) * 0.2);
  const s = 11 + Math.sin(tick / 6) * 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s, 0);
  ctx.lineTo(0, s);
  ctx.lineTo(-s, 0);
  ctx.closePath();
  ctx.fillStyle = COLORS.core;
  ctx.fill();
  ctx.strokeStyle = '#6b4e00';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#4a3500';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(c.kind[0].toUpperCase(), 0, 1);
  ctx.restore();
}
