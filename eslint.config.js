import neostandard from 'neostandard'
import sonarjs from 'eslint-plugin-sonarjs'

const countCode = { skipBlankLines: true, skipComments: true }
const srcFiles = ['src/**/*.js']

// Size limits for src/. See docs/conventions.md#modules
const maxFileLines = 200
const maxTestFileLines = 400
const maxFunctionLines = 40
const maxParams = 4
const maxDepth = 3

// Code that was over the limits when they were added. Each limit is held at the file's
// size then, so the file cannot grow. Lower or remove an entry when the file is split
const cookiesMaxFunctionLines = 64
const redisClientMaxFunctionLines = 54
const serverAndHttpClientMaxFunctionLines = 42
const riskLevelChangeSchemaMaxFunctionLines = 41
const buildHttpClientLogMaxParams = 5
const routesTestMaxLines = 722
const httpClientTestMaxLines = 517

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
    files: srcFiles,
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
    files: srcFiles,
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
    files: srcFiles,
    rules: {
      'max-lines': ['error', { max: maxFileLines, ...countCode }],
      'max-lines-per-function': [
        'error',
        { max: maxFunctionLines, ...countCode }
      ],
      'max-params': ['error', maxParams],
      'max-depth': ['error', maxDepth]
    }
  },
  {
    // A describe callback counts as one function, so function length is not useful in tests
    files: ['test/**/*.js'],
    rules: { 'max-lines': ['error', { max: maxTestFileLines, ...countCode }] }
  },
  {
    // A convict schema is data, not logic
    files: ['src/config/config.js'],
    rules: { 'max-lines': 'off' }
  },
  {
    files: ['src/client/javascripts/cookies.js'],
    rules: {
      'max-lines-per-function': [
        'error',
        { max: cookiesMaxFunctionLines, ...countCode }
      ]
    }
  },
  {
    files: ['src/utils/caching/redis-client.js'],
    rules: {
      'max-lines-per-function': [
        'error',
        { max: redisClientMaxFunctionLines, ...countCode }
      ]
    }
  },
  {
    files: ['src/server.js', 'src/utils/http-client.js'],
    rules: {
      'max-lines-per-function': [
        'error',
        { max: serverAndHttpClientMaxFunctionLines, ...countCode }
      ]
    }
  },
  {
    files: ['src/schemas/risk-level-change-schema.js'],
    rules: {
      'max-lines-per-function': [
        'error',
        { max: riskLevelChangeSchemaMaxFunctionLines, ...countCode }
      ]
    }
  },
  {
    files: ['src/utils/build-http-client-log.js'],
    rules: { 'max-params': ['error', buildHttpClientLogMaxParams] }
  },
  {
    files: ['test/integration/narrow/routes.test.js'],
    rules: {
      'max-lines': ['error', { max: routesTestMaxLines, ...countCode }]
    }
  },
  {
    files: ['test/unit/utils/http-client.test.js'],
    rules: {
      'max-lines': ['error', { max: httpClientTestMaxLines, ...countCode }]
    }
  }
]
