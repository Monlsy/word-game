// shots.js — the screenshot scenes behind ?shot=start|play|end.
//
// Each scene plays the real rules forward from a fresh seeded game, steered
// by a small autopilot that traces real words the grid holds, so every frame
// is what a short game really looks like — never staged by hand. The same
// seed always gives the same frame. The scenes exist so the screenshots the
// maker hands in show the game as it is played: its how-to screen, a round
// in progress with words and feedback, and the end of a round.

import { allGridWords, traceForWord, wordsFrom } from './grid.js';
import { newGame, startRound, submitWord, tapTile, tick } from './game.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './game.js';

/** The best word the autopilot can weave next: longest first, then alphabetical. */
function pickWord(game) {
  if (game.chain.thread !== null) {
    const threaded = [...wordsFrom(game.grid, game.chain.thread.row, game.chain.thread.col)];
    if (threaded.length > 0) {
      threaded.sort((a, b) => b.length - a.length || a.localeCompare(b));
      return { word: threaded[0], start: game.chain.thread };
    }
  }
  const words = [...allGridWords(game.grid)];
  words.sort((a, b) => b.length - a.length || a.localeCompare(b));
  return words.length === 0 ? null : { word: words[0], start: null };
}

/** Trace and submit one word through the real input path. */
function playWord(game, picked) {
  const trace = traceForWord(game.grid, picked.word, picked.start);
  if (trace === null) return false;
  for (const cell of trace) tapTile(game, cell.row, cell.col);
  submitWord(game);
  return true;
}

/**
 * Set `game` to the named scene (start, play or end) and return the screen to
 * draw. `seed` fixes the grid; the scenes below use seed 7.
 */
export function stageShot(name, seed = 7) {
  const game = newGame(seed);
  if (name !== 'play' && name !== 'end') {
    return { game, screen: SCREEN_TITLE };
  }
  startRound(game);
  // Play real words until at least 3 are woven and the chain is alive, so the
  // frame shows a chain in progress — never a snapped one.
  let played = 0;
  let attempts = 0;
  while (attempts < 12 && (game.wordsFound.length < 3 || game.chain.length < 2)) {
    const picked = pickWord(game);
    if (picked === null) break;
    playWord(game, picked);
    tick(game);
    played += 1;
    attempts += 1;
  }
  if (name === 'play') {
    // Trace one more word and leave it on the grid, unsubmitted, so the frame
    // shows a word in progress with its feedback from the words just woven.
    const picked = pickWord(game);
    if (picked !== null) {
      const trace = traceForWord(game.grid, picked.word, picked.start);
      if (trace !== null) {
        for (const cell of trace) tapTile(game, cell.row, cell.col);
      }
    }
    return { game, screen: SCREEN_PLAY };
  }
  // End scene: keep playing until the timer runs out.
  let guard = 0;
  while (game.screen === SCREEN_PLAY && guard < 400) {
    const picked = pickWord(game);
    if (picked !== null) playWord(game, picked);
    tick(game);
    guard += 1;
  }
  return { game, screen: SCREEN_OVER };
}
