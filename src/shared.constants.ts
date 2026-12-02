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
