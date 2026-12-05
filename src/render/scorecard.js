// The signature object: a boxing judge's scorecard. Rounds are rubric dimensions, each scored out
// of ten, with a running total and the decision at the bottom. Returns SVG markup positioned at
// (x, y); used by the share card (compact) and the HTML report (wide and compact). Browser-safe.
import { esc } from './escape.js';
import { INK, GOLD, CARD, CARD_INK2, CARD_RULE, PEN, SANS, ellipsize, textWidth } from './theme.js';
import { TYPE_LABELS } from '../bank.js';

/**
 * @param {import('../score.js').Report} r
 * @param {{x?: number, y?: number, width: number, wide?: boolean}} o
 * @returns {{svg: string, height: number}}
 */
export function scorecard(r, o) {
  const W = o.width;
  const wide = Boolean(o.wide);
  const x0 = o.x ?? 0;
  const y0 = o.y ?? 0;
  const pad = wide ? 32 : 22;
  const headH = wide ? 60 : 50;
  const qH = wide ? 66 : 44;
  const colH = 28;
  const rowH = wide ? 62 : 46;
  const decH = wide ? 96 : 86;
  const rows = r.rounds;
  const height = headH + qH + colH + rows.length * rowH + 14 + decH;
  const out = [];
  const t = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s, /** @type {string} */ attrs) => `<text x="${x}" y="${y}" ${attrs}>${esc(s)}</text>`;

  out.push(`<g transform="translate(${x0} ${y0})" font-family='${SANS}'>`);
  out.push(`<rect width="${W}" height="${height}" fill="${CARD}" stroke="${INK}" stroke-width="1.5"/>`);
  // Header band.
  out.push(`<rect width="${W}" height="${headH}" fill="${INK}"/>`);
  const hs = wide ? 24 : 19;
  out.push(t(pad, headH / 2 + hs * 0.36, "Judge's scorecard", `font-size="${hs}" font-weight="800" fill="${GOLD}"`));
  const right = wide ? `${rows.length} rounds, 10 points each` : `${rows.length} rounds of 10`;
  out.push(t(W - pad, headH / 2 + 5, right, `font-size="${wide ? 15 : 13}" font-weight="400" fill="#F2F2F2" text-anchor="end"`));

  // The bout: which question.
  let y = headH;
  const qs = wide ? 18 : 15;
  const qText = ellipsize(r.question.title, W - pad * 2, qs, 700);
  out.push(t(pad, y + (wide ? 30 : 28), qText, `font-size="${qs}" font-weight="700" fill="${INK}"`));
  if (wide) {
    const meta = `${TYPE_LABELS[r.question.type]}, ${r.question.minutes}-minute answer, ${r.question.difficulty}`;
    out.push(t(pad, y + 52, meta, `font-size="13" fill="${CARD_INK2}"`));
  }
  y += qH;

  // Column layout.
  const totalX = W - pad;
  const scoreX = wide ? W - pad - 96 : W - pad - 46;
  const pip = wide ? 18 : 11;
  const gap = wide ? 6 : 4;
  const pipsW = pip * 10 + gap * 9;
  const pipsX = wide ? Math.round(Math.max(W * 0.5, scoreX - 70 - pipsW)) : scoreX - 40 - pipsW;
  const labelX = pad + (wide ? 50 : 32);
  const labelMax = pipsX - labelX - 16;

  out.push(`<line x1="${pad}" y1="${y}" x2="${W - pad}" y2="${y}" stroke="${CARD_RULE}"/>`);
  const ch = `font-size="13" fill="${CARD_INK2}"`;
  out.push(t(pad, y + 19, 'Rd', ch));
  out.push(t(labelX, y + 19, 'Round', ch));
  out.push(t(pipsX, y + 19, 'Points', ch));
  out.push(t(scoreX, y + 19, 'Score', `${ch} text-anchor="end"`));
  out.push(t(totalX, y + 19, 'Total', `${ch} text-anchor="end"`));
  y += colH;

  for (const rd of rows) {
    const lost = rd.points < 8;
    const ink = lost ? PEN : INK;
    out.push(`<line x1="${pad}" y1="${y}" x2="${W - pad}" y2="${y}" stroke="${CARD_RULE}"/>`);
    const mid = y + rowH / 2;
    const ns = wide ? 24 : 18;
    out.push(t(pad, mid + ns * 0.36, String(rd.n), `font-size="${ns}" font-weight="800" fill="${INK}" style="font-variant-numeric:tabular-nums"`));
    const ls = wide ? 18 : 15;
    if (wide) {
      out.push(t(labelX, mid - 4, ellipsize(rd.label, labelMax, ls, 700), `font-size="${ls}" font-weight="700" fill="${INK}"`));
      out.push(t(labelX, mid + 16, ellipsize(rd.note, labelMax, 13, 400), `font-size="13" fill="${CARD_INK2}"`));
    } else {
      out.push(t(labelX, mid + ls * 0.36, ellipsize(rd.label, labelMax, ls, 700), `font-size="${ls}" font-weight="700" fill="${INK}"`));
    }
    for (let i = 0; i < 10; i++) {
      const px = pipsX + i * (pip + gap);
      const on = i < rd.points;
      out.push(on
        ? `<rect x="${px}" y="${mid - pip / 2}" width="${pip}" height="${pip}" fill="${ink}"/>`
        : `<rect x="${px + 0.75}" y="${mid - pip / 2 + 0.75}" width="${pip - 1.5}" height="${pip - 1.5}" fill="none" stroke="${CARD_RULE}" stroke-width="1.5"/>`);
    }
    const ss = wide ? 28 : 22;
    out.push(t(scoreX, mid + ss * 0.36, String(rd.points), `font-size="${ss}" font-weight="800" fill="${ink}" text-anchor="end" style="font-variant-numeric:tabular-nums"`));
    if (lost) {
      // The judge circles a lost round in red pen.
      const cw = textWidth(String(rd.points), ss, 800);
      const cx = scoreX - cw / 2;
      out.push(`<ellipse cx="${cx.toFixed(1)}" cy="${(mid - 1).toFixed(1)}" rx="${(cw / 2 + (wide ? 14 : 11)).toFixed(1)}" ry="${wide ? 19 : 15}" fill="none" stroke="${PEN}" stroke-width="2" transform="rotate(-6 ${cx.toFixed(1)} ${mid})"/>`);
    }
    out.push(t(totalX, mid + 5, String(rd.running), `font-size="${wide ? 15 : 13}" fill="${CARD_INK2}" text-anchor="end" style="font-variant-numeric:tabular-nums"`));
    y += rowH;
  }
  out.push(`<line x1="${pad}" y1="${y}" x2="${W - pad}" y2="${y}" stroke="${CARD_RULE}"/>`);
  y += 14;

  // The decision.
  out.push(`<rect x="0" y="${y}" width="${W}" height="${decH}" fill="${INK}"/>`);
  const big = wide ? 64 : 54;
  const maxStr = `/${r.max}`;
  const ms = wide ? 22 : 18;
  const maxW = textWidth(maxStr, ms, 700);
  const totW = textWidth(String(r.total), big, 900);
  const base = y + decH / 2 + big * 0.36;
  out.push(t(W - pad, base, maxStr, `font-size="${ms}" font-weight="700" fill="#F2F2F2" text-anchor="end"`));
  out.push(t(W - pad - maxW - 4, base, String(r.total), `font-size="${big}" font-weight="900" fill="${GOLD}" text-anchor="end" style="font-variant-numeric:tabular-nums"`));
  const leftMax = W - pad * 2 - maxW - totW - 28;
  out.push(t(pad, y + decH / 2 - (wide ? 8 : 6), 'Decision', `font-size="13" fill="${GOLD}"`));
  const ds = wide ? 24 : 18;
  out.push(t(pad, y + decH / 2 + (wide ? 22 : 18), ellipsize(r.decision.label, leftMax, ds, 800), `font-size="${ds}" font-weight="800" fill="#F2F2F2"`));
  out.push('</g>');
  return { svg: out.join(''), height };
}

/**
 * The scorecard as a standalone inline SVG (for the HTML report and the web app).
 * @param {import('../score.js').Report} r
 * @param {{width: number, wide?: boolean, title?: string}} o
 */
export function scorecardSvg(r, o) {
  const { svg, height } = scorecard(r, { width: o.width, wide: o.wide, x: 1, y: 1 });
  const label = `Judge's scorecard: ${r.rounds.map((x) => `round ${x.n} ${x.label} ${x.points} of 10`).join(', ')}. Total ${r.total} of ${r.max}. ${r.decision.label}.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${o.width + 2} ${height + 2}" width="100%" role="img" aria-label="${esc(label)}">${svg}</svg>`;
}
