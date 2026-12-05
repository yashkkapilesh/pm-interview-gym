# Contributing

Thanks for helping people practise. Questions, scoring signals and fixes are all welcome.

## Dev setup

Node 20 or newer, no dependencies.

```bash
git clone https://github.com/yashkkapilesh/pm-interview-gym && cd pm-interview-gym
npm test          # node --test
npm run lint      # syntax and project rules
npm run demo
npm run web       # http://127.0.0.1:8790/web/
```

After changing questions, scoring or renderers, run `node scripts/build-examples.js` and commit the regenerated `src/bank-data.js`, `examples/output/` and `web/examples.js`. CI checks they are up to date.

## Add a question

1. Copy a file in `questions/<type>/` and give it a new `id` (lowercase, hyphens).
2. Fill the front matter: `type`, `company` (`any` or a style such as `startup`, `big-tech`, `b2b-saas`), `difficulty`, `minutes`, `keywords` (topic words a strong answer touches).
3. Write the question as `# Title`, an optional prompt paragraph, `## Follow-ups` (`- <round id>: question`, at least three) and `## What good looks like`.
4. Check it: `pm-interview-gym validate questions/`. Then rebuild examples.

Write questions in your own words. Do not paste confidential or leaked interview material from any company.

## Add a scoring signal or round

Rounds live in `src/rules/rounds.js`. A signal is a label plus a regex (or a small `test` function). Add a test in `test/engine.test.js` showing one answer where it counts and one where it does not. Rubrics (which six rounds each question type uses) are in `src/rules/index.js`.

## Demo recording

`docs/demo.tape` records a terminal demo with [vhs](https://github.com/charmbracelet/vhs): `vhs docs/demo.tape`.

## Pull requests

Keep changes small, keep `src/` outside `src/node/` browser-safe, and fill in the PR checklist.
