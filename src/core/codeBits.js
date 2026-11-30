// Bits ↔ typed codes, shared by save codes (core/saveCode.js, 'FW-') and
// level codes (core/level.js, 'FL-'). Pure; no DOM.
//
// A code is Crockford base32 (no I, L, O, U) in groups of four after a
// prefix and a dash. Reading is forgiving: case, spaces and dashes don't
// matter, O reads as 0 and I / L as 1, and the prefix may be left off (a
// code's first character must then never start the prefix). A CRC-10
// (poly 0x233) closes the bits: it catches any one mistyped character and
// any swap of two neighbours. Zero bits pad to a whole character.

export const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const CRC_BITS = 10;
const CRC_POLY = 0x233;

/** Append `value` to `out` as `bits` bits, most significant first. */
export function writeBits(out, value, bits) {
  for (let i = bits - 1; i >= 0; i--) out.push(Math.floor(value / 2 ** i) % 2);
}

/** The `n`-bit number at `at` in a bit list. */
export function readNumber(bits, at, n) {
  let v = 0;
  for (let i = 0; i < n; i++) v = v * 2 + bits[at + i];
  return v;
}

/** CRC-10 (poly 0x233, start 0x3FF) of a bit list. */
export function crc10(bits) {
  let crc = 0x3ff;
  for (const b of bits) {
    const top = (crc >> 9) & 1;
    crc = (crc << 1) & 0x3ff;
    if (top ^ b) crc ^= CRC_POLY;
  }
  return crc;
}

/**
 * The code for a list of [value, bits] fields: their bits, the CRC, zero
 * padding, as '<prefix>-XXXX-XXXX-...'. Null if a field doesn't fit (a
 * code is never wrong, only missing).
 */
export function fieldsToCode(fields, prefix) {
  if (fields.some(([v, bits]) => !Number.isInteger(v) || v < 0 || v >= 2 ** bits)) return null;
  const out = [];
  for (const [v, bits] of fields) writeBits(out, v, bits);
  writeBits(out, crc10(out), CRC_BITS);
  while (out.length % 5) out.push(0);
  let chars = '';
  for (let i = 0; i < out.length; i += 5) chars += ALPHABET[readNumber(out, i, 5)];
  return `${prefix}-${chars.match(/.{1,4}/g).join('-')}`;
}

/**
 * A typed code's bits, read forgivingly: { bits } or { reason }: 'empty',
 * 'format' (a character outside the alphabet).
 */
export function codeToBits(text, prefix) {
  let s = String(text ?? '').toUpperCase().replace(/[\s-]+/g, '');
  if (!s) return { reason: 'empty' };
  if (s.startsWith(prefix)) s = s.slice(prefix.length);
  s = s.replace(/O/g, '0').replace(/[IL]/g, '1');
  const bits = [];
  for (const ch of s) {
    const v = ALPHABET.indexOf(ch);
    if (v < 0) return { reason: 'format' };
    writeBits(bits, v, 5);
  }
  return { bits };
}

/**
 * A reader over a bit list: read(n) takes the next n bits (throws
 * RangeError past the end), and check() reads the CRC of everything
 * before it and the padding (under one character, all zero): true when
 * both are right.
 */
export function bitReader(bits) {
  let at = 0;
  const read = (n) => {
    if (at + n > bits.length) throw new RangeError('short');
    const v = readNumber(bits, at, n);
    at += n;
    return v;
  };
  const check = () => {
    const sum = crc10(bits.slice(0, at));
    if (read(CRC_BITS) !== sum) return false;
    return bits.length - at < 5 && !bits.slice(at).some((b) => b);
  };
  return { read, check };
}

/**
 * Whether `bits` end in a sound CRC-10 over everything before it (with
 * the zero padding under one character): how a code from a newer version,
 * whose fields can't be read, is told from a typo or stray text. Every
 * code version keeps the CRC last for this.
 */
export function endsWithCrc(bits) {
  for (let pad = 0; pad < 5; pad++) {
    const end = bits.length - pad;
    if (end < CRC_BITS + 4 || bits.slice(end).some((b) => b)) continue;
    if (crc10(bits.slice(0, end - CRC_BITS)) === readNumber(bits, end - CRC_BITS, CRC_BITS)) return true;
  }
  return false;
}
