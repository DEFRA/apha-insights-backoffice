#!/usr/bin/env bash
# After `gh stack submit`, checks the title of every open pull request in the stack.
# Without a terminal, gh stack submit makes up titles, and check-pr-title.sh never sees them.
# PRs are squash-merged, so each title becomes a commit on main and must follow Conventional Commits.
# Exit code 2 sends the titles back to Claude to fix with `gh pr edit --title`.
# A failure is recorded in the harness event log, see docs/harness.md.

input=$(cat)
command=$(printf '%s' "$input" | node -e 'let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => process.stdout.write(JSON.parse(s).tool_input?.command ?? ""))')

[[ "$command" =~ gh[[:space:]]+stack[[:space:]]+submit ]] || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

checks=$(printf '%s' "$input" | node .claude/hooks/list-size-checks.js)
message_file=$(mktemp)
failures=""

while read -r _ head; do
  [[ -n "$head" ]] || continue
  pr=$(gh pr view "$head" --json number,title --template '{{.number}} {{.title}}' 2>/dev/null) || continue
  number=${pr%% *}
  title=${pr#* }
  printf '%s\n' "$title" > "$message_file"
  # HARNESS_LOG=0 stops the commit-msg hook logging this as a rejected commit
  if ! HARNESS_LOG=0 sh .husky/commit-msg "$message_file" > /dev/null 2>&1; then
    failures+="#$number ($head): $title"$'\n'
  fi
done <<< "$checks"

rm -f "$message_file"
[[ -n "$failures" ]] || exit 0

node scripts/log-harness-event.js --layer claude-hook --check check-stack-pr-titles --outcome blocked --rule conventional-commits --detail "${failures%%$'\n'*}" <<< "$input" 2>/dev/null
echo "These pull request titles do not follow Conventional Commits. PRs are squash-merged, so each title becomes a commit on main:" >&2
printf '%s' "$failures" >&2
echo "Fix each one with gh pr edit <number> --title \"<type>(<optional scope>): <description>\"." >&2
exit 2
