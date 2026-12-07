// The Fold Book screen (D6, FB1; core/book.js): one page per kind, each
// entry drawn with the game's own painters, opened once met. Unmet
// entries are a dashed outline with "Not met yet" and where to look
// (shape and words, never color alone). Back (or Esc) returns to the title.

import { el } from './dom.js';
import { BOOK_PAGES, bookPage, bookCount } from '../core/book.js';
import { lessonFor } from '../core/lessons.js';
import { createLayer } from '../core/board.js';
import { TILE, ITEM } from '../core/tiles.js';
import { drawSwatch } from '../render/renderer.js';
import { drawCreature } from '../render/creatures.js';
import { playLesson } from './lessons.js';

const ART = 56; // css px

/** The layers a tile entry draws, bottom first. */
function tileLayers(entry) {
  const top = createLayer(entry.tile);
  if (entry.ref === 'lock') return [createLayer(TILE.FLOOR), top];
  if (entry.ref === 'plate') top.link = 1;
  const n = entry.height || 1;
  return [...Array.from({ length: n - 1 }, () => createLayer(TILE.FLOOR)), top];
}

/** A small canvas with the entry's picture (a creature, a tile, a sheet, a verb's glyph). */
function art(entry, palette) {
  const node = document.createElement('canvas');
  node.className = 'book-art';
  node.setAttribute('aria-hidden', 'true');
  node.width = node.height = ART * 2;
  const g = node.getContext('2d');
  if (!g) return node;
  g.scale(2, 2);
  if (entry.kind === 'creature') {
    drawCreature(g, palette, { kind: entry.ref, hp: 1, maxHp: 1 }, 4, 4, ART - 8, { shadow: false });
  } else if (entry.kind === 'tile') {
    const layers = tileLayers(entry);
    const size = ART - 10 - (layers.length - 1) * 4;
    drawSwatch(g, palette, layers, 5, 5, size);
    if (entry.ref === 'lock') {
      // The key beside its lock: a second, smaller sheet.
      const key = createLayer(TILE.FLOOR);
      key.item = ITEM.KEY;
      drawSwatch(g, palette, [key], ART - 26, ART - 26, 24);
    }
  } else if (entry.kind === 'material') {
    const sheet = createLayer(TILE.FLOOR);
    drawSwatch(g, palette, [sheet, createLayer(TILE.FLOOR)], 6, 6, ART - 16);
    g.fillStyle = palette.glyph || palette.ink;
    g.font = `600 ${Math.round(ART * 0.3)}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText({ paper: '≈', foil: '✦', card: '┄' }[entry.ref] || '', ART / 2, ART / 2 - 2);
  } else {
    drawSwatch(g, palette, [createLayer(TILE.FLOOR)], 6, 6, ART - 12);
    g.fillStyle = palette.glyph || palette.ink;
    g.font = `600 ${Math.round(ART * 0.42)}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(entry.glyph || '', ART / 2, ART / 2);
  }
  return node;
}

/** One entry: picture, name, text; or an outline with where to look. */
function entryCard(entry, palette, showMe) {
  if (!entry.met) {
    return el('li', { class: 'book-entry book-unmet' },
      el('div', { class: 'book-art book-blank', 'aria-hidden': 'true', text: '?' }),
      el('div', { class: 'book-text' },
        el('strong', { text: 'Not met yet' }),
        el('span', { class: 'setting-note', text: entry.where })));
  }
  const lesson = entry.hint && lessonFor(entry.hint);
  return el('li', { class: 'book-entry' },
    art(entry, palette),
    el('div', { class: 'book-text' },
      el('strong', { text: entry.name }),
      el('span', { class: 'setting-note', text: entry.text }),
      entry.tally ? el('span', { class: 'book-tally', text: `${entry.tally.label}: ${entry.tally.n}` }) : null,
      lesson ? el('button', {
        class: 'btn howto-show', type: 'button', 'aria-label': `Show me ${entry.name}: the ${lesson.title} lesson`,
        onclick: () => showMe(lesson.id),
      }, 'Show me') : null));
}

export const bookScreen = {
  mount(root, ctx, params = {}) {
    ctx.renderer.setScene(null);
    const palette = ctx.renderer.palette;
    let pageId = BOOK_PAGES.some((p) => p.id === params.page) ? params.page : BOOK_PAGES[0].id;
    const back = () => ctx.router.go('title');
    const showMe = (id) => playLesson(ctx, id, 'book', { to: 'book', page: pageId });
    const { met, total } = bookCount(ctx.meta);
    const tabs = el('div', { class: 'book-tabs', role: 'group', 'aria-label': 'Pages' });
    const list = el('ul', { class: 'book-list', 'aria-live': 'polite' });
    function show() {
      const page = bookPage(ctx.meta, pageId);
      tabs.replaceChildren(...BOOK_PAGES.map((p) => {
        const pg = bookPage(ctx.meta, p.id);
        const n = pg.entries.filter((e) => e.met).length;
        return el('button', {
          class: `btn ${p.id === pageId ? 'btn-primary' : 'btn-secondary'} book-tab`, type: 'button', 'data-page': p.id,
          'aria-pressed': String(p.id === pageId), 'aria-label': `${p.title}: ${n} of ${pg.entries.length} met`,
          onclick: () => {
            pageId = p.id;
            show();
          },
        }, `${p.title} ${n}/${pg.entries.length}`);
      }));
      list.replaceChildren(...page.entries.map((e) => entryCard(e, palette, showMe)));
    }
    show();
    root.append(el('div', { class: 'menu settings book' },
      el('h2', { class: 'outcome-title', text: 'Fold Book' }),
      el('p', { class: 'subtitle', text: `${met} of ${total} met. Everything you meet on a floor gets a page.` }),
      tabs,
      list,
      el('div', { class: 'menu-buttons' },
        el('button', { class: 'btn btn-primary book-back', type: 'button', onclick: back }, 'Back'))));
    root.querySelector('.book-back')?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  },
};
