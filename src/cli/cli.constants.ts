import type { ParseArgsOptionsConfig } from 'node:util';
import { KIBIBYTE } from '../shared.constants.ts';
import type { VerificationChecks } from '../verification/verification.types.ts';

export const COMMAND_SIGN = 'sign';
export const COMMAND_VERIFY = 'verify';
export const COMMAND_HELP = 'help';
export const HELP_FLAG = '--help';

export const ARGV_OFFSET = 2;
export const EXIT_OK = 0;
export const EXIT_INVALID = 1;
export const EXIT_ERROR = 2;

export const MAX_TEXT_FILE_BYTES = 64 * KIBIBYTE;
export const PARENT_SEGMENT = '..';

export const LEVEL_BASIC = 'PAdES-B-B';
export const LEVEL_TIMESTAMP = 'PAdES-B-T';

export const SIGN_OPTIONS: ParseArgsOptionsConfig = {
  in: { type: 'string' },
  out: { type: 'string' },
  key: { type: 'string' },
  cert: { type: 'string' },
  'tsa-url': { type: 'string' },
  'tsa-ca': { type: 'string' },
  help: { type: 'boolean' },
};

export const VERIFY_OPTIONS: ParseArgsOptionsConfig = {
  in: { type: 'string' },
  'tsa-ca': { type: 'string' },
  help: { type: 'boolean' },
};

export const HELP_TEXT = [
  'Usage:',
  '  esign sign   --in <pdf> --out <pdf> --key <key.pem> --cert <cert.pem> [--tsa-url <https-url> --tsa-ca <ca.pem>]',
  '  esign verify --in <pdf> [--tsa-ca <ca.pem>]',
  '  esign help',
  '',
  'The key passphrase is read from the KEY_PASSPHRASE environment variable.',
  'All paths must stay inside the current directory. An existing output file is never overwritten.',
  'Exit codes: 0 ok, 1 verification failed, 2 error.',
].join('\n');

export const LABEL_WIDTH = 13;
export const CHECK_LABEL_WIDTH = 40;

export const CHECK_LABELS: [keyof VerificationChecks, string][] = [
  ['messageDigestMatches', 'document unchanged'],
  ['signatureIsValid', 'signature is valid'],
  ['byteRangeCoversDocument', 'covers the whole file'],
  ['signingCertificateIsBound', 'certificate is bound'],
  ['algorithmsAccepted', 'algorithms accepted (SHA-256, RSA)'],
];
