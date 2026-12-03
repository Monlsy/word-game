// game.js — the round: state, timer, and what a submitted word does.
//
// A round lasts 90 seconds. The player traces words on the grid and submits
// them; a good word scores, weaves its letters out of the grid and moves the
// thread, a bad one snaps the chain. The round ends when the timer runs out,
// and the game remembers the words found, the longest chain and the best word
// for the end screen.

import { GRID_SIZE, allGridWords, buildGrid, inTrace, isNeighbour, letterAt, traceForWord, traceWord, weaveOut, wordsFrom } from './grid.js';
import { makeRandom } from './random.js';
import { isWord } from './words.js';
import { newChain, pointsFor, snapChain, weaveWord } from './chain.js';

export const ROUND_SECONDS = 90;
export const MIN_WORD = 3;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** A fresh round on a seeded grid that is guaranteed to hold words. */
export function newGame(seed = 1) {
  const random = makeRandom(seed);
  let grid = buildGrid(random);
  let tries = 0;
  while (allGridWords(grid).size < 8 && tries < 40) {
    grid = buildGrid(random);
    tries += 1;
  }
  return {
    seed,
    random,
    grid,
    screen: SCREEN_TITLE,
    score: 0,
    timeLeft: ROUND_SECONDS,
    chain: newChain(),
    trace: [],
    wordsFound: [],
    bestWord: null,
    longestChain: 0,
    message: { text: 'Trace a word on the grid, then press Enter.', kind: 'info' },
    lastPoints: null,
    hintsLeft: 3,
    hintTrace: null,
  };
}

/** Start the round: title screen gives way to the timer. */
export function startRound(game) {
  game.screen = SCREEN_PLAY;
  game.message = { text: 'Trace a word — 3 letters or more.', kind: 'info' };
}

/** One second of the round; true when the timer just ran out. */
export function tick(game) {
  if (game.screen !== SCREEN_PLAY) return false;
  game.timeLeft -= 1;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.screen = SCREEN_OVER;
    game.trace = [];
    return true;
  }
  return false;
}

/**
 * Tap a tile while playing. The first tap starts a trace; later taps extend
 * it to a neighbouring, unused tile, or step back by tapping the previous
 * tile. Returns false when the tap cannot extend the trace.
 */
export function tapTile(game, row, col) {
  if (game.screen !== SCREEN_PLAY) return false;
  if (letterAt(game.grid, row, col) === null) return false;
  const trace = game.trace;
  if (trace.length === 0) {
    if (game.chain.thread !== null && (game.chain.thread.row !== row || game.chain.thread.col !== col)) {
      game.message = { text: 'The thread glows — start on the glowing tile.', kind: 'warn' };
      return false;
    }
    game.trace = [{ row, col }];
    return true;
  }
  const last = trace[trace.length - 1];
  if (trace.length >= 2) {
    const prev = trace[trace.length - 2];
    if (prev.row === row && prev.col === col) {
      game.trace = trace.slice(0, -1);
      return true;
    }
  }
  if (inTrace(trace, row, col)) return false;
  if (!isNeighbour(last, { row, col })) return false;
  game.trace = [...trace, { row, col }];
  return true;
}

/** Clear the trace in progress. */
export function clearTrace(game) {
  game.trace = [];
  game.hintTrace = null;
}

/**
 * Spend a hint: light up one word the grid holds, starting on the thread tile
 * when there is one. Returns the lit trace, or null when no hint is left or
 * no word exists.
 */
export function useHint(game) {
  if (game.screen !== SCREEN_PLAY || game.hintsLeft <= 0) return null;
  let pool = [];
  if (game.chain.thread !== null) {
    pool = [...wordsFrom(game.grid, game.chain.thread.row, game.chain.thread.col)];
  }
  if (pool.length === 0) pool = [...allGridWords(game.grid)];
  if (pool.length === 0) return null;
  pool.sort();
  const word = pool[Math.floor(game.random() * pool.length)];
  const trace = traceForWord(game.grid, word, game.chain.thread);
  if (trace === null) return null;
  game.hintsLeft -= 1;
  game.hintTrace = trace;
  game.message = { text: `Hint: "${word}" is on the grid — follow the blue tiles. (${game.hintsLeft} hints left)`, kind: 'info' };
  return trace;
}

/** The word the current trace spells, or '' when nothing is traced. */
export function currentWord(game) {
  return game.trace.length === 0 ? '' : traceWord(game.grid, game.trace);
}

/**
 * Submit the traced word. Scores and weaves a good word, snaps the chain on
 * a bad one, and always clears the trace. Returns what happened, for the
 * banner and the score popup.
 */
export function submitWord(game) {
  if (game.screen !== SCREEN_PLAY) return { ok: false, reason: 'not-playing' };
  const word = currentWord(game);
  const cells = [...game.trace];
  game.trace = [];
  game.lastPoints = null;
  if (word.length < MIN_WORD) {
    game.chain = snapChain();
    game.message = { text: `"${word || '—'}" is too short — words need ${MIN_WORD} letters. Chain snapped.`, kind: 'bad' };
    return { ok: false, reason: 'short', word };
  }
  if (!isWord(word)) {
    game.chain = snapChain();
    game.message = { text: `"${word}" is not in the word list. Chain snapped.`, kind: 'bad' };
    return { ok: false, reason: 'not-word', word };
  }
  const points = pointsFor(word, game.chain.length);
  game.score += points;
  game.lastPoints = { word, points };
  game.wordsFound.push({ word, points });
  if (game.bestWord === null || points > game.bestWord.points) game.bestWord = { word, points };
  // Weave the word's letters out of the grid and move the thread to its last tile.
  game.chain = weaveWord(game.chain, cells[cells.length - 1]);
  if (game.chain.length > game.longestChain) game.longestChain = game.chain.length;
  weaveOut(game.grid, cells, game.random);
  game.message = {
    text: `"${word}" woven! +${points} points — chain x${Math.min(game.chain.length, 5)}. Next word starts on the glowing tile.`,
    kind: 'good',
  };
  // A thread with no word starting on it is a dead end: let it fizzle so the
  // player is never stuck staring at a glowing tile with nothing to spell.
  if (wordsFrom(game.grid, game.chain.thread.row, game.chain.thread.col).size === 0) {
    game.chain = snapChain();
    game.message = { text: `"${word}" woven! +${points} points — but no word starts on the thread, so the thread fizzles.`, kind: 'good' };
  }
  return { ok: true, reason: 'woven', word, points };
}
