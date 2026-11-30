// Saved levels (2.0, L2): up to LEVELS_MAX levels made in the editor, in
// localStorage under `foldwork.levels`. Every access is guarded, as in
// saveStore.js; when storage is blocked or full the list lives on in
// memory for the rest of the session.
//
// Stored as { v: 1, levels: [entry] }, newest first. An entry is
// { id, at, code } for a level that lints (its level code, core/level.js:
// about 60 characters) or { id, at, draft } for one that doesn't yet
// (encodeLevel refuses those): the level object itself, so a half-made
// level is never lost. An entry that no longer reads (a code from a newer
// version) is kept as it is but not listed.

import {
  encodeLevel, decodeLevel, lintLevel, LEVEL_CREATURES,
} from '../core/level.js';

export const LEVELS_KEY = 'foldwork.levels';
export const LEVELS_MAX = 50;
const VERSION = 1;

function defaultStorage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

/** The level an entry holds, or null if it doesn't read. */
export function entryLevel(entry) {
  if (!entry || typeof entry !== 'object') return null;
  if (typeof entry.code === 'string') {
    const read = decodeLevel(entry.code);
    return read.ok ? read.level : null;
  }
  const d = entry.draft;
  if (!d || typeof d !== 'object' || !Array.isArray(d.cells)) return null;
  const level = {
    w: d.w,
    h: d.h,
    cells: d.cells.map((c) => ({
      height: c && c.height, tile: c && c.tile, key: !!(c && c.key), creature: c && LEVEL_CREATURES.includes(c.creature) ? c.creature : null,
    })),
    charges: d.charges,
    spirit: d.spirit ?? null,
    title: typeof d.title === 'string' ? d.title : '',
    line: null, // a draft was never proven
    logic: d.logic,
  };
  // A draft may fail the lint, never the shape (field ranges).
  return lintLevel(level).some((p) => p.code === 'shape') ? null : level;
}

/** The entry to store for `level` (a code when it has one). */
export function levelEntry(id, level, at) {
  const code = encodeLevel(level);
  if (code) return { id, at, code };
  const {
    w, h, cells, charges, spirit, title, logic,
  } = level;
  return {
    id, at, draft: { w, h, cells, charges, spirit, title, logic },
  };
}

/** A store over `storage` (tests pass their own); `now` stamps saves. */
export function createLevelStore(storage = defaultStorage(), { now = () => Date.now() } = {}) {
  let memory = null; // the last list written (kept even when storage refused it)
  let made = 0;

  // Read storage until the first write; after that this session's copy is
  // the latest (storage may have refused the write: full, or blocked).
  function entries() {
    if (memory) return memory.slice();
    try {
      const raw = storage && storage.getItem(LEVELS_KEY);
      if (raw != null) {
        const saved = JSON.parse(raw);
        if (saved && saved.v === VERSION && Array.isArray(saved.levels)) return saved.levels.filter((e) => e && typeof e.id === 'string');
      }
    } catch {
      // Broken JSON or blocked storage: nothing saved yet.
    }
    return [];
  }

  function write(list) {
    memory = list;
    try {
      if (!storage) return false;
      storage.setItem(LEVELS_KEY, JSON.stringify({ v: VERSION, levels: list }));
      return true;
    } catch {
      return false;
    }
  }

  return {
    /**
     * Saved levels, newest first: { id, at, level, title, size,
     * playable (lints clean), proven (has a stored line) }.
     */
    list() {
      return entries().map((e) => {
        const level = entryLevel(e);
        if (!level) return null;
        return {
          id: e.id,
          at: e.at,
          level,
          title: level.title,
          size: `${level.w}×${level.h}`,
          playable: !lintLevel(level).length,
          proven: !!level.line,
        };
      }).filter(Boolean);
    },
    /** The level saved as `id`, or null. */
    get(id) {
      return entryLevel(entries().find((e) => e.id === id));
    },
    get count() {
      return entries().length;
    },
    /**
     * Save `level` as `id` (null: a new level). Returns { ok: true, id,
     * stored } (stored: it reached localStorage) or { ok: false, reason:
     * 'full' } when a new level would make more than LEVELS_MAX.
     */
    save(id, level) {
      const list = entries();
      const at = now();
      const old = id != null ? list.findIndex((e) => e.id === id) : -1;
      if (old < 0 && list.length >= LEVELS_MAX) return { ok: false, reason: 'full' };
      let key = id;
      if (key == null) {
        do key = `l${at.toString(36)}${(made++).toString(36)}`;
        while (list.some((e) => e.id === key));
      }
      if (old >= 0) list.splice(old, 1);
      list.unshift(levelEntry(key, level, at));
      return { ok: true, id: key, stored: write(list) };
    },
    remove(id) {
      const list = entries();
      const next = list.filter((e) => e.id !== id);
      if (next.length !== list.length) write(next);
    },
  };
}
