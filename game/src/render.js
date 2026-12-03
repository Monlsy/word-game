// render.js — everything the player sees: the grid, the HUD, the banners.
//
// The page is one screen with three states (title, play, over). Rendering
// rebuilds the DOM from the game object each time something changes, so what
// the player sees is always exactly what the game thinks is true.

import { GRID_SIZE } from './grid.js';
import { currentWord } from './game.js';
import { nextMultiplier } from './chain.js';
import { wordCount } from './words.js';

const HOW_TO = [
  ['1 · TRACE', 'Click neighbouring letters (up, down, sideways or diagonal) to spell a word of 3 letters or more. Click the last letter again to step back.'],
  ['2 · WEAVE', 'Press Enter or WEAVE IT to submit. A real word scores points, its letters vanish, and fresh letters rain down from the top.'],
  ['3 · THE THREAD', 'The last letter of your word keeps glowing — that is the Loom Thread. Your next word MUST start on the glowing tile, and every word in a row grows the chain: x2, x3, x4, x5 points. A wrong word snaps the chain.'],
  ['4 · THE ROUND', '90 seconds. Weave as many chained words as you can. Long words and long chains win.'],
];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** The whole page for the current game state. `on` carries the callbacks. */
export function render(root, game, on) {
  root.innerHTML = '';
  const app = el('div', 'app');
  app.appendChild(renderHeader(game));
  if (game.screen === 'title') app.appendChild(renderTitle(game, on));
  else if (game.screen === 'play') app.appendChild(renderPlay(game, on));
  else app.appendChild(renderOver(game, on));
  app.appendChild(renderFooter(game));
  root.appendChild(app);
}

function renderHeader(game) {
  const header = el('header', 'topbar');
  header.appendChild(el('div', 'logo', 'WORDWEAVE'));
  const tag = el('div', 'tagline', 'chain words through a living letter grid');
  header.appendChild(tag);
  const hud = el('div', 'hud');
  hud.appendChild(statBox('SCORE', String(game.score)));
  hud.appendChild(statBox('CHAIN', game.chain.length === 0 ? '—' : `x${Math.min(game.chain.length, 5)}`));
  hud.appendChild(statBox('TIME', formatTime(game.timeLeft)));
  header.appendChild(hud);
  return header;
}

function statBox(label, value) {
  const box = el('div', 'stat');
  box.appendChild(el('div', 'stat-label', label));
  box.appendChild(el('div', 'stat-value', value));
  return box;
}

function renderTitle(game, on) {
  const panel = el('section', 'panel title-panel');
  panel.appendChild(el('h1', 'title-big', 'WORDWEAVE'));
  panel.appendChild(el('p', 'subtitle', 'A word game about chaining words — every word hands its last letter to the next.'));
  const list = el('ol', 'howto');
  for (const [head, body] of HOW_TO) {
    const item = el('li', 'howto-item');
    item.appendChild(el('div', 'howto-head', head));
    item.appendChild(el('div', 'howto-body', body));
    list.appendChild(item);
  }
  panel.appendChild(list);
  const start = el('button', 'big-button', 'START WEAVING — 90 SECONDS');
  start.addEventListener('click', on.start);
  panel.appendChild(start);
  panel.appendChild(el('p', 'fineprint', `Keyboard: click tiles or use arrows + Enter · ${wordCount().toLocaleString('en-US')} words in the book · no install, no network`));
  return panel;
}

function renderPlay(game, on) {
  const wrap = el('section', 'play-wrap');
  const wordBar = el('div', 'wordbar');
  const word = currentWord(game);
  wordBar.appendChild(el('span', 'wordbar-label', 'YOUR WORD'));
  wordBar.appendChild(el('span', 'wordbar-word', word || '— trace letters —'));
  const mult = el('span', 'wordbar-mult', game.chain.length === 0 ? 'next word: x1' : `chain ${game.chain.length} · next word: x${nextMultiplier(game.chain.length)}`);
  wordBar.appendChild(mult);
  wrap.appendChild(wordBar);

  const gridEl = el('div', 'grid');
  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      const tile = el('button', 'tile', game.grid[row][col]);
      tile.type = 'button';
      tile.dataset.row = String(row);
      tile.dataset.col = String(col);
      const inTrace = game.trace.some((cell) => cell.row === row && cell.col === col);
      const order = game.trace.findIndex((cell) => cell.row === row && cell.col === col);
      if (inTrace) tile.classList.add('traced');
      if (order >= 0) tile.dataset.order = String(order + 1);
      const hinted = game.hintTrace !== null && game.hintTrace.some((cell) => cell.row === row && cell.col === col);
      if (hinted) tile.classList.add('hinted');
      if (game.chain.thread !== null && game.chain.thread.row === row && game.chain.thread.col === col) {
        tile.classList.add('thread');
      }
      tile.addEventListener('click', () => on.tap(row, col));
      gridEl.appendChild(tile);
    }
  }
  wrap.appendChild(gridEl);

  const banner = el('div', `banner banner-${game.message.kind}`, game.message.text);
  wrap.appendChild(banner);

  const controls = el('div', 'controls');
  const weave = el('button', 'big-button', 'WEAVE IT  (Enter)');
  weave.addEventListener('click', on.submit);
  const clear = el('button', 'ghost-button', 'CLEAR  (Esc)');
  clear.addEventListener('click', on.clear);
  const hint = el('button', 'ghost-button', `HINT — shows a word (${game.hintsLeft} left)`);
  hint.disabled = game.hintsLeft <= 0;
  hint.addEventListener('click', on.hint);
  controls.appendChild(weave);
  controls.appendChild(clear);
  controls.appendChild(hint);
  wrap.appendChild(controls);

  if (game.wordsFound.length > 0) {
    const found = el('div', 'found');
    found.appendChild(el('span', 'found-label', 'WOVEN: '));
    found.appendChild(el('span', 'found-words', game.wordsFound.map((entry) => entry.word).join(' · ')));
    wrap.appendChild(found);
  }
  return wrap;
}

function renderOver(game, on) {
  const panel = el('section', 'panel over-panel');
  panel.appendChild(el('h1', 'title-big', 'TIME UP!'));
  panel.appendChild(el('p', 'subtitle', 'The loom stops. Here is what you wove.'));
  const stats = el('div', 'over-stats');
  stats.appendChild(statBox('FINAL SCORE', String(game.score)));
  stats.appendChild(statBox('WORDS WOVEN', String(game.wordsFound.length)));
  stats.appendChild(statBox('LONGEST CHAIN', game.longestChain === 0 ? '—' : `x${Math.min(game.longestChain, 5)} (${game.longestChain} words)`));
  stats.appendChild(statBox('BEST WORD', game.bestWord === null ? '—' : `${game.bestWord.word} · +${game.bestWord.points}`));
  panel.appendChild(stats);
  if (game.wordsFound.length > 0) {
    panel.appendChild(el('p', 'found-words', game.wordsFound.map((entry) => entry.word).join(' · ')));
  }
  const again = el('button', 'big-button', 'WEAVE AGAIN');
  again.addEventListener('click', on.restart);
  panel.appendChild(again);
  return panel;
}

function renderFooter(game) {
  const footer = el('footer', 'foot');
  footer.textContent = game.screen === 'play'
    ? 'Tip: the thread tile glows gold — start your next word there to keep the chain alive.'
    : 'Wordweave · an original word game · built for make.fun';
  return footer;
}
