// Signal matching: the building block of every scoring round. Browser-safe, pure.
import { excerpt } from '../text.js';

/**
 * @typedef {object} Evidence
 * @property {string} signal  signal id
 * @property {string} label   signal label in plain words
 * @property {number} line    1-based line in the answer file (0 when not tied to a line)
 * @property {string} text    short excerpt
 */

/**
 * @typedef {object} Ctx
 * @property {string[]} lines      answer body lines
 * @property {number} lineOffset   file line number of lines[0]
 * @property {string} text         answer body
 * @property {string[]} words      lowercased words
 * @property {number} wordCount
 * @property {number|undefined} seconds  measured answer time, when known
 * @property {import('../bank.js').Question} question
 */

/**
 * @typedef {object} Signal
 * @property {string} id
 * @property {string} label
 * @property {RegExp} [re]  matched case-insensitively against each line
 * @property {'early'} [where]  only count matches in the first third of the answer
 * @property {(ctx: Ctx) => Evidence[]} [test]  custom check instead of a pattern
 */

/**
 * Find the first match of one signal (pattern signals) or run its custom test.
 * @param {Signal} s
 * @param {Ctx} ctx
 * @returns {Evidence[]}
 */
export function matchSignal(s, ctx) {
  if (s.test) return s.test(ctx);
  if (!s.re) return [];
  const re = new RegExp(s.re.source, s.re.flags.includes('i') ? s.re.flags : `${s.re.flags}i`);
  const total = ctx.text.length;
  let offset = 0;
  for (let i = 0; i < ctx.lines.length; i++) {
    const line = ctx.lines[i];
    const m = re.exec(line);
    if (m && !(s.where === 'early' && offset + m.index > Math.max(400, total / 3))) {
      return [{ signal: s.id, label: s.label, line: ctx.lineOffset + i, text: excerpt(line, m.index, m[0].length) }];
    }
    offset += line.length + 1;
  }
  return [];
}

/**
 * Count how many distinct signals fire, with one piece of evidence each.
 * @param {Signal[]} signals
 * @param {Ctx} ctx
 */
export function matchAll(signals, ctx) {
  /** @type {Evidence[]} */
  const hits = [];
  /** @type {Signal[]} */
  const missing = [];
  for (const s of signals) {
    const e = matchSignal(s, ctx);
    if (e.length) hits.push(e[0]);
    else missing.push(s);
  }
  return { hits, missing };
}

/**
 * Points for a round from distinct signals found: 2 for showing up, up to 10 at the target.
 * @param {number} found
 * @param {number} target
 */
export function pointsFor(found, target) {
  if (found <= 0) return 2;
  return Math.min(10, Math.round(2 + (8 * found) / target));
}
