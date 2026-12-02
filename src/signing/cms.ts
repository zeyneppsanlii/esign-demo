import { createHash, sign } from 'node:crypto';
import * as asn1js from 'asn1js';
import * as pkijs from 'pkijs';
import {
  CONTENT_TYPE_ATTRIBUTE,
  ID_DATA,
  ID_SIGNED_DATA,
  MESSAGE_DIGEST_ATTRIBUTE,
  SHA256,
  SHA256_WITH_RSA,
  SIGNATURE_TIMESTAMP_ATTRIBUTE,
  SIGNING_CERTIFICATE_V2_ATTRIBUTE,
} from '../shared.oids.ts';
import {
  DER_SET_TAG,
  DIRECTORY_NAME_TAG_NUMBER,
  HASH_ALGORITHM_NAME,
  SIGNED_ATTRIBUTES_TYPE,
  SIGNED_DATA_VERSION,
  SIGNER_INFO_VERSION,
  TAG_CLASS_CONTEXT_SPECIFIC,
  UNSIGNED_ATTRIBUTES_TYPE,
} from './signing.constants.ts';
import type { AttributeCommand, CmsCommand, SigningCertificateCommand } from './signing.types.ts';

const sha256 = (data: Uint8Array): Buffer => createHash(HASH_ALGORITHM_NAME).update(data).digest();

const attribute = ({ type, value }: AttributeCommand): pkijs.Attribute =>
  new pkijs.Attribute({ type, values: [value] });

function signingCertificateV2({ certificateDer, certificate }: SigningCertificateCommand) {
  const directoryName = new asn1js.Constructed({
    idBlock: { tagClass: TAG_CLASS_CONTEXT_SPECIFIC, tagNumber: DIRECTORY_NAME_TAG_NUMBER },
    value: [certificate.issuer.toSchema()],
  });
  const issuerSerial = new asn1js.Sequence({
    value: [new asn1js.Sequence({ value: [directoryName] }), certificate.serialNumber],
  });
  const essCertId = new asn1js.Sequence({
    value: [new asn1js.OctetString({ valueHex: sha256(certificateDer) }), issuerSerial],
  });
  const certs = new asn1js.Sequence({ value: [essCertId] });
  return attribute({
    type: SIGNING_CERTIFICATE_V2_ATTRIBUTE,
    value: new asn1js.Sequence({ value: [certs] }),
  });
}

export async function buildCmsSignature({
  content,
  privateKey,
  certificate: x509,
  timestamp,
}: CmsCommand): Promise<Buffer> {
  const certificateDer = x509.raw;
  const certificate = pkijs.Certificate.fromBER(certificateDer);
  const sha256Algorithm = new pkijs.AlgorithmIdentifier({ algorithmId: SHA256 });

  const signedAttrs = new pkijs.SignedAndUnsignedAttributes({
    type: SIGNED_ATTRIBUTES_TYPE,
    attributes: [
      attribute({
        type: CONTENT_TYPE_ATTRIBUTE,
        value: new asn1js.ObjectIdentifier({ value: ID_DATA }),
      }),
      attribute({
        type: MESSAGE_DIGEST_ATTRIBUTE,
        value: new asn1js.OctetString({ valueHex: sha256(content) }),
      }),
      signingCertificateV2({ certificateDer, certificate }),
    ],
  });

  const toBeSigned = Buffer.from(signedAttrs.toSchema().toBER());
  toBeSigned.writeUInt8(DER_SET_TAG, 0);
  const signature = sign(HASH_ALGORITHM_NAME, toBeSigned, privateKey);

  const signerInfo = new pkijs.SignerInfo({
    version: SIGNER_INFO_VERSION,
    sid: new pkijs.IssuerAndSerialNumber({
      issuer: certificate.issuer,
      serialNumber: certificate.serialNumber,
    }),
    digestAlgorithm: sha256Algorithm,
    signedAttrs,
    signatureAlgorithm: new pkijs.AlgorithmIdentifier({
      algorithmId: SHA256_WITH_RSA,
      algorithmParams: new asn1js.Null(),
    }),
    signature: new asn1js.OctetString({ valueHex: signature }),
  });

  if (timestamp) {
    const token = await timestamp(signature);
    const parsed = asn1js.fromBER(token);
    if (parsed.offset !== token.byteLength || !(parsed.result instanceof asn1js.BaseBlock)) {
      throw new Error('Timestamp token is not a single valid DER structure.');
    }
    signerInfo.unsignedAttrs = new pkijs.SignedAndUnsignedAttributes({
      type: UNSIGNED_ATTRIBUTES_TYPE,
      attributes: [attribute({ type: SIGNATURE_TIMESTAMP_ATTRIBUTE, value: parsed.result })],
    });
  }

  const signedData = new pkijs.SignedData({
    version: SIGNED_DATA_VERSION,
    digestAlgorithms: [sha256Algorithm],
    encapContentInfo: new pkijs.EncapsulatedContentInfo({ eContentType: ID_DATA }),
    certificates: [certificate],
    signerInfos: [signerInfo],
  });
  const contentInfo = new pkijs.ContentInfo({
    contentType: ID_SIGNED_DATA,
    content: signedData.toSchema(true),
  });
  return Buffer.from(contentInfo.toSchema().toBER());
}
