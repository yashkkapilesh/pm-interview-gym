// Markdown report (for PR comments, notes and agents).
import { escMd } from './escape.js';
import { TYPE_LABELS } from '../bank.js';
import { pipText, TOOL, REPO } from './theme.js';

/**
 * @param {import('../score.js').Report} r
 * @param {{commentary?: string}} [opts]
 */
export function renderMarkdown(r, opts = {}) {
  const q = r.question;
  const out = [
    `# ${escMd(r.headline)}`,
    '',
    `**${r.total}/${r.max}**, ${escMd(r.decision.label.toLowerCase())}. ${escMd(r.decision.plain)}`,
    '',
    `Question (${escMd(TYPE_LABELS[q.type])}, ${q.minutes} min): ${escMd(q.title)}`,
    '',
    '| Rd | Round | Points | Score | Total |',
    '|---:|---|---|---:|---:|',
    ...r.rounds.map((rd) => `| ${rd.n} | ${escMd(rd.label)} | \`${pipText(rd.points)}\` | ${rd.points < 8 ? `**${rd.points}**` : rd.points} | ${rd.running} |`),
    '',
    '## Rounds to win next time',
    '',
  ];
  const lost = r.rounds.filter((rd) => rd.fix);
  if (!lost.length) out.push('Every round scored 8 or more.');
  for (const rd of lost) out.push(`- **${escMd(rd.label)} (${rd.points}/10).** ${escMd(rd.fix)}${rd.missing.length ? ` Not found: ${escMd(rd.missing.join('; '))}.` : ''}`);
  out.push('', '## Follow-ups an interviewer would ask', '', ...r.followups.map((f, i) => `${i + 1}. ${escMd(f.question)} _(${escMd(f.round.toLowerCase())})_`));
  if (opts.commentary) out.push('', '## Interviewer commentary (optional model)', '', escMd(opts.commentary));
  out.push('', `<sub>${TOOL}: deterministic rubric scoring, generated locally. ${REPO}</sub>`, '');
  return out.join('\n');
}
