// 1200x630 share card: belt-gold field with the finding and the score, and the judge's scorecard
// on a ring-canvas panel. Self-contained SVG (embedded sans font, no external references).
import { esc } from './escape.js';
import { scorecard } from './scorecard.js';
import { TOOL, REPO, FAMILY, INK, GOLD, CANVAS, SANS, fitText, balance, fontFaceCss, textWidth, ellipsize } from './theme.js';
import { TYPE_LABELS } from '../bank.js';

export const CARD_W = 1200;
export const CARD_H = 630;
const M = 64;
const PANEL_X = 672;
const PANEL_H = 566;

/**
 * Lay out the headline for the card's left column.
 * @param {string} text
 */
export function cardHeadline(text) {
  const maxWidth = PANEL_X - M - 48;
  const fit = fitText(text, { maxWidth, maxSize: 60, minSize: 44, weight: 800, maxLines: 2 });
  return balance(text, fit, maxWidth, 800);
}

/**
 * Footer lockup as SVG text, measured so the three parts never collide.
 * @param {number} x
 * @param {number} y
 * @param {number} size
 * @param {string} fill
 */
export function footerLockup(x, y, size, fill) {
  const gap = size * 1.2;
  const w1 = textWidth(TOOL, size, 700);
  const w2 = textWidth(FAMILY, size, 400);
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" fill="${fill}">${esc(TOOL)}</text>`
    + `<text x="${(x + w1 + gap).toFixed(1)}" y="${y}" font-size="${size}" fill="${fill}">${esc(FAMILY)}</text>`
    + `<text x="${(x + w1 + gap + w2 + gap).toFixed(1)}" y="${y}" font-size="${size}" fill="${fill}">${esc(REPO)}</text>`;
}

/**
 * @param {import('../score.js').Report} r
 * @returns {string}
 */
export function renderCard(r) {
  const head = cardHeadline(r.headlineShort);
  const metaY = M + 30;
  const meta = ellipsize(`Mock PM interview, ${TYPE_LABELS[r.question.type].toLowerCase()}`, PANEL_X - M - 48, 22, 700);
  const lineH = Math.round(head.size * 1.06);
  const headY = metaY + 26 + head.size;
  const headSvg = head.lines.map((l, i) => `<text x="${M}" y="${headY + i * lineH}" font-size="${head.size}" font-weight="800" letter-spacing="-0.02em" fill="${INK}">${esc(l)}</text>`).join('');

  const heroSize = 168;
  const heroY = 500;
  const hero = String(r.total);
  const heroW = textWidth(hero, heroSize, 900);
  const won = r.rounds.filter((x) => x.points >= 8).length;
  const sideX = M + heroW + 28;

  const scH = scorecard(r, { width: 432 }).height;
  const card = scorecard(r, { width: 432, x: PANEL_X + 48, y: Math.round((PANEL_H - scH) / 2) }).svg;

  const label = `${r.headline}. ${r.total} of ${r.max} points. ${r.question.title}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}" viewBox="0 0 ${CARD_W} ${CARD_H}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<style>${fontFaceCss()}</style>
<rect width="${CARD_W}" height="${CARD_H}" fill="${GOLD}"/>
<g font-family='${SANS}'>
<text x="${M}" y="${metaY}" font-size="22" font-weight="700" fill="${INK}">${esc(meta)}</text>
${headSvg}
<text x="${M}" y="${heroY}" font-size="${heroSize}" font-weight="900" letter-spacing="-0.02em" fill="${INK}">${esc(hero)}</text>
<text x="${sideX.toFixed(1)}" y="${heroY - 58}" font-size="30" font-weight="800" fill="${INK}">of ${r.max} points</text>
<text x="${sideX.toFixed(1)}" y="${heroY - 18}" font-size="22" fill="${INK}">${won} of ${r.rounds.length} rounds won</text>
${footerLockup(M, CARD_H - 26, 20, INK)}
</g>
<rect x="${PANEL_X}" y="0" width="${CARD_W - PANEL_X}" height="${PANEL_H}" fill="${CANVAS}"/>
${card}
</svg>
`;
}
