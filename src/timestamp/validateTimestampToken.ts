import { LINE_BREAK, LIST_SEPARATOR } from '../shared.constants.ts';
import {
  chainIsTrusted,
  genTimeIsNotInFuture,
  genTimeWithinCertificateValidity,
  imprintMatches,
  nonceMatches,
  signatureIsValid,
  signedAttributesAreConsistent,
  signingCertificateIsBound,
  tsaCertificateAllowed,
} from './tokenChecks.ts';
import { readToken } from './tokenReader.ts';
import type { TimestampValidation, ValidateTimestampTokenCommand } from './timestamp.types.ts';

export function validateTimestampToken({
  token,
  signatureValue,
  trust,
  nonce,
  now = new Date(),
}: ValidateTimestampTokenCommand): TimestampValidation {
  const parsed = readToken(token);
  const checks = {
    imprintMatches: imprintMatches({ parsed, signatureValue }),
    nonceMatches: nonceMatches({ parsed, ...(nonce !== undefined && { nonce }) }),
    signedAttributesAreConsistent: signedAttributesAreConsistent(parsed),
    signingCertificateIsBound: signingCertificateIsBound(parsed),
    signatureIsValid: signatureIsValid(parsed),
    tsaCertificateAllowed: tsaCertificateAllowed(parsed),
    chainIsTrusted: chainIsTrusted({ parsed, trust }),
    genTimeWithinCertificateValidity: genTimeWithinCertificateValidity(parsed),
    genTimeIsNotInFuture: genTimeIsNotInFuture({ parsed, now }),
  };
  const { tstInfo, tsaCertificate } = parsed;
  return {
    valid: Object.values(checks).every((passed) => passed),
    checks,
    info: {
      genTime: tstInfo.genTime,
      tsa: tsaCertificate.subject.split(LINE_BREAK).join(LIST_SEPARATOR),
      serialNumber: tstInfo.serialNumber.toBigInt().toString(),
      policy: tstInfo.policy,
    },
  };
}
