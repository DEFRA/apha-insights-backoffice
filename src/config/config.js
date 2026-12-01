import convict from 'convict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import convictFormatWithValidator from 'convict-format-with-validator'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const fourHoursMs = 14400000
const oneWeekMs = 604800000
const fiveSecondsMs = 5000

const isProduction = process.env.NODE_ENV === 'production'
const isTest = process.env.NODE_ENV === 'test'
const isDevelopment = process.env.NODE_ENV === 'development'
const isAuthMocked = process.env.AZURE_CREDENTIALS_ENABLE_MOCKING === 'true'

convict.addFormats(convictFormatWithValidator)

export const config = convict({
  serviceVersion: {
    doc: 'The service version, this variable is injected into your docker container in CDP environments',
    format: String,
    nullable: true,
    default: null,
    env: 'SERVICE_VERSION'
  },
  host: {
    doc: 'The IP address to bind',
    format: 'ipaddress',
    default: '0.0.0.0',
    env: 'HOST'
  },
  port: {
    doc: 'The port to bind.',
    format: 'port',
    default: 3000,
    env: 'PORT'
  },
  staticCacheTimeout: {
    doc: 'Static cache timeout in milliseconds',
    format: Number,
    default: oneWeekMs,
    env: 'STATIC_CACHE_TIMEOUT'
  },
  serviceName: {
    doc: 'Applications Service Name',
    format: String,
    default: 'apha-insights-backoffice'
  },
  serviceDisplayName: {
    doc: 'Service name shown to users in the header, page titles and home page. Placeholder until the name is final',
    format: String,
    default: 'IDM Insights'
  },
  serviceInDevelopmentBanner: {
    enabled: {
      doc: 'Show the banner stating the service is in development and uses test data',
      format: Boolean,
      default: true,
      env: 'SHOW_IN_DEVELOPMENT_BANNER'
    },
    tag: {
      doc: 'Phase tag shown at the start of the in development banner',
      format: String,
      default: 'Alpha'
    },
    text: {
      doc: 'Text shown in the in development banner',
      format: String,
      default:
        'This service is in development. All the data shown is test data, not real information about diseases and risks.'
    }
  },
  root: {
    doc: 'Project root',
    format: String,
    default: path.resolve(dirname, '../..')
  },
  assetPath: {
    doc: 'Asset path',
    format: String,
    default: '/public',
    env: 'ASSET_PATH'
  },
  isProduction: {
    doc: 'If this application running in the production environment',
    format: Boolean,
    default: isProduction
  },
  isDevelopment: {
    doc: 'If this application running in the development environment',
    format: Boolean,
    default: isDevelopment
  },
  isTest: {
    doc: 'If this application running in the test environment',
    format: Boolean,
    default: isTest
  },
  log: {
    enabled: {
      doc: 'Is logging enabled',
      format: Boolean,
      default: process.env.NODE_ENV !== 'test',
      env: 'LOG_ENABLED'
    },
    level: {
      doc: 'Logging level',
      format: ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'],
      default: 'info',
      env: 'LOG_LEVEL'
    },
    format: {
      doc: 'Format to output logs in.',
      format: ['ecs', 'pino-pretty'],
      default: isProduction ? 'ecs' : 'pino-pretty',
      env: 'LOG_FORMAT'
    },
    redact: {
      doc: 'Log paths to redact',
      format: Array,
      default: isProduction
        ? ['req.headers.authorization', 'req.headers.cookie', 'res.headers']
        : [],
      env: 'LOG_REDACT'
    }
  },
  httpProxy: {
    doc: 'HTTP Proxy',
    format: String,
    nullable: true,
    default: null,
    env: 'HTTP_PROXY'
  },
  isSecureContextEnabled: {
    doc: 'Enable Secure Context',
    format: Boolean,
    default: isProduction,
    env: 'ENABLE_SECURE_CONTEXT'
  },
  session: {
    cache: {
      engine: {
        doc: 'backend cache is written to',
        format: ['redis', 'memory'],
        default: isProduction ? 'redis' : 'memory',
        env: 'SESSION_CACHE_ENGINE'
      },
      name: {
        doc: 'server side session cache name',
        format: String,
        default: 'session',
        env: 'SESSION_CACHE_NAME'
      },
      ttl: {
        doc: 'server side session cache ttl',
        format: Number,
        default: fourHoursMs,
        env: 'SESSION_CACHE_TTL'
      }
    },
    cookie: {
      ttl: {
        doc: 'Session cookie ttl',
        format: Number,
        default: fourHoursMs,
        env: 'SESSION_COOKIE_TTL'
      },
      password: {
        doc: 'session cookie password',
        format: String,
        default: 'the-password-must-be-at-least-32-characters-long',
        env: 'SESSION_COOKIE_PASSWORD',
        sensitive: true
      },
      secure: {
        doc: 'set secure flag on cookie',
        format: Boolean,
        default: isProduction,
        env: 'SESSION_COOKIE_SECURE'
      }
    }
  },
  redis: {
    host: {
      doc: 'Redis cache host',
      format: String,
      default: '127.0.0.1',
      env: 'REDIS_HOST'
    },
    username: {
      doc: 'Redis cache username',
      format: String,
      default: '',
      env: 'REDIS_USERNAME'
    },
    password: {
      doc: 'Redis cache password',
      format: '*',
      default: '',
      sensitive: true,
      env: 'REDIS_PASSWORD'
    },
    keyPrefix: {
      doc: 'Redis cache key prefix name used to isolate the cached results across multiple clients',
      format: String,
      default: 'apha-insights-backoffice:',
      env: 'REDIS_KEY_PREFIX'
    },
    useSingleInstanceCache: {
      doc: 'Connect to a single instance of redis instead of a cluster.',
      format: Boolean,
      default: !isProduction,
      env: 'USE_SINGLE_INSTANCE_CACHE'
    },
    useTLS: {
      doc: 'Connect to redis using TLS',
      format: Boolean,
      default: isProduction,
      env: 'REDIS_TLS'
    }
  },
  nunjucks: {
    watch: {
      doc: 'Reload templates when they are changed.',
      format: Boolean,
      default: isDevelopment
    },
    noCache: {
      doc: 'Use a cache and recompile templates each time',
      format: Boolean,
      default: isDevelopment
    }
  },
  tracing: {
    header: {
      doc: 'Which header to track',
      format: String,
      default: 'x-cdp-request-id',
      env: 'TRACING_HEADER'
    }
  },
  cookieConsent: {
    name: {
      doc: 'Name of cookie that stores the user consent preference',
      format: String,
      default: `${encodeURIComponent('apha-insights-backoffice')}_policy`
    },
    policy: {
      clearInvalid: {
        doc: 'Clear the cookie if it fails validation (e.g. bad JSON)',
        format: Boolean,
        default: true
      },
      encoding: {
        doc: 'Hapi cookie encoding — base64json automatically serialises objects',
        format: String,
        default: 'base64json'
      },
      isSameSite: {
        doc: 'SameSite attribute — Lax allows the cookie on top-level navigations',
        format: String,
        default: 'Lax'
      },
      isSecure: {
        doc: 'Secure flag — only send cookie over HTTPS in production',
        format: Boolean,
        default: isProduction
      }
    },
    config: {
      ttl: {
        doc: 'Cookie time-to-live in milliseconds (1 year)',
        format: 'nat',
        default: 1000 * 60 * 60 * 24 * 365
      }
    }
  },
  backendApi: {
    enabled: {
      doc: 'Read data from the backend API. When false, the service uses placeholder data and makes no backend calls',
      format: Boolean,
      default: false,
      env: 'BACKEND_API_ENABLED'
    },
    url: {
      doc: 'Base URL of apha-risk-insights-backend, without a path. Required when backendApi.enabled is true',
      format: 'url',
      nullable: true,
      default: null,
      env: 'BACKEND_API_URL'
    },
    timeout: {
      doc: 'How long to wait for a backend API response, in milliseconds',
      format: 'nat',
      default: fiveSecondsMs,
      env: 'BACKEND_API_TIMEOUT'
    },
    historyMonths: {
      doc: 'How many months of risk level history the homepage shows, counted back from the time of the request',
      format: 'nat',
      default: 6,
      env: 'RISK_HISTORY_MONTHS'
    }
  },
  auth: {
    federatedCredentials: {
      enableMocking: {
        doc: 'Use a mock federated token instead of requesting one from AWS STS. Opt-in, only for local development and tests',
        format: Boolean,
        default: false,
        env: 'AZURE_CREDENTIALS_ENABLE_MOCKING'
      },
      audience: {
        doc: 'Audience of the AWS STS web identity token. Must match the audience on the Entra federated credential',
        format: String,
        default: 'api://AzureADTokenExchange',
        env: 'AZURE_FEDERATED_CREDENTIAL_AUDIENCE'
      }
    },
    oidc: {
      clientId: {
        doc: 'Client ID of the Entra app registration. Defaults to the local mock OIDC server',
        format: String,
        default: 'apha-insights-backoffice',
        env: 'AZURE_CLIENT_ID'
      },
      discoveryUri: {
        doc: 'OIDC well-known configuration URL. Defaults to the local mock OIDC server',
        format: 'url',
        default:
          'http://localhost:8080/apha-insights-backoffice/.well-known/openid-configuration',
        env: 'OIDC_WELL_KNOWN_CONFIGURATION_URL'
      },
      externalBaseUrl: {
        doc: 'Public base URL of this service, used to build the absolute sign-in callback URL',
        format: 'url',
        default: 'http://localhost:3000',
        env: 'APP_BASE_URL'
      },
      loginCallbackUri: {
        doc: 'Path the OIDC provider redirects to after sign-in',
        format: String,
        default: '/auth/callback'
      },
      requiredRole: {
        doc: 'App role in the ID token roles claim that a user needs to sign in',
        format: String,
        default: 'Backoffice.User',
        env: 'AUTH_REQUIRED_ROLE'
      },
      responseMode: {
        doc: 'How the OIDC provider returns the sign-in response. Entra recommends form_post',
        format: ['query', 'form_post'],
        default: isAuthMocked ? 'query' : 'form_post',
        env: 'OIDC_RESPONSE_MODE'
      }
    }
  },
  googleAnalytics: {
    googleTagManagerKey: {
      doc: 'Google Tag Manager container ID (e.g. GTM-XXXXXXXX)',
      format: String,
      default: '',
      env: 'GOOGLE_TAG_MANAGER_KEY'
    }
  }
})

config.validate({ allowed: 'strict' })

if (config.get('backendApi.enabled') && config.get('backendApi.url') === null) {
  throw new Error(
    'BACKEND_API_URL must be set when BACKEND_API_ENABLED is true'
  )
}
