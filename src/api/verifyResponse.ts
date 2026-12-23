import type { VerificationReport } from '../verification/verification.types.ts';
import { NOTICE, TIMESTAMP_PRESENCE } from './api.constants.ts';
import type { VerifyResponseBody } from './api.types.ts';

export function toVerifyResponse(report: VerificationReport): VerifyResponseBody {
  const { certificate } = report;
  return {
    valid: report.valid,
    checks: report.checks,
    certificate: {
      subject: certificate.subject,
      issuer: certificate.issuer,
      selfSigned: certificate.selfSigned,
      validFrom: certificate.validFrom.toISOString(),
      validTo: certificate.validTo.toISOString(),
      serialNumber: certificate.serialNumber,
      validityWhenChecked: certificate.validityWhenChecked,
    },
    claimedSigningTime: report.signature.claimedSigningTime?.toISOString() ?? null,
    timestamp:
      report.signature.timestampToken === undefined
        ? TIMESTAMP_PRESENCE.none
        : TIMESTAMP_PRESENCE.presentNotChecked,
    notice: NOTICE,
  };
}
