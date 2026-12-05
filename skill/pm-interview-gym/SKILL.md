---
name: pm-interview-gym
description: Run and score mock product manager interviews with the pm-interview-gym CLI (deterministic six-round rubric: clarifying, user focus, structure, metrics, trade-offs, timing; STAR, ownership, result and reflection for behavioural). Use when someone says "mock PM interview", "practise a product sense question", "score my interview answer", "give me a PM interview question", "how would an interviewer grade this", or pastes an answer to a product, execution, strategy or behavioural question.
---

# pm-interview-gym: mock PM interviews, scored round by round

The score comes from code, not from you. Run the CLI so the same answer always gets the same card, then coach on top. Never invent or change a round score.

## 1. Pick a question

```bash
npx -y pm-interview-gym bank                       # list all questions
npx -y pm-interview-gym ask --type product-sense   # today's question of a type
```

Ask the user the question, out loud in plain words, and let them answer fully before saying anything. Note roughly how long they took if you can.

## 2. Score the answer

Save the answer to a file and run:

```bash
npx -y pm-interview-gym answer.md --question <id> --seconds <n> --format json > /tmp/gym.json
npx -y pm-interview-gym answer.md --question <id> --verbose      # readable scorecard with evidence
```

Share: `--card card.svg`, `--format html -o report.html`, `--badge`.
If `npx` cannot reach the registry but the repository is available, run `node <repo>/bin/pm-interview-gym.js` instead (Node 20+, no dependencies).

## 3. Read the JSON

`headline`, `total`/`max`, `decision.label`, `rounds[]` (`label`, `points` 0-10, `hits[]` with `label`, `line`, `text`; `missing[]`; `fix`), `followups[]`, `stats` (`words`, `seconds`, `keywordsHit`, `keywordsMissed`), `question.good[]`.

## 4. Respond like a fair interviewer

1. One line: the headline and total.
2. The lost rounds (under 8): quote what was missing and give the `fix` in your own words, with one concrete rewrite of a sentence from their answer.
3. Ask the first follow-up from `followups[]` and wait for their answer. Re-score if they give a new full answer.

Critique the answer, never the person. The rules count signals; say so if an answer is strong in a way the rules cannot see.

## Fallback without the CLI

Score six rounds out of 10 using the rubric in the project README (clarifying, user focus, structure, metrics, trade-offs, timing at 130 words a minute), state clearly that this is a manual estimate, and recommend installing the CLI for consistent scores.
