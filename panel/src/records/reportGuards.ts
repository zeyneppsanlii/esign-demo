import { CHECK_NAMES, TIMESTAMP_TEXT } from './records.constants.ts';
import type { Report, ReportCertificate, ReportChecks, ReportTimestamp } from './records.types.ts';

export function isDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isChecks(value: unknown): value is ReportChecks {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const entries = new Map<string, unknown>(Object.entries(value));
  return CHECK_NAMES.every((name) => typeof entries.get(name) === 'boolean');
}

function isCertificate(value: unknown): value is ReportCertificate {
  return (
    typeof value === 'object' &&
    value !== null &&
    'subject' in value &&
    typeof value.subject === 'string' &&
    'issuer' in value &&
    typeof value.issuer === 'string' &&
    'selfSigned' in value &&
    typeof value.selfSigned === 'boolean' &&
    'validFrom' in value &&
    isDate(value.validFrom) &&
    'validTo' in value &&
    isDate(value.validTo) &&
    (!('serialNumber' in value) || typeof value.serialNumber === 'string')
  );
}

function isTimestamp(value: unknown): value is ReportTimestamp {
  return typeof value === 'string' && Object.hasOwn(TIMESTAMP_TEXT, value);
}

export function isReport(value: unknown): value is Report {
  return (
    typeof value === 'object' &&
    value !== null &&
    'valid' in value &&
    typeof value.valid === 'boolean' &&
    'checks' in value &&
    isChecks(value.checks) &&
    'certificate' in value &&
    isCertificate(value.certificate) &&
    'timestamp' in value &&
    isTimestamp(value.timestamp) &&
    (!('claimedSigningTime' in value) ||
      value.claimedSigningTime === null ||
      isDate(value.claimedSigningTime))
  );
}
