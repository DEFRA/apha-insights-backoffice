import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { config } from '#/config/config.js'

const settingSchema = (group, name) =>
  config.getSchema()._cvtProperties[group]._cvtProperties[name]

const loadConfig = async (env) => {
  vi.resetModules()
  Object.entries(env).forEach(([name, value]) => vi.stubEnv(name, value))
  return import('#/config/config.js')
}

describe('#config', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  describe('Environment-dependent defaults', () => {
    test('Should use production settings when NODE_ENV is production', async () => {
      const { config: loaded } = await loadConfig({ NODE_ENV: 'production' })

      expect(loaded.get('isProduction')).toBe(true)
      expect(loaded.get('log.format')).toBe('ecs')
      expect(loaded.get('log.redact')).toEqual([
        'req.headers.authorization',
        'req.headers.cookie',
        'res.headers'
      ])
      expect(loaded.get('session.cache.engine')).toBe('redis')
      expect(loaded.get('isSecureContextEnabled')).toBe(true)
      expect(loaded.get('redis.useSingleInstanceCache')).toBe(false)
    })

    test('Should use local settings when NODE_ENV is development', async () => {
      const { config: loaded } = await loadConfig({ NODE_ENV: 'development' })

      expect(loaded.get('isDevelopment')).toBe(true)
      expect(loaded.get('log.format')).toBe('pino-pretty')
      expect(loaded.get('log.redact')).toEqual([])
      expect(loaded.get('session.cache.engine')).toBe('memory')
      expect(loaded.get('nunjucks.watch')).toBe(true)
    })

    test('Should default to the query response mode when auth is mocked', async () => {
      const { config: loaded } = await loadConfig({
        AZURE_CREDENTIALS_ENABLE_MOCKING: 'true'
      })

      expect(loaded.get('auth.oidc.responseMode')).toBe('query')
    })

    test('Should default to the form_post response mode when auth is not mocked', async () => {
      const { config: loaded } = await loadConfig({
        AZURE_CREDENTIALS_ENABLE_MOCKING: 'false'
      })

      expect(loaded.get('auth.oidc.responseMode')).toBe('form_post')
    })
  })

  describe('backendApi.url', () => {
    test('Should have no default, so every environment sets it', () => {
      expect(settingSchema('backendApi', 'url')).toMatchObject({
        format: 'url',
        nullable: true,
        default: null,
        env: 'BACKEND_API_URL'
      })
    })

    test('Should fail at startup when the backend is switched on without a URL', async () => {
      await expect(
        loadConfig({ BACKEND_API_ENABLED: 'true', BACKEND_API_URL: undefined })
      ).rejects.toThrow(
        'BACKEND_API_URL must be set when BACKEND_API_ENABLED is true'
      )
    })

    test('Should start without a URL when the backend is switched off', async () => {
      const { config: loaded } = await loadConfig({
        BACKEND_API_ENABLED: 'false',
        BACKEND_API_URL: undefined
      })

      expect(loaded.get('backendApi.url')).toBeNull()
    })

    test('Should start when the backend is switched on with a URL', async () => {
      const { config: loaded } = await loadConfig({
        BACKEND_API_ENABLED: 'true',
        BACKEND_API_URL: 'http://backend.test:3001'
      })

      expect(loaded.get('backendApi.url')).toBe('http://backend.test:3001')
    })
  })

  describe('backendApi.historyMonths', () => {
    test('Should default to 6 months, read from RISK_HISTORY_MONTHS', () => {
      expect(settingSchema('backendApi', 'historyMonths')).toEqual({
        doc: expect.stringMatching(/\S/),
        format: 'nat',
        default: 6,
        env: 'RISK_HISTORY_MONTHS'
      })
      expect(config.get('backendApi.historyMonths')).toBe(6)
    })

    test('Should be listed in .env.example with a comment', async () => {
      const envExample = await readFile(
        path.join(config.get('root'), '.env.example'),
        'utf8'
      )

      expect(envExample).toMatch(/^# .+\nRISK_HISTORY_MONTHS=6$/m)
    })
  })
})
