// The scoring rounds. Each round is one rubric dimension, scored 0 to 10 from signals in the answer.
// To add a signal: append to a round's `signals` with a short label and a regex (add tests for
// "counts" and "does not count"). To add a round: add an entry here and use it in a rubric in index.js.
import { WORDS_PER_MINUTE, clock, paragraphs } from '../text.js';
import { matchAll, pointsFor } from './signals.js';

/**
 * @typedef {object} RoundDef
 * @property {string} id
 * @property {string} label     round name on the scorecard
 * @property {string} asks      what the judges look for, in one line
 * @property {number} target    distinct signals needed for 10 points
 * @property {import('./signals.js').Signal[]} signals
 * @property {string} fix       advice when the round is lost
 * @property {(ctx: import('./signals.js').Ctx) => {points: number, hits: import('./signals.js').Evidence[], missing: string[], note: string}} [score]
 */

/** @param {import('./signals.js').Ctx} ctx */
function listOrParagraphs(ctx) {
  const listLine = ctx.lines.findIndex((l) => /^\s*(?:[-*•]|\d+[.)])\s+\S/.test(l) || /^#{1,4}\s+\S/.test(l));
  if (listLine >= 0) return [{ signal: 'layout', label: 'Laid out as a list or sections', line: ctx.lineOffset + listLine, text: ctx.lines[listLine].trim().slice(0, 80) }];
  const n = paragraphs(ctx.text).length;
  return n >= 3 ? [{ signal: 'layout', label: 'Laid out as a list or sections', line: 0, text: `${n} paragraphs` }] : [];
}

/** @type {Record<string, RoundDef>} */
export const ROUNDS = {
  clarify: {
    id: 'clarify',
    label: 'Clarifying',
    asks: 'Asks about the goal, scope and constraints, or states assumptions, before solving',
    target: 3,
    signals: [
      { id: 'question', label: 'Asks the interviewer a question early', re: /\b(?:who|what|is|are|do|does|should|can|which|how)\b[^?\n]{3,120}\?/, where: 'early' },
      { id: 'clarify', label: 'Says it wants to clarify', re: /\bclarif(?:y|ying|ication)|\b(?:i'd|i would|let me|i want to|i'll)\s+(?:first\s+)?(?:ask|check|confirm|make sure)/ },
      { id: 'assume', label: 'States an assumption', re: /\bassum(?:e|ing|ption)|\blet's say\b|\bi'll take it that\b/ },
      { id: 'goal', label: 'Pins down the goal', re: /\b(?:the|our|their|business|company's)\s+goal\b|\bobjective\b|\bwhat (?:are|is) (?:we|the company) (?:trying|optimi[sz]ing)|\bwhy (?:does|would|do) (?:the|they|we)\b/ },
      { id: 'scope', label: 'Sets scope or constraints', re: /\bscope\b|\bconstraint|\bout of scope\b|\bfocus(?:ing)? (?:on|only)\b|\bnot going to cover\b/ },
    ],
    fix: 'Open with one or two clarifying questions (who is it for, what is the goal, what is out of scope) and say your assumptions out loud before you solve.',
  },
  structure: {
    id: 'structure',
    label: 'Structure',
    asks: 'Signposts an approach, moves through it in order and lands a summary',
    target: 3,
    signals: [
      { id: 'plan', label: 'Announces an approach', re: /\b(?:framework|approach|structure|i'll (?:go|walk) through|break (?:it|this) (?:down|into)|(?:three|four|five|two) (?:parts|steps|areas|things|buckets|phases))\b/ },
      { id: 'sequence', label: 'Moves in ordered steps', re: /\b(?:first(?:ly)?|second(?:ly)?|third(?:ly)?|finally|next|lastly|step (?:one|two|1|2))\b/ },
      { id: 'layout', label: 'Laid out as a list or sections', test: listOrParagraphs },
      { id: 'summary', label: 'Lands a summary', re: /\b(?:to summari[sz]e|in summary|to recap|recap|in short|to wrap up|so overall|bringing it together|my recommendation)\b/ },
    ],
    fix: 'Say your plan in one sentence ("I will cover users, problems, solutions, then metrics"), walk through it in order, and close with a two-line recap.',
  },
  user: {
    id: 'user',
    label: 'User focus',
    asks: 'Picks a specific user, names their pain and grounds ideas in a real moment',
    target: 4,
    signals: [
      { id: 'user', label: 'Talks about users or customers', re: /\b(?:users?|customers?|riders?|members?|buyers?|people who|owners?|travell?ers?|shoppers?)\b/ },
      { id: 'segment', label: 'Segments users and picks one', re: /\b(?:segments?|personas?|cohorts?|groups? of|types? of (?:users|customers|people)|target (?:user|customer|segment))\b/ },
      { id: 'pain', label: 'Names a pain point', re: /\b(?:pain(?: points?)?|frustrat\w*|struggl\w*|annoy\w*|worr\w*|anxi\w*|hard (?:for|to)|problems?)\b/ },
      { id: 'moment', label: 'Grounds it in a real moment or journey', re: /\b(?:journey|moment|imagine|for example|for instance|today (?:they|she|he)|a day in|scenario|picture)\b/ },
      { id: 'prioritise', label: 'Chooses whom to serve first', re: /\b(?:focus on|prioriti[sz]e|start with|go after|build for|design for)\b/ },
    ],
    fix: 'Name two or three user segments, pick one with a reason, and describe one concrete moment where they struggle today.',
  },
  metrics: {
    id: 'metrics',
    label: 'Metrics',
    asks: 'Defines success with specific metrics, a target and a guardrail',
    target: 4,
    signals: [
      { id: 'success', label: 'Defines success', re: /\b(?:success (?:metric|looks|would)|north star|kpis?|measure (?:success|it|this)|how (?:we|i)'?d? (?:know|measure))\b/ },
      { id: 'named', label: 'Names a specific metric', re: /\b(?:retention|conversion|churn|dau|mau|wau|nps|csat|activation|adoption|engagement|revenue|arpu|ltv|frequency|time to \w+|completion rate|repeat (?:orders|purchases|visits)|drop-?off)\b/ },
      { id: 'number', label: 'Puts a number on it', re: /\b\d+(?:\.\d+)?\s?(?:%|percent|x\b|k\b|days?|weeks?|minutes?|users|orders)|\$\d/ },
      { id: 'guardrail', label: 'Adds a guardrail or counter-metric', re: /\b(?:guardrail|counter-?metric|without (?:hurting|harming|increasing|reducing)|watch (?:out )?for|cannibali[sz])/ },
      { id: 'target', label: 'Sets a target or baseline', re: /\b(?:baseline|target of|goal of|increase \w+(?: \w+)? (?:by|from|to)|reduce \w+(?: \w+)? (?:by|from|to)|benchmark)\b/ },
    ],
    fix: 'Pick one success metric tied to the goal, give it a target ("repeat orders from 20% to 30% in 90 days") and name a guardrail you will not let get worse.',
  },
  tradeoffs: {
    id: 'tradeoffs',
    label: 'Trade-offs',
    asks: 'Weighs options, names risks and says what it would not do',
    target: 4,
    signals: [
      { id: 'tradeoff', label: 'Names a trade-off', re: /\btrade-?offs?\b|\bweigh(?:ing)?\b|\bbalanc(?:e|ing)\b/ },
      { id: 'contrast', label: 'Compares options', re: /\b(?:versus|vs\.?|instead of|rather than|on the other hand|compared (?:to|with)|option [ab12])\b/ },
      { id: 'risk', label: 'Names a risk or downside', re: /\b(?:risks?|downsides?|costs? (?:of|us)|concerns?|could backfire|the catch|failure mode)\b/ },
      { id: 'cut', label: 'Says what it would not do', re: /\b(?:would(?:n't| not) (?:build|do)|won't|deprioriti[sz]e|cut|leave out|park|not now|say no|out of scope|skip)\b/ },
      { id: 'condition', label: 'Makes the call conditional on evidence', re: /\b(?:it depends|depending on|if (?:the )?(?:data|test|results?|we see)|unless|would change my mind)\b/ },
    ],
    fix: 'For your main idea, name one alternative you rejected and why, one risk, and one thing you would deliberately not build in version one.',
  },
  diagnosis: {
    id: 'diagnosis',
    label: 'Diagnosis',
    asks: 'Checks the data, separates internal from external causes and segments the problem',
    target: 4,
    signals: [
      { id: 'data', label: 'Checks the data is real', re: /\b(?:tracking|instrumentation|logging|data quality|dashboard (?:bug|change)|definition changed|is the (?:drop|data) real)\b/ },
      { id: 'internal', label: 'Looks for internal causes', re: /\b(?:release|deploy\w*|bug|outage|experiment|a\/b test|code change|internal)\b/ },
      { id: 'external', label: 'Looks for external causes', re: /\b(?:season\w*|holiday|competitor|market|external|news|regulat\w*|marketing spend|campaign)\b/ },
      { id: 'segment', label: 'Segments the data', re: /\b(?:segment\w*|break (?:it )?down|slice|by (?:platform|region|country|channel|device|cohort|plan)|ios|android|web vs|new vs)\b/ },
      { id: 'funnel', label: 'Walks the funnel', re: /\b(?:funnel|step|stage|drop-?offs?|conversion from)\b/ },
      { id: 'hypothesis', label: 'Forms and tests hypotheses', re: /\b(?:hypothes\w*|root cause|rule (?:it )?out|isolate|narrow (?:it )?down)\b/ },
    ],
    fix: 'Check the data first (tracking, definitions), then list internal and external causes, and segment by platform, region, channel and funnel step before you guess.',
  },
  market: {
    id: 'market',
    label: 'Market',
    asks: 'Sizes the market, reads competitors and finds an advantage worth having',
    target: 4,
    signals: [
      { id: 'competitor', label: 'Reads the competition', re: /\b(?:competitors?|competition|rivals?|incumbents?|alternatives?)\b/ },
      { id: 'size', label: 'Sizes the market', re: /\b(?:market size|tam|sam|addressable|\d+\s?(?:billion|million|bn|m)\b|how big)\b/ },
      { id: 'advantage', label: 'Names an advantage or moat', re: /\b(?:moat|advantage|differentiat\w*|defensib\w*|network effects?|switching costs?|unfair|right to win)\b/ },
      { id: 'model', label: 'Talks about the business model', re: /\b(?:pricing|price|margins?|unit economics|business model|monetis\w*|monetiz\w*|revenue)\b/ },
      { id: 'distribution', label: 'Considers distribution or partners', re: /\b(?:distribution|partners?(?:hip)?|channels?|go-to-market|gtm|sales-led|product-led)\b/ },
      { id: 'recommend', label: 'Makes a recommendation', re: /\b(?:i (?:would|'d) recommend|my recommendation|i recommend|we should|my answer is|i'd (?:go|launch|say yes|say no))\b/ },
    ],
    fix: 'Give a rough market size, name the strongest competitor and why they win, say what advantage you would build on, and end with a clear yes or no.',
  },
  star: {
    id: 'star',
    label: 'Story',
    asks: 'Tells a clear story: situation, task, action, result',
    target: 4,
    signals: [
      { id: 'situation', label: 'Sets the situation', re: /\b(?:at my (?:last|previous)|when i was|i was (?:a|the|working)|the situation|context|background|we were)\b/ },
      { id: 'task', label: 'States the task or goal', re: /\b(?:my (?:goal|job|task|role|responsibility) was|i was (?:responsible|asked|tasked)|i needed to|we had to)\b/ },
      { id: 'action', label: 'Describes the actions taken', re: /\bi (?:decided|proposed|set up|wrote|built|met|ran|asked|led|created|organi[sz]ed|scheduled|pulled|suggested|interviewed|called|shared|brought)\b/ },
      { id: 'outcome', label: 'Closes with the outcome', re: /\b(?:as a result|in the end|the result|outcome|which led to|resulted in|ended up|eventually)\b/ },
    ],
    fix: 'Use situation, task, action, result: two sentences of context, one on your goal, most of the time on what you did, then the result.',
  },
  ownership: {
    id: 'ownership',
    label: 'Ownership',
    asks: 'Says what "I" did, not only what "we" did, and owns the outcome',
    target: 3,
    signals: [],
    fix: 'Say "I" for the parts you did: the decision you made, the meeting you called, the analysis you ran. Keep "we" for the team\'s work.',
    score(ctx) {
      const i = ctx.words.filter((w) => w === 'i' || w === "i'd" || w === "i'm" || w === "i've" || w === 'my').length;
      const we = ctx.words.filter((w) => w === 'we' || w === "we'd" || w === "we're" || w === 'our' || w === 'us').length;
      const share = i + we ? i / (i + we) : 0;
      const sig = matchAll([
        { id: 'verbs', label: 'Uses first-person action verbs', re: /\bi (?:decided|proposed|wrote|built|led|ran|asked|pushed|took|chose|owned|made|set|drove)\b/ },
        { id: 'responsibility', label: 'Owns the outcome', re: /\b(?:my (?:mistake|call|decision|fault)|i was wrong|i owned|responsib\w*|accountab\w*)\b/ },
      ], ctx);
      const hits = [...sig.hits];
      if (share >= 0.5 && i >= 4) hits.unshift({ signal: 'ratio', label: 'Speaks mostly in the first person', line: 0, text: `${i} "I/my" to ${we} "we/our"` });
      const points = ctx.wordCount < 20 ? 0 : pointsFor(hits.length, 3);
      return { points, hits, missing: sig.missing.map((s) => s.label), note: `${i} I/my, ${we} we/our (${Math.round(share * 100)}% first person)` };
    },
  },
  result: {
    id: 'result',
    label: 'Result',
    asks: 'Quantifies the outcome for customers or the business',
    target: 3,
    signals: [
      { id: 'impact', label: 'States the impact', re: /\b(?:increased|reduced|grew|saved|cut|improved|doubled|halved|shipped|launched|won|lost|recovered)\b/ },
      { id: 'number', label: 'Puts a number on it', re: /\b\d+(?:\.\d+)?\s?(?:%|percent|x\b|k\b|points?|customers|users|deals?)|\$\d/ },
      { id: 'when', label: 'Says over what time', re: /\b(?:within|after|over|in) (?:\w+ )?(?:days?|weeks?|months?|quarters?|years?)\b/ },
      { id: 'who', label: 'Says who benefited', re: /\b(?:customers?|users?|the team|revenue|retention|the business|the company)\b/ },
    ],
    fix: 'End with the result in numbers: what changed, by how much, over what time, and for whom.',
  },
  reflection: {
    id: 'reflection',
    label: 'Reflection',
    asks: 'Shows what was learned and what changed afterwards',
    target: 2,
    signals: [
      { id: 'learned', label: 'Says what it learned', re: /\b(?:learn(?:ed|t)|lessons?|taught me|realis\w*|realiz\w*)\b/ },
      { id: 'differently', label: 'Says what it would do differently', re: /\b(?:in hindsight|looking back|next time|differently|would have|should have)\b/ },
      { id: 'since', label: 'Shows a lasting change', re: /\b(?:since then|now i|these days i|i always|ever since|i still)\b/ },
    ],
    fix: 'Add one sentence on what you learned and one on what you do differently since then.',
  },
  time: {
    id: 'time',
    label: 'Timing',
    asks: 'Fits the time box: not rushed, not rambling',
    target: 1,
    signals: [],
    fix: 'Aim for the target length. Too short usually means a skipped step; too long usually means no structure. Practise with the timer.',
    score(ctx) {
      const target = ctx.question.minutes * 60;
      const measured = ctx.seconds !== undefined && ctx.seconds > 0;
      const sec = measured ? /** @type {number} */ (ctx.seconds) : (ctx.wordCount / WORDS_PER_MINUTE) * 60;
      const ratio = target ? sec / target : 0;
      let points;
      if (ctx.wordCount < 20) points = 0;
      else if (ratio < 0.7) points = Math.max(1, Math.round((10 * ratio) / 0.7));
      else if (ratio <= 1.15) points = 10;
      else points = Math.max(2, Math.round(10 - (ratio - 1.15) * 10));
      const how = measured ? 'timed' : `estimated at ${WORDS_PER_MINUTE} words a minute`;
      const verdict = ratio < 0.7 ? 'short' : ratio <= 1.15 ? 'on time' : 'long';
      const note = `${clock(sec)} ${how}, target ${ctx.question.minutes} min (${verdict})`;
      return { points, hits: points >= 8 ? [{ signal: 'time', label: 'Fits the time box', line: 0, text: note }] : [], missing: points >= 8 ? [] : ['Fits the time box'], note };
    },
  },
};

/**
 * Score one round.
 * @param {RoundDef} def
 * @param {import('./signals.js').Ctx} ctx
 */
export function scoreRound(def, ctx) {
  if (def.score) return def.score(ctx);
  const { hits, missing } = matchAll(def.signals, ctx);
  const points = ctx.wordCount < 20 ? 0 : pointsFor(hits.length, def.target);
  const note = !hits.length ? 'Nothing the judges could count' : points >= 8 ? hits.map((h) => h.label).join(', ') : `Missing: ${missing.map((s) => s.label.charAt(0).toLowerCase() + s.label.slice(1)).join(', ')}`;
  return { points, hits, missing: missing.map((s) => s.label), note };
}
