// LUMEN DRIFT — keyboard and mouse input. One object owns every key and
// pointer the game reads, so the world never touches DOM events directly.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false, movedAt: -Infinity, inside: false };
  let lastKeyAt = -Infinity;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  function onKeyDown(event) {
    const name = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!keys.has(name)) pressed.add(name);
    keys.add(name);
    lastKeyAt = performance.now() / 1000;
  }

  function onKeyUp(event) {
    keys.delete(keyName(event));
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    mouse.x = (event.clientX - rect.left) * scaleX;
    mouse.y = (event.clientY - rect.top) * scaleY;
    mouse.movedAt = performance.now() / 1000;
    mouse.inside = true;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    mouse.down = true;
    pressed.add('mouse');
    lastKeyAt = performance.now() / 1000;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  function onBlur() {
    keys.clear();
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('blur', onBlur);

  const AXES = {
    up: ['w', 'ArrowUp'],
    down: ['s', 'ArrowDown'],
    left: ['a', 'ArrowLeft'],
    right: ['d', 'ArrowRight'],
  };

  return {
    keys,
    mouse,
    // True while any of the given keys is held down.
    held(...names) {
      return names.some((name) => keys.has(name));
    },
    // True only on the frame the key went down; consumed by endFrame().
    wasPressed(...names) {
      return names.some((name) => pressed.has(name));
    },
    // Normalised thrust vector from WASD / arrow keys, or null when idle.
    thrust() {
      let x = 0;
      let y = 0;
      if (this.held(...AXES.left)) x -= 1;
      if (this.held(...AXES.right)) x += 1;
      if (this.held(...AXES.up)) y -= 1;
      if (this.held(...AXES.down)) y += 1;
      if (x === 0 && y === 0) return null;
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    // Seconds since the last key press (for deciding mouse vs keys).
    secondsSinceKey(now) {
      return now - lastKeyAt;
    },
    // Drop this frame's edge presses; call once per frame.
    endFrame() {
      pressed.clear();
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
