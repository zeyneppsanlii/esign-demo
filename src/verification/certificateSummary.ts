import type { X509Certificate } from 'node:crypto';
import {
  HEX_PREFIX,
  HEX_SERIAL_PATTERN,
  SUBJECT_JOINER,
  SUBJECT_LINE_SEPARATOR,
} from './verification.constants.ts';
import type { CertificateSummary } from './verification.types.ts';

const toDecimal = (serial: string): string =>
  HEX_SERIAL_PATTERN.test(serial) ? BigInt(`${HEX_PREFIX}${serial}`).toString() : serial;

const flatten = (name: string): string => name.split(SUBJECT_LINE_SEPARATOR).join(SUBJECT_JOINER);

export function summarizeCertificate(certificate: X509Certificate): CertificateSummary {
  return {
    subject: flatten(certificate.subject),
    issuer: flatten(certificate.issuer),
    selfSigned:
      certificate.subject === certificate.issuer && certificate.verify(certificate.publicKey),
    validFrom: new Date(certificate.validFrom),
    validTo: new Date(certificate.validTo),
    serialNumber: toDecimal(certificate.serialNumber),
  };
}
