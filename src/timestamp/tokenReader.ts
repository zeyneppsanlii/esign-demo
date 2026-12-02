import { X509Certificate } from 'node:crypto';
import * as asn1js from 'asn1js';
import * as pkijs from 'pkijs';
import { findSignerCertificate } from '../shared.cms.ts';
import { ID_CT_TSTINFO, ID_SIGNED_DATA } from '../shared.oids.ts';
import type { ParsedToken } from './timestamp.types.ts';

const toX509 = (certificate: pkijs.Certificate): X509Certificate =>
  new X509Certificate(Buffer.from(certificate.toSchema().toBER()));

export function readToken(token: Uint8Array): ParsedToken {
  const contentInfo = pkijs.ContentInfo.fromBER(new Uint8Array(token));
  if (
    contentInfo.contentType !== ID_SIGNED_DATA ||
    !(contentInfo.content instanceof asn1js.Sequence)
  ) {
    throw new Error('The timestamp token is not a CMS SignedData structure.');
  }
  const signedData = new pkijs.SignedData({ schema: contentInfo.content });

  const { eContentType, eContent } = signedData.encapContentInfo;
  if (eContentType !== ID_CT_TSTINFO || !eContent) {
    throw new Error('The timestamp token does not contain TSTInfo.');
  }
  const eContentBytes = eContent.valueBlock.valueHexView;
  const tstInfoAsn1 = asn1js.fromBER(eContentBytes);
  if (tstInfoAsn1.offset !== eContentBytes.length) {
    throw new Error('The TSTInfo structure is not valid DER.');
  }
  const tstInfo = new pkijs.TSTInfo({ schema: tstInfoAsn1.result });

  const [signerInfo] = signedData.signerInfos;
  if (signedData.signerInfos.length !== 1 || !signerInfo?.signedAttrs) {
    throw new Error('The timestamp token needs exactly one signer with signed attributes.');
  }
  const sid: unknown = signerInfo.sid;
  if (!(sid instanceof pkijs.IssuerAndSerialNumber)) {
    throw new Error('Only issuer and serial number signer identifiers are supported.');
  }
  const certificates = signedData.certificates ?? [];
  const signerCertificate = findSignerCertificate({ certificates, sid });
  if (!signerCertificate) {
    throw new Error('The TSA certificate is not included in the token.');
  }

  const tsaCertificate = toX509(signerCertificate);
  return {
    signedAttributes: signerInfo.signedAttrs,
    signerInfo,
    tsaCertificate,
    tsaCertificateDer: tsaCertificate.raw,
    embeddedCertificates: certificates
      .filter((candidate) => candidate instanceof pkijs.Certificate)
      .map(toX509),
    eContent: eContentBytes,
    tstInfo,
  };
}
