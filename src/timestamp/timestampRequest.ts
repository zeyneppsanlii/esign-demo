import { randomBytes } from 'node:crypto';
import * as asn1js from 'asn1js';
import * as pkijs from 'pkijs';
import { ENCODING } from '../shared.constants.ts';
import { sha256 } from '../shared.crypto.ts';
import { SHA256 } from '../shared.oids.ts';
import {
  NONCE_BYTES,
  NONCE_FIRST_BYTE_MASK,
  NONCE_LAST_BYTE_FLAG,
  TIMESTAMP_REQUEST_VERSION,
} from './timestamp.constants.ts';
import type { BuildTimestampRequestCommand, TimestampRequest } from './timestamp.types.ts';

function randomPositiveNonce(): Buffer {
  const bytes = randomBytes(NONCE_BYTES);
  bytes.writeUInt8(bytes.readUInt8(0) & NONCE_FIRST_BYTE_MASK, 0);
  bytes.writeUInt8(bytes.readUInt8(NONCE_BYTES - 1) | NONCE_LAST_BYTE_FLAG, NONCE_BYTES - 1);
  return bytes;
}

export function buildTimestampRequest({
  signatureValue,
}: BuildTimestampRequestCommand): TimestampRequest {
  const imprint = sha256(signatureValue);
  const nonceBytes = randomPositiveNonce();
  const request = new pkijs.TimeStampReq({
    version: TIMESTAMP_REQUEST_VERSION,
    messageImprint: new pkijs.MessageImprint({
      hashAlgorithm: new pkijs.AlgorithmIdentifier({ algorithmId: SHA256 }),
      hashedMessage: new asn1js.OctetString({ valueHex: imprint }),
    }),
    nonce: new asn1js.Integer({ valueHex: nonceBytes }),
    certReq: true,
  });
  return {
    der: Buffer.from(request.toSchema().toBER()),
    nonce: BigInt(`0x${nonceBytes.toString(ENCODING.hex)}`),
    imprint,
  };
}
