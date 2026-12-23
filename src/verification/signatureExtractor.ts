import * as asn1js from 'asn1js';
import { UserInputError } from '../shared.errors.ts';
import { ENCODING, HEX_CHARACTERS_PER_BYTE } from '../shared.constants.ts';
import {
  BYTE_RANGE_LENGTH,
  BYTE_RANGE_PATTERN,
  CONTENTS_PATTERN,
  OBJECT_END,
  OBJECT_START,
  PADDING_BYTE,
} from './verification.constants.ts';
import { parseSigningTime } from './signingTime.ts';
import type { ByteRange, ExtractedSignature, VerifyPdfCommand } from './verification.types.ts';

function isByteRange(values: number[]): values is [number, number, number, number] {
  return values.length === BYTE_RANGE_LENGTH && values.every(Number.isSafeInteger);
}

export function extractSignature({ pdf }: VerifyPdfCommand): ExtractedSignature {
  const text = pdf.toString(ENCODING.latin1);
  const matches = [...text.matchAll(BYTE_RANGE_PATTERN)];
  const [match] = matches;
  if (!match) {
    throw new UserInputError('The PDF contains no signature.');
  }
  if (matches.length > 1) {
    throw new UserInputError('Only PDFs with a single signature are supported.');
  }

  const numbers = match.slice(1).map(Number);
  if (!isByteRange(numbers)) {
    throw new UserInputError('The /ByteRange entry is malformed.');
  }
  const byteRange: ByteRange = numbers;
  const [start, length1, offset2, length2] = byteRange;

  const hex = CONTENTS_PATTERN.exec(pdf.subarray(length1, offset2).toString(ENCODING.latin1))?.[1];
  if (hex === undefined || hex.length % HEX_CHARACTERS_PER_BYTE !== 0) {
    throw new UserInputError('The /Contents entry is malformed.');
  }

  const padded = Buffer.from(hex, ENCODING.hex);
  const { offset } = asn1js.fromBER(padded);
  if (offset <= 0) {
    throw new UserInputError('The signature is not valid DER.');
  }
  if (padded.subarray(offset).some((byte) => byte !== PADDING_BYTE)) {
    throw new UserInputError('The signature has unexpected data after the CMS structure.');
  }

  const signedBytes = Buffer.concat([
    pdf.subarray(start, start + length1),
    pdf.subarray(offset2, offset2 + length2),
  ]);
  const dictionary = text.slice(
    text.lastIndexOf(OBJECT_START, match.index),
    text.indexOf(OBJECT_END, offset2),
  );
  const claimedSigningTime = parseSigningTime(dictionary);
  return {
    byteRange,
    signedBytes,
    cms: padded.subarray(0, offset),
    ...(claimedSigningTime && { claimedSigningTime }),
  };
}
