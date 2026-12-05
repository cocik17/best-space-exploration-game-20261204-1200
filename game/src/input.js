// Keyboard and pointer input. Held keys give thrust/turn/brake; one-shot
// presses (confirm, pause, scan, dock, warp, star map, shop keys, mute)
// are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice. The mouse position is
// kept in logical field coordinates for click-hold thrust toward the
// cursor. W is both thrust (held, in flight) and warp (pressed, docked):
// the world only warps while docked, so the two uses never collide.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_DOCK = 8;
export const ACTION_MUTE = 16;
export const ACTION_BUY1 = 32;
export const ACTION_BUY2 = 64;
export const ACTION_BUY3 = 128;
export const ACTION_WARP = 256;
export const ACTION_MAP = 512;
export const ACTION_BUY4 = 1024;
export const ACTION_BUY5 = 2048;
export const ACTION_BUY6 = 4096;

const THRUST = new Set(['ArrowUp', 'KeyW']);
const TURN_LEFT = new Set(['ArrowLeft', 'KeyA']);
const TURN_RIGHT = new Set(['ArrowRight', 'KeyD']);
const BRAKE = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter', 'KeyR']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SCAN = new Set(['Space']);
const DOCK = new Set(['KeyE']);
const MUTE = new Set(['KeyN']);
const MAP = new Set(['KeyM']);

export function createInput(canvas, toField) {
  let thrust = false;
  let turnLeft = false;
  let turnRight = false;
  let brake = false;
  let actions = 0;
  const mouse = { x: 0, y: 0, down: false };

  function trackMouse(event) {
    const rect = canvas.getBoundingClientRect();
    const point = toField(event.clientX - rect.left, event.clientY - rect.top);
    mouse.x = point.x;
    mouse.y = point.y;
  }

  window.addEventListener('keydown', (event) => {
    if (THRUST.has(event.code)) {
      thrust = true;
      if (!event.repeat) actions |= ACTION_WARP;
    } else if (TURN_LEFT.has(event.code)) turnLeft = true;
    else if (TURN_RIGHT.has(event.code)) turnRight = true;
    else if (BRAKE.has(event.code)) brake = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (SCAN.has(event.code)) { if (!event.repeat) actions |= ACTION_SCAN; }
    else if (DOCK.has(event.code)) { if (!event.repeat) actions |= ACTION_DOCK; }
    else if (MUTE.has(event.code)) { if (!event.repeat) actions |= ACTION_MUTE; }
    else if (MAP.has(event.code)) { if (!event.repeat) actions |= ACTION_MAP; }
    else if (event.code === 'Digit1') { if (!event.repeat) actions |= ACTION_BUY1; }
    else if (event.code === 'Digit2') { if (!event.repeat) actions |= ACTION_BUY2; }
    else if (event.code === 'Digit3') { if (!event.repeat) actions |= ACTION_BUY3; }
    else if (event.code === 'Digit4') { if (!event.repeat) actions |= ACTION_BUY4; }
    else if (event.code === 'Digit5') { if (!event.repeat) actions |= ACTION_BUY5; }
    else if (event.code === 'Digit6') { if (!event.repeat) actions |= ACTION_BUY6; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (THRUST.has(event.code)) thrust = false;
    else if (TURN_LEFT.has(event.code)) turnLeft = false;
    else if (TURN_RIGHT.has(event.code)) turnRight = false;
    else if (BRAKE.has(event.code)) brake = false;
  });
  window.addEventListener('blur', () => {
    thrust = false; turnLeft = false; turnRight = false; brake = false;
    mouse.down = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    trackMouse(event);
    mouse.down = true;
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointermove', trackMouse);
  window.addEventListener('pointerup', () => { mouse.down = false; });

  return {
    thrust() { return thrust; },
    turn() { return (turnRight ? 1 : 0) - (turnLeft ? 1 : 0); },
    brake() { return brake; },
    mouse() { return mouse; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
