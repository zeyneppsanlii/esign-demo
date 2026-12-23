import {
  CERTIFICATE_VALIDITY,
  HEX_PREFIX,
  HEX_SERIAL_PATTERN,
  SUBJECT_JOINER,
  SUBJECT_LINE_SEPARATOR,
} from './verification.constants.ts';
import type {
  CertificateSummary,
  CertificateSummaryCommand,
  CertificateValidity,
  ValidityCommand,
} from './verification.types.ts';

const toDecimal = (serial: string): string =>
  HEX_SERIAL_PATTERN.test(serial) ? BigInt(`${HEX_PREFIX}${serial}`).toString() : serial;

const flatten = (name: string): string => name.split(SUBJECT_LINE_SEPARATOR).join(SUBJECT_JOINER);

function validityAt({ validFrom, validTo, now }: ValidityCommand): CertificateValidity {
  if (now < validFrom) {
    return CERTIFICATE_VALIDITY.notYetValid;
  }
  return now > validTo ? CERTIFICATE_VALIDITY.expired : CERTIFICATE_VALIDITY.within;
}

export function summarizeCertificate({
  certificate,
  now,
}: CertificateSummaryCommand): CertificateSummary {
  const validFrom = new Date(certificate.validFrom);
  const validTo = new Date(certificate.validTo);
  return {
    subject: flatten(certificate.subject),
    issuer: flatten(certificate.issuer),
    selfSigned:
      certificate.subject === certificate.issuer && certificate.verify(certificate.publicKey),
    validFrom,
    validTo,
    validityWhenChecked: validityAt({ validFrom, validTo, now }),
    serialNumber: toDecimal(certificate.serialNumber),
  };
}
