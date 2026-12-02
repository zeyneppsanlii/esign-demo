import { createHash, verify, type X509Certificate } from 'node:crypto';
import * as asn1js from 'asn1js';
import * as pkijs from 'pkijs';
import { readObjectIdentifier, readOctetString, readSequence } from '../shared.cms.ts';
import { DER_SET_TAG } from '../shared.constants.ts';
import { sha256 } from '../shared.crypto.ts';
import {
  CONTENT_TYPE_ATTRIBUTE,
  EXTENDED_KEY_USAGE_EXTENSION,
  ID_CT_TSTINFO,
  MESSAGE_DIGEST_ATTRIBUTE,
  SHA256,
  SIGNING_CERTIFICATE_V1_ATTRIBUTE,
  SIGNING_CERTIFICATE_V2_ATTRIBUTE,
  TIME_STAMPING_KEY_PURPOSE,
} from '../shared.oids.ts';
import {
  DIGEST_NODE_NAMES,
  FUTURE_TOLERANCE_MS,
  MAX_CHAIN_DEPTH,
  SIGNATURE_KEY_TYPES,
} from './timestamp.constants.ts';
import type {
  ChainCommand,
  GenTimeCommand,
  ImprintCommand,
  IssuerSearch,
  NonceCommand,
  ParsedToken,
  TrustSearch,
} from './timestamp.types.ts';

export function imprintMatches({ parsed, signatureValue }: ImprintCommand): boolean {
  const { hashAlgorithm, hashedMessage } = parsed.tstInfo.messageImprint;
  return (
    hashAlgorithm.algorithmId === SHA256 &&
    Buffer.from(hashedMessage.valueBlock.valueHexView).equals(sha256(signatureValue))
  );
}

export function nonceMatches({ parsed, nonce }: NonceCommand): boolean {
  return nonce === undefined || parsed.tstInfo.nonce?.toBigInt() === nonce;
}

export function signedAttributesAreConsistent(parsed: ParsedToken): boolean {
  const attributes = parsed.signedAttributes.attributes;
  const digestName = DIGEST_NODE_NAMES[parsed.signerInfo.digestAlgorithm.algorithmId];
  const stored = readOctetString({ attributes, type: MESSAGE_DIGEST_ATTRIBUTE });
  return (
    readObjectIdentifier({ attributes, type: CONTENT_TYPE_ATTRIBUTE }) === ID_CT_TSTINFO &&
    digestName !== undefined &&
    stored !== undefined &&
    Buffer.from(stored).equals(createHash(digestName).update(parsed.eContent).digest())
  );
}

function certificateHashMatches(parsed: ParsedToken): boolean {
  const attribute = readSequence({
    attributes: parsed.signedAttributes.attributes,
    type: SIGNING_CERTIFICATE_V2_ATTRIBUTE,
  });
  const certs = attribute?.valueBlock.value[0];
  const essCertId = certs instanceof asn1js.Sequence ? certs.valueBlock.value[0] : undefined;
  if (!(essCertId instanceof asn1js.Sequence)) {
    return false;
  }
  const [first, second] = essCertId.valueBlock.value;
  if (first instanceof asn1js.OctetString) {
    return Buffer.from(first.valueBlock.valueHexView).equals(sha256(parsed.tsaCertificateDer));
  }
  const algorithm = first instanceof asn1js.Sequence ? first.valueBlock.value[0] : undefined;
  const digestName =
    algorithm instanceof asn1js.ObjectIdentifier
      ? DIGEST_NODE_NAMES[algorithm.valueBlock.toString()]
      : undefined;
  return (
    digestName !== undefined &&
    second instanceof asn1js.OctetString &&
    Buffer.from(second.valueBlock.valueHexView).equals(
      createHash(digestName).update(parsed.tsaCertificateDer).digest(),
    )
  );
}

export function signingCertificateIsBound(parsed: ParsedToken): boolean {
  const hasV1 = parsed.signedAttributes.attributes.some(
    (attribute) => attribute.type === SIGNING_CERTIFICATE_V1_ATTRIBUTE,
  );
  return certificateHashMatches(parsed) || hasV1;
}

export function signatureIsValid(parsed: ParsedToken): boolean {
  const { digestAlgorithm, signatureAlgorithm, signature } = parsed.signerInfo;
  const digestName = DIGEST_NODE_NAMES[digestAlgorithm.algorithmId];
  const keyType = SIGNATURE_KEY_TYPES[signatureAlgorithm.algorithmId];
  const { publicKey } = parsed.tsaCertificate;
  if (digestName === undefined || keyType !== publicKey.asymmetricKeyType) {
    return false;
  }
  const signedAttributes = Buffer.from(parsed.signedAttributes.encodedValue);
  signedAttributes.writeUInt8(DER_SET_TAG, 0);
  return verify(
    digestName,
    signedAttributes,
    publicKey,
    Buffer.from(signature.valueBlock.valueHexView),
  );
}

export function tsaCertificateAllowed(parsed: ParsedToken): boolean {
  const certificate = pkijs.Certificate.fromBER(new Uint8Array(parsed.tsaCertificateDer));
  const usages = (certificate.extensions ?? []).filter(
    (extension) => extension.extnID === EXTENDED_KEY_USAGE_EXTENSION,
  );
  const [usage] = usages;
  const purposes: unknown = usage?.parsedValue;
  return (
    usages.length === 1 &&
    usage?.critical === true &&
    purposes instanceof pkijs.ExtKeyUsage &&
    purposes.keyPurposes.length === 1 &&
    purposes.keyPurposes[0] === TIME_STAMPING_KEY_PURPOSE
  );
}

function issuerAmong({ certificate, candidates }: IssuerSearch): X509Certificate | undefined {
  return candidates.find(
    (candidate) =>
      candidate.fingerprint256 !== certificate.fingerprint256 &&
      certificate.checkIssued(candidate) &&
      certificate.verify(candidate.publicKey),
  );
}

function reachesTrust({ certificate, trust, embedded, depth }: TrustSearch): boolean {
  if (trust.certificates.some((anchor) => anchor.fingerprint256 === certificate.fingerprint256)) {
    return true;
  }
  if (issuerAmong({ certificate, candidates: trust.certificates })) {
    return true;
  }
  const parent = issuerAmong({ certificate, candidates: embedded });
  return (
    depth < MAX_CHAIN_DEPTH &&
    parent !== undefined &&
    reachesTrust({ certificate: parent, trust, embedded, depth: depth + 1 })
  );
}

export function chainIsTrusted({ parsed, trust }: ChainCommand): boolean {
  return reachesTrust({
    certificate: parsed.tsaCertificate,
    trust,
    embedded: parsed.embeddedCertificates,
    depth: 0,
  });
}

export function genTimeWithinCertificateValidity(parsed: ParsedToken): boolean {
  const { genTime } = parsed.tstInfo;
  return (
    genTime >= new Date(parsed.tsaCertificate.validFrom) &&
    genTime <= new Date(parsed.tsaCertificate.validTo)
  );
}

export function genTimeIsNotInFuture({ parsed, now }: GenTimeCommand): boolean {
  return parsed.tstInfo.genTime.getTime() <= now.getTime() + FUTURE_TOLERANCE_MS;
}
