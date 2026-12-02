import type * as asn1js from 'asn1js';
import type * as pkijs from 'pkijs';
import type { KeyObject, X509Certificate } from 'node:crypto';
import type { PdfBytes, SigningCredentials, TimestampProvider } from '../shared.types.ts';

export interface SigningIdentity {
  privateKey: KeyObject;
  certificate: X509Certificate;
}

export interface CmsSignerSettings extends SigningIdentity {
  timestamp?: TimestampProvider;
}

export interface CmsCommand extends CmsSignerSettings {
  content: Uint8Array;
}

export interface SignPdfCommand {
  pdf: PdfBytes;
  credentials: SigningCredentials;
  timestamp?: TimestampProvider;
  signingTime?: Date;
}

export interface PlaceholderCommand {
  pdf: PdfBytes;
  signingTime: Date;
}

export interface AttributeCommand {
  type: string;
  value: asn1js.BaseBlock;
}

export interface SigningCertificateCommand {
  certificateDer: Uint8Array;
  certificate: pkijs.Certificate;
}
