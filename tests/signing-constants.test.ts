import * as asn1js from 'asn1js';
import * as pkijs from 'pkijs';
import { DER_SET_TAG } from '../src/shared.constants.ts';
import {
  DIRECTORY_NAME_TAG_NUMBER,
  SIGNED_ATTRIBUTES_TYPE,
  SIGNATURE_CAPACITY_BYTES,
  TAG_CLASS_CONTEXT_SPECIFIC,
  UNSIGNED_ATTRIBUTES_TYPE,
} from '../src/signing/signing.constants.ts';

const firstByte = (bytes: ArrayBuffer): number => Buffer.from(bytes).readUInt8(0);

const sampleAttribute = new pkijs.Attribute({ type: '1.2.3', values: [new asn1js.Null()] });

describe('DER constants match what the libraries write', () => {
  it('DER_SET_TAG is the tag asn1js uses for a SET', () => {
    const set = new asn1js.Set({ value: [new asn1js.Null()] });
    expect(DER_SET_TAG).toBe(firstByte(set.toBER()));
  });

  it('context-specific class and directoryName number give the tag [4]', () => {
    const generalName = new asn1js.Constructed({
      idBlock: { tagClass: TAG_CLASS_CONTEXT_SPECIFIC, tagNumber: DIRECTORY_NAME_TAG_NUMBER },
      value: [],
    });
    expect(firstByte(generalName.toBER())).toBe(0xa4);
  });

  it.each([
    ['signed', SIGNED_ATTRIBUTES_TYPE, 0xa0],
    ['unsigned', UNSIGNED_ATTRIBUTES_TYPE, 0xa1],
  ])('%s attributes are written as tag [%#] of the SignerInfo', (_name, type, expectedTag) => {
    const attributes = new pkijs.SignedAndUnsignedAttributes({
      type,
      attributes: [sampleAttribute],
    });
    expect(firstByte(attributes.toSchema().toBER())).toBe(expectedTag);
  });
});

describe('placeholder size', () => {
  it('stays at 32 KiB, enough room for a timestamp token', () => {
    expect(SIGNATURE_CAPACITY_BYTES).toBe(32768);
  });
});
