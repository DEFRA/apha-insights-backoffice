# Conventions

Coding conventions that apply across the repo. Rules marked _(enforced)_ are checked automatically by ESLint, Prettier or a git hook.

## Lint and hook setup

- Do not switch off rules with comments such as `eslint-disable`, `shellcheck disable`, `stylelint-disable` or `NOSONAR`. ESLint ignores inline directives, and `npm run lint` fails on all of them _(enforced)_
- A justified exception goes in the tool's config file, where it is reviewed
- Claude Code cannot change these, and reverts any change made through a shell command _(enforced)_:
  - `eslint.config.js`, `stylelint.config.js`, `.prettierrc.js`, `.prettierignore`, `.shellcheckrc`, `sonar-project.properties`
  - `.claude/settings.json`, `.claude/hooks/`, `.husky/pre-commit`, `.husky/commit-msg`, `scripts/`, `.github/workflows/`
  - the `scripts` section of `package.json`, and git's `core.hooksPath`
- Each time one of these rules fires, it is recorded in a local event log. To propose a new rule, open a GitHub issue. See [harness.md](harness.md)
- When a change adds, changes or removes a rule, update the [rules table](harness.md#rules) in the same pull request

## Modules

- ES modules, plain JavaScript with JSDoc for types
- Import with the `#/` and `#test/` aliases, never `../`
- Kebab-case file names
- Named exports only _(enforced)_
- In `src/`, files up to 200 lines and functions up to 40, with at most 4 parameters and 3 levels of nesting. Test files up to 400 lines. Blank lines and comments do not count _(enforced)_
- Split a function that goes over a limit. Code that was already over when the limits were added has an exception in `eslint.config.js` at its size then. Lower or remove it when you split that code

## Configuration

- Read settings through `config.get()` from `#/config/config.js`. Do not read `process.env` anywhere else in `src/` _(enforced)_
- Add new settings to `src/config/config.js` with a default, format and env var name

## UI

- Use GOV.UK Frontend macros rather than custom components
- Pages must meet WCAG 2.2 AA

## Logging

- Never log personal data, request or response bodies, headers, cookies or tokens
- Nest structured fields under `event` or `error`. See the [ecs-logging skill](../.claude/skills/ecs-logging/SKILL.md)

## Git

- Make changes in a git worktree of your own, not the main checkout, when another session may be working in the repo. Sessions in one checkout share a working tree, so one session's protected-config check can revert or remove another's changes. Run `npm install` in a new worktree before running anything
- Branch as `<type>/<description>`, for example `feat/risk-level-history`
- Conventional commit messages, `<type>(<optional scope>): <description>`, with type one of `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style` or `test` _(enforced)_
- Pull request titles use the same format, because pull requests are squash-merged and the title becomes the commit on `main`. Claude Code blocks `gh pr create` and `gh pr edit` with a non-conforming `--title`
