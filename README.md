# pm-interview-gym

Mock product manager interviews for aspiring and transitioning PMs. Pick a question, type or speak
your answer, and get it scored round by round like a boxing judge's card: six rubric rounds out of
ten, a running total, the decision, the follow-ups an interviewer would ask next and how to win the
rounds you lost. The scoring is rules, not a model, so the same answer always gets the same card.

[![CI](https://github.com/yashkkapilesh/pm-interview-gym/actions/workflows/ci.yml/badge.svg)](https://github.com/yashkkapilesh/pm-interview-gym/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![mock interview: 50/60 unanimous decision](https://img.shields.io/badge/mock%20interview-50%2F60%20unanimous%20decision-brightgreen)](examples/output/transit-app.md)

![Share card: unanimous decision, lost the metrics round, 50 of 60 points, with the judge's scorecard](examples/output/transit-app-card.svg)

![The web app: question, answer box with timer and voice, and the live scorecard](docs/web-app.png)

## What's New

- **v0.1.0 (2026-12-05)**: first release. 24-question bank, six-round deterministic scoring for
  four question types, web app with timer and voice mode, HTML / Markdown / JSON / SVG output,
  badge, Agent Skill and optional BYOK interviewer follow-ups. See the [CHANGELOG](CHANGELOG.md).

## Quickstart

```bash
npx pm-interview-gym demo                                  # keyless demo on a bundled answer
npx pm-interview-gym ask --type product-sense              # today's question to practise
npx pm-interview-gym answer.md --question ps-transit-app   # score your answer
npx pm-interview-gym answer.md -q ps-transit-app --card card.svg --format html -o report.html
```

From source (Node 20+, zero dependencies):

```bash
git clone https://github.com/yashkkapilesh/pm-interview-gym && cd pm-interview-gym
node bin/pm-interview-gym.js demo
node bin/pm-interview-gym.js web        # practice app on http://127.0.0.1:8790/web/
```

An answer file is plain text or Markdown. Front matter is optional:

```markdown
---
question: ps-transit-app
seconds: 405
---
Before I start, can I check two things? ...
```

## Sample output

Real output of `pm-interview-gym demo` (full run with evidence in [examples/output/transit-app.txt](examples/output/transit-app.txt)):

```text

  pm-interview-gym  Product sense, 8-minute answer
                    Design a public transit app for a mid-sized city

  50/60  Won by unanimous decision, but lost the metrics round
  50 of 60 points across 6 rounds. Strongest round: clarifying (10). 1 round
  under 8: metrics. Strong answer. Ready for the real thing.

  Rd  Round        Points        Score  Total
   1  Clarifying   ■■■■■■■■■■     10     10
   2  User focus   ■■■■■■■■■■     10     20
   3  Structure    ■■■■■■■■■■     10     30
   4  Metrics      ■■□□□□□□□□      2     32
   5  Trade-offs   ■■■■■■■■□□      8     40
   6  Timing       ■■■■■■■■■■     10     50
      Decision     Won by unanimous decision

  Time    6:45 timed, target 8 min      Words 433      Topic words 4/7

  Rounds to win next time
  Metrics 2     Pick one success metric tied to the goal, give it a target
                ("repeat orders from 20% to 30% in 90 days") and name a
                guardrail you will not let get worse.

  Follow-ups an interviewer would ask
  1. What single number tells you version one worked, and what would stop you
     shipping?
  2. Real-time accuracy costs money. What would you cut to pay for it?
```

The HTML report adds the evidence for every round with line numbers, the question and what a strong answer does:

![HTML report: gold band with the finding and key figures, then the judge's scorecard](docs/report.png)

## Why not practise with a chatbot or a paid coaching platform?

A chatbot grades differently every time you ask, and tends to be kind. Coaching platforms are good
but cost money and need an account. pm-interview-gym is free, local and repeatable: the same answer
gets the same score, so you can see whether your second attempt is actually better. It scores the
habits interviewers look for (clarify, structure, users, numbers, trade-offs, time), not your
ideas. Use it for reps, then practise with people.

## How scoring works

Each question type is scored on six rounds. A round counts distinct signals in your answer
(phrases and patterns, listed in [src/rules/rounds.js](src/rules/rounds.js)): 0 signals is 2
points, the round's target is 10. Under 20 words scores 0. A round under 8 is lost and gets advice.

| Type | Rounds |
| --- | --- |
| Product sense | Clarifying, User focus, Structure, Metrics, Trade-offs, Timing |
| Execution and metrics | Clarifying, Diagnosis, Structure, Metrics, Trade-offs, Timing |
| Strategy | Clarifying, Market, User focus, Trade-offs, Structure, Timing |
| Behavioural | Story (STAR), Ownership, Result, Reflection, Trade-offs, Timing |

| Round | Signals the judges count | Target |
| --- | --- | ---: |
| Clarifying | an early question to the interviewer, "clarify", assumptions, the goal, scope | 3 |
| Structure | an announced approach, ordered steps, lists or sections, a summary | 3 |
| User focus | users, segments, pain points, a real moment, whom to serve first | 4 |
| Metrics | a success definition, a named metric, a number, a guardrail, a target | 4 |
| Trade-offs | "trade-off", compared options, risks, what you would not do, conditions | 4 |
| Diagnosis | data quality, internal causes, external causes, segmenting, funnel, hypotheses | 4 |
| Market | competitors, market size, advantage, business model, distribution, a recommendation | 4 |
| Story | situation, task, actions, outcome | 4 |
| Ownership | mostly "I" over "we", first-person action verbs, owning the outcome | 3 |
| Result | impact, a number, a time frame, who benefited | 3 |
| Reflection | what you learned, what you would do differently, a lasting change | 2 |
| Timing | measured seconds (or words at 130 a minute) against the question's target: 70% to 115% is 10 | - |

Decision on the 60-point card: 80% or more **won by unanimous decision**, 65% **split decision**,
50% **draw**, below that **lost on points**. Follow-ups come from the question file for your three
weakest rounds. `pm-interview-gym rubric` prints all of this.

The rules count habits, not quality. A clear, specific answer that skips the signal words can
score lower than it deserves; treat the card as a coach's checklist, not a verdict.

## Question bank

24 original questions in [questions/](questions/), six per type, tagged by company style (`any`,
`startup`, `big-tech`, `b2b-saas`). Each is a Markdown file with keywords, follow-ups per round and
"what good looks like". `pm-interview-gym bank` lists them; `--bank my-questions/` adds your own;
`pm-interview-gym validate dir/` checks files before you open a pull request.

## Web app

`pm-interview-gym web` serves a static app on 127.0.0.1 (or open `web/` from any static server).
It opens with an example answer, scores live as you type, has a timer, and a voice mode that writes
what you say into the answer box using the browser's Web Speech API where available. Downloads:
share card SVG, HTML report, JSON, badge Markdown.

## Agent skill

Copy `skill/pm-interview-gym/` to `~/.claude/skills/` for Claude Code. Codex, Cursor and Gemini CLI
can use the same [SKILL.md](skill/pm-interview-gym/SKILL.md): point your agent's instructions at it.
The skill runs the CLI for the score and then coaches, asking the follow-ups one at a time.

## Privacy

Everything runs locally. No telemetry, no account, no network calls by default.

- **CLI:** reads your answer file and writes only the files you ask for.
- **Web app:** no requests (`connect-src 'none'`), no storage. Voice mode uses your browser's speech
  recognition; in some browsers (Chrome, for example) the audio is processed by the browser maker's
  speech service. Typing involves no one.
- **`--llm` (opt-in):** sends the question, your answer (up to 8,000 characters) and the six round
  scores to the provider you choose, after printing the size and destination. The model writes
  follow-up questions and one line of coaching; it never changes a score.

## Configuration

| Setting | How |
| --- | --- |
| Question | `--question <id>` or `question:` in the answer's front matter |
| Answer time | `--seconds <n>` or `seconds:` in front matter; else estimated at 130 words a minute |
| Extra questions | `--bank <dir>` |
| Output | `--format text\|json\|md\|html`, `-o file`, `--card file.svg`, `--badge`, `--badge-json file` |
| Gate | `--fail-under <n>` exits 1 below n points |
| Model follow-ups | `--llm [anthropic\|openai\|ollama]`, `--llm-model`; keys from `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` + `OPENAI_BASE_URL`, `OLLAMA_HOST` |
| Colour | `--no-color` or `NO_COLOR` |

## Roadmap

- Session mode: a full mock loop of three questions with one combined card.
- Progress over time from a folder of scored answers.
- More questions per type and company style, contributed by the community.
- Translations of the signal phrases.

## Contributing

New questions and scoring signals are the most useful contributions. See
[CONTRIBUTING.md](CONTRIBUTING.md). `docs/demo.tape` records a terminal demo with vhs.

## Part of the PM tools family

Free, local-first, deterministic tools for product people:

- [momtest-lint](https://github.com/yashkkapilesh/momtest-lint): grades the interviewer, not the interview: a deterministic Interviewer Score for customer-interview transcripts
- [contradiction-miner](https://github.com/yashkkapilesh/contradiction-miner): research synthesis that surfaces disagreement instead of averaging it away
- [pulse](https://github.com/yashkkapilesh/pulse): what the internet said about your product in the last 30 days, as a weekly digest
- [churn-autopsy](https://github.com/yashkkapilesh/churn-autopsy): a cause-of-death certificate and coroner's report for every customer you lost
- [interview-copilot](https://github.com/yashkkapilesh/interview-copilot): a quiet Chrome side-panel co-pilot for live interviews, with a coverage heatmap
- [prdroast](https://github.com/yashkkapilesh/prdroast): roast my PRD: a deterministic 12-dimension critic with a shareable score card
- [reqlint](https://github.com/yashkkapilesh/reqlint): ESLint for requirements: 25 EARS/INCOSE rules, SARIF, GitHub Action and VS Code extension
- [spec-bridge](https://github.com/yashkkapilesh/spec-bridge): compiles a PRD into GitHub Spec Kit / OpenSpec specs with EARS criteria and a gap report
- [receipts](https://github.com/yashkkapilesh/receipts): an evidence-graded PRD: every claim tagged and linked to its source
- [edge-oracle](https://github.com/yashkkapilesh/edge-oracle): the unhappy-path generator: a ranked edge-case matrix and Gherkin from a user story
- [spec-drift](https://github.com/yashkkapilesh/spec-drift): did we build what we specified? spec fidelity for every pull request
- [trace-graph](https://github.com/yashkkapilesh/trace-graph): why does this feature exist? quote-to-release traceability over a local graph
- [rice-calibrate](https://github.com/yashkkapilesh/rice-calibrate): a forecasting score for PMs: how well your RICE estimates matched reality
- [hippo-detector](https://github.com/yashkkapilesh/hippo-detector): roadmap provenance: which items came from evidence and which from the loudest voice
- [premortem](https://github.com/yashkkapilesh/premortem): a red-team panel of five personas for every bet, with a kill memo
- [roadmap-timemachine](https://github.com/yashkkapilesh/roadmap-timemachine): churn analytics for roadmaps: slips, thrash and zombie items over time
- [statusd](https://github.com/yashkkapilesh/statusd): cross-tool status diffs, written once for execs, engineering and sales
- [decision-ledger](https://github.com/yashkkapilesh/decision-ledger): product decision records detected from Slack and kept in a ledger
- [meeting-receipt](https://github.com/yashkkapilesh/meeting-receipt): the cost and outcome of every meeting, as a punch-clock time card
- [alignment-radar](https://github.com/yashkkapilesh/alignment-radar): a misalignment heatmap: do we actually agree on the strategy?
- [exec-lens](https://github.com/yashkkapilesh/exec-lens): any doc rewritten as an exec brief, a sales FAQ and a risk view
- [ab-sanity](https://github.com/yashkkapilesh/ab-sanity): would your A/B test survive a stats reviewer?
- [track-audit](https://github.com/yashkkapilesh/track-audit): tracking plan versus code: missing, unplanned and renamed events
- [metric-tree](https://github.com/yashkkapilesh/metric-tree): north-star decomposition with every leaf checked against real events
- [launch-gate](https://github.com/yashkkapilesh/launch-gate): launch readiness checks in CI, with a go/no-go board
- [post-launch-review](https://github.com/yashkkapilesh/post-launch-review): an open post-launch evaluation: targets hit or missed, keep, iterate or kill
- [screen2process](https://github.com/yashkkapilesh/screen2process): as-is processes and BPMN from screen recordings and click logs
- [uat-runner](https://github.com/yashkkapilesh/uat-runner): from acceptance criteria to a recorded UAT run and an evidence pack
- [rules-archaeologist](https://github.com/yashkkapilesh/rules-archaeologist): business rules dug out of legacy code, with file:line traceability
- [change-impact](https://github.com/yashkkapilesh/change-impact): BRD diff and blast radius across stories, tests and APIs
- [pm-wrapped](https://github.com/yashkkapilesh/pm-wrapped): your year in product, as a deck of story cards
- [pm-bench](https://github.com/yashkkapilesh/pm-bench): an open benchmark of LLMs on PM work
- [product-sense-daily](https://github.com/yashkkapilesh/product-sense-daily): a daily product-sense puzzle
- [pm-interview-gym](https://github.com/yashkkapilesh/pm-interview-gym): **this repo**
- [product-md](https://github.com/yashkkapilesh/product-md): product.md and a Product Context MCP server: the anchor standard

If pm-interview-gym helped you prepare, a star helps other PMs find it.

## License

MIT. Embedded fonts: Schibsted Grotesk and JetBrains Mono (SIL Open Font License, see
`src/assets/fonts/`).
