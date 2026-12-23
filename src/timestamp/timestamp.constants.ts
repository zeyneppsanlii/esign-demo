import { KIBIBYTE } from '../shared.constants.ts';
import {
  ECDSA_WITH_SHA256,
  ECDSA_WITH_SHA384,
  ECDSA_WITH_SHA512,
  RSA_ENCRYPTION,
  SHA256,
  SHA256_WITH_RSA,
  SHA384,
  SHA384_WITH_RSA,
  SHA512,
  SHA512_WITH_RSA,
} from '../shared.oids.ts';

const MINUTES_IN_MS = 60 * 1000;
const SECONDS_IN_MS = 1000;

export const TIMESTAMP_REQUEST_VERSION = 1;
export const NONCE_BYTES = 8;
export const NONCE_FIRST_BYTE_MASK = 0x3f;
export const NONCE_FIRST_BYTE_FLAG = 0x40;

export const REQUEST_CONTENT_TYPE = 'application/timestamp-query';
export const REPLY_CONTENT_TYPE = 'application/timestamp-reply';
export const DEFAULT_TIMEOUT_MS = 10 * SECONDS_IN_MS;
export const MAX_RESPONSE_BYTES = 32 * KIBIBYTE;
export const NETWORK_ERROR_NAME = 'TypeError';
export const TIMEOUT_ERROR_NAMES = ['TimeoutError', 'AbortError'];
export const LOCAL_HOSTS = ['127.0.0.1', 'localhost', '[::1]'];

export const FUTURE_TOLERANCE_MS = 5 * MINUTES_IN_MS;
export const MAX_CHAIN_DEPTH = 5;

export const DIGEST_NODE_NAMES: Record<string, string> = {
  [SHA256]: 'sha256',
  [SHA384]: 'sha384',
  [SHA512]: 'sha512',
};

export const SIGNATURE_KEY_TYPES: Record<string, string> = {
  [RSA_ENCRYPTION]: 'rsa',
  [SHA256_WITH_RSA]: 'rsa',
  [SHA384_WITH_RSA]: 'rsa',
  [SHA512_WITH_RSA]: 'rsa',
  [ECDSA_WITH_SHA256]: 'ec',
  [ECDSA_WITH_SHA384]: 'ec',
  [ECDSA_WITH_SHA512]: 'ec',
};

export const PROTOCOL = { http: 'http:', https: 'https:' } as const;
export const HEADER = { contentLength: 'content-length', contentType: 'content-type' } as const;
export const HTTP_METHOD_POST = 'POST';
export const REDIRECT_POLICY = 'error';
export const MEDIA_TYPE_PARAMETER_SEPARATOR = ';';
