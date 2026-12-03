// chain.js — the Loom Thread: the twist that makes Wordweave a chain game.
//
// After a word is woven, its last tile keeps glowing. That tile is the
// thread: the next word MUST start on it, so every word hands its last letter
// to the next word's first. Each word woven in a row without a break grows
// the chain, and the chain multiplies the points. A word that breaks the
// thread — too short, not a word, or started on the wrong tile — snaps the
// chain back to zero and the thread goes dark, so the next word may start
// anywhere again.

export const MAX_MULTIPLIER = 5;
export const POINTS_PER_LETTER = 10;

/** A fresh, unthreaded chain. */
export function newChain() {
  return { length: 0, thread: null };
}

/** Points for a word at the current chain length (before this word counts). */
export function pointsFor(word, chainLength) {
  const multiplier = Math.min(chainLength + 1, MAX_MULTIPLIER);
  return POINTS_PER_LETTER * word.length * multiplier;
}

/** The multiplier the next woven word will earn. */
export function nextMultiplier(chainLength) {
  return Math.min(chainLength + 1, MAX_MULTIPLIER);
}

/**
 * Fold a woven word into the chain: the chain grows by one and the thread
 * moves to the word's last tile.
 */
export function weaveWord(chain, lastCell) {
  return { length: chain.length + 1, thread: { row: lastCell.row, col: lastCell.col } };
}

/** Snap the chain: length back to zero, thread gone. */
export function snapChain() {
  return { length: 0, thread: null };
}

/** True when a trace may start: anywhere when unthreaded, only on the thread tile when threaded. */
export function mayStartAt(chain, row, col) {
  if (chain.thread === null) return true;
  return chain.thread.row === row && chain.thread.col === col;
}
