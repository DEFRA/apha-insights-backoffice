import neostandard from 'neostandard'
import sonarjs from 'eslint-plugin-sonarjs'

const countCode = { skipBlankLines: true, skipComments: true }

export default [
  {
    // Inline ESLint directive comments have no effect. Exceptions belong in this file, where they are reviewed
    linterOptions: { noInlineConfig: true }
  },
  {
    files: ['src/client/**/*.js'],
    languageOptions: { globals: { XMLHttpRequest: 'readonly' } }
  },
  {
    ignores: [
      'coverage/**',
      '.cache/**',
      '.public/**',
      '.explain/**',
      '.claude/worktrees/**'
    ]
  },
  ...neostandard({
    env: ['node', 'vitest'],
    noJsx: true,
    noStyle: true
  }),
  sonarjs.configs.recommended,
  {
    // SonarCloud treats to-do comments as informational, so they warn rather than fail
    rules: { 'sonarjs/todo-tag': 'warn' }
  },
  {
    files: ['src/**/*.js'],
    ignores: ['src/config/**', 'src/client/**'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'process',
          property: 'env',
          message: 'Read settings through #/config/config.js instead.'
        }
      ],
      'no-restricted-exports': [
        'error',
        { restrictDefaultExports: { direct: true, named: true } }
      ]
    }
  },
  {
    files: ['src/**/*.js'],
    ignores: ['src/constants/**', 'src/config/**', 'src/client/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[id.name=/^[A-Z][A-Z0-9_]*$/]',
          message:
            'Shared constants belong in src/constants/. Keep file-private constants unexported.'
        }
      ]
    }
  },
  {
    // Small files and functions keep pull requests small and reviewable. See docs/harness.md
    files: ['src/**/*.js'],
    rules: {
      'max-lines': ['error', { max: 200, ...countCode }],
      'max-lines-per-function': ['error', { max: 40, ...countCode }],
      'max-params': ['error', 4],
      'max-depth': ['error', 3]
    }
  },
  {
    // A describe callback counts as one function, so function length is not useful in tests
    files: ['test/**/*.js'],
    rules: { 'max-lines': ['error', { max: 400, ...countCode }] }
  },
  {
    // A convict schema is data, not logic
    files: ['src/config/config.js'],
    rules: { 'max-lines': 'off' }
  },
  // Code that was over the limits when they were added. Each limit is held at the file's
  // size then, so the file cannot grow. Lower or remove an entry when the file is split
  {
    files: ['src/client/javascripts/cookies.js'],
    rules: { 'max-lines-per-function': ['error', { max: 64, ...countCode }] }
  },
  {
    files: ['src/utils/caching/redis-client.js'],
    rules: { 'max-lines-per-function': ['error', { max: 54, ...countCode }] }
  },
  {
    files: ['src/server.js', 'src/utils/http-client.js'],
    rules: { 'max-lines-per-function': ['error', { max: 42, ...countCode }] }
  },
  {
    files: ['src/schemas/risk-level-change-schema.js'],
    rules: { 'max-lines-per-function': ['error', { max: 41, ...countCode }] }
  },
  {
    files: ['src/utils/build-http-client-log.js'],
    rules: { 'max-params': ['error', 5] }
  },
  {
    files: ['test/integration/narrow/routes.test.js'],
    rules: { 'max-lines': ['error', { max: 722, ...countCode }] }
  },
  {
    files: ['test/unit/utils/http-client.test.js'],
    rules: { 'max-lines': ['error', { max: 517, ...countCode }] }
  }
]
