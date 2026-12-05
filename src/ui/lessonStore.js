// Tutorial progress (D4): which lessons the player has passed, and whether
// the first-launch offer was answered (TU3). Saved in localStorage under
// `foldwork.lessons` as { v: 1, done: [ids], offered }. Every access is
// guarded, as in hintStore.js. It is learning, not progress to earn: kept
// through Settings > Data > Reset progress, like the tutorial hints, and
// not in the save code.

export const LESSONS_KEY = 'foldwork.lessons';
const VERSION = 1;

function defaultStorage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

/** { done: Set of lesson ids, offered: bool }; empty when nothing (or nothing readable) is saved. */
export function loadLessons(storage = defaultStorage()) {
  try {
    const saved = JSON.parse((storage && storage.getItem(LESSONS_KEY)) || 'null');
    if (!saved || saved.v !== VERSION) return { done: new Set(), offered: false };
    const done = Array.isArray(saved.done) ? saved.done.filter((id) => typeof id === 'string') : [];
    return { done: new Set(done), offered: saved.offered === true };
  } catch {
    return { done: new Set(), offered: false };
  }
}

export function saveLessons({ done, offered }, storage = defaultStorage()) {
  try {
    if (!storage) return false;
    storage.setItem(LESSONS_KEY, JSON.stringify({ v: VERSION, done: [...done], offered: !!offered }));
    return true;
  } catch {
    return false;
  }
}

/** Ticks lesson `id` as done. Returns whether it was new and is saved. */
export function markLessonDone(id, storage = defaultStorage()) {
  const store = loadLessons(storage);
  if (store.done.has(id)) return false;
  store.done.add(id);
  return saveLessons(store, storage);
}
