export const KIBIBYTE = 1024;
export const MEBIBYTE = 1024 * KIBIBYTE;

export const MAX_PDF_BYTES = 10 * MEBIBYTE;
export const PDF_HEADER = Buffer.from('%PDF-');
export const BYTE_RANGE_MARKER = '/ByteRange';

export const PRIVATE_KEY_PEM_HEADER = /^-----BEGIN (ENCRYPTED )?PRIVATE KEY-----/;
export const CERTIFICATE_PEM_HEADER = /^-----BEGIN CERTIFICATE-----/;
