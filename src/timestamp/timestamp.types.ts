import type { X509Certificate } from 'node:crypto';
import type * as pkijs from 'pkijs';
import type { SignatureValue } from '../shared.types.ts';

export interface TimestampTrust {
  certificates: X509Certificate[];
}

export interface BuildTimestampRequestCommand {
  signatureValue: SignatureValue;
}

export interface TimestampRequest {
  der: Uint8Array;
  nonce: bigint;
  imprint: Buffer;
}

export interface ValidateTimestampTokenCommand {
  token: Uint8Array;
  signatureValue: SignatureValue;
  trust: TimestampTrust;
  nonce?: bigint;
  now?: Date;
}

export interface ParsedToken {
  signedAttributes: pkijs.SignedAndUnsignedAttributes;
  signerInfo: pkijs.SignerInfo;
  tsaCertificate: X509Certificate;
  tsaCertificateDer: Buffer;
  embeddedCertificates: X509Certificate[];
  eContent: Uint8Array;
  tstInfo: pkijs.TSTInfo;
}

export interface ImprintCommand {
  parsed: ParsedToken;
  signatureValue: SignatureValue;
}

export interface NonceCommand {
  parsed: ParsedToken;
  nonce?: bigint;
}

export interface GenTimeCommand {
  parsed: ParsedToken;
  now: Date;
}

export interface ChainCommand {
  parsed: ParsedToken;
  trust: TimestampTrust;
}

export interface IssuerSearch {
  certificate: X509Certificate;
  candidates: X509Certificate[];
}

export interface TrustSearch {
  certificate: X509Certificate;
  trust: TimestampTrust;
  embedded: X509Certificate[];
  depth: number;
}

export interface TimestampChecks {
  imprintMatches: boolean;
  nonceMatches: boolean;
  signedAttributesAreConsistent: boolean;
  signingCertificateIsBound: boolean;
  signatureIsValid: boolean;
  tsaCertificateAllowed: boolean;
  chainIsTrusted: boolean;
  genTimeWithinCertificateValidity: boolean;
  genTimeIsNotInFuture: boolean;
}

export interface TimestampInfo {
  genTime: Date;
  tsa: string;
  serialNumber: string;
  policy: string;
}

export interface TimestampValidation {
  valid: boolean;
  checks: TimestampChecks;
  info: TimestampInfo;
}

export interface PostRequestCommand {
  url: URL;
  body: Uint8Array;
  timeoutMs: number;
}

export interface CreateTimestampProviderCommand {
  url: string;
  trust: TimestampTrust;
  timeoutMs?: number;
}
