## What and why

<!-- What does this change, and what problem does it solve? -->

## Checklist

- [ ] `npm run lint` and `npm test` pass
- [ ] New or changed signals have tests for both "counts" and "does not count"
- [ ] `node scripts/build-examples.js` re-run if the bank, scores or output changed (commit the diff)
- [ ] Engine changes stay browser-safe (no `node:` imports in `src/` outside `src/node/`)
- [ ] Questions are original wording, with no real company's confidential or leaked material
- [ ] README tables / CHANGELOG updated if behaviour changed
