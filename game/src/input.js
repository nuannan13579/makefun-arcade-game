// input.js — keyboard and mouse state, polled once per simulation tick.
// Movement answers in the same frame it is read: no queues, no smoothing lag.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, down: false, seen: false };
  const pressed = new Set(); // keys that went down since the last tick

  const codeOf = (e) => e.code || e.key;

  window.addEventListener('keydown', (e) => {
    const c = codeOf(e);
    if (!keys.has(c)) pressed.add(c);
    keys.add(c);
    if (c.startsWith('Arrow') || c === 'Space') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(codeOf(e)));
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; });

  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    mouse.seen = true;
  };
  canvas.addEventListener('pointermove', toGame);
  canvas.addEventListener('pointerdown', (e) => { toGame(e); mouse.down = true; });
  window.addEventListener('pointerup', () => { mouse.down = false; });

  return {
    keys,
    mouse,
    // True only on the tick the key first went down (menus, restart, mute).
    tapped(code) {
      return pressed.has(code);
    },
    endTick() {
      pressed.clear();
    },
    axis() {
      const x = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0)
        - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
      const y = (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0)
        - (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0);
      return { x, y };
    },
    firing() {
      return keys.has('Space') || mouse.down;
    },
  };
}
