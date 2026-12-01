import * as cheerio from 'cheerio'
import { createServer } from '#/server.js'
import { statusCodes } from '#/constants/status-codes.js'

const claims = {
  oid: 'user-object-id',
  name: 'Test User',
  email: 'test.user@example.com',
  roles: ['Backoffice.User']
}

const cookiesFrom = (response) =>
  [response.headers['set-cookie']]
    .flat()
    .map((header) => header.split(';')[0])
    .join('; ')

describe('Auth routes', () => {
  let server
  let oidc

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
    oidc = server.plugins['hapi-auth-oidc'].oidc
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  beforeEach(() => {
    oidc.login = vi.fn((_request, h) =>
      h.redirect('https://login.example.com/authorize').takeover()
    )
    oidc.callback = vi.fn().mockResolvedValue({ claims })
  })

  test('GET /auth/sign-in redirects to the OIDC provider', async () => {
    const response = await server.inject({ url: '/auth/sign-in' })

    expect(oidc.login).toHaveBeenCalledOnce()
    expect(response.statusCode).toBe(statusCodes.found)
    expect(response.headers.location).toBe(
      'https://login.example.com/authorize'
    )
  })

  test.each(['GET', 'POST'])(
    '%s /auth/callback signs the user in and shows who they are',
    async (method) => {
      const callback = await server.inject({ method, url: '/auth/callback' })

      expect(callback.statusCode).toBe(statusCodes.seeOther)
      expect(callback.headers.location).toBe('/auth/signed-in')

      const signedIn = await server.inject({
        url: '/auth/signed-in',
        headers: { cookie: cookiesFrom(callback) }
      })
      const summary = cheerio.load(signedIn.payload)('.govuk-summary-list')

      expect(signedIn.statusCode).toBe(statusCodes.ok)
      expect(summary.text()).toContain('Test User')
      expect(summary.text()).toContain('test.user@example.com')
    }
  )

  test.each([
    ['has no roles', undefined],
    ['has other roles', ['Other.Role']]
  ])(
    'GET /auth/callback refuses a user who %s and does not sign them in',
    async (_case, roles) => {
      oidc.callback.mockResolvedValue({ claims: { ...claims, roles } })

      const callback = await server.inject({ url: '/auth/callback' })
      const signedIn = await server.inject({
        url: '/auth/signed-in',
        headers: { cookie: cookiesFrom(callback) }
      })

      expect(callback.statusCode).toBe(statusCodes.forbidden)
      expect(signedIn.statusCode).toBe(statusCodes.found)
      expect(signedIn.headers.location).toBe('/auth/sign-in')
    }
  )

  test('GET /auth/signed-in without a session redirects to sign in', async () => {
    const response = await server.inject({ url: '/auth/signed-in' })

    expect(response.statusCode).toBe(statusCodes.found)
    expect(response.headers.location).toBe('/auth/sign-in')
  })
})
