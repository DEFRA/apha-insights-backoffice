import { MockProvider, WebIdentityTokenProvider } from '@defra/hapi-auth-oidc'

const loadAuth = async (env) => {
  vi.resetModules()
  Object.entries(env).forEach(([name, value]) => vi.stubEnv(name, value))
  const { auth } = await import('#/plugins/auth.js')
  return auth
}

const decodeSegment = (segment) =>
  JSON.parse(Buffer.from(segment, 'base64url').toString())

describe('#auth plugin', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  describe('When federated credential mocking is on', () => {
    test('Should use a mock provider with a JWT-shaped client assertion for the client ID', async () => {
      const auth = await loadAuth({
        AZURE_CREDENTIALS_ENABLE_MOCKING: 'true',
        AZURE_CLIENT_ID: 'test-client'
      })
      const { authProvider } = auth.options.oidc

      expect(authProvider).toBeInstanceOf(MockProvider)

      const [header, payload, signature] = authProvider.token.split('.')

      expect(decodeSegment(header)).toEqual({ alg: 'RS256', typ: 'JWT' })
      expect(decodeSegment(payload)).toEqual({
        iss: 'test-client',
        sub: 'test-client',
        aud: 'test-client',
        exp: 2147483647
      })
      expect(decodeSegment(signature)).toBe('mock')
    })

    test('Should use the query response mode with a Lax state cookie', async () => {
      const auth = await loadAuth({ AZURE_CREDENTIALS_ENABLE_MOCKING: 'true' })

      expect(auth.options.oidc.responseMode).toBe('query')
      expect(auth.options.cookieOptions.isSameSite).toBe('Lax')
    })
  })

  describe('When federated credential mocking is off', () => {
    test('Should use a web identity token provider', async () => {
      const auth = await loadAuth({ AZURE_CREDENTIALS_ENABLE_MOCKING: 'false' })

      expect(auth.options.oidc.authProvider).toBeInstanceOf(
        WebIdentityTokenProvider
      )
    })

    test('Should use the form_post response mode with a SameSite=None state cookie', async () => {
      const auth = await loadAuth({ AZURE_CREDENTIALS_ENABLE_MOCKING: 'false' })

      expect(auth.options.oidc.responseMode).toBe('form_post')
      expect(auth.options.cookieOptions.isSameSite).toBe('None')
    })
  })

  test('Should not pass the required role to the plugin', async () => {
    const auth = await loadAuth({})

    expect(auth.options.oidc).not.toHaveProperty('requiredRole')
  })

  test('Should use plain HTTP only for an http discovery URI', async () => {
    const httpAuth = await loadAuth({
      OIDC_WELL_KNOWN_CONFIGURATION_URL:
        'http://localhost:8080/.well-known/openid-configuration'
    })
    const httpsAuth = await loadAuth({
      OIDC_WELL_KNOWN_CONFIGURATION_URL:
        'https://login.example.com/.well-known/openid-configuration'
    })

    expect(httpAuth.options.oidc.useHttp).toBe(true)
    expect(httpsAuth.options.oidc.useHttp).toBe(false)
  })
})
