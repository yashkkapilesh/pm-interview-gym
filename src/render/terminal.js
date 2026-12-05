// Terminal output: aligned, 80 columns, gold for the headline number, NO_COLOR respected.
import { TYPE_LABELS } from '../bank.js';
import { pipText } from './theme.js';
import { clock, WORDS_PER_MINUTE } from '../text.js';

/**
 * @param {boolean} on
 */
function painter(on) {
  const wrap = (/** @type {string} */ a, /** @type {string} */ b) => (/** @type {string} */ s) => (on ? `\x1b[${a}m${s}\x1b[${b}m` : s);
  return { bold: wrap('1', '22'), dim: wrap('2', '22'), gold: wrap('1;38;2;201;162;39', '0'), red: wrap('31', '39'), yellow: wrap('33', '39') };
}

/**
 * Word-wrap to a width with an indent.
 * @param {string} text
 * @param {number} width
 * @param {string} indent
 */
export function wrap(text, width, indent) {
  const out = [];
  let line = '';
  for (const w of String(text).split(/\s+/).filter(Boolean)) {
    if (line && indent.length + line.length + 1 + w.length > width) {
      out.push(indent + line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) out.push(indent + line);
  return out.join('\n');
}

/** @param {string} s @param {number} n */
const pad = (s, n) => (s.length >= n ? s.slice(0, n) : s + ' '.repeat(n - s.length));
/** @param {string} s @param {number} n */
const lpad = (s, n) => (s.length >= n ? s : ' '.repeat(n - s.length) + s);

/**
 * @param {import('../score.js').Report} r
 * @param {{color?: boolean, verbose?: boolean, commentary?: string}} [opts]
 */
export function renderTerminal(r, opts = {}) {
  const c = painter(Boolean(opts.color));
  const q = r.question;
  const time = r.stats.seconds !== undefined ? `${clock(r.stats.seconds)} timed` : `${clock((r.stats.words / WORDS_PER_MINUTE) * 60)} estimated`;
  const title = q.title.length > 62 ? `${q.title.slice(0, 61)}…` : q.title;
  const out = [
    '',
    `  ${c.bold('pm-interview-gym')}  ${TYPE_LABELS[q.type]}, ${q.minutes}-minute answer`,
    `                    ${title}`,
    '',
    `  ${c.gold(`${r.total}/${r.max}`)}  ${c.bold(r.headline)}`,
    wrap(`${r.summary} ${r.decision.plain}`, 78, '  '),
    '',
    `  ${c.dim('Rd  Round        Points        Score  Total')}`,
  ];
  for (const rd of r.rounds) {
    const lost = rd.points < 8;
    const pips = lost ? c.red(pipText(rd.points)) : pipText(rd.points);
    const score = lpad(String(rd.points), 5);
    out.push(`  ${lpad(String(rd.n), 2)}  ${pad(rd.label, 11)}  ${pips}  ${lost ? c.red(score) : score}  ${lpad(String(rd.running), 5)}`);
  }
  out.push(`      ${pad('Decision', 11)}  ${r.decision.label}`);
  out.push('', `  Time    ${time}, target ${q.minutes} min      Words ${r.stats.words}      Topic words ${r.stats.keywordsHit.length}/${q.keywords.length}`);
  const lost = r.rounds.filter((rd) => rd.fix);
  if (lost.length) {
    out.push('', `  ${c.bold('Rounds to win next time')}`);
    for (const rd of lost) {
      out.push(`  ${c.yellow(pad(`${rd.label} ${rd.points}`, 14))}${wrap(rd.fix, 78, ' '.repeat(16)).trimStart()}`);
    }
  }
  if (opts.verbose) {
    out.push('', `  ${c.bold('Evidence')}`);
    for (const rd of r.rounds) for (const h of rd.hits) out.push(`  ${pad(rd.label, 12)}${pad(h.line ? `line ${h.line}` : '', 9)}${h.label}`);
  }
  out.push('', `  ${c.bold('Follow-ups an interviewer would ask')}`);
  r.followups.forEach((f, i) => out.push(`  ${i + 1}. ${wrap(f.question, 78, '     ').trimStart()}`));
  if (opts.commentary) out.push('', `  ${c.bold('Interviewer commentary (optional model)')}`, wrap(opts.commentary, 78, '  '));
  out.push('');
  return out.join('\n');
}
