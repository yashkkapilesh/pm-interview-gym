# Changelog

## Unreleased

- Improve report navigation, keyboard focus, mobile controls, and print behavior while retaining the tool-specific visual system.
- Fix an input, browser-state, or disclosure issue covered by a regression check.

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-05

### Added
- Question bank of 24 original questions (product sense, execution and metrics, strategy, behavioural) as contributable Markdown files with follow-ups and "what good looks like".
- Deterministic six-round rubric scoring per question type: clarifying, user focus, structure, metrics, trade-offs, diagnosis, market, story (STAR), ownership, result, reflection and timing, with evidence and line numbers.
- Decision bands (unanimous, split, draw, lost on points), follow-up questions aimed at the weakest rounds, topic-word coverage.
- Outputs: terminal, JSON, Markdown, self-contained HTML report, 1200x630 SVG share card, shields.io badge and endpoint JSON.
- Web app with live scoring, timer and voice mode (Web Speech API where available); local server with path-traversal guards.
- CLI commands `demo`, `ask`, `bank`, `rubric`, `validate`, `web`; `--fail-under` gate.
- Optional BYOK interviewer follow-ups (Anthropic, OpenAI-compatible, Ollama) via `--llm`.
- Agent Skill, CI, CodeQL, Dependabot, issue and PR templates.

[0.1.0]: https://github.com/yashkkapilesh/pm-interview-gym/releases/tag/v0.1.0
