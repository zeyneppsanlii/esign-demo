import { readCms, readTimestampToken } from './cmsReader.ts';
import { summarizeCertificate } from './certificateSummary.ts';
import { extractSignature } from './signatureExtractor.ts';
import {
  algorithmsAccepted,
  byteRangeCoversDocument,
  messageDigestMatches,
  signatureIsValid,
  signingCertificateIsBound,
} from './verificationChecks.ts';
import type { VerificationReport, VerifyPdfCommand } from './verification.types.ts';

export function verifyPdf({ pdf, now = new Date() }: VerifyPdfCommand): VerificationReport {
  const { byteRange, signedBytes, cms, claimedSigningTime } = extractSignature({ pdf });
  const parsed = readCms(cms);
  const { certificateDer, x509: certificate } = parsed;

  const timestampToken = readTimestampToken(parsed);

  const checks = {
    algorithmsAccepted: algorithmsAccepted(parsed),
    byteRangeCoversDocument: byteRangeCoversDocument({ byteRange, pdfLength: pdf.length }),
    messageDigestMatches: messageDigestMatches({ parsed, signedBytes }),
    signatureIsValid: signatureIsValid({ parsed, publicKey: certificate.publicKey }),
    signingCertificateIsBound: signingCertificateIsBound({ parsed, certificateDer }),
  };
  return {
    valid: Object.values(checks).every((passed) => passed),
    checks,
    certificate: summarizeCertificate({ certificate, now }),
    signature: {
      value: Buffer.from(parsed.signerInfo.signature.valueBlock.valueHexView),
      ...(timestampToken && { timestampToken }),
      ...(claimedSigningTime && { claimedSigningTime }),
    },
  };
}
