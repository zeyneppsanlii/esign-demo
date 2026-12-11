import {
  CERTIFICATE_PEM_HEADER,
  MAX_PDF_BYTES,
  PDF_HEADER,
  PDF_TOO_LARGE_MESSAGE,
  PRIVATE_KEY_PEM_HEADER,
} from './shared.constants.ts';
import { UserInputError } from './shared.errors.ts';
import type { CertificatePem, Passphrase, PdfBytes, PrivateKeyPem } from './shared.types.ts';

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
