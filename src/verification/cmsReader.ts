import * as asn1js from 'asn1js';
import * as pkijs from 'pkijs';
import { ID_SIGNED_DATA } from '../shared.oids.ts';
import type { AttributeLookup, ParsedCms } from './verification.types.ts';

export function readCms(cms: Buffer): ParsedCms {
  const contentInfo = pkijs.ContentInfo.fromBER(new Uint8Array(cms));
  if (
    contentInfo.contentType !== ID_SIGNED_DATA ||
    !(contentInfo.content instanceof asn1js.Sequence)
  ) {
    throw new Error('The signature is not a CMS SignedData structure.');
  }
  const signedData = new pkijs.SignedData({ schema: contentInfo.content });

  const [signerInfo] = signedData.signerInfos;
  if (signedData.signerInfos.length !== 1 || !signerInfo) {
    throw new Error('Exactly one signer is supported.');
  }
  const signedAttributes = signerInfo.signedAttrs;
  const sid: unknown = signerInfo.sid;
  if (!signedAttributes) {
    throw new Error('The signer has no signed attributes.');
  }
  if (!(sid instanceof pkijs.IssuerAndSerialNumber)) {
    throw new Error('Only issuer and serial number signer identifiers are supported.');
  }

  const certificate = signedData.certificates
    ?.filter((candidate) => candidate instanceof pkijs.Certificate)
    .find(
      (candidate) =>
        candidate.serialNumber.isEqual(sid.serialNumber) && candidate.issuer.isEqual(sid.issuer),
    );
  if (!certificate) {
    throw new Error('The signer certificate is not embedded in the signature.');
  }
  return { signedAttributes, signerInfo, certificate };
}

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
