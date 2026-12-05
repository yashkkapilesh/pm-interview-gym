import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('voice mode discloses optional external speech processing at the point of use', () => {
  const app = fs.readFileSync(new URL('../web/app.js', import.meta.url), 'utf8');
  const supportedBranch = app.slice(app.indexOf("} else {\n  $('voiceNote').textContent"), app.indexOf("voiceBtn.addEventListener('click'"));
  assert.match(supportedBranch, /may send audio to its speech-recognition service/);
  assert.match(supportedBranch, /type instead to keep your answer in this tab/);
  const html = fs.readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /Your answers never leave this tab/);
  assert.match(html, /Scoring runs in your browser/);
});
