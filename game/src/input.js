// Keyboard input for both players, plus the shared menu keys.
// Player 1: A/D move, W jump, S block, F jab, G heavy, H sweep, J special, K dash.
// Player 2: arrows move/jump/block, Numpad1 jab, Numpad2 heavy, Numpad3 sweep,
// Numpad0 special, Right Shift dash. The two schemes never share a key.

export const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  jab: ['KeyF'],
  heavy: ['KeyG'],
  sweep: ['KeyH'],
  special: ['KeyJ'],
  dash: ['KeyK'],
};

export const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  jab: ['Numpad1', 'Comma'],
  heavy: ['Numpad2', 'Period'],
  sweep: ['Numpad3', 'Slash'],
  special: ['Numpad0', 'ShiftRight'],
  dash: ['NumpadEnter', 'ControlRight'],
};

/** Menu keys shared by both players. */
export const MENU_KEYS = {
  confirm: ['Enter', 'Space'],
  back: ['Escape'],
  mute: ['KeyM'],
  pause: ['KeyP'],
  help: ['KeyH'],
};

/** The live keyboard state: which codes are down, and which were just pressed. */
export class Keyboard {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.anyPressed = false;
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      this.down.add(event.code);
      this.pressed.add(event.code);
      this.anyPressed = true;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    };
    this.onKeyUp = (event) => {
      this.down.delete(event.code);
    };
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }

  isDown(codes) {
    for (const code of codes) if (this.down.has(code)) return true;
    return false;
  }

  wasPressed(codes) {
    for (const code of codes) if (this.pressed.has(code)) return true;
    return false;
  }

  /** Clear the just-pressed set; called once per simulation step. */
  endStep() {
    this.pressed.clear();
    this.anyPressed = false;
  }
}

/**
 * Read one player's intent from the keyboard: -1/0/1 movement, and the
 * buttons pressed this step. `facing` is 1 when the fighter looks right.
 */
export function readPlayerInput(keyboard, scheme, facing) {
  const left = keyboard.isDown(scheme.left);
  const right = keyboard.isDown(scheme.right);
  // Holding away from the opponent blocks; holding toward walks.
  const toward = facing === 1 ? right : left;
  const away = facing === 1 ? left : right;
  const block = keyboard.isDown(scheme.block) || away;
  return {
    /** World-space movement: -1 left, 0 still, 1 right. */
    move: (right ? 1 : 0) - (left ? 1 : 0),
    /** 1 while walking toward the opponent. */
    walk: toward ? 1 : 0,
    /** 1 while holding away (blocks when standing). */
    back: away ? 1 : 0,
    jump: keyboard.wasPressed(scheme.jump),
    block: Boolean(block),
    crouch: keyboard.isDown(scheme.block),
    jab: keyboard.wasPressed(scheme.jab),
    heavy: keyboard.wasPressed(scheme.heavy),
    sweep: keyboard.wasPressed(scheme.sweep),
    special: keyboard.wasPressed(scheme.special),
    dash: keyboard.wasPressed(scheme.dash),
  };
}
