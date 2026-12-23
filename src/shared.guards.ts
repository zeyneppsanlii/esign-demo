import {
  CERTIFICATE_PEM_HEADER,
  EMAIL_PATTERN,
  FILE_NAME_PATTERN,
  MAX_EMAIL_LENGTH,
  MAX_FILE_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  MIN_JWT_SECRET_LENGTH,
  MIN_PASSWORD_LENGTH,
  MAX_PDF_BYTES,
  PDF_HEADER,
  PDF_TOO_LARGE_MESSAGE,
  PRIVATE_KEY_PEM_HEADER,
  SHA256_HEX_PATTERN,
  UUID_PATTERN,
} from './shared.constants.ts';
import { UserInputError } from './shared.errors.ts';
import type {
  CertificatePem,
  Email,
  FileName,
  JwtSecret,
  Password,
  Passphrase,
  PdfBytes,
  PrivateKeyPem,
  Sha256Hex,
  UserId,
  VerificationId,
} from './shared.types.ts';

function hasPdfHeader(value: Buffer): value is PdfBytes {
  return value.subarray(0, PDF_HEADER.length).equals(PDF_HEADER);
}

function isPassphrase(value: string): value is Passphrase {
  return value.length > 0;
}

function isPrivateKeyPem(value: string): value is PrivateKeyPem {
  return PRIVATE_KEY_PEM_HEADER.test(value.trimStart());
}

function isCertificatePem(value: string): value is CertificatePem {
  return CERTIFICATE_PEM_HEADER.test(value.trimStart());
}

export function toPassphrase(value: string): Passphrase {
  if (!isPassphrase(value)) {
    throw new Error('The passphrase must not be empty.');
  }
  return value;
}

export function toPrivateKeyPem(value: string): PrivateKeyPem {
  if (!isPrivateKeyPem(value)) {
    throw new Error('The text is not a PEM private key.');
  }
  return value;
}

export function toCertificatePem(value: string): CertificatePem {
  if (!isCertificatePem(value)) {
    throw new Error('The text is not a PEM certificate.');
  }
  return value;
}

export function toPdfBytes(value: Buffer): PdfBytes {
  if (value.length > MAX_PDF_BYTES) {
    throw new UserInputError(PDF_TOO_LARGE_MESSAGE);
  }
  if (!hasPdfHeader(value)) {
    throw new UserInputError('The input is not a PDF (missing %PDF- header).');
  }
  return value;
}

function isEmail(value: string): value is Email {
  return value.length <= MAX_EMAIL_LENGTH && EMAIL_PATTERN.test(value);
}

function isUserId(value: string): value is UserId {
  return UUID_PATTERN.test(value);
}

function isVerificationId(value: string): value is VerificationId {
  return UUID_PATTERN.test(value);
}

function isSha256Hex(value: string): value is Sha256Hex {
  return SHA256_HEX_PATTERN.test(value);
}

export function toEmail(value: string): Email {
  const email = value.trim().toLowerCase();
  if (!isEmail(email)) {
    throw new UserInputError('The e-mail address is not valid.');
  }
  return email;
}

export function toUserId(value: string): UserId {
  if (!isUserId(value)) {
    throw new UserInputError('The id is not valid.');
  }
  return value;
}

export function toVerificationId(value: string): VerificationId {
  if (!isVerificationId(value)) {
    throw new UserInputError('The id is not valid.');
  }
  return value;
}

export function toSha256Hex(value: string): Sha256Hex {
  if (!isSha256Hex(value)) {
    throw new Error('The text is not a SHA-256 digest.');
  }
  return value;
}

function isPassword(value: string): value is Password {
  return value.length >= MIN_PASSWORD_LENGTH && value.length <= MAX_PASSWORD_LENGTH;
}

function isJwtSecret(value: string): value is JwtSecret {
  return value.length >= MIN_JWT_SECRET_LENGTH;
}

export function toPassword(value: string): Password {
  if (!isPassword(value)) {
    throw new UserInputError(
      `The password must have ${String(MIN_PASSWORD_LENGTH)} to ${String(MAX_PASSWORD_LENGTH)} characters.`,
    );
  }
  return value;
}

export function toJwtSecret(value: string): JwtSecret {
  if (!isJwtSecret(value)) {
    throw new Error(`JWT_SECRET must have at least ${String(MIN_JWT_SECRET_LENGTH)} characters.`);
  }
  return value;
}

function isFileName(value: string): value is FileName {
  return value.length <= MAX_FILE_NAME_LENGTH && FILE_NAME_PATTERN.test(value);
}

export function toFileName(value: string): FileName {
  const name = value.trim();
  if (!isFileName(name)) {
    throw new UserInputError('The file name is not valid.');
  }
  return name;
}
