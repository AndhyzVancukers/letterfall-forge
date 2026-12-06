// Letterfall Forge — input: keyboard and pointer, collected into one small
// queue the main loop drains each frame. No key repeats, no default scrolling.
export const ACTION_CONFIRM = 1 << 0; // Space / Enter on a menu screen
export const ACTION_PAUSE = 1 << 1; // P or Escape
export const ACTION_MUTE = 1 << 2; // M
export const ACTION_FORGE = 1 << 3; // Enter while playing
export const ACTION_BACKSPACE = 1 << 4; // Backspace while playing

export function createInput(canvas) {
  const keys = [];
  const pointers = [];
  let actions = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key;
    // Space starts the game on the menus and does nothing while playing;
    // Enter forges while playing and also confirms on the menus.
    if (key === ' ') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
      return;
    }
    if (key === 'Enter') {
      actions |= ACTION_CONFIRM | ACTION_FORGE;
      event.preventDefault();
      return;
    }
    if (key === 'p' || key === 'P' || key === 'Escape') {
      actions |= ACTION_PAUSE;
      return;
    }
    if (key === 'm' || key === 'M') {
      actions |= ACTION_MUTE;
      return;
    }
    if (key === 'Backspace') {
      actions |= ACTION_BACKSPACE;
      event.preventDefault();
      return;
    }
    if (/^[a-zA-Z]$/.test(key)) keys.push(key.toLowerCase());
  }

  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointers.push({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      width: rect.width,
      height: rect.height,
    });
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointerdown', onPointer);

  return {
    /** Drain this frame's actions (confirm / pause / mute / forge / backspace). */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Drain this frame's typed letters, oldest first. */
    takeKeys() {
      return keys.splice(0, keys.length);
    },
    /** Drain this frame's pointer taps, oldest first. */
    takePointers() {
      return pointers.splice(0, pointers.length);
    },
  };
}
