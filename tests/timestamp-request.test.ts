import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildTimestampRequest } from '../src/timestamp/timestampRequest.ts';

const signatureValue = randomBytes(256);

function opensslDescribes(request: Uint8Array): string {
  const directory = mkdtempSync(join(tmpdir(), 'tsq-'));
  try {
    writeFileSync(join(directory, 'request.tsq'), request);
    return execFileSync('openssl', ['ts', '-query', '-in', 'request.tsq', '-text'], {
      cwd: directory,
      encoding: 'utf8',
    });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function dumpedNonce(text: string): bigint {
  const hex = /Nonce: 0x([0-9A-Fa-f]+)/.exec(text)?.[1];
  if (hex === undefined) {
    throw new Error('openssl printed no nonce.');
  }
  return BigInt(`0x${hex}`);
}

function dumpedHex(text: string): string {
  return text
    .split('\n')
    .flatMap((line) => /^\s+[0-9a-f]{4} - ([0-9a-f -]+?)\s{2,}/.exec(line)?.[1] ?? [])
    .join('')
    .replaceAll(/[ -]/g, '');
}

describe('buildTimestampRequest', () => {
  it('asks for a SHA-256 imprint of the signature value, a nonce and the TSA certificate', () => {
    const { der, nonce, imprint } = buildTimestampRequest({ signatureValue });
    expect(imprint).toEqual(createHash('sha256').update(signatureValue).digest());

    const text = opensslDescribes(der);
    expect(text).toContain('Hash Algorithm: sha256');
    expect(text).toContain('Certificate required: yes');
    expect(dumpedNonce(text)).toBe(nonce);
    expect(dumpedHex(text)).toBe(imprint.toString('hex'));
  });

  it('uses a different random positive nonce every time', () => {
    const nonces = Array.from(
      { length: 20 },
      () => buildTimestampRequest({ signatureValue }).nonce,
    );
    expect(new Set(nonces).size).toBe(20);
    expect(nonces.every((nonce) => nonce > 0n && nonce < 2n ** 63n)).toBe(true);
  });
});
