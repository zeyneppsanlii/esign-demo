import { EMPTY_STRING } from '../shared.constants.ts';
import {
  HEADER,
  HTTP_METHOD_POST,
  LOCAL_HOSTS,
  MEDIA_TYPE_PARAMETER_SEPARATOR,
  PROTOCOL,
  REDIRECT_POLICY,
  TIMEOUT_ERROR_NAMES,
  MAX_RESPONSE_BYTES,
  NETWORK_ERROR_NAME,
  REPLY_CONTENT_TYPE,
  REQUEST_CONTENT_TYPE,
} from './timestamp.constants.ts';
import type { PostRequestCommand } from './timestamp.types.ts';

function hasName(error: unknown, name: string): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && error.name === name;
}

function isTimeout(error: unknown): boolean {
  return TIMEOUT_ERROR_NAMES.some((name) => hasName(error, name));
}

export function parseEndpoint(value: string): URL {
  if (!URL.canParse(value)) {
    throw new Error('The timestamp server address is not a valid URL.');
  }
  const url = new URL(value);
  const hasCredentials = url.username !== EMPTY_STRING || url.password !== EMPTY_STRING;
  if (hasCredentials) {
    throw new Error('The timestamp server URL must not contain credentials.');
  }
  const isLocalHttp = url.protocol === PROTOCOL.http && LOCAL_HOSTS.includes(url.hostname);
  if (url.protocol !== PROTOCOL.https && !isLocalHttp) {
    throw new Error('The timestamp server must use HTTPS.');
  }
  return url;
}

async function readLimited(response: Response): Promise<Buffer> {
  const declared = Number(response.headers.get(HEADER.contentLength) ?? 0);
  const isTooLargeOrEmpty = declared > MAX_RESPONSE_BYTES || !response.body;
  if (isTooLargeOrEmpty) {
    throw new Error('The timestamp response is too large or empty.');
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  for await (const chunk of response.body) {
    total += chunk.length;
    if (total > MAX_RESPONSE_BYTES) {
      throw new Error('The timestamp response is too large or empty.');
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function postTimestampRequest({
  url,
  body,
  timeoutMs,
}: PostRequestCommand): Promise<Buffer> {
  try {
    const response = await fetch(url, {
      method: HTTP_METHOD_POST,
      headers: { 'Content-Type': REQUEST_CONTENT_TYPE },
      body: new Uint8Array(body),
      redirect: REDIRECT_POLICY,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) {
      throw new Error(`The timestamp server answered with HTTP ${String(response.status)}.`);
    }
    const contentType = response.headers
      .get(HEADER.contentType)
      ?.split(MEDIA_TYPE_PARAMETER_SEPARATOR)[0]
      ?.trim()
      .toLowerCase();
    if (contentType !== REPLY_CONTENT_TYPE) {
      throw new Error('The timestamp server answered with an unexpected content type.');
    }
    return await readLimited(response);
  } catch (cause) {
    if (isTimeout(cause)) {
      throw new Error('The timestamp server timed out.', { cause });
    }
    if (hasName(cause, NETWORK_ERROR_NAME)) {
      throw new Error('Could not reach the timestamp server.', { cause });
    }
    throw cause;
  }
}
