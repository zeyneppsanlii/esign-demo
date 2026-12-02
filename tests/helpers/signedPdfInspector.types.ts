import type * as pkijs from 'pkijs';

export type ByteRange = readonly [number, number, number, number];

export interface SignedPdfParts {
  byteRange: ByteRange;
  contents: string;
  signedBytes: Buffer;
  cms: Buffer;
  signedData: pkijs.SignedData;
  signerInfo: pkijs.SignerInfo;
}
