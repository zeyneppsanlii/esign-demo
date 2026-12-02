import * as asn1js from 'asn1js';
import * as pkijs from 'pkijs';

export function extractToken(response: Uint8Array): Uint8Array {
  const parsed = asn1js.fromBER(response);
  if (parsed.offset !== response.length || !(parsed.result instanceof asn1js.Sequence)) {
    throw new Error('The timestamp response is not valid DER.');
  }
  const { status } = new pkijs.TimeStampResp({ schema: parsed.result });
  const granted = [pkijs.PKIStatus.granted, pkijs.PKIStatus.grantedWithMods];
  if (!granted.includes(status.status)) {
    throw new Error(`The timestamp request was not granted (status ${String(status.status)}).`);
  }
  const token = parsed.result.valueBlock.value[1];
  if (!(token instanceof asn1js.Sequence)) {
    throw new Error('The timestamp response contains no token.');
  }
  return token.valueBeforeDecodeView;
}
