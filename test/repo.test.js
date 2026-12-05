import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BANK } from '../src/index.js';
import { parseQuestion } from '../src/bank.js';

const root = new URL('..', import.meta.url);
test('bundled bank matches the question files', () => {
  const files = readdirSync(new URL('questions/', root), { recursive: true }).map(String).filter((f) => f.endsWith('.md')).sort();
  assert.equal(files.length, BANK.length);
  for (const f of files) {
    const q = parseQuestion(readFileSync(new URL(`questions/${f}`, root), 'utf8'), `questions/${f}`);
    assert.deepEqual(BANK.find((b) => b.id === q.id), q);
  }
});
test('engine stays browser-safe', () => {
  for (const f of ['index.js', 'score.js', 'bank.js', 'text.js']) assert.ok(!/from 'node:/.test(readFileSync(new URL(`src/${f}`, root), 'utf8')), f);
});
test('repo.json is valid', () => {
  const j = JSON.parse(readFileSync(new URL('repo.json', root), 'utf8'));
  assert.equal(j.name, 'pm-interview-gym');
  assert.ok(j.description.length <= 350);
  assert.ok(j.topics.length <= 12);
});
