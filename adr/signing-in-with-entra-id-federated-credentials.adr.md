# Signing in with Entra ID using federated credentials

## Status

Proposed

## Context

The service has no authentication. IDM staff will use it to record risk level changes, so it needs to know who is signing in, and eventually every route will need a signed-in user.

Services on the Core Delivery Platform (CDP) sign users in with Microsoft Entra ID. CDP recommends federated credentials, where the service proves its identity with a short-lived AWS token instead of a client secret. `@hapi/bell` does not support this, so CDP publishes `@defra/hapi-auth-oidc` (pre-1.0) for Node.js services. The CDP guide prefers the AWS STS Web Identity token provider over the deprecated Cognito one, and offers a mock provider for local development.

The mock provider only replaces the AWS token. The service still needs an OIDC server to sign in against locally, and CDP's own stub (`cdp-portal-stubs`) also stubs GitHub, ECR and other services and needs MongoDB and SQS.

The first step is only to deploy and check that sign-in works. The sign-in routes are separate from the rest of the service, which stays open for now. Entra only restricts who can sign in if "Assignment required" is switched on for the enterprise application. Without it, anyone in the tenant can sign in, and the ID token only carries app roles for users who have been assigned one.

## Decision

We will sign users in with Entra ID through `@defra/hapi-auth-oidc`, using federated credentials:

- `src/plugins/auth.js` registers the plugin. It uses `WebIdentityTokenProvider` unless `AZURE_CREDENTIALS_ENABLE_MOCKING` is true, when it uses `MockProvider`. Mocking is opt-in and only switched on in `.env.example` and `compose.yaml`, so a deployed service never mocks, whatever `NODE_ENV` is.
- The sign-in routes are `GET /auth/sign-in`, `GET` and `POST /auth/callback`, and `GET /auth/signed-in`, in `src/routes/auth/`. The `POST` callback has the CSRF crumb switched off, because Entra posts the response from another site. Unless mocking is on, the response mode is `form_post`, and the OIDC state cookie is `SameSite=None`. With the mock they are `query` and `Lax`.
- After sign-in we store only the user's ID, name, email and roles in the existing server-side session, under a new session ID. We do not store Entra tokens yet.
- Only users whose ID token `roles` claim includes `Backoffice.User` (set by `AUTH_REQUIRED_ROLE`) can sign in. Anyone else gets a 403 and no session. We will also switch on "Assignment required" on the enterprise application, so Entra refuses unassigned users before they reach the service.
- Locally, Docker Compose runs `navikt/mock-oauth2-server` as `mock-oidc`, in place of Entra. The mock token is an unsigned JWT-shaped assertion, because the mock server requires that shape.
- Real values (`AZURE_CLIENT_ID`, `OIDC_WELL_KNOWN_CONFIGURATION_URL`, `APP_BASE_URL`, the audience and the session cookie password) come from cdp-app-config. Their defaults suit local use only.

## Consequences

- Sign-in uses no client secret, and the same code runs locally and in CDP. Local runs exercise the real redirect, callback and role check.
- Nothing is protected yet. Every other route stays open until we add an auth strategy and apply it to them. Sign-out, token refresh and a link to sign-in from other pages are also still to do.
- The role check is only as strict as the Entra setup. If a deployment forgets "Assignment required", unassigned users reach the callback and are stopped by the role check, which is why we do both.
- We depend on a pre-1.0 library, which brings in the AWS SDK and `openid-client`.
- Deployed environments need the proxy variables (`NODE_USE_ENV_PROXY`, `HTTPS_PROXY`, `NO_PROXY`) and the settings above, or sign-in fails. Each environment needs its own redirect URI on the app registration.
- Local sign-in needs `roles` in the mock's claims box, which is easy to get wrong.
- Another local OIDC stub could replace the mock server later. We chose it because it needs no code of our own, and the alternatives were either much heavier or a bypass of the real flow.
