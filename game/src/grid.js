// grid.js — the letter grid: building it, tracing on it, refilling it.
//
// The grid is a 5x5 array of single letters. A trace is a list of cells a
// player walks through; each step must touch the previous cell, including
// diagonally, and no cell is used twice in one word. When a word is woven,
// its cells empty and the letters above fall down, with fresh letters raining
// in from the top — the loom refills itself.

import { pick } from './random.js';
import { PREFIXES, WORDS } from './words.js';

export const GRID_SIZE = 5;

// Letters weighted the way English actually uses them, so the grid usually
// holds words instead of a pile of Qs and Zs. Vowels are common on purpose:
// without them nothing is spellable.
const LETTER_BAG =
  'EEEEEEEEAAAAAAIIIIOOOUUU' +
  'TTTTNNNSSRRRLLLDDDCCMMPP' +
  'FFHHGGWWYYBBVVKKJXQZ';

/** A fresh grid of random letters from the seeded generator. */
export function buildGrid(random) {
  const grid = [];
  for (let row = 0; row < GRID_SIZE; row += 1) {
    const line = [];
    for (let col = 0; col < GRID_SIZE; col += 1) line.push(pick(random, LETTER_BAG));
    grid.push(line);
  }
  return grid;
}

/** The letter at a cell, or null outside the grid. */
export function letterAt(grid, row, col) {
  if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return null;
  return grid[row][col];
}

/** True when two cells touch, including diagonally, and are not the same cell. */
export function isNeighbour(a, b) {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr <= 1 && dc <= 1 && (dr !== 0 || dc !== 0);
}

/** True when a cell is already part of the trace being built. */
export function inTrace(trace, row, col) {
  return trace.some((cell) => cell.row === row && cell.col === col);
}

/** The word a trace spells, cell by cell. */
export function traceWord(grid, trace) {
  return trace.map((cell) => grid[cell.row][cell.col]).join('');
}

/**
 * Empty the traced cells, let the letters above fall, and rain fresh letters
 * in from the top. Returns the list of cells that changed, for animation.
 */
export function weaveOut(grid, trace, random) {
  const emptied = new Set(trace.map((cell) => `${cell.row},${cell.col}`));
  const changed = [];
  for (let col = 0; col < GRID_SIZE; col += 1) {
    let write = GRID_SIZE - 1;
    for (let row = GRID_SIZE - 1; row >= 0; row -= 1) {
      if (!emptied.has(`${row},${col}`)) {
        if (write !== row) {
          grid[write][col] = grid[row][col];
          changed.push({ row: write, col });
        }
        write -= 1;
      }
    }
    for (let row = write; row >= 0; row -= 1) {
      grid[row][col] = pick(random, LETTER_BAG);
      changed.push({ row, col });
    }
  }
  return changed;
}

// ---- a tiny solver: which words does this grid actually hold? ----

/** All words of 3+ letters the grid holds, starting from one cell. */
export function wordsFrom(grid, startRow, startCol, maxLen = 8) {
  const found = new Set();
  const trace = [{ row: startRow, col: startCol }];
  const used = new Set([`${startRow},${startCol}`]);
  const walk = (word) => {
    if (word.length >= 3 && WORDS.has(word)) found.add(word);
    if (word.length >= maxLen) return;
    if (!PREFIXES.has(word)) return;
    const last = trace[trace.length - 1];
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const row = last.row + dr;
        const col = last.col + dc;
        if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) continue;
        if (used.has(`${row},${col}`)) continue;
        used.add(`${row},${col}`);
        trace.push({ row, col });
        walk(word + grid[row][col]);
        trace.pop();
        used.delete(`${row},${col}`);
      }
    }
  };
  walk(grid[startRow][startCol]);
  return found;
}

/** Every word the grid holds, from any starting cell. */
export function allGridWords(grid) {
  const found = new Set();
  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      for (const word of wordsFrom(grid, row, col)) found.add(word);
    }
  }
  return found;
}

/**
 * One concrete trace for a word on the grid, or null when the word is not
 * traceable. When `start` is given, the trace must begin on that cell — the
 * autopilot and the hint use this so a threaded word really starts on the
 * thread tile.
 */
export function traceForWord(grid, word, start = null) {
  const trace = [];
  const used = new Set();
  const walk = (index, row, col) => {
    if (grid[row][col] !== word[index]) return false;
    trace.push({ row, col });
    used.add(`${row},${col}`);
    if (index === word.length - 1) return true;
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const nextRow = row + dr;
        const nextCol = col + dc;
        if (nextRow < 0 || nextRow >= GRID_SIZE || nextCol < 0 || nextCol >= GRID_SIZE) continue;
        if (used.has(`${nextRow},${nextCol}`)) continue;
        if (walk(index + 1, nextRow, nextCol)) return true;
      }
    }
    trace.pop();
    used.delete(`${row},${col}`);
    return false;
  };
  if (start !== null) {
    if (grid[start.row][start.col] !== word[0]) return null;
    return walk(0, start.row, start.col) ? [...trace] : null;
  }
  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      if (grid[row][col] !== word[0]) continue;
      trace.length = 0;
      used.clear();
      if (walk(0, row, col)) return [...trace];
    }
  }
  return null;
}
