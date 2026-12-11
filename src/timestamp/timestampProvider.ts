import { LIST_SEPARATOR } from '../shared.constants.ts';
import type { TimestampProvider } from '../shared.types.ts';
import { DEFAULT_TIMEOUT_MS } from './timestamp.constants.ts';
import type { CreateTimestampProviderCommand } from './timestamp.types.ts';
import { parseEndpoint, postTimestampRequest } from './timestampHttp.ts';
import { buildTimestampRequest } from './timestampRequest.ts';
import { extractToken } from './timestampResponse.ts';
import { validateTimestampToken } from './validateTimestampToken.ts';

export function createTimestampProvider({
  url,
  trust,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: CreateTimestampProviderCommand): TimestampProvider {
  const endpoint = parseEndpoint(url);

  return async (signatureValue) => {
    const request = buildTimestampRequest({ signatureValue });
    const answer = await postTimestampRequest({ url: endpoint, body: request.der, timeoutMs });
    const token = extractToken(answer);
    const { valid, checks } = validateTimestampToken({
      token,
      signatureValue,
      trust,
      nonce: request.nonce,
    });
    if (!valid) {
      const failed = Object.entries(checks)
        .filter(([, passed]) => !passed)
        .map(([name]) => name);
      throw new Error(`The timestamp token was rejected: ${failed.join(LIST_SEPARATOR)}.`);
    }
    return token;
  };
}
