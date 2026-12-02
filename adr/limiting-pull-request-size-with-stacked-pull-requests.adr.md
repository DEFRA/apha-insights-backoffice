# Limiting pull request size with stacked pull requests

## Status

Proposed

## Context

An agent built a feature as one 1,800-line pull request and was asked to split it afterwards. Nothing in the harness limited pull request, file or function size, so it had no signal to split while building ([#30](https://github.com/DEFRA/apha-insights-backoffice/issues/30)). With squash merges, stacking dependent pull requests by hand means rebasing every branch above a merge. [gh-stack](https://github.com/github/gh-stack) automates that.

## Decision

- Pull requests change at most 400 lines in 15 files, not counting tests, docs and the lockfile. Claude Code warns after commits and blocks `gh pr create` and `gh stack submit` over the limit. CI fails it unless a person adds the `large-pr` label.
- Each branch in a stack is measured against the branch below it, read from `gh stack view --json`, otherwise against `main`.
- ESLint limits file, function, parameter and nesting size in `src/`. Code already over a limit has a per-file exception at its current size.
- Related work is built as stacked pull requests with gh-stack, which the README lists as a requirement.

## Consequences

- Agents learn the size while building, and reviewers get smaller pull requests.
- Everyone needs gh-stack, which is at version 0.3. If its JSON changes, the hooks fall back to `main` and may block a correct stacked branch.
- Line counts don't measure cohesion or complexity. Review and `sonarjs/cognitive-complexity` still cover those.
- The CI check only blocks merging once it is a required status check on `main`.
