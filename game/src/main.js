// main.js — boot, the title/play/game-over state machine, and the fixed-step
// loop (60 ticks a second, however the display refreshes). It also stages the
// deterministic ?shot= scenes the screenshots are taken from: ?shot=title,
// ?shot=battle, ?shot=storm and ?shot=end, each with &seed=N.

import { makeRng } from './rng.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { World, VIEW_W, VIEW_H } from './world.js';
import { drawBattle } from './render.js';
import { drawTitle, drawGameOver } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const status = document.getElementById('status');
const say = (msg) => { if (status) status.textContent = msg; };

const audio = createAudio();
const silentAudio = { // staging must not touch the real audio device
  shoot() {}, enemyHit() {}, enemyDown() {}, graze() {}, pickup() {},
  playerDown() {}, waveHorn() {}, gameOver() {},
};

let hiScore = 0;
let screen = 'title';
let titleTick = 0;
let world = new World(makeRng((Math.random() * 1e9) | 0), audio);
const input = createInput(canvas);

// --- screenshot staging -----------------------------------------------------

function autopilot(w) {
  return {
    axis() {
      const p = w.player;
      let target = null;
      let best = Infinity;
      for (const e of w.enemies) {
        // Hunt what is low and close; otherwise drift back to mid-field.
        const d = Math.abs(e.x - p.x) + Math.abs(e.y - p.y) * 0.4;
        if (d < best) { best = d; target = e; }
      }
      let x = 0;
      const goalX = target ? target.x : 480;
      if (goalX > p.x + 10) x = 1;
      else if (goalX < p.x - 10) x = -1;
      return { x, y: 0 };
    },
    mouse: { seen: false, x: 0, y: 0, down: false },
    firing: () => true,
    tapped: () => false,
    endTick() {},
  };
}

function stageBattle(seed, wave, ticks) {
  const w = new World(makeRng(seed), silentAudio);
  w.startWave(wave);
  w.phase = 'active';
  w.phaseAt = w.tick - 80;
  const pilot = autopilot(w);
  for (let i = 0; i < ticks; i++) {
    w.player.invulnUntil = w.tick + 2; // staging flies a charmed skiff
    w.update(pilot);
  }
  w.player.invulnUntil = 0;
  return w;
}

// Hand-place a few wraiths, pellets and a falling core so the frozen frame
// shows the game's full vocabulary at once, wherever the simulation stopped.
function dressScene(w, extras) {
  for (const [kind, x, y] of extras) {
    w.spawnEnemy(kind, x);
    const e = w.enemies[w.enemies.length - 1];
    e.y = y;
  }
  w.enemyBullets.push(
    { x: w.player.x - 90, y: w.player.y - 150, vx: 0.6, vy: 3.1, r: 5 },
    { x: w.player.x + 120, y: w.player.y - 210, vx: -0.4, vy: 3.1, r: 5 },
  );
  w.cores.push({ x: w.player.x + 170, y: w.player.y - 260, vy: 1.6, kind: 'spread', phase: 1 });
  w.popups.push({ x: w.player.x - 40, y: w.player.y - 190, text: '+75', life: 40 });
}

function stageShot(name, seed) {
  if (name === 'title') {
    screen = 'title';
    titleTick = 140; // a blink phase where the launch prompt is lit
    return;
  }
  if (name === 'battle') {
    world = stageBattle(seed, 3, 300);
    world.score = 4860;
    world.lives = 2;
    world.multiplier = 2.25;
    dressScene(world, [
      ['drifter', 300, 150], ['drifter', 660, 110], ['weaver', 520, 230],
      ['dart', 760, 300], ['splitter', 210, 330],
    ]);
    screen = 'play';
    return;
  }
  if (name === 'storm') {
    world = stageBattle(seed, 7, 380);
    world.score = 21930;
    world.lives = 1;
    world.multiplier = 3.5;
    world.power = { kind: 'spread', until: world.tick + 9999 };
    dressScene(world, [
      ['bulwark', 480, 120], ['weaver', 240, 260], ['splitter', 700, 210],
      ['drifter', 590, 330], ['dart', 150, 380],
    ]);
    screen = 'play';
    return;
  }
  // end: a finished sortie, staged on the game-over screen.
  world = stageBattle(seed, 8, 300);
  world.score = 38920;
  world.kills = 214;
  world.grazeTotal = 63;
  world.bestMultiplier = 4.25;
  world.downBy = 'CINDER DART';
  world.lives = 0;
  world.phase = 'over';
  world.player.alive = false; // the skiff is gone; only its score remains
  world.tick = 1280; // a blink phase where the fly-again prompt is lit
  hiScore = 41200;
  screen = 'over';
}

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) stageShot(shotName, Number(params.get('seed') || 1));

// --- run control --------------------------------------------------------------

function startRun() {
  world = new World(makeRng((Math.random() * 1e9) | 0), audio);
  screen = 'play';
  say('Sortie launched. Wave 1.');
}

window.addEventListener('keydown', () => audio.unlock(), { once: true });
canvas.addEventListener('pointerdown', () => audio.unlock(), { once: true });

function step() {
  if (input.tapped('KeyM')) {
    say(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
  }
  if (screen === 'title') {
    titleTick++;
    if (input.tapped('Enter') || input.mouse.down) startRun();
  } else if (screen === 'play') {
    world.update(input);
    if (world.phase === 'over') {
      hiScore = Math.max(hiScore, world.score);
      screen = 'over';
      say(`Game over. Final score ${world.score}.`);
    }
  } else if (screen === 'over') {
    if (input.tapped('Enter')) startRun();
  }
  input.endTick();
}

function frame() {
  if (screen === 'title') drawTitle(ctx, world, titleTick, hiScore);
  else if (screen === 'play') drawBattle(ctx, world, hiScore);
  else {
    drawBattle(ctx, world, hiScore);
    drawGameOver(ctx, world, world.tick, hiScore);
  }
}

// Fixed-step loop: the simulation always advances in 1/60s ticks.
let last = performance.now();
let acc = 0;
function loop(now) {
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= 1000 / 60) {
    step();
    acc -= 1000 / 60;
  }
  audio.musicTick(screen === 'play');
  frame();
  requestAnimationFrame(loop);
}

if (shotName) {
  // A staged scene is frozen: render it as-is, identically on every frame.
  frame();
  requestAnimationFrame(function still() { frame(); requestAnimationFrame(still); });
} else {
  requestAnimationFrame(loop);
}
