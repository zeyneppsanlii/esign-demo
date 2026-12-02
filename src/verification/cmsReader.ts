import { X509Certificate } from 'node:crypto';
import * as asn1js from 'asn1js';
import { UserInputError } from '../shared.errors.ts';
import * as pkijs from 'pkijs';
import { ID_SIGNED_DATA } from '../shared.oids.ts';
import { findSignerCertificate, readRawValue } from '../shared.cms.ts';
import { SIGNATURE_TIMESTAMP_ATTRIBUTE } from '../shared.oids.ts';
import type { ParsedCms } from './verification.types.ts';

function parseCms(cms: Buffer): ParsedCms {
  const contentInfo = pkijs.ContentInfo.fromBER(new Uint8Array(cms));
  if (
    contentInfo.contentType !== ID_SIGNED_DATA ||
    !(contentInfo.content instanceof asn1js.Sequence)
  ) {
    throw new UserInputError('The signature is not a CMS SignedData structure.');
  }
  const signedData = new pkijs.SignedData({ schema: contentInfo.content });

  const [signerInfo] = signedData.signerInfos;
  if (signedData.signerInfos.length !== 1 || !signerInfo) {
    throw new UserInputError('Exactly one signer is supported.');
  }
  const signedAttributes = signerInfo.signedAttrs;
  const sid: unknown = signerInfo.sid;
  if (!signedAttributes) {
    throw new UserInputError('The signer has no signed attributes.');
  }
  if (!(sid instanceof pkijs.IssuerAndSerialNumber)) {
    throw new UserInputError('Only issuer and serial number signer identifiers are supported.');
  }

  const certificate = findSignerCertificate({
    certificates: signedData.certificates ?? [],
    sid,
  });
  if (!certificate) {
    throw new UserInputError('The signer certificate is not embedded in the signature.');
  }
  const certificateDer = Buffer.from(certificate.toSchema().toBER());
  const x509 = new X509Certificate(certificateDer);
  if ([x509.validFrom, x509.validTo].some((date) => Number.isNaN(Date.parse(date)))) {
    throw new UserInputError('The certificate validity dates are not readable.');
  }
  return { signedAttributes, signerInfo, certificate, certificateDer, x509 };
}

export function readCms(cms: Buffer): ParsedCms {
  try {
    return parseCms(cms);
  } catch (cause) {
    if (cause instanceof UserInputError) {
      throw cause;
    }
    throw new UserInputError('The signature is not a valid CMS structure.', { cause });
  }
}

export function readTimestampToken({ signerInfo }: ParsedCms): Uint8Array | undefined {
  return signerInfo.unsignedAttrs
    ? readRawValue({
        attributes: signerInfo.unsignedAttrs.attributes,
        type: SIGNATURE_TIMESTAMP_ATTRIBUTE,
      })
    : undefined;
}
