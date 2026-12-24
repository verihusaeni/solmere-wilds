// Keyboard and mouse input: held keys for movement, one-shot presses for
// actions (interact, map, pause), and the pointer for aiming and clicking.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, down: false, clicked: false };

  const GAME_KEYS = new Set([
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyM', 'KeyN', 'KeyP', 'Enter', 'Escape',
  ]);

  addEventListener('keydown', (event) => {
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  });
  addEventListener('keyup', (event) => held.delete(event.code));
  addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointermove', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  canvas.addEventListener('pointerdown', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.down = true;
    pointer.clicked = true;
  });
  addEventListener('pointerup', () => { pointer.down = false; });

  return {
    pointer,
    // Movement vector from WASD / arrows, normalised so diagonals are not faster.
    moveVector() {
      let x = 0, y = 0;
      if (held.has('KeyA') || held.has('ArrowLeft')) x -= 1;
      if (held.has('KeyD') || held.has('ArrowRight')) x += 1;
      if (held.has('KeyW') || held.has('ArrowUp')) y -= 1;
      if (held.has('KeyS') || held.has('ArrowDown')) y += 1;
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
    },
    sprinting: () => held.has('ShiftLeft') || held.has('ShiftRight'),
    wasPressed: (code) => pressed.has(code),
    // Called once per frame after the game has read the one-shot inputs.
    endFrame() {
      pressed.clear();
      pointer.clicked = false;
    },
  };
}
