import type * as pkijs from 'pkijs';
declare const brand: unique symbol;

export type Brand<Value, Name extends string> = Value & { readonly [brand]: Name };

export type Passphrase = Brand<string, 'Passphrase'>;
export type PrivateKeyPem = Brand<string, 'PrivateKeyPem'>;
export type CertificatePem = Brand<string, 'CertificatePem'>;
export type PdfBytes = Brand<Buffer, 'PdfBytes'>;
export type Email = Brand<string, 'Email'>;
export type FileName = Brand<string, 'FileName'>;
export type Password = Brand<string, 'Password'>;
export type JwtSecret = Brand<string, 'JwtSecret'>;
export type UserId = Brand<string, 'UserId'>;
export type VerificationId = Brand<string, 'VerificationId'>;
export type Sha256Hex = Brand<string, 'Sha256Hex'>;

export type SignatureValue = Uint8Array;
export type TimestampToken = Uint8Array;
export type TimestampProvider = (signatureValue: SignatureValue) => Promise<TimestampToken>;

export interface SigningCredentials {
  keyPem: PrivateKeyPem;
  passphrase: Passphrase;
  certPem: CertificatePem;
}

export interface AttributeLookup {
  attributes: pkijs.Attribute[];
  type: string;
}

export interface SignerCertificateLookup {
  certificates: pkijs.CertificateSetItem[];
  sid: pkijs.IssuerAndSerialNumber;
}
