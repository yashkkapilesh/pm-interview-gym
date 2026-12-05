// README badge helpers (shields.io static badge + endpoint JSON).

/**
 * Badge colour from the share of points.
 * @param {number} percent 0-100
 */
export function badgeColor(percent) {
  if (percent >= 80) return 'brightgreen';
  if (percent >= 65) return 'green';
  if (percent >= 50) return 'yellow';
  if (percent >= 35) return 'orange';
  return 'red';
}

/** @param {string} s */
function shieldsEscape(s) {
  return encodeURIComponent(s.replace(/-/g, '--').replace(/_/g, '__'));
}

/**
 * Static badge: "mock interview | 50/60 unanimous decision".
 * @param {import('../score.js').Report} r
 * @param {{label?: string, link?: string}} [opts]
 */
export function badge(r, opts = {}) {
  const label = opts.label ?? 'mock interview';
  const message = `${r.total}/${r.max} ${r.decision.short.toLowerCase()}`;
  const color = badgeColor(r.percent);
  const url = `https://img.shields.io/badge/${shieldsEscape(label)}-${shieldsEscape(message)}-${color}`;
  const link = opts.link ?? 'https://github.com/yashkkapilesh/pm-interview-gym';
  return { label, message, color, url, markdown: `[![${label}: ${message}](${url})](${link})` };
}

/**
 * shields.io endpoint JSON (https://shields.io/badges/endpoint-badge).
 * @param {ReturnType<typeof badge>} b
 */
export function badgeEndpoint(b) {
  return { schemaVersion: 1, label: b.label, message: b.message, color: b.color };
}
