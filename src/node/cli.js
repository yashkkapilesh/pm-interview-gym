// Command-line interface. Node-only.
import { writeFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scoreAnswer, BANK, VERSION, TYPES, TYPE_LABELS, findQuestion, pickQuestion, validateBank, rubricFor } from '../index.js';
import { renderTerminal, renderMarkdown, renderHtml, renderCard, badge, badgeEndpoint } from '../render/index.js';
import { readText, readStdin, loadQuestionDir } from './files.js';
import { detectProvider, describeTarget, followups, buildPrompt } from './llm.js';
import { serve } from './serve.js';
import { wrap } from '../render/terminal.js';

export const PKG_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const HELP = `pm-interview-gym ${VERSION}: mock PM interviews, scored round by round like a boxing judge.

Usage
  pm-interview-gym <answer.md> [options]     Score an answer (use - for stdin)
  pm-interview-gym demo                      Keyless demo on a bundled example answer
  pm-interview-gym ask [--type <type>]       Print a question to practise (today's, or --seed)
  pm-interview-gym bank [--type <type>]      List the question bank
  pm-interview-gym rubric                    Print the rounds each question type is scored on
  pm-interview-gym validate <dir>            Check question files before contributing them
  pm-interview-gym web [--port 8790]         Serve the practice web app on 127.0.0.1

Options
  -q, --question <id>          question the answer is for (else "question:" in its front matter)
  -s, --seconds <n>            how long the answer took; otherwise estimated at 130 words a minute
  -b, --bank <dir>             add question files from a folder to the bundled bank
  -t, --type <type>            product-sense | execution | strategy | behavioural
      --seed <text>            seed for "ask" (default: today's date)
  -f, --format <fmt>           text (default) | json | md | html
  -o, --out <file>             write the report to a file instead of stdout
      --card <file.svg>        write a 1200x630 share card
      --badge                  print a shields.io badge URL and Markdown snippet
      --badge-json <file>      write shields.io endpoint JSON
      --fail-under <n>         exit 1 if the total is below n (out of 60)
      --verbose                list the evidence the judges counted, with line numbers
      --llm [provider]         ask a model for interviewer follow-ups: anthropic | openai | ollama
                               (sends the question, your answer and the round scores; never changes a score)
      --llm-model <name>       override the provider's default model
      --no-color               disable colours (NO_COLOR is also respected)
      --summary                print one summary line
  -h, --help                   show this help
  -v, --version                show version

Exit codes: 0 ok, 1 under --fail-under, 2 usage or input error
Docs: https://github.com/yashkkapilesh/pm-interview-gym`;

const VALUE_FLAGS = new Map([
  ['-q', 'question'], ['--question', 'question'], ['-s', 'seconds'], ['--seconds', 'seconds'], ['-b', 'bank'], ['--bank', 'bank'],
  ['-t', 'type'], ['--type', 'type'], ['--seed', 'seed'], ['-f', 'format'], ['--format', 'format'], ['-o', 'out'], ['--out', 'out'],
  ['--card', 'card'], ['--badge-json', 'badgeJson'], ['--fail-under', 'failUnder'], ['--llm-model', 'llmModel'], ['--port', 'port'],
]);
const BOOL_FLAGS = new Map([
  ['--badge', 'badge'], ['--verbose', 'verbose'], ['--no-color', 'noColor'], ['--summary', 'summary'], ['-h', 'help'], ['--help', 'help'], ['-v', 'version'], ['--version', 'version'],
]);

/**
 * Parse argv into positionals and options.
 * @param {string[]} argv
 */
export function parseArgs(argv) {
  /** @type {Record<string, any>} */
  const opts = {};
  /** @type {string[]} */
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const eq = a.startsWith('--') ? a.indexOf('=') : -1;
    const name = eq > 0 ? a.slice(0, eq) : a;
    if (VALUE_FLAGS.has(name)) {
      const v = eq > 0 ? a.slice(eq + 1) : argv[++i];
      if (v === undefined) throw new Error(`${name} needs a value`);
      opts[/** @type {string} */ (VALUE_FLAGS.get(name))] = v;
    } else if (BOOL_FLAGS.has(name)) opts[/** @type {string} */ (BOOL_FLAGS.get(name))] = true;
    else if (name === '--llm') {
      const next = argv[i + 1];
      if (eq > 0) opts.llm = a.slice(eq + 1);
      else if (next && ['anthropic', 'openai', 'ollama'].includes(next)) opts.llm = argv[++i];
      else opts.llm = true;
    } else if (a.startsWith('-') && a !== '-') throw new Error(`Unknown option ${a}. Run with --help.`);
    else pos.push(a);
  }
  return { opts, pos };
}

/**
 * @typedef {{stdout: (s: string) => void, stderr: (s: string) => void, env: Record<string, string|undefined>, isTTY?: boolean, fetchImpl?: typeof fetch}} IO
 */

/**
 * @param {Record<string, any>} opts
 */
function loadBank(opts) {
  const extra = opts.bank ? loadQuestionDir(resolve(String(opts.bank))) : [];
  const ids = new Set(extra.map((q) => q.id));
  return [...extra, ...BANK.filter((q) => !ids.has(q.id))];
}

/**
 * Run the CLI. Returns the exit code.
 * @param {string[]} argv
 * @param {IO} io
 */
export async function main(argv, io) {
  let parsed;
  try {
    parsed = parseArgs(argv);
  } catch (e) {
    io.stderr(`pm-interview-gym: ${/** @type {Error} */ (e).message}`);
    return 2;
  }
  const { opts, pos } = parsed;
  if (opts.version) {
    io.stdout(VERSION);
    return 0;
  }
  if (opts.help || !pos.length) {
    io.stdout(HELP);
    return opts.help ? 0 : 2;
  }
  const color = Boolean(io.isTTY) && !opts.noColor && !io.env.NO_COLOR;
  try {
    if (opts.type && !TYPES.includes(opts.type)) throw new Error(`--type must be one of ${TYPES.join(', ')}`);
    const bank = loadBank(opts);
    const cmd = pos[0];
    if (cmd === 'bank') return listBank(bank, opts, io);
    if (cmd === 'rubric') return printRubric(opts, io);
    if (cmd === 'ask') return ask(bank, opts, io);
    if (cmd === 'validate') return validate(pos[1], io);
    if (cmd === 'web') {
      const port = opts.port === undefined ? 8790 : Number(opts.port);
      if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('--port must be 0 to 65535');
      const s = await serve(PKG_ROOT, port);
      io.stdout(`pm-interview-gym web app on ${s.url} (Ctrl+C to stop). Answers stay in your browser.`);
      return await new Promise(() => {});
    }
    let text;
    let source;
    if (cmd === 'demo') {
      source = 'examples/answers/transit-app.md';
      text = readText(join(PKG_ROOT, source));
    } else if (cmd === '-') {
      source = 'stdin';
      text = await readStdin();
    } else {
      source = cmd;
      text = readText(cmd);
    }
    const seconds = opts.seconds !== undefined ? Number(opts.seconds) : undefined;
    if (seconds !== undefined && !(Number.isFinite(seconds) && seconds > 0 && seconds < 7200)) throw new Error('--seconds must be a number of seconds under 7200');
    const r = scoreAnswer(text, bank, { question: opts.question, seconds, source });

    let commentary;
    if (opts.llm) {
      const provider = detectProvider(io.env, opts.llm);
      if (!provider) throw new Error('--llm needs ANTHROPIC_API_KEY, OPENAI_API_KEY (+ OPENAI_BASE_URL) or OLLAMA_HOST in the environment');
      const target = describeTarget(provider, io.env, opts.llmModel);
      const prompt = buildPrompt(r, text);
      io.stderr(`Sending the question, your answer and the round scores (${prompt.length} characters) to ${target.host} (${provider}, model ${target.model}). Scores are not changed.`);
      try {
        commentary = await followups(r, text, { provider, model: opts.llmModel, env: io.env, fetchImpl: io.fetchImpl });
      } catch (e) {
        io.stderr(`pm-interview-gym: model follow-ups skipped: ${/** @type {Error} */ (e).message}`);
      }
    }

    const fmt = opts.format ?? 'text';
    let out;
    if (fmt === 'json') out = `${JSON.stringify(commentary ? { ...r, commentary } : r, null, 2)}\n`;
    else if (fmt === 'md') out = renderMarkdown(r, { commentary });
    else if (fmt === 'html') out = renderHtml(r, { commentary });
    else if (fmt === 'text') out = renderTerminal(r, { color: color && !opts.out, verbose: opts.verbose, commentary });
    else throw new Error('--format must be text, json, md or html');

    if (opts.summary) io.stdout(`${r.total}/${r.max} ${r.headline} (${r.question.id})`);
    else if (opts.out) {
      writeFileSync(String(opts.out), out);
      io.stderr(`wrote ${opts.out}`);
    } else io.stdout(out.replace(/\n$/, ''));

    if (opts.card) {
      writeFileSync(String(opts.card), renderCard(r));
      io.stderr(`wrote ${opts.card}`);
    }
    const b = badge(r);
    if (opts.badge) io.stdout(`\n${b.url}\n${b.markdown}`);
    if (opts.badgeJson) writeFileSync(String(opts.badgeJson), `${JSON.stringify(badgeEndpoint(b))}\n`);
    if (opts.failUnder !== undefined) {
      const n = Number(opts.failUnder);
      if (!Number.isFinite(n)) throw new Error('--fail-under must be a number');
      if (r.total < n) {
        io.stderr(`pm-interview-gym: total ${r.total} is under --fail-under ${n}`);
        return 1;
      }
    }
    return 0;
  } catch (e) {
    io.stderr(`pm-interview-gym: ${/** @type {Error} */ (e).message}`);
    return 2;
  }
}

/**
 * @param {import('../bank.js').Question[]} bank
 * @param {Record<string, any>} opts
 * @param {IO} io
 */
function listBank(bank, opts, io) {
  const qs = opts.type ? bank.filter((q) => q.type === opts.type) : bank;
  if (opts.format === 'json') {
    io.stdout(JSON.stringify(qs, null, 2));
    return 0;
  }
  io.stdout(`\n  ${qs.length} questions\n`);
  for (const t of TYPES) {
    const group = qs.filter((q) => q.type === t);
    if (!group.length) continue;
    io.stdout(`  ${TYPE_LABELS[t]}`);
    for (const q of group) {
      const title = q.title.length > 50 ? `${q.title.slice(0, 49)}…` : q.title;
      io.stdout(`    ${q.id.padEnd(22)}${title}`);
    }
    io.stdout('');
  }
  return 0;
}

/**
 * @param {Record<string, any>} opts
 * @param {IO} io
 */
function printRubric(opts, io) {
  const types = opts.type ? [opts.type] : TYPES;
  if (opts.format === 'json') {
    io.stdout(JSON.stringify(Object.fromEntries(types.map((t) => [t, rubricFor(t).map((d) => ({ id: d.id, label: d.label, asks: d.asks, signals: d.signals.map((s) => s.label) }))])), null, 2));
    return 0;
  }
  for (const t of types) {
    io.stdout(`\n  ${TYPE_LABELS[/** @type {keyof typeof TYPE_LABELS} */ (t)]}`);
    rubricFor(t).forEach((d, i) => io.stdout(`    ${i + 1}  ${d.label.padEnd(12)}${d.asks}`));
  }
  io.stdout('');
  return 0;
}

/**
 * @param {import('../bank.js').Question[]} bank
 * @param {Record<string, any>} opts
 * @param {IO} io
 */
function ask(bank, opts, io) {
  const q = opts.question ? findQuestion(bank, opts.question) : pickQuestion(bank, opts.seed ?? new Date().toISOString().slice(0, 10), opts.type);
  if (!q) throw new Error('No question found');
  if (opts.format === 'json') {
    io.stdout(JSON.stringify(q, null, 2));
    return 0;
  }
  io.stdout(`\n  ${TYPE_LABELS[q.type]}, ${q.difficulty}, about ${q.minutes} minutes   (${q.id})\n`);
  io.stdout(wrap(q.title, 78, '  '));
  if (q.prompt) io.stdout(`\n${wrap(q.prompt, 78, '  ')}`);
  io.stdout(`\n  Write your answer in a file and score it:\n    pm-interview-gym answer.md --question ${q.id}\n`);
  return 0;
}

/**
 * @param {string|undefined} dir
 * @param {IO} io
 */
function validate(dir, io) {
  if (!dir) throw new Error('validate needs a folder of question files');
  const qs = loadQuestionDir(resolve(dir));
  const problems = validateBank(qs);
  if (problems.length) {
    io.stderr(problems.join('\n'));
    return 1;
  }
  io.stdout(`${qs.length} question file${qs.length === 1 ? '' : 's'} OK`);
  return 0;
}
