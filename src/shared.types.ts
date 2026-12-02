declare const brand: unique symbol;

export type Brand<Value, Name extends string> = Value & { readonly [brand]: Name };

export type Passphrase = Brand<string, 'Passphrase'>;
export type PrivateKeyPem = Brand<string, 'PrivateKeyPem'>;
export type CertificatePem = Brand<string, 'CertificatePem'>;
export type PdfBytes = Brand<Buffer, 'PdfBytes'>;

export type SignatureValue = Uint8Array;
export type TimestampToken = Uint8Array;
export type TimestampProvider = (signatureValue: SignatureValue) => Promise<TimestampToken>;

export interface SigningCredentials {
  keyPem: PrivateKeyPem;
  passphrase: Passphrase;
  certPem: CertificatePem;
}
