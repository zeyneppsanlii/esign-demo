import { verify, X509Certificate } from 'node:crypto';
import * as asn1js from 'asn1js';
import * as pkijs from 'pkijs';
import type { CertificatePem } from '../../src/shared.types.ts';
import type { ByteRange, SignedPdfParts } from './signedPdfInspector.types.ts';

const BYTE_RANGE_PATTERN = /\/ByteRange \[(\d+) (\d+) (\d+) (\d+)\s*\]/;

function isByteRange(values: number[]): values is [number, number, number, number] {
  return values.length === 4;
}

function parseByteRange(pdf: Buffer): ByteRange {
  const match = BYTE_RANGE_PATTERN.exec(pdf.toString('latin1'));
  const numbers = (match ?? []).slice(1).map(Number);
  if (!isByteRange(numbers)) {
    throw new Error('The PDF has no /ByteRange entry.');
  }
  return numbers;
}

export function inspectSignedPdf(pdf: Buffer): SignedPdfParts {
  const byteRange = parseByteRange(pdf);
  const [start, length1, offset2, length2] = byteRange;
  const signedBytes = Buffer.concat([
    pdf.subarray(start, start + length1),
    pdf.subarray(offset2, offset2 + length2),
  ]);
  const contents = pdf.subarray(length1, offset2).toString('latin1');
  const padded = Buffer.from(contents.slice(1, -1), 'hex');
  const cms = padded.subarray(0, asn1js.fromBER(padded).offset);

  const contentInfo = pkijs.ContentInfo.fromBER(cms);
  if (!(contentInfo.content instanceof asn1js.Sequence)) {
    throw new Error('The CMS content is not a SignedData structure.');
  }
  const signedData = new pkijs.SignedData({ schema: contentInfo.content });
  const signerInfo = signedData.signerInfos[0];
  if (!signerInfo) {
    throw new Error('The CMS has no SignerInfo.');
  }
  return { byteRange, contents, signedBytes, cms, signedData, signerInfo };
}

export function findAttribute(
  attributes: pkijs.Attribute[] | undefined,
  type: string,
): pkijs.Attribute {
  const attribute = attributes?.find((candidate) => candidate.type === type);
  if (!attribute) {
    throw new Error(`Attribute ${type} is missing.`);
  }
  return attribute;
}

function firstValue(attribute: pkijs.Attribute): unknown {
  return attribute.values[0];
}

export function valueDer(attribute: pkijs.Attribute): Buffer {
  const value = firstValue(attribute);
  if (!(value instanceof asn1js.BaseBlock)) {
    throw new Error(`Attribute ${attribute.type} has no ASN.1 value.`);
  }
  return Buffer.from(value.toBER());
}

export function octetStringBytes(attribute: pkijs.Attribute): Buffer {
  const value = firstValue(attribute);
  if (!(value instanceof asn1js.OctetString)) {
    throw new Error(`Attribute ${attribute.type} is not an OCTET STRING.`);
  }
  return Buffer.from(value.valueBlock.valueHexView);
}

export function signatureIsValid(signerInfo: pkijs.SignerInfo, certPem: CertificatePem): boolean {
  if (!signerInfo.signedAttrs) {
    throw new Error('The signer has no signed attributes.');
  }
  const signedAttributes = Buffer.from(signerInfo.signedAttrs.encodedValue);
  const signature = Buffer.from(signerInfo.signature.valueBlock.valueHexView);
  return verify('sha256', signedAttributes, new X509Certificate(certPem).publicKey, signature);
}
