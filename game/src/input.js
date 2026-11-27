// Keyboard and pointer input. Held keys give a steering vector; one-shot presses (start,
// restart, pause, dash, mute) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. The pointer sets a move target:
// click anywhere on the field and the turkey walks there; click a menu button and it acts.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;
export const ACTION_MUTE = 8;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const DASH = new Set(['ShiftLeft', 'ShiftRight']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas) {
  const keys = { up: false, down: false, left: false, right: false };
  let actions = 0;
  let click = null;
  let clickTaken = false;

  function mark(code, on) {
    if (UP.has(code)) keys.up = on;
    else if (DOWN.has(code)) keys.down = on;
    else if (LEFT.has(code)) keys.left = on;
    else if (RIGHT.has(code)) keys.right = on;
  }

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code) || DOWN.has(event.code) || LEFT.has(event.code) || RIGHT.has(event.code)) {
      mark(event.code, true);
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (DASH.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DASH;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    mark(event.code, false);
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    keys.up = keys.down = keys.left = keys.right = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top, button: true };
    clickTaken = false;
    actions |= ACTION_CONFIRM;
  });

  return {
    /** Normalised steering vector from the held keys: {x, y} each in -1..1. */
    steer() {
      const x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    /** Whether any steering key is held. */
    steering() {
      return keys.up || keys.down || keys.left || keys.right;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The latest pointer press in canvas pixels (for click-to-move), once each. */
    takeClick() {
      if (click === null || clickTaken) return null;
      clickTaken = true;
      return click;
    },
    /** The latest pointer press whether or not it was taken (menus read this). */
    peekClick() {
      return click;
    },
    clearClick() {
      click = null;
      clickTaken = false;
    },
  };
}
