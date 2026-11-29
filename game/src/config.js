// SILAT STORM — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A round lasts this long; the fighter with more health wins on time. */
export const ROUND_TIME = 60;

/** Rounds a fighter must win to take the match. */
export const ROUNDS_TO_WIN = 2;

export const FIGHTER = {
  /** Collision body: width at the hips, height standing. */
  width: 64,
  height: 168,
  walkSpeed: 260,
  dashSpeed: 620,
  dashTime: 0.16,
  jumpSpeed: 780,
  gravity: 2100,
  /** Seconds a fighter cannot act after being launched. */
  launchTime: 0.55,
};

/** Chip damage taken through a block, as a share of the move's damage. */
export const BLOCK_CHIP = 0.12;

/** Meter gained on landing a hit, taking a hit, and blocking, per point of damage. */
export const METER = { onHit: 0.9, onHurt: 0.55, onBlock: 0.45, max: 100, specialCost: 50 };

/** Hitstop (frozen frames) in seconds, scaled by move weight. */
export const HITSTOP = { light: 0.05, medium: 0.08, heavy: 0.12, special: 0.1, ko: 0.35 };

/** Screen shake in pixels, scaled by move weight. */
export const SHAKE = { light: 3, medium: 5, heavy: 9, special: 7, ko: 14 };

export const PALETTE = {
  panel: '#14101d',
  panelEdge: '#3a2f55',
  text: '#f4efe4',
  muted: '#a89ec2',
  gold: '#f2c14e',
  red: '#ff5a4e',
  green: '#58d68d',
};

/** The font stack used everywhere in the game; no webfont is fetched. */
export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Arial Black", "Trebuchet MS", system-ui, sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'silat-storm.best';
