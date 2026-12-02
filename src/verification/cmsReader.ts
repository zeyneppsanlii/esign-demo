import * as asn1js from 'asn1js';
import * as pkijs from 'pkijs';
import { ID_SIGNED_DATA } from '../shared.oids.ts';
import { findSignerCertificate, readRawValue } from '../shared.cms.ts';
import { SIGNATURE_TIMESTAMP_ATTRIBUTE } from '../shared.oids.ts';
import type { ParsedCms } from './verification.types.ts';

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

  const certificate = findSignerCertificate({
    certificates: signedData.certificates ?? [],
    sid,
  });
  if (!certificate) {
    throw new Error('The signer certificate is not embedded in the signature.');
  }
  return { signedAttributes, signerInfo, certificate };
}

export function readTimestampToken({ signerInfo }: ParsedCms): Uint8Array | undefined {
  return signerInfo.unsignedAttrs
    ? readRawValue({
        attributes: signerInfo.unsignedAttrs.attributes,
        type: SIGNATURE_TIMESTAMP_ATTRIBUTE,
      })
    : undefined;
}
