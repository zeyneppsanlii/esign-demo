import { EXCLUSIVE_CREATE_FLAG, SUPPORTED_KEY_TYPE } from '../../src/shared.constants.ts';

const HOURS_PER_DAY = 24;
const MINUTES_PER_HOUR = 60;
const SECONDS_PER_MINUTE = 60;
const MS_PER_SECOND = 1000;

export const MS_PER_DAY = HOURS_PER_DAY * MINUTES_PER_HOUR * SECONDS_PER_MINUTE * MS_PER_SECOND;
export const CERTIFICATE_VALIDITY_DAYS = 365;

export const MIN_PASSPHRASE_LENGTH = 12;
export const RSA_MODULUS_BITS = 3072;
export const KEY_ENCRYPTION_CIPHER = 'aes-256-cbc';

export const SERIAL_BYTES = 16;
export const SERIAL_HIGH_BYTE_MASK = 0x3f;
export const SERIAL_HIGH_BYTE_FLAG = 0x40;

export const CERTIFICATE_COMMON_NAME = 'TEST Signer - NOT A QUALIFIED CERTIFICATE';
export const CERTIFICATE_ORGANIZATION = 'esign-demo (fake)';

export const KEY_FILE_NAME = 'key.pem';
export const CERT_FILE_NAME = 'cert.pem';
export const PRIVATE_FILE_MODE = 0o600;
export const PRIVATE_DIRECTORY_MODE = 0o700;

export const KEY_PAIR_TYPE = SUPPORTED_KEY_TYPE;
export const PUBLIC_KEY_TYPE = 'spki';
export const PRIVATE_KEY_TYPE = 'pkcs8';
export const KEY_FORMAT = 'pem';
export const WRITE_FLAG = EXCLUSIVE_CREATE_FLAG;

export const CERTIFICATE_FIELD = {
  commonName: 'commonName',
  organizationName: 'organizationName',
} as const;

export const CERTIFICATE_EXTENSION = {
  basicConstraints: 'basicConstraints',
  keyUsage: 'keyUsage',
  subjectKeyIdentifier: 'subjectKeyIdentifier',
} as const;
