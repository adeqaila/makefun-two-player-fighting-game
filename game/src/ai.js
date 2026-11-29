// The CPU pilot: a deterministic opponent that reads the distance, the
// opponent's state and its own meter, then picks a move. The same seed plays
// the same match, so scripted scenes and the demo are reproducible.

import { emptyInput } from './combat.js';
import { METER } from './config.js';

/** Make a pilot for one fighter. `skill` is 0..1 (reaction speed, 1 fastest). */
export function createPilot(rng, skill = 0.7) {
  return {
    rng,
    skill,
    thinkTimer: 0,
    plan: null,
    blockTimer: 0,
    aggression: 0.6,
  };
}

/**
 * Decide one step of input for `me` against `foe`. The pilot re-thinks every
 * few frames (slower at low skill) and otherwise holds its plan.
 */
export function pilotInput(pilot, me, foe, dt) {
  const input = emptyInput();
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 1 : -1;
  const rng = pilot.rng;

  pilot.thinkTimer -= dt;
  if (pilot.thinkTimer <= 0) {
    pilot.thinkTimer = 0.12 + (1 - pilot.skill) * 0.22 + rng() * 0.1;
    const foeAttacking = foe.state === 'attack' && foe.attack && foe.attack.phase !== 'recovery';
    const foeClose = dist < 140;
    const roll = rng();

    pilot.plan = null;
    // Block a likely incoming hit, more often when skilled.
    if (foeAttacking && foeClose && roll < 0.35 + pilot.skill * 0.4) {
      pilot.plan = 'block';
      pilot.blockTimer = 0.3 + rng() * 0.3;
    } else if (me.hp < 30 && roll < 0.25) {
      pilot.plan = 'retreat';
    } else if (dist > 320) {
      pilot.plan = roll < 0.55 ? 'approach' : (roll < 0.7 ? 'dash' : 'zone');
    } else if (dist > 130) {
      pilot.plan = roll < 0.5 ? 'approach' : (roll < 0.68 ? 'heavy' : 'zone');
    } else if (foe.state === 'jump' || !foe.onGround) {
      pilot.plan = 'upper';
    } else if (roll < 0.4) {
      pilot.plan = 'jab';
    } else if (roll < 0.62) {
      pilot.plan = 'heavy';
    } else if (roll < 0.78) {
      pilot.plan = 'sweep';
    } else if (roll < 0.86 && me.meter >= METER.specialCost) {
      pilot.plan = 'special';
    } else {
      pilot.plan = 'approach';
    }
    // A zoner prefers its projectile at mid range.
    if (me.def.ai.zoning > 0.5 && dist > 200 && dist < 520 && rng() < 0.5) {
      pilot.plan = 'special';
    }
  }

  switch (pilot.plan) {
    case 'block':
      input.block = true;
      input.back = 1;
      if (pilot.blockTimer > 0) pilot.blockTimer -= dt;
      break;
    case 'retreat':
      input.move = -toward;
      input.walk = 0;
      break;
    case 'approach':
      input.move = toward;
      input.walk = 1;
      if (rng() < 0.02) input.jump = true;
      break;
    case 'dash':
      input.dash = true;
      input.move = toward;
      break;
    case 'zone':
      input.move = dist > 420 ? toward : -toward;
      if (me.meter >= METER.specialCost && rng() < 0.3) input.special = true;
      break;
    case 'jab':
      input.move = dist > 90 ? toward : 0;
      input.jab = true;
      break;
    case 'heavy':
      input.move = dist > 110 ? toward : 0;
      input.heavy = true;
      break;
    case 'sweep':
      input.sweep = true;
      break;
    case 'upper':
      input.crouch = true;
      input.heavy = true;
      break;
    case 'special':
      input.special = true;
      break;
    default:
      break;
  }
  return input;
}
