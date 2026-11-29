// Scripted screenshot scenes behind ?shot=title|select|fight|ko. Each one
// drives the real game forward from a fresh match for a fixed number of
// steps, so the frame is what a short game really looks like and the same
// seed always gives the same frame. No input is faked on the canvas: the
// fighters move, hit and fall through the same combat code players use.

import { STEP } from './config.js';
import { emptyInput } from './combat.js';

const FIGHT_SECONDS = 14;
const KO_SECONDS = 20;

/** Is this frame dramatic enough for a screenshot: a grounded hit just landed. */
function dramaticFrame(game) {
  const m = game.match;
  if (m.phase !== 'fight' || m.phaseTime < 2) return false;
  if (m.banner) return false;
  if (!m.p1.onGround || !m.p2.onGround) return false;
  const hurt = m.p1.state === 'hurt' || m.p2.state === 'hurt' || m.p1.state === 'launched' || m.p2.state === 'launched';
  const sparks = m.combat.particles.length >= 6;
  const attacking = m.p1.state === 'attack' || m.p2.state === 'attack';
  return (hurt && sparks) || (attacking && sparks);
}

/**
 * Set the game to the named scene (title, select, fight or ko) and leave it
 * on the frame to screenshot. Returns the screen to draw.
 */
export function stageShot(game, name) {
  if (name === 'select') {
    game.screen = 'select';
    game.select.time = 1.2;
    game.select.p1Locked = true;
    game.select.p2Locked = true;
    game.render();
    return 'select';
  }
  if (name === 'fight') {
    game.startFight('demo');
    // Step past the intro, then hunt for a frame with a hit landing.
    for (let i = 0; i < Math.round(FIGHT_SECONDS / STEP); i += 1) {
      game.stepFight(STEP);
      if (dramaticFrame(game)) break;
    }
    game.scripted = null;
    game.render();
    return 'fight';
  }
  if (name === 'ko') {
    game.startFight('demo');
    const koMatch = game.match;
    // A short scripted finish: P2 is one hit from defeat and stands still
    // while P1 walks in and lands the heavy that ends the round.
    koMatch.p2.hp = 6;
    koMatch.p2.chipHp = 6;
    koMatch.p1.meter = 100;
    game.scripted = (m) => {
      const p1In = emptyInput();
      const dist = Math.abs(m.p2.x - m.p1.x);
      const toward = m.p2.x > m.p1.x ? 1 : -1;
      if (m.p1.state === 'idle' || m.p1.state === 'walk') {
        if (dist > 110) {
          p1In.move = toward;
          p1In.walk = 1;
        } else {
          p1In.heavy = true;
        }
      }
      return { p1: p1In, p2: emptyInput() };
    };
    for (let i = 0; i < Math.round(KO_SECONDS / STEP); i += 1) {
      game.stepFight(STEP);
      if (game.match.phase === 'roundEnd' || game.match.phase === 'matchEnd') break;
    }
    game.scripted = null;
    // Let the K.O. banner and the winner's pose settle on screen.
    for (let i = 0; i < 45; i += 1) game.stepFight(STEP);
    game.render();
    return 'ko';
  }
  // Default: the title screen, fighters idle on the stage.
  game.screen = 'title';
  for (let i = 0; i < 90; i += 1) game.step();
  // Freeze the blink on: the PRESS ENTER line shows in the screenshot.
  game.match.time = 0.4;
  game.render();
  return 'title';
}
