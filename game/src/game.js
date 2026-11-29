// The match: screens, rounds, the timer, the CPU modes and the main loop.
// One Game owns the canvas, the keyboard, the two fighters and the combat
// world; the shot script drives it headlessly through the same step().

import { BEST_KEY, FIELD, ROUND_TIME, ROUNDS_TO_WIN, STEP } from './config.js';
import { createCombat, createFighter, emptyInput, separateFighters, stepCombatWorld, stepFighter } from './combat.js';
import { createPilot, pilotInput } from './ai.js';
import { createAudio, playSfx, setMuted, startMusic, unlockAudio } from './audio.js';
import { FIGHTERS, candidateByKey, fighterById } from './fighters.js';
import { Keyboard, MENU_KEYS, P1_KEYS, P2_KEYS, readPlayerInput } from './input.js';
import { drawBanner, drawFighter, drawHud, drawMatchEnd, drawPause, drawCombatFx, drawSelect, drawStage, drawTitle } from './render.js';
import { makeRng, range } from './rng.js';
import { STAGES, stageById } from './stages.js';

/** Build a fresh match between two fighter definitions on a stage. */
export function createMatch(p1Def, p2Def, stage, seed) {
  const rng = makeRng(seed);
  const combat = createCombat(seed);
  const match = {
    p1: createFighter(p1Def, FIELD.width * 0.32, 1),
    p2: createFighter(p2Def, FIELD.width * 0.68, -1),
    stage,
    combat,
    rng,
    round: 1,
    timeLeft: ROUND_TIME,
    phase: 'intro',
    phaseTime: 0,
    banner: null,
    bannerTime: 0,
    time: 0,
    mode: '2p',
    motes: [],
    winner: null,
    doubleKo: false,
  };
  for (let i = 0; i < stage.drift.count; i += 1) {
    match.motes.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      size: range(rng, 1.5, 4.5),
      phase: rng() * Math.PI * 2,
      speed: range(rng, 8, 30) * (stage.drift.kind === 'bubbles' || stage.drift.kind === 'embers' ? -1 : 1),
      sway: range(rng, 6, 22),
    });
  }
  // The chip-trail health the HUD shows catches up to the real health.
  match.p1.chipHp = 100;
  match.p2.chipHp = 100;
  return match;
}

/** Reset both fighters for a new round, keeping the round score. */
export function resetRound(match) {
  const { p1, p2 } = match;
  const w1 = p1.roundsWon;
  const w2 = p2.roundsWon;
  Object.assign(p1, createFighter(p1.def, FIELD.width * 0.32, 1));
  Object.assign(p2, createFighter(p2.def, FIELD.width * 0.68, -1));
  p1.roundsWon = w1;
  p2.roundsWon = w2;
  p1.chipHp = 100;
  p2.chipHp = 100;
  match.combat.projectiles.length = 0;
  match.combat.particles.length = 0;
  match.combat.texts.length = 0;
  match.timeLeft = ROUND_TIME;
  match.phase = 'intro';
  match.phaseTime = 0;
  match.banner = { big: `ROUND ${match.round}`, small: 'First to 2 rounds takes the match' };
  match.bannerTime = 0;
}

/** The whole game: canvas, input, screens, and the loop. */
export class Game {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.keyboard = new Keyboard();
    this.audio = null;
    this.screen = 'title';
    this.candidate = candidateByKey(options.candidate || 'c1');
    this.seed = options.seed || 20261129;
    this.mode = '2p';
    this.pilots = null;
    this.select = {
      p1Index: FIGHTERS.findIndex((f) => f.id === this.candidate.p1),
      p2Index: FIGHTERS.findIndex((f) => f.id === this.candidate.p2),
      stageIndex: STAGES.findIndex((s) => s.id === this.candidate.stage),
      p1Locked: false,
      p2Locked: false,
      time: 0,
    };
    this.match = createMatch(
      fighterById(this.candidate.p1),
      fighterById(this.candidate.p2),
      stageById(this.candidate.stage),
      this.seed,
    );
    this.match.mode = this.mode;
    this.best = null;
    try {
      this.best = window.localStorage.getItem(BEST_KEY);
    } catch {
      this.best = null;
    }
    this.paused = false;
    this.accumulator = 0;
    this.lastTime = 0;
    this.onFirstGesture = null;
  }

  attach() {
    this.keyboard.attach();
    this.canvas.addEventListener('pointerdown', () => this.unlock());
    window.addEventListener('keydown', () => this.unlock(), { once: true });
  }

  unlock() {
    if (!this.audio) {
      this.audio = createAudio();
      unlockAudio(this.audio);
      startMusic(this.audio);
    }
  }

  sfx(name) {
    if (this.audio) playSfx(this.audio, name);
  }

  /** Start a fight with the selected fighters and stage. */
  startFight(mode) {
    this.mode = mode;
    const p1Def = FIGHTERS[this.select.p1Index];
    const p2Def = FIGHTERS[this.select.p2Index];
    const stage = STAGES[this.select.stageIndex];
    this.match = createMatch(p1Def, p2Def, stage, this.seed + this.match.round);
    this.match.mode = mode;
    this.match.round = 1;
    this.match.banner = { big: 'ROUND 1', small: `${p1Def.name} vs ${p2Def.name} — first to 2 rounds` };
    this.match.bannerTime = 0;
    this.match.phase = 'intro';
    this.match.phaseTime = 0;
    const rng = makeRng(this.seed + 7);
    this.pilots = {
      p1: createPilot(rng, 0.72),
      p2: createPilot(rng, 0.72),
    };
    this.screen = 'fight';
    this.sfx('round');
  }

  /** One fixed simulation step. */
  step() {
    const kb = this.keyboard;
    const dt = STEP;
    if (kb.wasPressed(MENU_KEYS.mute)) {
      if (this.audio) setMuted(this.audio, !this.audio.muted);
    }

    if (this.screen === 'title') {
      this.match.time += dt;
      if (kb.wasPressed(MENU_KEYS.confirm)) {
        this.screen = 'select';
        this.sfx('select');
      } else if (kb.isDown(['KeyC'])) {
        this.startFight('demo');
      } else if (kb.isDown(['KeyV'])) {
        this.screen = 'select';
        this.mode = 'cpu';
        this.sfx('select');
      }
      kb.endStep();
      return;
    }

    if (this.screen === 'select') {
      const sel = this.select;
      sel.time += dt;
      const p1Left = kb.wasPressed(P1_KEYS.left);
      const p1Right = kb.wasPressed(P1_KEYS.right);
      const p2Left = kb.wasPressed(P2_KEYS.left);
      const p2Right = kb.wasPressed(P2_KEYS.right);
      if (!sel.p1Locked) {
        if (p1Left) sel.p1Index = (sel.p1Index + FIGHTERS.length - 1) % FIGHTERS.length;
        if (p1Right) sel.p1Index = (sel.p1Index + 1) % FIGHTERS.length;
        if (kb.wasPressed(P1_KEYS.jab)) {
          sel.p1Locked = true;
          this.sfx('select');
        }
      }
      if (!sel.p2Locked && this.mode !== 'cpu') {
        if (p2Left) sel.p2Index = (sel.p2Index + FIGHTERS.length - 1) % FIGHTERS.length;
        if (p2Right) sel.p2Index = (sel.p2Index + 1) % FIGHTERS.length;
        if (kb.wasPressed(P2_KEYS.jab)) {
          sel.p2Locked = true;
          this.sfx('select');
        }
      } else if (this.mode === 'cpu') {
        sel.p2Locked = true;
      }
      if (kb.wasPressed(P1_KEYS.jump) || kb.wasPressed(P2_KEYS.jump)) {
        sel.stageIndex = (sel.stageIndex + 1) % STAGES.length;
        this.sfx('select');
      }
      if (kb.wasPressed(P1_KEYS.block) || kb.wasPressed(P2_KEYS.block)) {
        sel.stageIndex = (sel.stageIndex + STAGES.length - 1) % STAGES.length;
        this.sfx('select');
      }
      if (kb.wasPressed(MENU_KEYS.back)) {
        this.screen = 'title';
        sel.p1Locked = false;
        sel.p2Locked = false;
      }
      if (sel.p1Locked && sel.p2Locked && kb.wasPressed(MENU_KEYS.confirm)) {
        this.startFight(this.mode);
      }
      kb.endStep();
      return;
    }

    if (this.screen === 'fight') {
      if (kb.wasPressed(MENU_KEYS.pause)) {
        this.paused = !this.paused;
        kb.endStep();
        return;
      }
      if (this.paused) {
        if (kb.wasPressed(MENU_KEYS.back)) {
          this.paused = false;
          this.screen = 'title';
        }
        kb.endStep();
        return;
      }
      this.stepFight(dt);
      kb.endStep();
      return;
    }

    if (this.screen === 'matchend') {
      if (kb.wasPressed(MENU_KEYS.confirm)) {
        this.select.p1Locked = false;
        this.select.p2Locked = false;
        this.startFight(this.mode);
      } else if (kb.wasPressed(MENU_KEYS.back)) {
        this.screen = 'title';
      }
      kb.endStep();
    }
  }

  /** One fixed step of the fight itself. */
  stepFight(dt) {
    const match = this.match;
    const combat = match.combat;
    match.time += dt;
    match.phaseTime += dt;
    if (match.banner) {
      match.bannerTime += dt;
      if (match.bannerTime > 1.6) match.banner = null;
    }
    this.stepMotes(dt);

    // Chip health trails toward real health.
    for (const f of [match.p1, match.p2]) {
      if (f.chipHp > f.hp) f.chipHp = Math.max(f.hp, f.chipHp - dt * 28);
    }

    if (match.phase === 'intro') {
      if (match.phaseTime > 1.4) {
        match.phase = 'fight';
        match.phaseTime = 0;
        match.banner = { big: 'FIGHT!', small: '' };
        match.bannerTime = 0;
        this.sfx('round');
      }
      return;
    }

    if (match.phase === 'roundEnd' || match.phase === 'matchEnd') {
      stepCombatWorld(combat, match.p1, match.p2, dt);
      if (match.phaseTime > 2.2) {
        if (match.phase === 'matchEnd') {
          this.screen = 'matchend';
          this.saveBest();
        } else {
          match.round += 1;
          resetRound(match);
        }
      }
      return;
    }

    // A global freeze (KO) pauses the fighters but not the particles.
    if (combat.freeze > 0) {
      stepCombatWorld(combat, match.p1, match.p2, dt);
      return;
    }
    const scaledDt = combat.slowmo > 0 ? dt * 0.35 : dt;

    // Inputs: a scripted scene, human players, CPU, or both.
    let in1 = emptyInput();
    let in2 = emptyInput();
    if (this.scripted) {
      const s = this.scripted(match, scaledDt);
      in1 = s.p1;
      in2 = s.p2;
    } else if (this.mode === 'demo') {
      in1 = pilotInput(this.pilots.p1, match.p1, match.p2, scaledDt);
      in2 = pilotInput(this.pilots.p2, match.p2, match.p1, scaledDt);
    } else if (this.mode === 'cpu') {
      in1 = readPlayerInput(this.keyboard, P1_KEYS, match.p1.facing);
      in2 = pilotInput(this.pilots.p2, match.p2, match.p1, scaledDt);
    } else {
      in1 = readPlayerInput(this.keyboard, P1_KEYS, match.p1.facing);
      in2 = readPlayerInput(this.keyboard, P2_KEYS, match.p2.facing);
    }

    stepFighter(combat, match.p1, match.p2, in1, scaledDt);
    stepFighter(combat, match.p2, match.p1, in2, scaledDt);
    separateFighters(match.p1, match.p2);
    stepCombatWorld(combat, match.p1, match.p2, scaledDt);

    // Sound hooks on state changes.
    if (match.p1.state === 'attack' && match.p1.attack && match.p1.attack.t < 2) this.sfx('jab');
    if (match.p2.state === 'attack' && match.p2.attack && match.p2.attack.t < 2) this.sfx('jab');

    match.timeLeft -= scaledDt;
    if (match.timeLeft <= 0) {
      this.endRoundByTime();
      return;
    }
    if (match.p1.hp <= 0 || match.p2.hp <= 0) {
      this.endRoundByKo();
    }
  }

  /** The timer ran out: the healthier fighter takes the round. */
  endRoundByTime() {
    const match = this.match;
    match.timeLeft = 0;
    if (match.p1.hp === match.p2.hp) {
      match.doubleKo = true;
      match.p1.roundsWon += 1;
      match.p2.roundsWon += 1;
      match.banner = { big: 'DRAW!', small: 'Both fighters take the round' };
    } else {
      const winner = match.p1.hp > match.p2.hp ? match.p1 : match.p2;
      winner.roundsWon += 1;
      winner.state = 'win';
      match.banner = { big: 'TIME UP!', small: `${winner.def.name} takes the round on health` };
    }
    match.bannerTime = 0;
    this.finishRound();
  }

  /** A fighter was knocked out. */
  endRoundByKo() {
    const match = this.match;
    const loser = match.p1.hp <= 0 ? match.p1 : match.p2;
    const winner = loser === match.p1 ? match.p2 : match.p1;
    if (match.p1.hp <= 0 && match.p2.hp <= 0) {
      match.doubleKo = true;
      match.p1.roundsWon += 1;
      match.p2.roundsWon += 1;
      match.banner = { big: 'DOUBLE K.O.!', small: 'Both fighters fall together' };
    } else {
      winner.roundsWon += 1;
      winner.state = 'win';
      match.banner = { big: 'K.O.!', small: `${winner.def.name} takes the round` };
    }
    match.bannerTime = 0;
    this.sfx('ko');
    this.finishRound();
  }

  /** After a round ends: next round, or the match is over. */
  finishRound() {
    const match = this.match;
    const over = match.p1.roundsWon >= ROUNDS_TO_WIN || match.p2.roundsWon >= ROUNDS_TO_WIN;
    match.phase = over ? 'matchEnd' : 'roundEnd';
    match.phaseTime = 0;
    if (over) {
      match.winner = match.p1.roundsWon >= ROUNDS_TO_WIN ? match.p1 : match.p2;
    }
  }

  /** Drift the stage motes for one step. */
  stepMotes(dt) {
    const stage = this.match.stage;
    for (const mote of this.match.motes) {
      mote.y += mote.speed * dt;
      mote.x += Math.sin(this.match.time * 0.7 + mote.phase) * mote.sway * dt;
      if (mote.y < -10) mote.y = FIELD.height + 10;
      if (mote.y > FIELD.height + 10) mote.y = -10;
      if (mote.x < -10) mote.x = FIELD.width + 10;
      if (mote.x > FIELD.width + 10) mote.x = -10;
    }
  }

  saveBest() {
    const match = this.match;
    const winner = match.winner;
    if (!winner) return;
    const text = `${winner.def.name} beat ${winner === match.p1 ? match.p2.def.name : match.p1.def.name} ${Math.max(winner.roundsWon, 2)}–${winner === match.p1 ? match.p2.roundsWon : match.p1.roundsWon}`;
    try {
      window.localStorage.setItem(BEST_KEY, text);
      this.best = text;
    } catch {
      // Storage unavailable; the best line is a nicety, not a rule.
    }
  }

  /** Draw the current screen. */
  render() {
    const ctx = this.ctx;
    const match = this.match;
    const combat = match.combat;
    ctx.save();
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    // Screen shake.
    if (combat.shake > 0.2) {
      const s = combat.shake;
      ctx.translate((match.rng() - 0.5) * s, (match.rng() - 0.5) * s);
    }
    drawStage(ctx, match.stage, match.time, match.motes);
    if (this.screen === 'title') {
      drawFighter(ctx, match.p1, match.time);
      drawFighter(ctx, match.p2, match.time);
      drawTitle(ctx, match, this.best);
    } else if (this.screen === 'select') {
      drawSelect(ctx, this.select, FIGHTERS, STAGES);
    } else {
      drawFighter(ctx, match.p2, match.time);
      drawFighter(ctx, match.p1, match.time);
      drawCombatFx(ctx, combat);
      drawHud(ctx, match);
      if (match.banner) drawBanner(ctx, match.banner.big, match.banner.small, '#ffffff');
      if (this.paused) drawPause(ctx, match);
      if (this.screen === 'matchend') drawMatchEnd(ctx, match);
    }
    ctx.restore();
  }

  /** The animation loop: fixed steps, then one render. */
  frame(now) {
    const dt = Math.min(0.1, (now - this.lastTime) / 1000 || 0);
    this.lastTime = now;
    this.accumulator += dt;
    let guard = 0;
    while (this.accumulator >= STEP && guard < 5) {
      this.step();
      this.accumulator -= STEP;
      guard += 1;
    }
    this.render();
    window.requestAnimationFrame((t) => this.frame(t));
  }

  start() {
    this.attach();
    this.lastTime = performance.now();
    window.requestAnimationFrame((t) => this.frame(t));
  }
}
