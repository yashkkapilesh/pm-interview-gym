// pm-interview-gym web app. Imports the exact same engine modules as the CLI.
// Security: no network calls (CSP connect-src 'none'), no HTML-string injection; user text goes
// through textContent. The scorecard SVG is built by the escaping renderer and parsed as XML.
import { scoreAnswer, BANK, TYPE_LABELS, pickQuestion, clock } from '../src/index.js';
import { scorecardSvg, renderCard, renderHtml, badge } from '../src/render/index.js';
import { EXAMPLE } from './examples.js';

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const typeSel = /** @type {HTMLSelectElement} */ ($('type'));
const qSel = /** @type {HTMLSelectElement} */ ($('question'));
const answer = /** @type {HTMLTextAreaElement} */ ($('answer'));
const timerBtn = $('timer');
const voiceBtn = /** @type {HTMLButtonElement} */ ($('voice'));

const state = {
  /** @type {import('../src/bank.js').Question} */
  q: BANK[0],
  started: 0,
  elapsed: 0,
  /** @type {number|undefined} */
  tick: undefined,
  example: false,
  /** @type {ReturnType<typeof scoreAnswer>|null} */
  report: null,
};

/**
 * @param {string} tag
 * @param {Record<string, string>} [attrs]
 * @param {...(Node|string|null|undefined|false)} kids
 */
function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === 'class' ? (n.className = v) : n.setAttribute(k, v);
  for (const c of kids) if (c !== null && c !== undefined && c !== false) n.append(typeof c === 'string' ? document.createTextNode(c) : c);
  return n;
}

function fillQuestions() {
  const t = typeSel.value;
  const qs = BANK.filter((q) => !t || q.type === t);
  qSel.replaceChildren(...qs.map((q) => el('option', { value: q.id }, `${t ? '' : `${TYPE_LABELS[q.type]}: `}${q.title}`)));
  if (!qs.some((q) => q.id === state.q.id)) state.q = qs[0];
  qSel.value = state.q.id;
}

function showQuestion() {
  const q = state.q;
  $('qmeta').textContent = `${TYPE_LABELS[q.type]}, ${q.difficulty}, aim for about ${q.minutes} minutes`;
  $('qtitle').textContent = q.title;
  $('qprompt').textContent = q.prompt;
  $('qprompt').hidden = !q.prompt;
  $('good').replaceChildren(...q.good.map((g) => el('li', {}, g)));
}

function seconds() {
  const live = state.started ? (Date.now() - state.started) / 1000 : 0;
  const s = state.elapsed + live;
  return s >= 5 ? s : undefined;
}

function update() {
  const text = state.example && !state.started && !state.elapsed ? EXAMPLE.text : answer.value;
  const r = scoreAnswer(text, state.q, { seconds: state.example ? seconds() ?? EXAMPLE.seconds : seconds(), source: state.example ? 'example answer' : 'your answer' });
  state.report = r;
  $('headline').textContent = r.headline;
  $('summary').textContent = r.stats.words < 20 ? r.summary : `${r.summary} ${r.decision.plain}`;
  const won = r.rounds.filter((x) => x.points >= 8).length;
  setFig('figPts', String(r.total), `/${r.max}`);
  setFig('figWon', String(won), `/${r.rounds.length}`);
  const sec = r.stats.seconds ?? (r.stats.words / 130) * 60;
  setFig('figTime', clock(sec), '');
  $('figTimeLbl').textContent = r.stats.seconds !== undefined ? `Time, target ${r.question.minutes} min` : `Estimated time, target ${r.question.minutes} min`;
  setFig('figWords', String(r.stats.words), '');

  const doc = new DOMParser().parseFromString(scorecardSvg(r, { width: 432 }), 'image/svg+xml');
  $('card').replaceChildren(document.importNode(doc.documentElement, true));

  $('rounds').replaceChildren(...r.rounds.map((rd) => el('li', {},
    el('span', { class: 'n' }, String(rd.n)),
    el('span', { class: 'lbl' }, rd.label),
    el('span', { class: `pts${rd.points < 8 ? ' lost' : ''}` }, String(rd.points)),
    el('p', { class: 'sub dim' }, rd.hits.length ? `Counted: ${rd.hits.map((h) => h.label.toLowerCase()).join('; ')}` : 'Nothing the judges could count yet'),
    rd.fix ? el('p', { class: 'sub' }, rd.fix) : null)));
  $('followups').replaceChildren(...r.followups.map((f) => el('li', {}, el('span', { class: 'r' }, f.round), f.question)));
}

/**
 * @param {string} id
 * @param {string} big
 * @param {string} small
 */
function setFig(id, big, small) {
  $(id).replaceChildren(big, ...(small ? [el('small', {}, small)] : []));
}

function loadExample() {
  state.q = BANK.find((q) => q.id === EXAMPLE.question) ?? BANK[0];
  typeSel.value = '';
  fillQuestions();
  showQuestion();
  answer.value = EXAMPLE.text;
  state.example = true;
  resetTimer();
  $('exampleNote').textContent = 'Example answer loaded. Edit it or clear it to write your own.';
  update();
}

function leaveExample() {
  if (!state.example) return;
  state.example = false;
  $('exampleNote').textContent = '';
}

function resetTimer() {
  clearInterval(state.tick);
  state.started = 0;
  state.elapsed = 0;
  timerBtn.textContent = 'Start timer';
  timerBtn.setAttribute('aria-pressed', 'false');
  $('clock').textContent = '0:00';
}

let pending = 0;
answer.addEventListener('input', () => {
  leaveExample();
  clearTimeout(pending);
  pending = window.setTimeout(update, 150);
});
typeSel.addEventListener('change', () => { fillQuestions(); showQuestion(); update(); });
qSel.addEventListener('change', () => {
  state.q = BANK.find((q) => q.id === qSel.value) ?? state.q;
  showQuestion();
  update();
});
$('another').addEventListener('click', () => {
  const next = pickQuestion(BANK.filter((q) => q.id !== state.q.id), String(Date.now()), typeSel.value || undefined);
  if (next) state.q = next;
  fillQuestions();
  showQuestion();
  update();
});
timerBtn.addEventListener('click', () => {
  leaveExample();
  if (state.started) {
    state.elapsed += (Date.now() - state.started) / 1000;
    state.started = 0;
    clearInterval(state.tick);
    timerBtn.textContent = 'Resume timer';
    timerBtn.setAttribute('aria-pressed', 'false');
    update();
  } else {
    state.started = Date.now();
    timerBtn.textContent = 'Stop timer';
    timerBtn.setAttribute('aria-pressed', 'true');
    state.tick = window.setInterval(() => { $('clock').textContent = clock(seconds() ?? (Date.now() - state.started) / 1000); }, 500);
  }
});
$('clear').addEventListener('click', () => {
  leaveExample();
  answer.value = '';
  resetTimer();
  update();
  answer.focus();
});
$('example').addEventListener('click', loadExample);

// Voice mode: the browser's Web Speech API, where available.
const SR = /** @type {any} */ (window).SpeechRecognition || /** @type {any} */ (window).webkitSpeechRecognition;
/** @type {any} */
let rec = null;
if (!SR) {
  voiceBtn.disabled = true;
  $('voiceNote').textContent = 'Voice answers need a browser with speech recognition (recent Chrome, Edge or Safari). Typing works everywhere.';
} else {
  $('voiceNote').textContent = 'Speak starts the timer and transcribes your answer. Your browser may send audio to its speech-recognition service; type instead to keep your answer in this tab.';
  voiceBtn.addEventListener('click', () => {
    if (rec) {
      rec.stop();
      return;
    }
    leaveExample();
    rec = new SR();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = document.documentElement.lang || 'en';
    rec.onresult = (/** @type {any} */ e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) answer.value = `${answer.value.replace(/\s*$/, '')}${answer.value.trim() ? ' ' : ''}${e.results[i][0].transcript.trim()}`;
      }
      update();
    };
    rec.onerror = (/** @type {any} */ e) => { $('voiceNote').textContent = `Voice stopped: ${e.error === 'not-allowed' ? 'microphone permission was refused' : e.error}.`; };
    rec.onend = () => {
      rec = null;
      voiceBtn.textContent = 'Speak';
      voiceBtn.setAttribute('aria-pressed', 'false');
    };
    rec.start();
    voiceBtn.textContent = 'Stop speaking';
    voiceBtn.setAttribute('aria-pressed', 'true');
    if (!state.started) timerBtn.click();
  });
}

/**
 * @param {string} name
 * @param {string} body
 * @param {string} type
 */
function download(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(`Saved ${name}`);
}
/** @param {string} s */
function toast(s) {
  $('toast').textContent = s;
}
$('dlCard').addEventListener('click', () => state.report && download(`${state.q.id}-card.svg`, renderCard(state.report), 'image/svg+xml'));
$('dlHtml').addEventListener('click', () => state.report && download(`${state.q.id}-report.html`, renderHtml(state.report), 'text/html'));
$('dlJson').addEventListener('click', () => state.report && download(`${state.q.id}.json`, JSON.stringify(state.report, null, 2), 'application/json'));
$('copyBadge').addEventListener('click', async () => {
  if (!state.report) return;
  try {
    await navigator.clipboard.writeText(badge(state.report).markdown);
    toast('Badge Markdown copied');
  } catch {
    toast(badge(state.report).markdown);
  }
});

fillQuestions();
loadExample();
