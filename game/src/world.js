// world.js — the whole simulation: the skiff, its shots, the falling wraiths,
// collisions, graze scoring, power cores and wave flow. One tick is one call
// to update(); nothing here reads the clock, so a seeded run is reproducible.

import { buildWave, enemyStats } from './waves.js';

export const VIEW_W = 960;
export const VIEW_H = 720;

const GRAZE_RADIUS = 30;      // close enough to taste the heat
const PLAYER_RADIUS = 11;
const CORE_KINDS = ['spread', 'rapid', 'shield'];

export class World {
  constructor(rng, audio) {
    this.rng = rng;
    this.audio = audio;
    this.reset();
  }

  reset() {
    this.tick = 0;
    this.score = 0;
    this.lives = 3;
    this.wave = 0;
    this.multiplier = 1;
    this.bestMultiplier = 1;
    this.grazeTotal = 0;
    this.kills = 0;
    this.downBy = '';
    this.player = { x: VIEW_W / 2, y: VIEW_H - 90, alive: true, invulnUntil: 0, fireAt: 0 };
    this.power = { kind: null, until: 0 };
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.particles = [];
    this.popups = [];
    this.cores = [];
    this.announce = '';
    this.announceUntil = 0;
    this.phase = 'intro'; // intro -> active -> clear -> intro ... -> over
    this.phaseAt = 0;
    this.schedule = [];
    this.startWave(1);
  }

  startWave(n) {
    this.wave = n;
    const { events } = buildWave(n, this.rng);
    this.schedule = events;
    this.phase = 'intro';
    this.phaseAt = this.tick;
    this.announce = n === 1 ? 'WAVE 1 — THE ASH FALLS' : `WAVE ${n} — THE ASH THICKENS`;
    this.announceUntil = this.tick + 130;
    if (n > 1) this.audio.waveHorn();
  }

  announceText(text, ticks = 110) {
    this.announce = text;
    this.announceUntil = this.tick + ticks;
  }

  fireRate() {
    return this.power.kind === 'rapid' && this.tick < this.power.until ? 6 : 10;
  }

  shoot() {
    const p = this.player;
    const spread = this.power.kind === 'spread' && this.tick < this.power.until;
    const mk = (vx) => ({ x: p.x, y: p.y - 16, vx, vy: -11, r: 4 });
    this.bullets.push(mk(0));
    if (spread) {
      this.bullets.push(mk(-2.6), mk(2.6));
    }
    this.audio.shoot();
  }

  spawnEnemy(kind, x) {
    const st = enemyStats(kind, this.wave);
    const e = {
      kind, x, y: -30, hp: st.hp, maxHp: st.hp, r: st.r, speed: st.speed,
      score: st.score, phase: this.rng.range(0, Math.PI * 2), age: 0,
      vx: 0, vy: st.speed, shootAt: this.tick + this.rng.int(90, 200), grazed: false,
    };
    if (kind === 'dart') {
      // Darts dive at where the player is right now — dodge after they commit.
      const p = this.player;
      const dx = p.x - x;
      const dy = p.y + 30;
      const len = Math.hypot(dx, dy) || 1;
      e.vx = (dx / len) * st.speed;
      e.vy = (dy / len) * st.speed;
    }
    this.enemies.push(e);
  }

  burst(x, y, color, count, speed = 3.4) {
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const v = this.rng.range(0.4, speed);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: this.rng.int(16, 34), color, size: this.rng.range(2, 4.5),
      });
    }
  }

  killEnemy(e) {
    this.kills++;
    const gained = Math.round(e.score * this.multiplier);
    this.score += gained;
    // A floating score popup where the wraith fell: the kill pays visibly.
    this.popups.push({ x: e.x, y: e.y, text: `+${gained}`, life: 42 });
    this.burst(e.x, e.y, '#ffb03a', e.kind === 'bulwark' ? 30 : 12);
    this.audio.enemyDown();
    if (e.kind === 'splitter') {
      for (let i = 0; i < 3; i++) {
        const m = {
          kind: 'drifter', x: e.x + (i - 1) * 22, y: e.y + 6, hp: 1, maxHp: 1, r: 14,
          speed: 1.3, score: 10, phase: this.rng.range(0, 6), age: 0,
          vx: (i - 1) * 0.7, vy: 1.3, shootAt: Infinity, grazed: false,
        };
        this.enemies.push(m);
      }
    }
    if (e.kind === 'bulwark' || this.rng.chance(0.05)) {
      this.cores.push({
        x: e.x, y: e.y, vy: 1.6, kind: this.rng.pick(CORE_KINDS),
        phase: this.rng.range(0, 6),
      });
    }
  }

  hurtPlayer(byKind) {
    const p = this.player;
    if (this.power.kind === 'shield' && this.tick < this.power.until) {
      this.power = { kind: null, until: 0 };
      p.invulnUntil = this.tick + 90;
      this.announceText('AEGIS SHIELD SPENT — HULL INTACT', 90);
      this.burst(p.x, p.y, '#ffd94a', 16);
      return;
    }
    this.lives--;
    this.downBy = byKind;
    this.multiplier = 1;
    this.burst(p.x, p.y, '#39e6ff', 34, 4.4);
    this.audio.playerDown();
    if (this.lives <= 0) {
      p.alive = false;
      this.phase = 'over';
      this.phaseAt = this.tick;
      this.audio.gameOver();
    } else {
      p.alive = false;
      p.respawnAt = this.tick + 70;
      this.announceText(`HULL BREACH — DOWNED BY ${byKind}`, 100);
    }
  }

  update(input) {
    this.tick++;
    const p = this.player;

    // --- wave flow -------------------------------------------------------
    if (this.phase === 'intro' && this.tick - this.phaseAt > 80) this.phase = 'active';
    if (this.phase === 'active') {
      // Spawn events are timed from the wave's first active tick.
      const waveTick = this.tick - this.waveStartTick();
      while (this.schedule.length && this.schedule[0].at <= waveTick) {
        const ev = this.schedule.shift();
        this.spawnEnemy(ev.kind, ev.x);
      }
      if (!this.schedule.length && !this.enemies.length) {
        this.phase = 'clear';
        this.phaseAt = this.tick;
        this.score += 100 * this.wave;
        this.announceText(`WAVE ${this.wave} HELD — +${100 * this.wave} BONUS`, 120);
      }
    } else if (this.phase === 'clear' && this.tick - this.phaseAt > 110) {
      this.startWave(this.wave + 1);
    }

    // --- player ----------------------------------------------------------
    if (!p.alive && this.phase !== 'over' && this.tick >= (p.respawnAt || 0)) {
      p.alive = true;
      p.x = VIEW_W / 2;
      p.y = VIEW_H - 90;
      p.invulnUntil = this.tick + 120;
    }
    if (p.alive) {
      const ax = input.axis();
      const speed = 5.6;
      p.x += ax.x * speed;
      p.y += ax.y * speed;
      if (input.mouse.seen && (ax.x === 0 && ax.y === 0)) {
        // Mouse steers when no key is held: chase the pointer, capped speed.
        const dx = input.mouse.x - p.x;
        const dy = input.mouse.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 4) {
          const step = Math.min(d, 9);
          p.x += (dx / d) * step;
          p.y += (dy / d) * step;
        }
      }
      p.x = Math.max(20, Math.min(VIEW_W - 20, p.x));
      p.y = Math.max(240, Math.min(VIEW_H - 24, p.y));
      if (input.firing() && this.tick >= p.fireAt) {
        this.shoot();
        p.fireAt = this.tick + this.fireRate();
      }
    }

    // --- bullets ---------------------------------------------------------
    for (const b of this.bullets) { b.x += b.vx; b.y += b.vy; }
    this.bullets = this.bullets.filter((b) => b.y > -20 && b.x > -20 && b.x < VIEW_W + 20);
    for (const b of this.enemyBullets) { b.x += b.vx; b.y += b.vy; }
    this.enemyBullets = this.enemyBullets.filter(
      (b) => b.y < VIEW_H + 20 && b.y > -20 && b.x > -20 && b.x < VIEW_W + 20,
    );

    // --- enemies ---------------------------------------------------------
    for (const e of this.enemies) {
      e.age++;
      if (e.kind === 'drifter') {
        e.y += e.speed;
        e.x += Math.sin(this.tick / 26 + e.phase) * 0.8 + (e.vx || 0);
      } else if (e.kind === 'dart') {
        e.x += e.vx;
        e.y += e.vy;
      } else if (e.kind === 'weaver') {
        e.y += e.speed;
        e.x += Math.sin(this.tick / 16 + e.phase) * 2.4;
        if (this.tick >= e.shootAt && e.y > 30 && e.y < VIEW_H - 260) {
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          const len = Math.hypot(dx, dy) || 1;
          this.enemyBullets.push({ x: e.x, y: e.y + 12, vx: (dx / len) * 3.4, vy: (dy / len) * 3.4, r: 5 });
          e.shootAt = this.tick + this.rng.int(130, 220);
        }
      } else if (e.kind === 'splitter') {
        e.y += e.speed;
        e.x += Math.sin(this.tick / 30 + e.phase) * 1.1;
      } else if (e.kind === 'bulwark') {
        e.y += e.speed;
        if (e.y > 130) e.y = 130 + Math.sin(this.tick / 40 + e.phase) * 8;
        if (this.tick % 50 === 0 && e.y > 60) {
          for (const off of [-1, 0, 1]) {
            this.enemyBullets.push({ x: e.x, y: e.y + 18, vx: off * 1.1, vy: 3.1, r: 5 });
          }
        }
      }
      // Graze: once per enemy, skimming the hull feeds the multiplier.
      if (p.alive && !e.grazed && this.tick >= p.invulnUntil) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < GRAZE_RADIUS + e.r && d > e.r + PLAYER_RADIUS) {
          e.grazed = true;
          this.grazeTotal++;
          this.multiplier = Math.min(5, this.multiplier + 0.25);
          this.bestMultiplier = Math.max(this.bestMultiplier, this.multiplier);
          this.score += 5;
          this.audio.graze();
        }
      }
    }
    this.enemies = this.enemies.filter((e) => e.y < VIEW_H + 50 && e.x > -60 && e.x < VIEW_W + 60);

    // --- cores -----------------------------------------------------------
    for (const c of this.cores) c.y += c.vy;
    this.cores = this.cores.filter((c) => c.y < VIEW_H + 30);

    // --- collisions ------------------------------------------------------
    for (const b of [...this.bullets]) {
      for (const e of [...this.enemies]) {
        if (Math.abs(b.x - e.x) < e.r + b.r && Math.abs(b.y - e.y) < e.r + b.r) {
          this.bullets.splice(this.bullets.indexOf(b), 1);
          e.hp--;
          this.audio.enemyHit();
          if (e.hp <= 0) {
            this.enemies.splice(this.enemies.indexOf(e), 1);
            this.killEnemy(e);
          }
          break;
        }
      }
    }
    if (p.alive && this.tick >= p.invulnUntil) {
      for (const e of this.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + PLAYER_RADIUS) {
          this.enemies.splice(this.enemies.indexOf(e), 1);
          this.burst(e.x, e.y, '#ff7847', 14);
          this.hurtPlayer(e.kind.toUpperCase());
          break;
        }
      }
      if (p.alive) {
        for (const b of [...this.enemyBullets]) {
          if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + PLAYER_RADIUS) {
            this.enemyBullets.splice(this.enemyBullets.indexOf(b), 1);
            this.hurtPlayer('ASH PELLET');
            break;
          }
        }
      }
    }
    if (p.alive) {
      for (const c of [...this.cores]) {
        if (Math.hypot(c.x - p.x, c.y - p.y) < 30) {
          this.cores.splice(this.cores.indexOf(c), 1);
          if (c.kind === 'shield') this.power = { kind: 'shield', until: Infinity };
          else this.power = { kind: c.kind, until: this.tick + 60 * 12 };
          this.announceText(
            c.kind === 'spread' ? 'POWER CORE — TRIPLE CANNONS' : c.kind === 'rapid' ? 'POWER CORE — RAPID FIRE' : 'POWER CORE — AEGIS SHIELD',
            90,
          );
          this.audio.pickup();
        }
      }
    }

    // --- score popups ------------------------------------------------------
    for (const pp of this.popups) {
      pp.y -= 0.9;
      pp.life--;
    }
    this.popups = this.popups.filter((pp) => pp.life > 0);

    // --- particles -------------------------------------------------------
    for (const pt of this.particles) {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.life--;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  waveStartTick() {
    // Active phase began 80 ticks after phaseAt of the intro.
    return this.phaseAt + 80;
  }
}
