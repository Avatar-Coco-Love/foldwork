// Share the game (title screen), or a challenge: a link that starts a run
// on the sharer's seed (pause menu, playtest P6). Phones and most desktop
// browsers open the system share sheet; elsewhere the link is copied to
// the clipboard. When neither works, the caller shows the link to copy.
//
// Only a title and the link are shared: Chrome on Android joins any text
// with the url into one plain-text share (the sheet then says "Sharing
// text"). Link previews take the blurb from index.html's og:description.

import { isCodeSeed } from '../core/saveCode.js';
import { clampGrade } from '../core/grades.js';
import { decodeLevel } from '../core/level.js';
import { levelStatus, codeProblemText } from '../core/prove.js';
import { el } from './dom.js';

/**
 * The address to share: the live site named in the link-preview tags
 * (index.html og:url), else this page without its query string (dev
 * params stay private).
 */
export function shareUrl(doc = document, loc = location) {
  const meta = doc.querySelector('meta[property="og:url"]');
  return (meta && meta.getAttribute('content')) || `${loc.origin}${loc.pathname}`;
}

/** The query parameter a challenge link carries the run seed in. */
export const CHALLENGE_PARAM = 'challenge';

/** The query parameter a challenge link carries the run's grade in (D7; absent: 0). */
export const GRADE_PARAM = 'grade';

/** A link that challenges a friend to the run seed `seed`, at `grade` (D7) when 1+. */
export function challengeUrl(seed, base = shareUrl(), grade = 0) {
  const url = new URL(base);
  url.searchParams.set(CHALLENGE_PARAM, seed);
  const g = clampGrade(grade);
  if (g) url.searchParams.set(GRADE_PARAM, String(g));
  return url.href;
}

/** The grade a page's query `params` carry (a challenge's, or dev ?grade=N; D7): 0-8. */
export function challengeGrade(params) {
  return clampGrade(params && params[GRADE_PARAM]);
}

/** The seed a page's query `params` challenge the player to, or null. */
export function challengeSeed(params) {
  const seed = params && params[CHALLENGE_PARAM];
  return isCodeSeed(seed) ? seed : null;
}

/** The query parameter a shared level's link carries its level code in (L3). */
export const LEVEL_PARAM = 'level';

/** A link that opens the level with code `code`. */
export function levelUrl(code, base = shareUrl()) {
  const url = new URL(base);
  url.searchParams.set(LEVEL_PARAM, code);
  return url.href;
}

/**
 * The level a page's query `params` link to (?level=CODE), read strictly
 * (core/level.js decodeLevel), or null when there is no such param:
 *   { ok: false, text }   the code doesn't read (`text` says so in words)
 *   { ok: true, level, status }   status: core/prove.js levelStatus(),
 *                         whose 'bad' and 'newer' come back as ok: false
 */
export function readLevelLink(params) {
  const code = params && params[LEVEL_PARAM];
  if (code == null) return null;
  const read = decodeLevel(String(code));
  if (!read.ok) return { ok: false, text: codeProblemText(read.reason) };
  const status = levelStatus(read.level);
  if (status.status === 'bad') return { ok: false, text: codeProblemText('data') };
  if (status.status === 'newer') return { ok: false, text: codeProblemText('version') };
  return { ok: true, level: read.level, status };
}

/** What navigator.share is given. */
export function shareData(url, title = 'Foldwork') {
  return { title, url };
}

/**
 * Share `url` (under `title`, default 'Foldwork'). Resolves to how it went: 'shared', 'copied', 'cancelled'
 * (the player closed the share sheet) or 'manual' (nothing worked; show
 * the link).
 */
export async function shareGame(url, nav = navigator, title = undefined) {
  const data = shareData(url, title);
  if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare(data))) {
    try {
      await nav.share(data);
      return 'shared';
    } catch (err) {
      if (err && err.name === 'AbortError') return 'cancelled';
      // Not allowed here (no user gesture, a blocked frame): try copying.
    }
  }
  try {
    if (nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      await nav.clipboard.writeText(url);
      return 'copied';
    }
  } catch {
    // Clipboard blocked: fall through to showing the link.
  }
  return 'manual';
}

/** Copy `text` to the clipboard; resolves to whether it worked. */
export async function copyText(text, nav = navigator) {
  try {
    if (nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      await nav.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Blocked: the player copies from the box.
  }
  return false;
}

/** A read-only text box holding `value`, selected when focused (to copy by hand). */
export function codeField(value, label) {
  const field = el('input', {
    class: 'share-link code-field', type: 'text', readonly: true, value, 'aria-label': label,
  });
  field.addEventListener('focus', () => field.select());
  return field;
}
