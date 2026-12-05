// Question bank: parse and validate question files (Markdown with a small front matter block).
// Browser-safe. The CLI loads files from questions/; the web app uses the bundled copy in bank-data.js.
import { clean } from './text.js';

/** @typedef {'product-sense'|'execution'|'strategy'|'behavioural'} QuestionType */

/**
 * @typedef {object} Question
 * @property {string} id
 * @property {QuestionType} type
 * @property {string} company  company or company style ("any", "startup", "big-tech", "b2b-saas", ...)
 * @property {'easy'|'medium'|'hard'} difficulty
 * @property {number} minutes  target answer length when spoken
 * @property {string[]} keywords  topic words a strong answer tends to touch
 * @property {string} title
 * @property {string} prompt
 * @property {Record<string, string>} followups  round id -> follow-up question
 * @property {string[]} good  what a strong answer does
 * @property {string} [source]  file it came from
 */

export const TYPES = /** @type {const} */ (['product-sense', 'execution', 'strategy', 'behavioural']);
export const TYPE_LABELS = {
  'product-sense': 'Product sense',
  execution: 'Execution and metrics',
  strategy: 'Strategy',
  behavioural: 'Behavioural',
};
const DIFFICULTIES = ['easy', 'medium', 'hard'];

/**
 * Parse "---\nkey: value\n---\nbody" front matter. Values are plain strings (no YAML features).
 * @param {string} text
 * @returns {{meta: Record<string, string>, body: string, bodyLine: number}}
 */
export function frontMatter(text) {
  const t = clean(text);
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(t);
  if (!m) return { meta: {}, body: t, bodyLine: 1 };
  /** @type {Record<string, string>} */
  const meta = {};
  for (const line of m[1].split('\n')) {
    const kv = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line.trim());
    if (kv) meta[kv[1].toLowerCase()] = kv[2].trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return { meta, body: t.slice(m[0].length), bodyLine: m[0].split('\n').length };
}

/**
 * Parse one question file. Throws with a readable message when a field is missing or wrong.
 * @param {string} text
 * @param {string} [source]
 * @returns {Question}
 */
export function parseQuestion(text, source = 'question') {
  const { meta, body } = frontMatter(text);
  const fail = (/** @type {string} */ msg) => { throw new Error(`${source}: ${msg}`); };
  if (!meta.id || !/^[a-z0-9][a-z0-9-]{1,60}$/.test(meta.id)) fail('front matter needs an id of lowercase letters, digits and hyphens');
  const type = /** @type {QuestionType} */ (meta.type);
  if (!TYPES.includes(type)) fail(`type must be one of ${TYPES.join(', ')}`);
  const difficulty = /** @type {'easy'|'medium'|'hard'} */ (meta.difficulty || 'medium');
  if (!DIFFICULTIES.includes(difficulty)) fail('difficulty must be easy, medium or hard');
  const minutes = Number(meta.minutes || 6);
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 30) fail('minutes must be a number from 1 to 30');

  const lines = body.split('\n');
  const titleIdx = lines.findIndex((l) => /^#\s+\S/.test(l));
  if (titleIdx < 0) fail('needs a "# Title" line with the question');
  const title = lines[titleIdx].replace(/^#\s+/, '').trim();
  /** @type {Record<string, string[]>} */
  const sections = { prompt: [] };
  let cur = 'prompt';
  for (const line of lines.slice(titleIdx + 1)) {
    const h = /^##\s+(.+)$/.exec(line);
    if (h) {
      cur = h[1].trim().toLowerCase();
      sections[cur] = [];
    } else (sections[cur] ??= []).push(line);
  }
  /** @type {Record<string, string>} */
  const followups = {};
  for (const l of sections['follow-ups'] ?? sections.followups ?? []) {
    const f = /^[-*]\s+([a-z]+)\s*:\s*(.+)$/.exec(l.trim());
    if (f) followups[f[1]] = f[2].trim();
  }
  const good = (sections['what good looks like'] ?? []).map((l) => l.trim()).filter((l) => /^[-*]\s+/.test(l)).map((l) => l.replace(/^[-*]\s+/, ''));
  const keywords = (meta.keywords || '').split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
  return {
    id: meta.id,
    type,
    company: (meta.company || 'any').toLowerCase(),
    difficulty,
    minutes,
    keywords,
    title,
    prompt: sections.prompt.join('\n').trim(),
    followups,
    good,
    source,
  };
}

/**
 * Check a bank for duplicate ids. Returns a list of problems (empty when fine).
 * @param {Question[]} qs
 */
export function validateBank(qs) {
  const seen = new Set();
  const problems = [];
  for (const q of qs) {
    if (seen.has(q.id)) problems.push(`duplicate id ${q.id}`);
    seen.add(q.id);
    if (!q.prompt && q.type !== 'behavioural') problems.push(`${q.id}: no prompt text under the title`);
    if (Object.keys(q.followups).length < 3) problems.push(`${q.id}: add at least three follow-ups`);
    if (q.keywords.length < 3) problems.push(`${q.id}: add at least three keywords`);
  }
  return problems;
}

/**
 * Find a question by id, or by a unique prefix / title fragment.
 * @param {Question[]} qs
 * @param {string} key
 */
export function findQuestion(qs, key) {
  const k = String(key).trim().toLowerCase();
  const exact = qs.find((q) => q.id === k);
  if (exact) return exact;
  const hits = qs.filter((q) => q.id.startsWith(k) || q.title.toLowerCase().includes(k));
  return hits.length === 1 ? hits[0] : undefined;
}

/**
 * Pick a question deterministically from a seed string (e.g. today's date), optionally by type.
 * @param {Question[]} qs
 * @param {string} seed
 * @param {string} [type]
 */
export function pickQuestion(qs, seed, type) {
  const pool = type ? qs.filter((q) => q.type === type) : qs;
  if (!pool.length) return undefined;
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return [...pool].sort((a, b) => (a.id < b.id ? -1 : 1))[h % pool.length];
}
