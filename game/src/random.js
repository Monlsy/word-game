// random.js — one small seeded random source for the whole game.
//
// A mulberry32 generator: tiny, fast, and repeatable from a seed, so the
// screenshot scenes (?shot=...) always stage the same grid and the same words.
// The game never needs crypto randomness; a seed is enough.

export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item from an array with the seeded generator. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
