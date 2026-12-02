// waves.js — builds each wave's spawn schedule. One idea, readable at a
// glance: drifters rain first, then the sky learns new tricks — darts dive,
// weavers spit, splitters bloom, and a bulwark anchors every third wave.
// Counts and speeds grow with the wave number, never all at once.

const W = 960;

// Returns a list of { at, kind, x } spawn events, `at` in ticks from wave start.
export function buildWave(n, rng) {
  const events = [];
  let at = 30;
  const gap = () => Math.max(13, 36 - n * 2);

  const add = (kind, count, dx = 0) => {
    for (let i = 0; i < count; i++) {
      events.push({ at, kind, x: rng.range(50, W - 50) + dx });
      at += gap() + rng.int(0, 14);
    }
  };

  add('drifter', 5 + n);
  if (n >= 2) add('dart', 2 + n);
  if (n >= 3) add('weaver', 1 + Math.floor(n / 2));
  if (n >= 4) add('splitter', Math.floor(n / 2));
  if (n >= 5) add('dart', n);
  if (n % 3 === 0) {
    events.push({ at: at + 20, kind: 'bulwark', x: W / 2 + rng.range(-140, 140) });
    at += 90;
    add('drifter', 3);
  }
  // A closing mixed rush so every wave ends louder than it began.
  add('drifter', 2 + Math.floor(n / 2));
  if (n >= 2) add('dart', 2);

  return { events, totalTicks: at + 120 };
}

// Enemy base stats by kind; speeds scale gently with the wave.
export function enemyStats(kind, wave) {
  const s = 1 + (wave - 1) * 0.06;
  switch (kind) {
    case 'drifter': return { hp: 1, r: 14, speed: 1.15 * s, score: 10 };
    case 'dart': return { hp: 1, r: 12, speed: 2.9 * s, score: 20 };
    case 'weaver': return { hp: 2, r: 15, speed: 1.35 * s, score: 30 };
    case 'splitter': return { hp: 2, r: 16, speed: 1.0 * s, score: 25 };
    case 'bulwark': return { hp: 6, r: 28, speed: 0.55 * s, score: 50 };
    default: return { hp: 1, r: 12, speed: 1, score: 10 };
  }
}
