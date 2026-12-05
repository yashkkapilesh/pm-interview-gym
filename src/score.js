// Score an answer against its question's rubric. Deterministic: the same answer always gets the same card.
import { clean, words, stem, MAX_ANSWER_CHARS } from './text.js';
import { frontMatter, findQuestion } from './bank.js';
import { rubricFor, scoreRound, DEFAULT_FOLLOWUPS } from './rules/index.js';

/**
 * @typedef {object} Round
 * @property {number} n        round number, 1-based
 * @property {string} id
 * @property {string} label
 * @property {string} asks
 * @property {number} points   0-10
 * @property {number} running  running total after this round
 * @property {import('./rules/signals.js').Evidence[]} hits
 * @property {string[]} missing  signal labels not found
 * @property {string} note
 * @property {string} fix      advice, empty when the round was won (8+)
 */

/**
 * @typedef {object} Report
 * @property {string} tool
 * @property {string} version
 * @property {string} source
 * @property {import('./bank.js').Question} question
 * @property {Round[]} rounds
 * @property {number} total
 * @property {number} max
 * @property {number} percent
 * @property {{key: string, label: string, short: string, plain: string}} decision
 * @property {string} headline
 * @property {string} headlineShort  a shorter headline for the share card
 * @property {string} summary
 * @property {{words: number, seconds: number|undefined, keywordsHit: string[], keywordsMissed: string[]}} stats
 * @property {{round: string, question: string}[]} followups
 * @property {Round|undefined} best
 * @property {Round|undefined} worst
 */

export const VERSION = '0.1.0';

/** Decision bands on the 60-point card, highest first. */
export const DECISIONS = [
  { key: 'unanimous', min: 80, label: 'Won by unanimous decision', short: 'Unanimous decision', plain: 'Strong answer. Ready for the real thing.' },
  { key: 'split', min: 65, label: 'Won by split decision', short: 'Split decision', plain: 'Good answer with gaps an interviewer will probe.' },
  { key: 'draw', min: 50, label: 'Scored a draw', short: 'Draw', plain: 'Mixed answer. Fix the lost rounds and go again.' },
  { key: 'points', min: 0, label: 'Lost on points', short: 'Lost on points', plain: 'Not there yet. Work on the lost rounds one at a time.' },
];

/**
 * @param {number} percent
 */
export function decisionFor(percent) {
  return DECISIONS.find((d) => percent >= d.min) ?? DECISIONS[DECISIONS.length - 1];
}

/**
 * Parse an answer file: optional front matter (question, seconds) and the answer body.
 * @param {string} text
 */
export function parseAnswer(text) {
  const t = clean(text);
  if (t.length > MAX_ANSWER_CHARS) throw new Error(`Answer is longer than ${MAX_ANSWER_CHARS.toLocaleString('en-US')} characters`);
  const { meta, body, bodyLine } = frontMatter(t);
  const seconds = meta.seconds !== undefined && meta.seconds !== '' ? Number(meta.seconds) : undefined;
  return {
    question: meta.question || undefined,
    seconds: seconds !== undefined && Number.isFinite(seconds) && seconds > 0 ? seconds : undefined,
    body,
    bodyLine,
  };
}

/**
 * Which of the question's keywords the answer touches (loose stem match).
 * @param {string[]} keywords
 * @param {string[]} ws answer words
 */
export function keywordCoverage(keywords, ws) {
  const stems = new Set(ws.map(stem));
  const text = ` ${ws.join(' ')} `;
  const hit = [];
  const missed = [];
  for (const k of keywords) {
    const parts = k.split(/[\s-]+/).filter(Boolean);
    const ok = parts.length > 1 ? text.includes(` ${parts.join(' ')} `) || parts.every((p) => stems.has(stem(p))) : stems.has(stem(k));
    (ok ? hit : missed).push(k);
  }
  return { hit, missed };
}

/**
 * Score an answer.
 * @param {string} answerText  answer file contents (front matter optional)
 * @param {import('./bank.js').Question[]|import('./bank.js').Question} bankOrQuestion
 * @param {{question?: string, seconds?: number, source?: string}} [opts]
 * @returns {Report}
 */
export function scoreAnswer(answerText, bankOrQuestion, opts = {}) {
  const a = parseAnswer(answerText);
  /** @type {import('./bank.js').Question|undefined} */
  let q;
  if (Array.isArray(bankOrQuestion)) {
    const key = opts.question ?? a.question;
    if (!key) throw new Error('Which question is this answering? Add "question: <id>" to the answer\'s front matter or pass --question <id>.');
    q = findQuestion(bankOrQuestion, key);
    if (!q) throw new Error(`No question matches "${key}". Run "pm-interview-gym bank" to list them.`);
  } else q = bankOrQuestion;

  const lines = a.body.split('\n');
  const ws = words(a.body);
  const seconds = opts.seconds ?? a.seconds;
  /** @type {import('./rules/signals.js').Ctx} */
  const ctx = { lines, lineOffset: a.bodyLine, text: a.body, words: ws, wordCount: ws.length, seconds, question: q };

  let running = 0;
  /** @type {Round[]} */
  const rounds = rubricFor(q.type).map((def, i) => {
    const r = scoreRound(def, ctx);
    running += r.points;
    return { n: i + 1, id: def.id, label: def.label, asks: def.asks, points: r.points, running, hits: r.hits, missing: r.missing, note: r.note, fix: r.points >= 8 ? '' : def.fix };
  });
  const max = rounds.length * 10;
  const total = running;
  const percent = Math.round((total / max) * 100);
  const d = decisionFor(percent);
  // Best and worst: ties go to the earlier round on the card, so the result is stable.
  const best = rounds.reduce((x, y) => (y.points > x.points ? y : x), rounds[0]);
  // Timing is reported but never named as the weakest skill: it is a symptom of the other rounds.
  const skills = rounds.filter((r) => r.id !== 'time');
  const worst = skills.reduce((x, y) => (y.points < x.points ? y : x), skills[0]);
  const weakest = [...skills].sort((x, y) => x.points - y.points || x.n - y.n);
  const cov = keywordCoverage(q.keywords, ws);

  const lost = rounds.filter((r) => r.points < 8);
  const headline = ws.length < 20
    ? 'No answer to score yet'
    : !lost.length
      ? `${d.label}, every round won`
      : d.key === 'points' || d.key === 'draw'
        ? `${d.label}, weakest on ${weakest[0].label.toLowerCase()} and ${weakest[1].label.toLowerCase()}`
        : worst.points <= 4
          ? `${d.label}, but lost the ${worst.label.toLowerCase()} round`
          : `${d.label}, weakest on ${worst.label.toLowerCase()}`;
  const headlineShort = ws.length < 20
    ? 'No answer to score yet'
    : !lost.length
      ? `${d.short}, every round won`
      : d.key === 'points' || d.key === 'draw'
        ? `${d.short}: work on ${weakest[0].label.toLowerCase()}`
        : worst.points <= 4
          ? `${d.short}, lost the ${worst.label.toLowerCase()} round`
          : `${d.short}, weakest on ${worst.label.toLowerCase()}`;
  const summary = ws.length < 20
    ? 'Write or say at least a few sentences and the judges will score six rounds.'
    : `${total} of ${max} points across ${rounds.length} rounds. Strongest round: ${best.label.toLowerCase()} (${best.points}). ${lost.length ? `${lost.length} round${lost.length === 1 ? '' : 's'} under 8: ${lost.map((r) => r.label.toLowerCase()).join(', ')}.` : 'No round under 8.'}`;

  const followups = [...rounds]
    .filter((r) => r.id !== 'time' && r.points < 10)
    .sort((x, y) => x.points - y.points || x.n - y.n)
    .slice(0, 3)
    .map((r) => ({ round: r.label, question: q.followups[r.id] ?? /** @type {Record<string, string>} */ (DEFAULT_FOLLOWUPS)[r.id] ?? DEFAULT_FOLLOWUPS.structure }));

  return {
    tool: 'pm-interview-gym',
    version: VERSION,
    source: opts.source ?? 'answer',
    question: q,
    rounds,
    total,
    max,
    percent,
    decision: { key: d.key, label: d.label, short: d.short, plain: d.plain },
    headlineShort,
    headline,
    summary,
    stats: { words: ws.length, seconds, keywordsHit: cov.hit, keywordsMissed: cov.missed },
    followups,
    best,
    worst,
  };
}
