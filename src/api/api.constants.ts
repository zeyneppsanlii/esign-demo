import { MAX_PDF_BYTES } from '../shared.constants.ts';

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;

export const PORT_ENV_VAR = 'PORT';
export const TRUST_PROXY_ENV_VAR = 'TRUST_PROXY_HOPS';
export const DEFAULT_PORT = 3000;
export const MAX_PORT = 65535;
export const MAX_PROXY_HOPS = 10;
export const DECIMAL_RADIX = 10;
export const HOST_ENV_VAR = 'HOST';
export const DEFAULT_HOST = '127.0.0.1';

export const HEALTH_PATH = '/health';
export const VERIFY_PATH = '/verify';
export const DOCS_PATH = '/docs';
export const REGISTER_PATH = '/auth/register';
export const LOGIN_PATH = '/auth/login';
export const VERIFICATIONS_PATH = '/verifications';
export const VERIFICATION_PATH = '/verifications/:id';
export const JWT_SECRET_ENV_VAR = 'JWT_SECRET';
export const BEARER_PATTERN = /^Bearer ([\w.-]+)$/;
export const TOKEN_TYPE = 'Bearer';
export const AUTHORIZATION_HEADER = 'authorization';
export const ACCOUNT_MODE = { on: 'on', off: 'off' } as const;
export const CREATED_STATUS = 201;
export const ACCEPTED_STATUS = 202;
export const DEFAULT_FILE_NAME = 'document.pdf';
export const FILE_NAME_QUERY = 'fileName';
export const AUTH_BODY_LIMIT_BYTES = 2048;
export const DEFAULT_AUTH_RATE_LIMIT_MAX = 10;
export const NO_STORE_HEADER = { 'Cache-Control': 'no-store' };
export const OPENAPI_PATH = '/openapi.json';
export const PDF_CONTENT_TYPE = 'application/pdf';
export const PDF_BODY_LIMIT_BYTES = MAX_PDF_BYTES;

export const RATE_LIMIT_WINDOW_MS = MINUTE_MS;
export const DEFAULT_RATE_LIMIT_MAX = 30;
export const DEFAULT_READ_RATE_LIMIT_MAX = 60;
export const REQUEST_TIMEOUT_MS = 30 * SECOND_MS;
export const HEADERS_TIMEOUT_MS = 10 * SECOND_MS;
export const SHUTDOWN_GRACE_MS = 10 * SECOND_MS;

export const CLIENT_ERROR_FLOOR = 400;
export const SERVER_ERROR_FLOOR = 500;

export const HTTP_ERRORS = {
  invalidInput: { status: 400, code: 'invalid_input' },
  badRequest: { status: 400, code: 'bad_request' },
  unauthorized: { status: 401, code: 'unauthorized' },
  notFound: { status: 404, code: 'not_found' },
  conflict: { status: 409, code: 'conflict' },
  payloadTooLarge: { status: 413, code: 'payload_too_large' },
  unsupportedMediaType: { status: 415, code: 'unsupported_media_type' },
  rateLimited: { status: 429, code: 'rate_limited' },
  unavailable: { status: 503, code: 'unavailable' },
  internalError: { status: 500, code: 'internal_error' },
} as const;

export const NOTICE =
  'Test service. Self-signed certificates are expected to be untrusted. This is not a qualified electronic signature.';

export const API_VERSION = '1.1.0';

export const TRUST_PROXY_SETTING = 'trust proxy';
export const RATE_LIMIT_HEADER_STANDARD = 'draft-7';
export const HEALTH_BODY = { status: 'ok' };
export const HTTP_ERROR_NAME = 'HttpError';
export const SHUTDOWN_SIGNALS = ['SIGTERM', 'SIGINT'] as const;

export const TIMESTAMP_PRESENCE = {
  none: 'none',
  presentNotChecked: 'present-not-checked',
} as const;

export const ERROR_MESSAGES = {
  rateLimited: 'Too many requests. Try again in a minute.',
  notFound: 'No such address.',
  unreadableRequest: 'The request could not be read.',
  internal: 'Internal error.',
  unauthorized: 'Sign in and send a valid bearer token.',
  wrongCredentials: 'Wrong e-mail or password.',
  emailTaken: 'This e-mail is already registered.',
  missingCredentials: 'Send a JSON body with "email" and "password".',
  recordNotFound: 'No such record.',
  bodyTooLarge: 'The request body is too large.',
  oneFileName: 'Send at most one "fileName".',
  notQueued: 'The verification could not be queued. Try again later.',
  notMarkedFailed: 'The record could not be marked as failed.',
};
