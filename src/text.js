// Text helpers shared by the parsers and the scoring rounds. Browser-safe, pure functions.

/** Maximum answer size accepted, in characters (about 15,000 words). */
export const MAX_ANSWER_CHARS = 100_000;

/** Speaking pace used to estimate how long a written answer takes to say out loud. */
export const WORDS_PER_MINUTE = 130;

/**
 * Normalise line endings and strip a byte-order mark and control characters.
 * @param {string} s
 */
export function clean(s) {
  return String(s ?? '')
    .replace(/^﻿/, '')
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
}

/**
 * Words in a text, lowercased, apostrophes kept (I'd, don't).
 * @param {string} s
 * @returns {string[]}
 */
export function words(s) {
  return (String(s).toLowerCase().replace(/[‘’]/g, "'").match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g)) ?? [];
}

/**
 * Split into sentences (rough but deterministic). Keeps the end punctuation.
 * @param {string} s
 * @returns {string[]}
 */
export function sentences(s) {
  return String(s)
    .replace(/\n+/g, ' \n ')
    .split(/(?<=[.!?])\s+|\s\n\s/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/**
 * Paragraphs: blocks separated by blank lines.
 * @param {string} s
 */
export function paragraphs(s) {
  return String(s).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

/**
 * A short excerpt around a match, on one line, for evidence lists.
 * @param {string} line
 * @param {number} index match start within the line
 * @param {number} length match length
 * @param {number} [span] characters of context each side
 */
export function excerpt(line, index, length, span = 48) {
  const start = Math.max(0, index - span);
  const end = Math.min(line.length, index + length + span);
  let out = line.slice(start, end).trim();
  if (start > 0) out = `…${out.replace(/^\S*\s/, '')}`;
  if (end < line.length) out = `${out.replace(/\s\S*$/, '')}…`;
  return out;
}

/**
 * Format seconds as m:ss.
 * @param {number} sec
 */
export function clock(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Loose stem for keyword matching: lowercase, first 5 letters of each word.
 * "notifications" and "notify" both become "notif".
 * @param {string} w
 */
export function stem(w) {
  return w.toLowerCase().replace(/[^a-z0-9 -]/g, '').slice(0, 5);
}
