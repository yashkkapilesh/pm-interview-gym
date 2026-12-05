// Rubrics: which six rounds each question type is scored on, in scorecard order.
import { ROUNDS } from './rounds.js';

export { ROUNDS, scoreRound } from './rounds.js';

/** @type {Record<import('../bank.js').QuestionType, string[]>} */
export const RUBRICS = {
  'product-sense': ['clarify', 'user', 'structure', 'metrics', 'tradeoffs', 'time'],
  execution: ['clarify', 'diagnosis', 'structure', 'metrics', 'tradeoffs', 'time'],
  strategy: ['clarify', 'market', 'user', 'tradeoffs', 'structure', 'time'],
  behavioural: ['star', 'ownership', 'result', 'reflection', 'tradeoffs', 'time'],
};

/** Follow-up questions used when a question file has none for a round. */
export const DEFAULT_FOLLOWUPS = {
  clarify: 'Before we go on: what did you assume about the goal and the user?',
  structure: 'Can you summarise your answer in three sentences?',
  user: 'Who exactly is the user here, and what is the hardest moment in their day?',
  metrics: 'How would you know this worked? Give me one number and a target.',
  tradeoffs: 'What is the biggest risk in your plan, and what would you not build?',
  diagnosis: 'How would you rule out a data or tracking problem first?',
  market: 'Who is the strongest competitor, and why would anyone switch?',
  star: 'Can you walk me through the situation, your task, what you did and the result?',
  ownership: 'Which part of that did you personally do?',
  result: 'What changed in numbers because of what you did?',
  reflection: 'What would you do differently if it happened again?',
  time: 'Give me the two-minute version.',
};

/**
 * The round definitions for a question type.
 * @param {import('../bank.js').QuestionType} type
 */
export function rubricFor(type) {
  return (RUBRICS[type] ?? RUBRICS['product-sense']).map((id) => ROUNDS[id]);
}
