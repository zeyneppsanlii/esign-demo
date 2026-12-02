import { verify } from 'node:crypto';
import * as asn1js from 'asn1js';
import { DER_SET_TAG, HASH_ALGORITHM_NAME, SUPPORTED_KEY_TYPE } from '../shared.constants.ts';
import { readOctetString, readSequence } from '../shared.cms.ts';
import { sha256 } from '../shared.crypto.ts';
import {
  MESSAGE_DIGEST_ATTRIBUTE,
  SHA256,
  SHA256_WITH_RSA,
  SIGNING_CERTIFICATE_V2_ATTRIBUTE,
} from '../shared.oids.ts';
import type {
  CertificateBindingCommand,
  CoverageCommand,
  DigestCommand,
  ParsedCms,
  SignatureCommand,
} from './verification.types.ts';

export function algorithmsAccepted({ signerInfo }: ParsedCms): boolean {
  return (
    signerInfo.digestAlgorithm.algorithmId === SHA256 &&
    signerInfo.signatureAlgorithm.algorithmId === SHA256_WITH_RSA
  );
}

export function byteRangeCoversDocument({ byteRange, pdfLength }: CoverageCommand): boolean {
  const [start, length1, offset2, length2] = byteRange;
  return start === 0 && length1 <= offset2 && offset2 + length2 === pdfLength;
}

export function messageDigestMatches({ parsed, signedBytes }: DigestCommand): boolean {
  const stored = readOctetString({
    attributes: parsed.signedAttributes.attributes,
    type: MESSAGE_DIGEST_ATTRIBUTE,
  });
  return stored !== undefined && Buffer.from(stored).equals(sha256(signedBytes));
}

export function signatureIsValid({ parsed, publicKey }: SignatureCommand): boolean {
  if (publicKey.asymmetricKeyType !== SUPPORTED_KEY_TYPE) {
    return false;
  }
  const signedAttributes = Buffer.from(parsed.signedAttributes.encodedValue);
  signedAttributes.writeUInt8(DER_SET_TAG, 0);
  const signature = Buffer.from(parsed.signerInfo.signature.valueBlock.valueHexView);
  return verify(HASH_ALGORITHM_NAME, signedAttributes, publicKey, signature);
}

export function signingCertificateIsBound({
  parsed,
  certificateDer,
}: CertificateBindingCommand): boolean {
  const attribute = readSequence({
    attributes: parsed.signedAttributes.attributes,
    type: SIGNING_CERTIFICATE_V2_ATTRIBUTE,
  });
  const certs = attribute?.valueBlock.value[0];
  const essCertId = certs instanceof asn1js.Sequence ? certs.valueBlock.value[0] : undefined;
  const certHash = essCertId instanceof asn1js.Sequence ? essCertId.valueBlock.value[0] : undefined;
  return (
    certHash instanceof asn1js.OctetString &&
    Buffer.from(certHash.valueBlock.valueHexView).equals(sha256(certificateDer))
  );
}
