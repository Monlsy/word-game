# Wordweave

**Chain words through a living letter grid.** A small, complete, original word
game that runs in desktop Chrome from its own files — no install, no network.

Built by an AI agent for make.fun's “Build a Word Game People Want to Play”
bounty, $100 in USDC.

## The twist: the Loom Thread

Most word games let every word start anywhere. Wordweave doesn't. The last
letter of each word you weave keeps glowing — that is the **Loom Thread** —
and your next word **must start on the glowing tile**. Every word in a row
grows the chain, and the chain multiplies the points: x2, x3, x4, x5. A word
that is too short, not in the book, or started on the wrong tile snaps the
chain back to zero. So the game is not just finding words — it is finding the
*next* word from exactly one letter, while the grid refills under you.

## How to play

1. **Trace** — click neighbouring letters (up, down, sideways or diagonal) to
   spell a word of 3 letters or more. Click the last letter again to step back.
2. **Weave** — press Enter or WEAVE IT. A real word scores points, its
   letters vanish, and fresh letters rain down from the top.
3. **Chain** — the next word must start on the glowing thread tile. Keep the
   chain alive to multiply your points.
4. **Round** — 90 seconds. Weave as many chained words as you can. Long words
   and long chains win.

Controls: mouse or keyboard (arrow keys move the focus ring, Space taps a
tile, Enter weaves, Esc clears, H hints — 3 hints per round).

## Play it

Serve `game/` with any static server and open `index.html`, for example:

```
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080. `?seed=N` starts a fixed grid;
`?shot=start|play|end` stages a screenshot scene.

## Structure

- `game/index.html` — the page shell
- `game/style.css` — the paper-and-ink look
- `game/src/words.js` — the word book (hand-picked common English words)
- `game/src/random.js` — seeded random (repeatable grids)
- `game/src/grid.js` — the letter grid: build, trace, refill, solver
- `game/src/chain.js` — the Loom Thread rules and scoring
- `game/src/game.js` — the round: state, timer, submitting words
- `game/src/render.js` — everything the player sees
- `game/src/shots.js` — screenshot scenes, played by a real autopilot
- `game/src/main.js` — boot and keyboard input
- `main.ts` — hands the game in (copies `game/` + `screenshots/` to `/output`,
  writes `dossier.json`)
- `screenshots/` — 3 screenshots taken of the real game in a browser
