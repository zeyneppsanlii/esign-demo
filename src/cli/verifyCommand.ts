import { X509Certificate } from 'node:crypto';
import { validateTimestampToken } from '../timestamp/validateTimestampToken.ts';
import { verifyPdf } from '../verification/verifyPdf.ts';
import type { VerificationReport } from '../verification/verification.types.ts';
import { TIMESTAMP_KIND } from './cli.constants.ts';
import type { TimestampStatus, VerifyCommand, VerifyOutcome } from './cli.types.ts';
import { readCertificateFile, readPdfFile } from './files.ts';

function timestampStatus(report: VerificationReport, caPath: string | undefined): TimestampStatus {
  const token = report.signature.timestampToken;
  if (token === undefined) {
    return { kind: TIMESTAMP_KIND.absent };
  }
  if (caPath === undefined) {
    return { kind: TIMESTAMP_KIND.unchecked };
  }
  const validation = validateTimestampToken({
    token,
    signatureValue: report.signature.value,
    trust: { certificates: [new X509Certificate(readCertificateFile({ path: caPath }))] },
  });
  if (validation.valid) {
    return { kind: TIMESTAMP_KIND.valid, info: validation.info };
  }
  const failed = Object.entries(validation.checks)
    .filter(([, passed]) => !passed)
    .map(([name]) => name);
  return { kind: TIMESTAMP_KIND.invalid, failed };
}

export function runVerify(command: VerifyCommand): VerifyOutcome {
  const report = verifyPdf({ pdf: readPdfFile({ path: command.input }) });
  const timestamp = timestampStatus(report, command.tsaCaPath);
  return {
    file: command.input,
    report,
    timestamp,
    ok: report.valid && timestamp.kind !== TIMESTAMP_KIND.invalid,
  };
}
