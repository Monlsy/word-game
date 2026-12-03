// main.js — boot and input wiring for Wordweave.
//
// Reads ?shot=start|play|end to stage a screenshot scene (see shots.js), or
// ?seed=N to start a fresh game on a fixed grid. Otherwise starts on the
// title screen with a random seed. Keyboard: Enter weaves, Escape clears,
// H hints, arrows move a focus ring between tiles, Space taps the focused tile.

import { clearTrace, newGame, startRound, submitWord, tapTile, tick, useHint, SCREEN_OVER, SCREEN_PLAY } from './game.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const root = document.getElementById('root');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '') || Math.floor(Math.random() * 100000);

let game;
if (shot !== null) {
  const staged = stageShot(shot, 7);
  game = staged.game;
} else {
  game = newGame(seed);
}

let focusCell = { row: 2, col: 2 };
let timerId = null;

function draw() {
  render(root, game, {
    start: () => {
      startRound(game);
      startTimer();
      draw();
    },
    tap: (row, col) => {
      focusCell = { row, col };
      tapTile(game, row, col);
      draw();
    },
    submit: () => {
      submitWord(game);
      draw();
    },
    clear: () => {
      clearTrace(game);
      draw();
    },
    hint: () => {
      useHint(game);
      draw();
    },
    restart: () => {
      game = newGame(Math.floor(Math.random() * 100000));
      startRound(game);
      startTimer();
      draw();
    },
  });
  markFocus();
}

function markFocus() {
  const tiles = root.querySelectorAll('.tile');
  for (const tile of tiles) {
    const row = Number(tile.dataset.row);
    const col = Number(tile.dataset.col);
    tile.classList.toggle('focused', game.screen === SCREEN_PLAY && row === focusCell.row && col === focusCell.col);
  }
}

function startTimer() {
  if (timerId !== null) window.clearInterval(timerId);
  timerId = window.setInterval(() => {
    if (tick(game)) {
      window.clearInterval(timerId);
      timerId = null;
    }
    draw();
  }, 1000);
}

document.addEventListener('keydown', (event) => {
  if (game.screen === SCREEN_PLAY) {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitWord(game);
      draw();
    } else if (event.key === 'Escape') {
      clearTrace(game);
      draw();
    } else if (event.key === 'h' || event.key === 'H') {
      useHint(game);
      draw();
    } else if (event.key === ' ') {
      event.preventDefault();
      tapTile(game, focusCell.row, focusCell.col);
      draw();
    } else if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      const delta = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
      focusCell = {
        row: Math.max(0, Math.min(4, focusCell.row + delta[0])),
        col: Math.max(0, Math.min(4, focusCell.col + delta[1])),
      };
      markFocus();
    }
  } else if (game.screen === SCREEN_OVER && event.key === 'Enter') {
    game = newGame(Math.floor(Math.random() * 100000));
    startRound(game);
    startTimer();
    draw();
  }
});

draw();
