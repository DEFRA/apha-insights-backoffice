import { config } from '#/config/config.js'
import { signedInPresenter } from '#/presenters/auth/signed-in-presenter.js'
import { statusCodes } from '#/constants/status-codes.js'
import { errorPresenter } from '#/presenters/errors/error-presenter.js'

const SIGN_IN_PATH = '/auth/sign-in'
const SIGNED_IN_PATH = '/auth/signed-in'
const USER_SESSION_KEY = 'user'

const { loginCallbackUri: callbackPath, requiredRole } = config.get('auth.oidc')

const signIn = {
  method: 'GET',
  path: SIGN_IN_PATH,
  handler: (request, h) => request.login(h)
}

const handleCallback = async (request, h) => {
  const { claims } = await request.callback(h)

  if (!claims.roles?.includes(requiredRole)) {
    request.yar.clear(USER_SESSION_KEY)
    request.logger.warn({ event: { action: 'sign-in', outcome: 'failure' } })

    return h
      .view(
        'errors/index',
        errorPresenter({
          statusCode: statusCodes.forbidden,
          message: 'Forbidden'
        })
      )
      .code(statusCodes.forbidden)
  }

  // A new session ID on sign-in prevents session fixation
  request.yar.reset()
  request.yar.set(USER_SESSION_KEY, {
    id: claims.oid ?? claims.sub,
    name: claims.name,
    roles: claims.roles,
    email: claims.email ?? claims.preferred_username
  })

  return h.redirect(SIGNED_IN_PATH).code(statusCodes.seeOther)
}

const callback = {
  method: 'GET',
  path: callbackPath,
  handler: handleCallback
}

// Entra posts the sign-in response from another site, so it cannot carry a crumb
const formPostCallback = {
  method: 'POST',
  path: callbackPath,
  options: {
    plugins: { crumb: false }
  },
  handler: handleCallback
}

const signedIn = {
  method: 'GET',
  path: SIGNED_IN_PATH,
  handler: (request, h) => {
    const user = request.yar.get(USER_SESSION_KEY)

    if (!user) {
      return h.redirect(SIGN_IN_PATH)
    }

    return h.view('auth/signed-in', signedInPresenter(user))
  }
}

export const authRoutes = [signIn, callback, formPostCallback, signedIn]
