import * as asn1js from 'asn1js';
import * as pkijs from 'pkijs';
import type { AttributeLookup, SignerCertificateLookup } from './shared.types.ts';

function firstValue({ attributes, type }: AttributeLookup): unknown {
  return attributes.find((attribute) => attribute.type === type)?.values[0];
}

export function readOctetString(lookup: AttributeLookup): Uint8Array | undefined {
  const value = firstValue(lookup);
  return value instanceof asn1js.OctetString ? value.valueBlock.valueHexView : undefined;
}

export function readSequence(lookup: AttributeLookup): asn1js.Sequence | undefined {
  const value = firstValue(lookup);
  return value instanceof asn1js.Sequence ? value : undefined;
}

export function readObjectIdentifier(lookup: AttributeLookup): string | undefined {
  const value = firstValue(lookup);
  return value instanceof asn1js.ObjectIdentifier ? value.valueBlock.toString() : undefined;
}

export function readRawValue(lookup: AttributeLookup): Uint8Array | undefined {
  const value = firstValue(lookup);
  return value instanceof asn1js.BaseBlock ? value.valueBeforeDecodeView : undefined;
}

export function findSignerCertificate({
  certificates,
  sid,
}: SignerCertificateLookup): pkijs.Certificate | undefined {
  return certificates
    .filter((candidate) => candidate instanceof pkijs.Certificate)
    .find(
      (candidate) =>
        candidate.serialNumber.isEqual(sid.serialNumber) && candidate.issuer.isEqual(sid.issuer),
    );
}
