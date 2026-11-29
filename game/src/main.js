// Bootstrapping: build the game from the URL, run a scripted screenshot
// scene when ?shot= is present, or start the live loop otherwise.
//
//   ?shot=title|select|fight|ko   a deterministic screenshot scene
//   ?cfg=c1..c5                    which candidate pairing and stage to use
//   ?seed=N                        the seed the match and AI play from

import { Game } from './game.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const canvas = document.getElementById('game');
const game = new Game(canvas, {
  candidate: params.get('cfg') || 'c1',
  seed: Number(params.get('seed') || 20261129),
});

const shot = params.get('shot');
if (shot) {
  // A screenshot scene: stage it synchronously, draw once, and mark the
  // page ready so a headless capture knows the frame is final.
  stageShot(game, shot);
  document.title = `shot:${shot}:ready`;
  window.__shotReady = true;
} else {
  game.start();
}
