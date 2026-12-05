import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreAnswer, BANK } from '../src/index.js';
import { renderHtml, renderCard, renderMarkdown, renderTerminal, badge, badgeEndpoint, badgeColor, cardHeadline, scorecard } from '../src/render/index.js';
import { esc, truncate } from '../src/render/escape.js';
import { fitText, ellipsize, textWidth } from '../src/render/theme.js';

const r = scoreAnswer(readFileSync(new URL('../examples/answers/transit-app.md', import.meta.url), 'utf8'), BANK, { source: 'x.md' });
const evil = scoreAnswer('<script>alert(1)</script> "quoted" & more words to reach the minimum length of twenty words for scoring here please thanks', { ...BANK[0], title: '<img src=x onerror=alert(1)>' }, { source: '<b>src</b>' });

test('card is 1200x630 with full-bleed background', () => {
  const s = renderCard(r);
  assert.match(s, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="1200" height="630" viewBox="0 0 1200 630"/);
  assert.match(s, /<rect width="1200" height="630" fill="#C9A227"\/>/);
  assert.ok(!/href=|xlink|https?:\/\/(?!www\.w3\.org)/.test(s.replace(/github\.com\/yashkkapilesh\/pm-interview-gym/g, '')));
});
test('card escapes user text', () => {
  const s = renderCard(evil);
  assert.ok(!s.includes('<img src=x'));
  assert.ok(s.includes('&lt;img'));
});
test('html escapes user text and sets CSP', () => {
  const h = renderHtml(evil);
  assert.ok(!h.includes('<script>alert'));
  assert.ok(!h.includes('<b>src</b>'));
  assert.match(h, /Content-Security-Policy" content="default-src 'none'/);
  assert.ok(!/<script/i.test(h));
});
test('html has footer lockup and dark mode', () => {
  const h = renderHtml(r);
  assert.match(h, /Part of the PM tools family/);
  assert.match(h, /prefers-color-scheme:dark/);
  assert.match(renderHtml(r, { theme: 'dark' }), /<html lang="en" data-theme="dark">/);
});
test('html is deterministic', () => assert.equal(renderHtml(r), renderHtml(r)));
test('card headline fits two lines within the column', () => {
  const h = cardHeadline('Unanimous decision, lost the clarifying round and many other words that go on and on');
  assert.ok(h.lines.length <= 2);
  for (const l of h.lines) assert.ok(textWidth(l, h.size, 800) <= 560);
});
test('fitText shrinks before truncating', () => {
  const f = fitText('A fairly long headline that needs room', { maxWidth: 400, maxSize: 60, minSize: 30, maxLines: 2 });
  assert.equal(f.truncated, false);
  assert.ok(f.size < 60);
});
test('ellipsize adds an ellipsis', () => assert.ok(ellipsize('x'.repeat(200), 100, 16).endsWith('…')));
test('esc and truncate', () => {
  assert.equal(esc(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
  assert.equal(truncate('abcdef', 4), 'abc…');
});
test('scorecard height grows with wide layout', () => assert.ok(scorecard(r, { width: 1000, wide: true }).height > scorecard(r, { width: 432 }).height));
test('scorecard circles lost rounds in red pen', () => assert.equal((scorecard(r, { width: 432 }).svg.match(/<ellipse/g) ?? []).length, r.rounds.filter((x) => x.points < 8).length));
test('markdown has the round table and escapes', () => {
  assert.match(renderMarkdown(r), /\| 4 \| Metrics \|/);
  assert.ok(!renderMarkdown(evil).includes('<script>'));
});
test('terminal fits 80 columns without colour', () => {
  for (const line of renderTerminal(r, { color: false, verbose: true }).split('\n')) assert.ok(line.length <= 80, line);
  assert.ok(!renderTerminal(r, { color: false }).includes('\x1b['));
});
test('badge url and endpoint', () => {
  const b = badge(r);
  assert.match(b.url, /^https:\/\/img\.shields\.io\/badge\/mock%20interview-50%2F60%20unanimous%20decision-brightgreen$/);
  assert.deepEqual(badgeEndpoint(b), { schemaVersion: 1, label: 'mock interview', message: '50/60 unanimous decision', color: 'brightgreen' });
  assert.equal(badgeColor(10), 'red');
});
