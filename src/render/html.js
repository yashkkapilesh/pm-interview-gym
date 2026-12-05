import { enhanceHtml } from './presentation.js';
// Self-contained HTML report: gold band with the finding and key figures, the judge's scorecard as
// the picture, then round-by-round details. Strict CSP, embedded fonts, no scripts.
import { esc } from './escape.js';
import { scorecardSvg } from './scorecard.js';
import { TOOL, REPO, FAMILY, GOLD, CANVAS, PEN, fontFaceCss } from './theme.js';
import { TYPE_LABELS } from '../bank.js';
import { clock, WORDS_PER_MINUTE } from '../text.js';

export const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";

/** Report styles, shared with the web app's preview where it makes sense. */
export const REPORT_CSS = `
:root{--paper:#FFFFFF;--ink:#111111;--ink2:#555555;--rule:#E4E4E4;--gold:${GOLD};--canvas:${CANVAS};--pen:${PEN};--soft:#F7F4EC;color-scheme:light dark}
:root[data-theme="dark"]{--paper:#121212;--ink:#F2F2F2;--ink2:#B4B4B4;--rule:#2C2C2C;--canvas:#1E1B15;--pen:#FF8A80;--soft:#1A1A1A}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--paper:#121212;--ink:#F2F2F2;--ink2:#B4B4B4;--rule:#2C2C2C;--canvas:#1E1B15;--pen:#FF8A80;--soft:#1A1A1A}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font-family:"Schibsted Grotesk",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:16px;line-height:1.55}
.wrap{max-width:1120px;margin:0 auto;padding:0 max(5vw,16px)}
.wrap>*{min-width:0}
code,.mono{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px}
.band{background:var(--gold);color:#111111}
.band .top{display:flex;flex-wrap:wrap;gap:8px 24px;justify-content:space-between;padding-top:24px;font-size:13px}
.band .top b{font-weight:700}
.band h1{font-size:clamp(34px,5.2vw,52px);line-height:1.05;letter-spacing:-0.02em;font-weight:800;margin:32px 0 16px;max-width:26ch}
.band .lede{max-width:70ch;margin:0 0 32px}
.figs{display:flex;flex-wrap:wrap;margin:0;padding:0 0 40px;gap:24px 0}
.figs div{padding:0 32px 0 0;margin:0 32px 0 0;border-right:1px solid rgba(17,17,17,.35);min-width:0}
.figs div:last-child{border-right:0;margin-right:0}
.figs dd{margin:0;font-size:44px;font-weight:900;line-height:1;letter-spacing:-0.02em}
.figs dd small{font-size:20px;font-weight:700;letter-spacing:0}
.figs dt{font-size:13px;margin-top:8px}
.picture{background:var(--canvas);padding:40px 0}
.picture .wide{display:block;max-width:1056px}
.picture .compact{display:none}
h2{font-size:24px;font-weight:700;line-height:1.2;margin:48px 0 16px;letter-spacing:-0.01em}
p{max-width:70ch}
.q{border-top:1px solid var(--rule);padding-top:8px}
.q .title{font-size:20px;font-weight:700;margin:16px 0 8px}
.q .meta{color:var(--ink2);font-size:13px;margin:0}
.scroll{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:15px}
th{text-align:left;font-weight:700;font-size:13px;color:var(--ink2);padding:8px 16px 8px 0;border-bottom:1px solid var(--ink)}
td{vertical-align:top;padding:16px 16px 16px 0;border-bottom:1px solid var(--rule)}
td.n,th.n{text-align:right;font-variant-numeric:tabular-nums;padding-right:0}
td.n b{font-size:24px;font-weight:800}
td.n b.lost{color:var(--pen)}
.rd{font-weight:800;font-size:18px;width:2.5em}
.label{font-weight:700}
.asks{color:var(--ink2);font-size:13px;margin:2px 0 0}
ul.ev{list-style:none;padding:0;margin:0}
ul.ev li{margin:0 0 6px;overflow-wrap:anywhere}
ul.ev .ref{color:var(--ink2);margin-right:8px}
.miss{color:var(--ink2);font-size:13px;margin:8px 0 0}
.fix{margin:8px 0 0}
.fix b{color:var(--pen)}
ol.fu{padding-left:1.4em;margin:0}
ol.fu li{margin:0 0 12px;max-width:70ch}
ol.fu .r{display:block;color:var(--ink2);font-size:13px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:0 48px}
.two>*{min-width:0}
ul.good{padding-left:1.2em;margin:0}
ul.good li{margin:0 0 8px}
.kw{margin:16px 0 0;font-size:15px}.kw em{font-style:normal;color:var(--ink2);margin-right:12px}
.kw span{display:inline-block;margin:0 12px 6px 0}
.kw .no{color:var(--ink2);text-decoration:line-through}
.llm{border-left:3px solid var(--gold);padding:4px 0 4px 16px;margin:0;white-space:pre-wrap}
main{padding-bottom:16px}footer{margin-top:64px;border-top:1px solid var(--rule);padding:24px 0 40px;font-size:13px;color:var(--ink2)}
.lockup{display:flex;flex-wrap:wrap;gap:4px 16px;color:var(--ink)}
.lockup b{font-weight:700}
.lockup a{color:inherit}
footer p{margin:8px 0 0}
@media (max-width:720px){
.picture .wide{display:none}.picture .compact{display:block;max-width:520px}
.two{grid-template-columns:1fr}
.figs{display:grid;grid-template-columns:1fr 1fr;gap:24px 16px}.figs div{padding:0;margin:0;border:0}.figs dd{font-size:34px}
table.rounds thead{display:none}
table.rounds tr{display:grid;grid-template-columns:2.5em 1fr auto;border-bottom:1px solid var(--rule);padding:12px 0}
table.rounds td{border:0;padding:0 8px 0 0}
table.rounds td.evc{grid-column:2/4;padding-top:8px}
}
`;

/**
 * Round-by-round rows.
 * @param {import('../score.js').Report} r
 */
function roundRows(r) {
  return r.rounds.map((rd) => {
    const ev = rd.hits.length
      ? `<ul class="ev">${rd.hits.map((h) => `<li><span class="mono ref">${h.line ? `line ${h.line}` : 'answer'}</span>${esc(h.label)}: <q>${esc(h.text)}</q></li>`).join('')}</ul>`
      : '<p class="miss">Nothing the judges could count.</p>';
    const miss = rd.missing.length ? `<p class="miss">Not found: ${esc(rd.missing.join('; '))}</p>` : '';
    const fix = rd.fix ? `<p class="fix"><b>To win this round:</b> ${esc(rd.fix)}</p>` : '';
    return `<tr><td class="rd">${rd.n}</td><td><div class="label">${esc(rd.label)}</div><p class="asks">${esc(rd.asks)}</p></td><td class="evc">${ev}${miss}${fix}</td><td class="n"><b class="${rd.points < 8 ? 'lost' : ''}">${rd.points}</b></td></tr>`;
  }).join('');
}

/**
 * @param {import('../score.js').Report} r
 * @param {{commentary?: string, theme?: 'light'|'dark'}} [opts]
 */
function raw_renderHtml(r, opts = {}) {
  const q = r.question;
  const won = r.rounds.filter((x) => x.points >= 8).length;
  const time = r.stats.seconds !== undefined ? clock(r.stats.seconds) : clock((r.stats.words / WORDS_PER_MINUTE) * 60);
  const timeLabel = r.stats.seconds !== undefined ? `Answer time, target ${q.minutes} min` : `Estimated speaking time, target ${q.minutes} min`;
  const kwHit = r.stats.keywordsHit.length;
  const theme = opts.theme ? ` data-theme="${opts.theme}"` : '';
  const kw = q.keywords.map((k) => (r.stats.keywordsHit.includes(k) ? `<span>${esc(k)}</span>` : `<span class="no">${esc(k)}</span>`)).join('');
  return `<!DOCTYPE html>
<html lang="en"${theme}>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${esc(r.headline)}: ${esc(q.title)}</title>
<style>${fontFaceCss({ mono: true })}${REPORT_CSS}</style>
</head>
<body>
<header class="band">
<div class="wrap">
<div class="top"><span><b>${TOOL}</b> mock interview report</span><span>${esc(TYPE_LABELS[q.type])}, scored locally by rules</span></div>
<h1>${esc(r.headline)}</h1>
<p class="lede">${esc(r.summary)} ${esc(r.decision.plain)}</p>
<dl class="figs">
<div><dd>${r.total}<small>/${r.max}</small></dd><dt>Points</dt></div>
<div><dd>${won}<small>/${r.rounds.length}</small></dd><dt>Rounds won (8 or more)</dt></div>
<div><dd>${time}</dd><dt>${esc(timeLabel)}</dt></div>
<div><dd>${kwHit}<small>/${q.keywords.length}</small></dd><dt>Topic words touched</dt></div>
</dl>
</div>
</header>
<section class="picture" aria-label="Judge's scorecard">
<div class="wrap">
<div class="wide">${scorecardSvg(r, { width: 1054, wide: true })}</div>
<div class="compact">${scorecardSvg(r, { width: 432 })}</div>
</div>
</section>
<main class="wrap">
<section class="q">
<h2>The question</h2>
<p class="title">${esc(q.title)}</p>
${q.prompt ? `<p>${esc(q.prompt)}</p>` : ''}
<p class="meta">${esc(TYPE_LABELS[q.type])}, ${esc(q.difficulty)}, ${q.minutes}-minute answer, question id <code>${esc(q.id)}</code>, answer <code>${esc(r.source)}</code> (${r.stats.words} words)</p>
</section>
<section>
<h2>Round by round</h2>
<div class="scroll"><table class="rounds"><thead><tr><th>Rd</th><th>Round</th><th>What the judges counted</th><th class="n">Score</th></tr></thead><tbody>${roundRows(r)}</tbody></table></div>
</section>
<div class="two">
<section>
<h2>What an interviewer would ask next</h2>
<ol class="fu">${r.followups.map((f) => `<li><span class="r">${esc(f.round)}</span>${esc(f.question)}</li>`).join('')}</ol>
</section>
<section>
<h2>What a strong answer does</h2>
<ul class="good">${q.good.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
<p class="kw"><em>Topic words (struck out: not touched)</em>${kw}</p>
</section>
</div>
${opts.commentary ? `<section><h2>Interviewer commentary (optional model)</h2><p class="llm">${esc(opts.commentary)}</p></section>` : ''}
</main>
<footer class="wrap">
<div class="lockup"><b>${TOOL}</b><span>${FAMILY}</span><a href="https://${REPO}">${REPO}</a></div>
<p>Generated locally. Scores come from fixed rules (signals, counts and timing), so the same answer always gets the same card. Nothing was uploaded${opts.commentary ? ' except the text sent to the model you chose for commentary' : ''}.</p>
</footer>
</body>
</html>
`;
}

export function renderHtml(...args) { return enhanceHtml(raw_renderHtml(...args)); }
