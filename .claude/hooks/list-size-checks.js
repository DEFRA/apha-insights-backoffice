// Reads a Claude Code hook payload from stdin and prints the branches whose size to check,
// one `<base> <head>` pair per line, or nothing if the command does not open pull requests.
// - `gh pr create`: the current branch against --base, or against the branch below it in its stack
// - `gh stack submit`: every unmerged branch in the stack against the branch below it
// - with --on-commit, `git commit` and `gh stack add`: the current branch against the branch below it
// A branch outside a stack is checked against the default branch.

import { execFileSync } from 'node:child_process'

const GH_PR_CREATE = /\bgh\s+pr\s+create\b/
const GH_STACK_SUBMIT = /\bgh\s+stack\s+submit\b/
const COMMIT = /\bgit\s+commit\b|\bgh\s+stack\s+add\b/
const BASE_FLAG = /(?:^|\s)(?:--base|-B)(?:=|\s+)(?:"([^"]*)"|'([^']*)'|(\S+))/

function run(command, args) {
  try {
    return execFileSync(command, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim()
  } catch {
    return ''
  }
}

function refExists(ref) {
  return run('git', ['rev-parse', '--verify', '--quiet', ref]) !== ''
}

// Prefers the remote branch for the trunk, which a local branch may lag behind
function resolveRef(branch, trunk) {
  if (branch === trunk && refExists(`origin/${branch}`)) {
    return `origin/${branch}`
  }
  if (refExists(branch)) return branch
  return `origin/${branch}`
}

function defaultTrunk() {
  const remoteHead = run('git', [
    'symbolic-ref',
    '--short',
    'refs/remotes/origin/HEAD'
  ])
  return remoteHead.replace(/^origin\//, '') || 'main'
}

function readStack() {
  const output = run('gh', ['stack', 'view', '--json'])
  if (!output) return undefined
  try {
    return JSON.parse(output)
  } catch {
    return undefined
  }
}

// Pairs each unmerged branch with the branch below it. Merged branches drop out of the chain
function stackLayers(stack) {
  const layers = []
  let parent = stack.trunk
  for (const branch of stack.branches ?? []) {
    if (branch.isMerged || branch.isQueued) continue
    layers.push({ base: parent, head: branch.name })
    parent = branch.name
  }
  return layers
}

function currentLayer(stack) {
  const current = run('git', ['branch', '--show-current'])
  const layer = stack && stackLayers(stack).find(({ head }) => head === current)
  return (
    layer ?? { base: stack?.trunk ?? defaultTrunk(), head: current || 'HEAD' }
  )
}

function layersFor(command, onCommit) {
  if (onCommit) return COMMIT.test(command) ? [currentLayer(readStack())] : []
  if (GH_STACK_SUBMIT.test(command)) {
    const stack = readStack()
    return stack ? stackLayers(stack) : [currentLayer(undefined)]
  }
  if (!GH_PR_CREATE.test(command)) return []

  const layer = currentLayer(readStack())
  const [, doubleQuoted, singleQuoted, bare] = command.match(BASE_FLAG) ?? []
  const base = doubleQuoted ?? singleQuoted ?? bare
  return [base ? { ...layer, base } : layer]
}

let input = ''
process.stdin.on('data', (chunk) => {
  input += chunk
})
process.stdin.on('end', () => {
  const command = JSON.parse(input).tool_input?.command ?? ''
  const onCommit = process.argv.includes('--on-commit')
  const trunk = readStack()?.trunk ?? defaultTrunk()
  for (const { base, head } of layersFor(command, onCommit)) {
    process.stdout.write(`${resolveRef(base, trunk)} ${head}\n`)
  }
})
