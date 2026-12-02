import { MAX_PDF_BYTES } from '../shared.constants.ts';

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;

export const PORT_ENV_VAR = 'PORT';
export const TRUST_PROXY_ENV_VAR = 'TRUST_PROXY_HOPS';
export const DEFAULT_PORT = 3000;
export const MAX_PORT = 65535;
export const MAX_PROXY_HOPS = 10;
export const DECIMAL_RADIX = 10;
export const LISTEN_HOST = '0.0.0.0';

export const HEALTH_PATH = '/health';
export const VERIFY_PATH = '/verify';
export const DOCS_PATH = '/docs';
export const OPENAPI_PATH = '/openapi.json';
export const PDF_CONTENT_TYPE = 'application/pdf';
export const PDF_BODY_LIMIT_BYTES = MAX_PDF_BYTES;

export const RATE_LIMIT_WINDOW_MS = MINUTE_MS;
export const DEFAULT_RATE_LIMIT_MAX = 30;
export const REQUEST_TIMEOUT_MS = 30 * SECOND_MS;
export const HEADERS_TIMEOUT_MS = 10 * SECOND_MS;
export const SHUTDOWN_GRACE_MS = 10 * SECOND_MS;

export const STATUS = {
  ok: 200,
  badRequest: 400,
  notFound: 404,
  payloadTooLarge: 413,
  unsupportedMediaType: 415,
  tooManyRequests: 429,
  internalError: 500,
};

export const CLIENT_ERROR_FLOOR = 400;
export const SERVER_ERROR_FLOOR = 500;

export const ERROR_CODES = {
  invalidInput: 'invalid_input',
  unsupportedMediaType: 'unsupported_media_type',
  payloadTooLarge: 'payload_too_large',
  notFound: 'not_found',
  rateLimited: 'rate_limited',
  badRequest: 'bad_request',
  internalError: 'internal_error',
};

export const NOTICE =
  'Test service. Self-signed certificates are expected to be untrusted. This is not a qualified electronic signature.';

export const API_VERSION = '1.0.0';
