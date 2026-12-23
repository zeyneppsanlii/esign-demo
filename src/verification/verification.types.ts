import type { KeyObject, X509Certificate } from 'node:crypto';
import type * as pkijs from 'pkijs';
import type { PdfBytes } from '../shared.types.ts';

export type ByteRange = readonly [number, number, number, number];

export interface VerifyPdfCommand {
  pdf: PdfBytes;
  now?: Date;
}

export interface ExtractedSignature {
  byteRange: ByteRange;
  signedBytes: Buffer;
  cms: Buffer;
  claimedSigningTime?: Date;
}

export interface ParsedCms {
  signedAttributes: pkijs.SignedAndUnsignedAttributes;
  signerInfo: pkijs.SignerInfo;
  certificate: pkijs.Certificate;
  certificateDer: Buffer;
  x509: X509Certificate;
}

export interface CoverageCommand {
  byteRange: ByteRange;
  pdfLength: number;
}

export interface DigestCommand {
  parsed: ParsedCms;
  signedBytes: Buffer;
}

export interface SignatureCommand {
  parsed: ParsedCms;
  publicKey: KeyObject;
}

export interface CertificateBindingCommand {
  parsed: ParsedCms;
  certificateDer: Buffer;
}

export interface VerificationChecks {
  algorithmsAccepted: boolean;
  byteRangeCoversDocument: boolean;
  messageDigestMatches: boolean;
  signatureIsValid: boolean;
  signingCertificateIsBound: boolean;
}

export interface CertificateSummary {
  subject: string;
  issuer: string;
  selfSigned: boolean;
  validFrom: Date;
  validTo: Date;
  serialNumber: string;
  validityWhenChecked: CertificateValidity;
}

export type CertificateValidity = 'within' | 'expired' | 'not-yet-valid';

export interface ValidityCommand {
  validFrom: Date;
  validTo: Date;
  now: Date;
}

export interface CertificateSummaryCommand {
  certificate: X509Certificate;
  now: Date;
}

export interface SignatureDetails {
  value: Uint8Array;
  timestampToken?: Uint8Array;
  claimedSigningTime?: Date;
}

export interface VerificationReport {
  valid: boolean;
  checks: VerificationChecks;
  certificate: CertificateSummary;
  signature: SignatureDetails;
}
