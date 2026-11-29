// The fight itself: fighter state machines, hitboxes, blocking, combos,
// projectiles, hitstop, particles and floating text. The game loop owns the
// match flow (rounds, timer, KO); this file owns one fighter at a time.

import { BLOCK_CHIP, FIGHTER, FIELD, HITSTOP, METER, SHAKE, STEP } from './config.js';
import { makeRng, range } from './rng.js';

/** Build the live state of one fighter from its roster definition. */
export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    meter: 0,
    roundsWon: 0,
    state: 'idle',
    stateTime: 0,
    attack: null,
    onGround: true,
    blocking: false,
    crouching: false,
    hitstop: 0,
    hurtTime: 0,
    combo: 0,
    comboTimer: 0,
    dashTime: 0,
    flash: 0,
    walkCycle: 0,
    idleTime: 0,
    wins: 0,
  };
}

/** The combat world: projectiles, particles and floating text. */
export function createCombat(seed) {
  return {
    rng: makeRng(seed),
    projectiles: [],
    particles: [],
    texts: [],
    shake: 0,
    freeze: 0,
    slowmo: 0,
  };
}

/** Add a burst of sparks at (x, y) in the given colour. */
export function spawnSparks(combat, x, y, color, count, speed = 320) {
  for (let i = 0; i < count; i += 1) {
    const a = combat.rng() * Math.PI * 2;
    const v = range(combat.rng, speed * 0.3, speed);
    combat.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 60,
      life: range(combat.rng, 0.18, 0.4),
      maxLife: 0.4,
      color,
      size: range(combat.rng, 3, 7),
      kind: 'spark',
    });
  }
}

/** Add a puff of dust at the fighter's feet. */
export function spawnDust(combat, x, y, count = 6) {
  for (let i = 0; i < count; i += 1) {
    combat.particles.push({
      x: x + range(combat.rng, -18, 18),
      y: y - range(combat.rng, 0, 6),
      vx: range(combat.rng, -60, 60),
      vy: range(combat.rng, -70, -10),
      life: range(combat.rng, 0.3, 0.6),
      maxLife: 0.6,
      color: '#c9bda8',
      size: range(combat.rng, 4, 9),
      kind: 'dust',
    });
  }
}

/** Add a floating popup (damage number, COUNTER!, and so on). */
export function spawnText(combat, x, y, text, color, big = false) {
  combat.texts.push({ x, y, text, color, life: 0.9, maxLife: 0.9, big });
}

/** The attack box of a fighter mid-swing, in world coordinates. */
export function attackBox(fighter) {
  if (!fighter.attack) return null;
  const m = fighter.attack.move;
  const front = fighter.x + fighter.facing * (FIGHTER.width / 2);
  const x0 = fighter.facing === 1 ? front : front - m.range;
  const x1 = fighter.facing === 1 ? front + m.range : front;
  let y0;
  let y1;
  if (m.height === 'low') {
    y0 = fighter.y - 70;
    y1 = fighter.y;
  } else if (m.height === 'high') {
    y0 = fighter.y - FIGHTER.height;
    y1 = fighter.y - FIGHTER.height * 0.45;
  } else {
    y0 = fighter.y - FIGHTER.height * 0.85;
    y1 = fighter.y - FIGHTER.height * 0.25;
  }
  return { x0, x1, y0, y1 };
}

/** The body box a fighter can be hit in. */
export function hurtBox(fighter) {
  const half = (FIGHTER.width / 2) * fighter.def.build.bulk;
  return {
    x0: fighter.x - half,
    x1: fighter.x + half,
    y0: fighter.y - FIGHTER.height * fighter.def.build.height * (fighter.crouching ? 0.62 : 1),
    y1: fighter.y,
  };
}

function boxesOverlap(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

/** Start an attack; returns false when the fighter cannot act. */
export function startAttack(fighter, kind) {
  const ok = fighter.state === 'idle' || fighter.state === 'walk'
    || fighter.state === 'crouch' || fighter.state === 'jump';
  if (!ok) return false;
  const move = fighter.def.moves[kind];
  if (!move) return false;
  fighter.attack = { move, kind, phase: 'startup', t: 0, hitDone: false };
  fighter.state = 'attack';
  fighter.stateTime = 0;
  return true;
}

/** Start a special move; costs meter and fires a projectile or a rush. */
export function startSpecial(combat, fighter) {
  if (fighter.meter < METER.specialCost) return false;
  if (fighter.state !== 'idle' && fighter.state !== 'walk' && fighter.state !== 'crouch') return false;
  const move = fighter.def.moves.special;
  fighter.meter -= METER.specialCost;
  fighter.attack = { move, kind: 'special', phase: 'startup', t: 0, hitDone: false, fired: false };
  fighter.state = 'attack';
  fighter.stateTime = 0;
  return true;
}

/** Fire the special's projectile (or rush) once its startup ends. */
function fireSpecial(combat, fighter) {
  const spec = fighter.def.special;
  const front = fighter.x + fighter.facing * (FIGHTER.width / 2 + 10);
  if (spec.kind === 'projectile') {
    combat.projectiles.push({
      x: front,
      y: fighter.y - FIGHTER.height * 0.6,
      vx: fighter.facing * spec.speed,
      owner: fighter,
      def: spec,
      life: 1.6,
      radius: spec.size,
    });
    spawnSparks(combat, front, fighter.y - FIGHTER.height * 0.6, spec.color, 8, 200);
  } else {
    // A rush: the fighter itself lunges forward, armoured, dealing the hit.
    fighter.vx = fighter.facing * spec.speed;
    fighter.dashTime = 0.28;
    fighter.rushHit = true;
    fighter.rushDamage = fighter.def.moves.special.damage;
  }
}

/**
 * Resolve one hit landing on `defender`: blocking, chip, counter, launch,
 * meter, sparks, shake and hitstop. Returns 'hit', 'block' or 'none'.
 */
export function resolveHit(combat, attacker, defender, move, opts = {}) {
  const counter = defender.state === 'attack' && defender.attack && defender.attack.phase !== 'recovery';
  const blocking = defender.blocking && defender.state !== 'hurt' && defender.state !== 'launched';
  const lowBlocked = blocking && defender.crouching && move.height === 'low';
  const highBlocked = blocking && !defender.crouching && move.height === 'high';
  const midBlocked = blocking && move.height === 'mid';
  const blocked = lowBlocked || highBlocked || midBlocked;
  const power = attacker.def.stats.power;
  const damage = Math.round(move.damage * power * (counter ? 1.5 : 1));

  if (blocked) {
    const chip = Math.max(1, Math.round(damage * BLOCK_CHIP));
    defender.hp = Math.max(0, defender.hp - chip);
    defender.meter = Math.min(METER.max, defender.meter + chip * METER.onBlock);
    attacker.meter = Math.min(METER.max, attacker.meter + chip * METER.onHit * 0.5);
    defender.vx = defender.facing * -140;
    defender.hitstop = HITSTOP.light;
    attacker.hitstop = HITSTOP.light;
    combat.shake = Math.max(combat.shake, SHAKE.light);
    spawnSparks(combat, defender.x - defender.facing * 30, defender.y - 100, '#8fd4ff', 6, 220);
    spawnText(combat, defender.x, defender.y - 190, 'BLOCK', '#8fd4ff');
    return 'block';
  }

  defender.hp = Math.max(0, defender.hp - damage);
  defender.meter = Math.min(METER.max, defender.meter + damage * METER.onHurt);
  attacker.meter = Math.min(METER.max, attacker.meter + damage * METER.onHit);
  attacker.combo += 1;
  attacker.comboTimer = 1.2;
  const heavy = move.damage >= 11 || opts.heavy;
  defender.hitstop = heavy ? HITSTOP.heavy : HITSTOP.medium;
  attacker.hitstop = heavy ? HITSTOP.heavy : HITSTOP.medium;
  combat.shake = Math.max(combat.shake, heavy ? SHAKE.heavy : SHAKE.medium);
  const hx = defender.x - defender.facing * 34;
  const hy = defender.y - 110;
  spawnSparks(combat, hx, hy, '#ffd94e', heavy ? 16 : 10, heavy ? 420 : 320);
  spawnSparks(combat, hx, hy, attacker.def.colors.glow, 6, 260);
  spawnText(combat, defender.x, defender.y - 200, `-${damage}`, '#ffffff');
  if (counter) spawnText(combat, defender.x, defender.y - 240, 'COUNTER!', '#ffd94e', true);
  if (attacker.combo >= 2) {
    spawnText(combat, attacker.x, attacker.y - 230, `${attacker.combo} HITS!`, attacker.def.colors.glow, true);
  }
  if (move.launch) {
    defender.vy = -620;
    defender.vx = defender.facing * move.knockback * 1.4;
    defender.onGround = false;
    defender.state = 'launched';
    defender.stateTime = 0;
  } else {
    defender.vx = defender.facing * move.knockback;
    defender.state = 'hurt';
    defender.stateTime = 0;
    defender.hurtTime = (0.16 + damage * 0.012) / STEP;
  }
  defender.attack = null;
  defender.flash = 0.12;
  if (defender.hp <= 0) {
    defender.state = 'ko';
    defender.stateTime = 0;
    combat.freeze = HITSTOP.ko;
    combat.slowmo = 0.7;
    combat.shake = SHAKE.ko;
    spawnSparks(combat, defender.x, defender.y - 90, '#ffffff', 26, 520);
    spawnText(combat, defender.x, defender.y - 260, 'K.O.!', '#ff5a4e', true);
  }
  return 'hit';
}

/** Step one fighter's state machine for one fixed step. */
export function stepFighter(combat, fighter, foe, input, dt) {
  fighter.stateTime += dt;
  if (fighter.flash > 0) fighter.flash -= dt;
  if (fighter.hitstop > 0) {
    fighter.hitstop -= dt;
    return;
  }
  if (fighter.comboTimer > 0) {
    fighter.comboTimer -= dt;
    if (fighter.comboTimer <= 0) fighter.combo = 0;
  }

  // Face the opponent whenever free to act.
  if (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'crouch') {
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }

  switch (fighter.state) {
    case 'idle':
    case 'walk':
    case 'crouch': {
      fighter.blocking = input.block && fighter.onGround;
      fighter.crouching = input.crouch && fighter.onGround;
      if (input.dash && fighter.onGround && fighter.dashTime <= 0) {
        fighter.dashTime = FIGHTER.dashTime;
        fighter.vx = fighter.facing * (input.move !== 0 ? input.move : fighter.facing) * FIGHTER.dashSpeed;
        fighter.state = 'dash';
        spawnDust(combat, fighter.x, fighter.y, 5);
        break;
      }
      if (input.jump && fighter.onGround) {
        fighter.vy = -FIGHTER.jumpSpeed * fighter.def.stats.jump;
        fighter.onGround = false;
        fighter.state = 'jump';
        spawnDust(combat, fighter.x, fighter.y, 6);
        break;
      }
      if (input.special) {
        if (startSpecial(combat, fighter)) break;
      }
      if (input.jab) {
        if (startAttack(fighter, 'jab')) break;
      }
      // Heavy while crouching is the launcher: an uppercut that pops the
      // opponent into the air for a juggle.
      if (input.heavy && input.crouch) {
        if (startAttack(fighter, 'upper')) break;
      }
      if (input.heavy) {
        if (startAttack(fighter, 'heavy')) break;
      }
      if (input.sweep) {
        if (startAttack(fighter, 'sweep')) break;
      }
      const speed = FIGHTER.walkSpeed * fighter.def.stats.speed;
      if (fighter.blocking) {
        fighter.vx = 0;
        fighter.state = input.crouch ? 'crouch' : 'idle';
      } else if (input.move !== 0 && fighter.onGround) {
        fighter.vx = input.move * speed;
        fighter.state = 'walk';
        fighter.walkCycle += dt * 10;
      } else {
        fighter.vx = 0;
        fighter.state = input.crouch ? 'crouch' : 'idle';
      }
      if (fighter.onGround) fighter.idleTime += dt;
      break;
    }
    case 'dash': {
      fighter.dashTime -= dt;
      if (fighter.rushHit) {
        const box = hurtBox(foe);
        const reach = { x0: fighter.x - 40, x1: fighter.x + 40, y0: fighter.y - 150, y1: fighter.y };
        if (boxesOverlap(reach, box) && foe.state !== 'ko') {
          fighter.rushHit = false;
          resolveHit(combat, fighter, foe, fighter.def.moves.special, { heavy: true });
        }
      }
      if (fighter.dashTime <= 0) {
        fighter.vx = 0;
        fighter.state = 'idle';
      }
      break;
    }
    case 'jump': {
      if (input.jab || input.heavy) {
        if (startAttack(fighter, input.heavy ? 'heavy' : 'jab')) break;
      }
      if (fighter.onGround) fighter.state = 'idle';
      break;
    }
    case 'attack': {
      const atk = fighter.attack;
      const move = atk.move;
      atk.t += dt * 60;
      const startup = move.startup;
      const activeEnd = startup + move.active;
      const total = activeEnd + move.recovery;
      if (atk.phase === 'startup' && atk.t >= startup) {
        atk.phase = 'active';
        if (atk.kind === 'special' && !atk.fired) {
          atk.fired = true;
          fireSpecial(combat, fighter);
        }
      }
      if (atk.phase === 'active') {
        if (!atk.hitDone && atk.kind !== 'special') {
          const box = attackBox(fighter);
          const hurt = hurtBox(foe);
          if (box && boxesOverlap(box, hurt) && foe.state !== 'ko') {
            atk.hitDone = true;
            resolveHit(combat, fighter, foe, move);
          }
        }
        if (atk.t >= activeEnd) atk.phase = 'recovery';
      }
      if (atk.t >= total) {
        fighter.attack = null;
        fighter.state = 'idle';
      }
      fighter.vx = 0;
      break;
    }
    case 'hurt': {
      fighter.hurtTime -= 1;
      if (fighter.hurtTime <= 0) fighter.state = 'idle';
      break;
    }
    case 'launched': {
      if (fighter.onGround) fighter.state = 'idle';
      break;
    }
    case 'ko':
    case 'win':
      fighter.vx = 0;
      break;
    default:
      fighter.state = 'idle';
  }

  // Gravity and ground.
  if (!fighter.onGround) {
    fighter.vy += FIGHTER.gravity * dt;
  }
  fighter.x += fighter.vx * dt;
  fighter.y += fighter.vy * dt;
  if (fighter.y >= FIELD.groundY) {
    if (!fighter.onGround && fighter.vy > 300) spawnDust(combat, fighter.x, fighter.y, 5);
    fighter.y = FIELD.groundY;
    fighter.vy = 0;
    fighter.onGround = true;
  }
  // Friction on the ground.
  if (fighter.onGround && fighter.state !== 'walk' && fighter.state !== 'dash') {
    fighter.vx *= 0.8;
    if (Math.abs(fighter.vx) < 5) fighter.vx = 0;
  }
  // Walls.
  fighter.x = Math.max(70, Math.min(FIELD.width - 70, fighter.x));
}

/** Keep the two fighters from standing inside each other. */
export function separateFighters(a, b) {
  const minGap = 58;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    a.x = Math.max(70, Math.min(FIELD.width - 70, a.x));
    b.x = Math.max(70, Math.min(FIELD.width - 70, b.x));
  }
}

/** Step projectiles, particles and floating text for one fixed step. */
export function stepCombatWorld(combat, p1, p2, dt) {
  if (combat.freeze > 0) combat.freeze -= dt;
  if (combat.slowmo > 0) combat.slowmo -= dt;
  if (combat.shake > 0) combat.shake = Math.max(0, combat.shake - dt * 30);

  for (let i = combat.projectiles.length - 1; i >= 0; i -= 1) {
    const pr = combat.projectiles[i];
    pr.x += pr.vx * dt;
    pr.life -= dt;
    const foe = pr.owner === p1 ? p2 : p1;
    const hurt = hurtBox(foe);
    const hit = pr.x + pr.radius > hurt.x0 && pr.x - pr.radius < hurt.x1
      && pr.y + pr.radius > hurt.y0 && pr.y - pr.radius < hurt.y1;
    if (hit && foe.state !== 'ko') {
      resolveHit(combat, pr.owner, foe, pr.owner.def.moves.special, { heavy: false });
      combat.projectiles.splice(i, 1);
      continue;
    }
    if (pr.life <= 0 || pr.x < -60 || pr.x > FIELD.width + 60) {
      combat.projectiles.splice(i, 1);
    }
  }
  for (let i = combat.particles.length - 1; i >= 0; i -= 1) {
    const pt = combat.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += pt.kind === 'spark' ? 500 * dt : -40 * dt;
    pt.life -= dt;
    if (pt.life <= 0) combat.particles.splice(i, 1);
  }
  for (let i = combat.texts.length - 1; i >= 0; i -= 1) {
    const t = combat.texts[i];
    t.y -= 42 * dt;
    t.life -= dt;
    if (t.life <= 0) combat.texts.splice(i, 1);
  }
}

/** An empty input: no buttons, no movement (used by the AI and the demo). */
export function emptyInput() {
  return {
    move: 0, walk: 0, back: 0, jump: false, block: false, crouch: false,
    jab: false, heavy: false, sweep: false, special: false, dash: false,
  };
}
