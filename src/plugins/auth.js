import {
  hapiAuthOidcPlugin,
  MockProvider,
  WebIdentityTokenProvider
} from '@defra/hapi-auth-oidc'

import { config } from '#/config/config.js'

// requiredRole is checked by the callback route, so the plugin must not get it
const { requiredRole: _requiredRole, ...oidc } = config.get('auth.oidc')
const { federatedCredentials } = config.get('auth')

const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString('base64url')

// The local mock OIDC server only accepts a JWT-shaped client assertion whose
// issuer and subject are the client ID. It does not check the signature.
// MockProvider reuses one token, so it expires as late as possible
const mockClientAssertion = (clientId) =>
  [
    encode({ alg: 'RS256', typ: 'JWT' }),
    encode({ iss: clientId, sub: clientId, aud: clientId, exp: 2147483647 }),
    encode('mock')
  ].join('.')

const authProvider = federatedCredentials.enableMocking
  ? new MockProvider({ token: mockClientAssertion(oidc.clientId) })
  : new WebIdentityTokenProvider({
      audience: [federatedCredentials.audience]
    })

// The sign-in response is a cross-site POST when it uses form_post, which
// browsers only send the OIDC state cookie with if it is SameSite=None
const isSameSite = oidc.responseMode === 'form_post' ? 'None' : 'Lax'

export const auth = {
  plugin: hapiAuthOidcPlugin,
  options: {
    oidc: {
      ...oidc,
      scope: 'openid profile email',
      useHttp: oidc.discoveryUri.startsWith('http:'),
      authProvider
    },
    cookieOptions: {
      password: config.get('session.cookie.password'),
      isSecure: config.get('session.cookie.secure'),
      isSameSite
    }
  }
}
