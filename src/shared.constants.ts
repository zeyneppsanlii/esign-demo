export const KIBIBYTE = 1024;
export const PASSPHRASE_ENV_VAR = 'KEY_PASSPHRASE';
export const MEBIBYTE = 1024 * KIBIBYTE;

export const MAX_PDF_BYTES = 10 * MEBIBYTE;
export const PDF_HEADER = Buffer.from('%PDF-');
export const BYTE_RANGE_MARKER = '/ByteRange';

export const PRIVATE_KEY_PEM_HEADER = /^-----BEGIN (ENCRYPTED )?PRIVATE KEY-----/;
export const CERTIFICATE_PEM_HEADER = /^-----BEGIN CERTIFICATE-----/;

const CONSTRUCTED_BIT = 0x20;
const SET_TAG_NUMBER = 0x11;

export const DER_SET_TAG = CONSTRUCTED_BIT | SET_TAG_NUMBER;
export const HASH_ALGORITHM_NAME = 'sha256';
export const SUPPORTED_KEY_TYPE = 'rsa';
export const HEX_CHARACTERS_PER_BYTE = 2;

export const ENCODING = { hex: 'hex', latin1: 'latin1', utf8: 'utf8' } as const;
export const EXCLUSIVE_CREATE_FLAG = 'wx';
export const EMPTY_STRING = '';
export const LIST_SEPARATOR = ', ';
export const LINE_BREAK = '\n';
export const USER_INPUT_ERROR_NAME = 'UserInputError';
export const PDF_TOO_LARGE_MESSAGE = `The PDF is too large (limit: ${String(MAX_PDF_BYTES / MEBIBYTE)} MiB).`;
export const MAX_EMAIL_LENGTH = 254;
export const EMAIL_PATTERN = /^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+\.[^\s@\p{Cc}]+$/u;
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const SHA256_HEX_PATTERN = /^[0-9a-f]{64}$/;
export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;
export const MIN_JWT_SECRET_LENGTH = 32;
export const MAX_FILE_NAME_LENGTH = 255;
export const FILE_NAME_PATTERN = /^[^/\\\p{Cc}]+$/u;
