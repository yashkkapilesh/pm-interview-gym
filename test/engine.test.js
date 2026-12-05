import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreAnswer, BANK, parseQuestion, validateBank, findQuestion, pickQuestion, frontMatter, parseAnswer, keywordCoverage, decisionFor, RUBRICS, ROUNDS, words, sentences, clock } from '../src/index.js';

const ex = (f) => readFileSync(new URL(`../examples/answers/${f}.md`, import.meta.url), 'utf8');
const q = (id) => BANK.find((x) => x.id === id);
const ps = q('ps-transit-app');
const score = (text, id = 'ps-transit-app', o = {}) => scoreAnswer(text, q(id), o);
const pad = (s) => `${s} ${'filler words about the plan here '.repeat(8)}`;
const round = (r, id) => r.rounds.find((x) => x.id === id);

test('bank has 24+ questions across all four types', () => {
  assert.ok(BANK.length >= 24);
  for (const t of Object.keys(RUBRICS)) assert.ok(BANK.filter((x) => x.type === t).length >= 5, t);
});
test('bank validates clean', () => assert.deepEqual(validateBank(BANK), []));
test('every rubric has six known rounds', () => {
  for (const ids of Object.values(RUBRICS)) {
    assert.equal(ids.length, 6);
    for (const id of ids) assert.ok(ROUNDS[id], id);
  }
});
test('frontMatter parses keys and body line', () => {
  const r = frontMatter('---\nquestion: x\nseconds: "60"\n---\nhello');
  assert.equal(r.meta.question, 'x');
  assert.equal(r.meta.seconds, '60');
  assert.equal(r.body, 'hello');
  assert.equal(r.bodyLine, 5);
});
test('frontMatter without block returns whole text', () => assert.equal(frontMatter('just text').body, 'just text'));
test('parseQuestion rejects bad type', () => assert.throws(() => parseQuestion('---\nid: a-b\ntype: nope\n---\n# T'), /type must be/));
test('parseQuestion rejects missing title', () => assert.throws(() => parseQuestion('---\nid: a-b\ntype: strategy\n---\nno title'), /Title/));
test('parseQuestion rejects bad id', () => assert.throws(() => parseQuestion('---\nid: Bad Id\ntype: strategy\n---\n# T'), /id/));
test('parseQuestion reads follow-ups and good list', () => {
  const x = parseQuestion('---\nid: t-1\ntype: strategy\nkeywords: a, b, c\n---\n# Title\nPrompt.\n## Follow-ups\n- market: Who wins?\n## What good looks like\n- One\n- Two');
  assert.equal(x.followups.market, 'Who wins?');
  assert.deepEqual(x.good, ['One', 'Two']);
  assert.deepEqual(x.keywords, ['a', 'b', 'c']);
  assert.equal(x.prompt, 'Prompt.');
});
test('validateBank flags duplicates', () => assert.ok(validateBank([ps, ps]).some((p) => p.includes('duplicate'))));
test('findQuestion by id, prefix and title', () => {
  assert.equal(findQuestion(BANK, 'ps-transit-app').id, 'ps-transit-app');
  assert.equal(findQuestion(BANK, 'ps-trans').id, 'ps-transit-app');
  assert.equal(findQuestion(BANK, 'public transit').id, 'ps-transit-app');
  assert.equal(findQuestion(BANK, 'zzz'), undefined);
});
test('pickQuestion is deterministic and respects type', () => {
  assert.equal(pickQuestion(BANK, '2026-12-05').id, pickQuestion(BANK, '2026-12-05').id);
  assert.equal(pickQuestion(BANK, 'x', 'behavioural').type, 'behavioural');
  assert.equal(pickQuestion([], 'x'), undefined);
});
test('parseAnswer reads question and seconds', () => {
  const a = parseAnswer('---\nquestion: ps-x\nseconds: 90\n---\nbody');
  assert.equal(a.question, 'ps-x');
  assert.equal(a.seconds, 90);
  assert.equal(parseAnswer('---\nseconds: abc\n---\nb').seconds, undefined);
});
test('parseAnswer caps size', () => assert.throws(() => parseAnswer('a'.repeat(100_001)), /longer/));
test('words, sentences and clock helpers', () => {
  assert.deepEqual(words("I'd ask, then GO."), ["i'd", 'ask', 'then', 'go']);
  assert.equal(sentences('One. Two? Three!').length, 3);
  assert.equal(clock(65), '1:05');
});
test('scoring is deterministic', () => assert.deepEqual(scoreAnswer(ex('transit-app'), BANK), scoreAnswer(ex('transit-app'), BANK)));
test('example transit answer: unanimous, lost metrics', () => {
  const r = scoreAnswer(ex('transit-app'), BANK);
  assert.equal(r.total, 50);
  assert.equal(r.decision.key, 'unanimous');
  assert.equal(r.worst.id, 'metrics');
  assert.match(r.headline, /lost the metrics round/);
});
test('weak answer loses on points', () => {
  const r = scoreAnswer(ex('signups-drop'), BANK);
  assert.equal(r.decision.key, 'points');
  assert.ok(r.total < 30);
});
test('behavioural answer uses the STAR rubric', () => {
  const r = scoreAnswer(ex('disagreement'), BANK);
  assert.deepEqual(r.rounds.map((x) => x.id), RUBRICS.behavioural);
  assert.equal(round(r, 'star').points, 10);
});
test('running totals add up', () => {
  const r = scoreAnswer(ex('transit-app'), BANK);
  assert.equal(r.rounds.at(-1).running, r.total);
  assert.equal(r.rounds.reduce((a, b) => a + b.points, 0), r.total);
});
test('empty answer scores zero', () => {
  const r = score('');
  assert.equal(r.total, 0);
  assert.equal(r.headline, 'No answer to score yet');
});
test('missing question throws helpful error', () => assert.throws(() => scoreAnswer('text', BANK), /Which question/));
test('unknown question throws', () => assert.throws(() => scoreAnswer('text', BANK, { question: 'nope-nope' }), /No question matches/));
test('clarify counts an early question', () => assert.ok(round(score(pad('Who is the main user here? Then the rest.')), 'clarify').hits.some((h) => h.signal === 'question')));
test('clarify ignores a late question', () => {
  const r = score(`${'We build things for riders and plan carefully. '.repeat(30)} Is that right?`);
  assert.ok(!round(r, 'clarify').hits.some((h) => h.signal === 'question'));
});
test('clarify counts assumptions', () => assert.ok(round(score(pad('I will assume we own only the app.')), 'clarify').hits.some((h) => h.signal === 'assume')));
test('metrics counts named metrics and numbers', () => {
  const m = round(score(pad('Success metric: retention up from 20% to 30%, with a guardrail on churn.')), 'metrics');
  const ids = m.hits.map((h) => h.signal);
  for (const s of ['success', 'named', 'number', 'guardrail']) assert.ok(ids.includes(s), s);
  assert.ok(m.points >= 8);
});
test('metrics finds nothing in a metric-free answer', () => assert.equal(round(score(pad('We should make it nice.')), 'metrics').points, 2));
test('trade-offs counts risks and cuts', () => {
  const ids = round(score(pad('The risk is cost. I would not build ticketing; rather than that, a pilot.')), 'tradeoffs').hits.map((h) => h.signal);
  assert.ok(ids.includes('risk') && ids.includes('cut') && ids.includes('contrast'));
});
test('structure counts lists as layout', () => assert.ok(round(score(pad('Plan:\n- one\n- two')), 'structure').hits.some((h) => h.signal === 'layout')));
test('evidence line numbers account for front matter', () => {
  const r = scoreAnswer('---\nquestion: ps-transit-app\n---\nIntro line here.\nI will assume riders matter. ' + 'more words to pass the minimum length '.repeat(4), BANK);
  assert.equal(round(r, 'clarify').hits.find((h) => h.signal === 'assume').line, 5);
});
test('diagnosis round for execution questions', () => {
  const r = score(pad('Check tracking first, then the release, then seasonality, then segment by platform and funnel step.'), 'ex-signups-drop');
  assert.ok(round(r, 'diagnosis').points >= 8);
});
test('market round for strategy', () => {
  const r = score(pad('The competitor has a moat in distribution; pricing matters. I would recommend a test.'), 'st-free-tier');
  assert.ok(round(r, 'market').points >= 8);
});
test('ownership prefers I over we', () => {
  const mine = score(pad('I decided. I wrote the plan. I led it. I asked. My call, I owned it.'), 'bh-conflict');
  const ours = score(pad('We decided. We wrote the plan. We led it. Our team did it, we shipped.'), 'bh-conflict');
  assert.ok(round(mine, 'ownership').points > round(ours, 'ownership').points);
});
test('timing uses measured seconds', () => {
  assert.equal(round(score(pad('x'), 'ps-transit-app', { seconds: 450 }), 'time').points, 10);
  assert.ok(round(score(pad('x'), 'ps-transit-app', { seconds: 60 }), 'time').points < 3);
  assert.ok(round(score(pad('x'), 'ps-transit-app', { seconds: 1200 }), 'time').points < 8);
});
test('timing estimates from words when untimed', () => assert.match(round(score(pad('x')), 'time').note, /estimated/));
test('timing never named as weakest', () => {
  const r = score(pad('Who is the user? I assume commuters.'), 'ps-transit-app', { seconds: 30 });
  assert.notEqual(r.worst.id, 'time');
});
test('decision bands', () => {
  assert.equal(decisionFor(85).key, 'unanimous');
  assert.equal(decisionFor(70).key, 'split');
  assert.equal(decisionFor(55).key, 'draw');
  assert.equal(decisionFor(10).key, 'points');
});
test('keyword coverage uses loose stems and phrases', () => {
  const c = keywordCoverage(['notification', 'real-time', 'route'], words('We notify riders with real time routes'));
  assert.deepEqual(c.hit, ['notification', 'real-time', 'route']);
});
test('follow-ups target weakest rounds from the question file', () => {
  const r = scoreAnswer(ex('transit-app'), BANK);
  assert.equal(r.followups[0].question, ps.followups.metrics);
  assert.ok(r.followups.length <= 3);
});
test('fix advice only for lost rounds', () => {
  const r = scoreAnswer(ex('transit-app'), BANK);
  for (const rd of r.rounds) assert.equal(Boolean(rd.fix), rd.points < 8);
});
