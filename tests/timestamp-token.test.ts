import { execFileSync } from 'node:child_process';
import { randomBytes, X509Certificate } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createTestIdentity } from '../scripts/lib/testIdentity.ts';
import { toPassphrase } from '../src/shared.guards.ts';
import { tsaCertificateAllowed } from '../src/timestamp/tokenChecks.ts';
import { readToken } from '../src/timestamp/tokenReader.ts';
import { buildTimestampRequest } from '../src/timestamp/timestampRequest.ts';
import type { TimestampTrust } from '../src/timestamp/timestamp.types.ts';
import { validateTimestampToken } from '../src/timestamp/validateTimestampToken.ts';
import { createTestTsa } from './helpers/openSslTsa.ts';
import type { TestTsa, TsaKeyType } from './helpers/openSslTsa.types.ts';

const signatureValue = randomBytes(384);

function issue(tsa: TestTsa): { token: Buffer; nonce: bigint } {
  const request = buildTimestampRequest({ signatureValue });
  return { token: tsa.token(request.der), nonce: request.nonce };
}

const trustOf = (tsa: TestTsa): TimestampTrust => ({
  certificates: [new X509Certificate(tsa.caPem)],
});

function opensslVerifies({
  tsa,
  token,
  data,
}: {
  tsa: TestTsa;
  token: Buffer;
  data: Buffer;
}): boolean {
  const directory = mkdtempSync(join(tmpdir(), 'tst-'));
  try {
    writeFileSync(join(directory, 'token.der'), token);
    writeFileSync(join(directory, 'data.bin'), data);
    writeFileSync(join(directory, 'ca.pem'), tsa.caPem);
    execFileSync(
      'openssl',
      ['ts', '-verify', '-token_in', '-in', 'token.der', '-data', 'data.bin', '-CAfile', 'ca.pem'],
      { cwd: directory, stdio: 'pipe' },
    );
    return true;
  } catch {
    return false;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

describe.each<TsaKeyType>(['rsa', 'ec'])('validateTimestampToken (%s TSA)', (keyType) => {
  let tsa: TestTsa;
  let token: Buffer;
  let nonce: bigint;

  beforeAll(() => {
    tsa = createTestTsa({ keyType });
    ({ token, nonce } = issue(tsa));
  });

  afterAll(() => {
    tsa.dispose();
  });

  it('accepts a genuine token for the signature value', () => {
    const result = validateTimestampToken({ token, signatureValue, trust: trustOf(tsa), nonce });
    expect(result.valid).toBe(true);
    expect(Object.values(result.checks).every(Boolean)).toBe(true);
    expect(Math.abs(Date.now() - result.info.genTime.getTime())).toBeLessThan(60_000);
    expect(result.info.policy).toBe('1.2.3.4.1');
  });

  it('accepts a stored token when no nonce is known', () => {
    expect(validateTimestampToken({ token, signatureValue, trust: trustOf(tsa) }).valid).toBe(true);
  });

  it('agrees with openssl ts -verify', () => {
    expect(opensslVerifies({ tsa, token, data: signatureValue })).toBe(true);
    expect(opensslVerifies({ tsa, token, data: randomBytes(384) })).toBe(false);
  });

  it('rejects a token that was issued for another signature value', () => {
    const result = validateTimestampToken({
      token,
      signatureValue: randomBytes(384),
      trust: trustOf(tsa),
    });
    expect(result.valid).toBe(false);
    expect(result.checks.imprintMatches).toBe(false);
    expect(result.checks.signatureIsValid).toBe(true);
  });

  it('rejects a response to a different request (wrong nonce)', () => {
    const result = validateTimestampToken({
      token,
      signatureValue,
      trust: trustOf(tsa),
      nonce: nonce + 1n,
    });
    expect(result.valid).toBe(false);
    expect(result.checks.nonceMatches).toBe(false);
  });

  it('detects a changed imprint inside the signed TSTInfo', () => {
    const request = buildTimestampRequest({ signatureValue });
    const issued = tsa.token(request.der);
    const position = issued.indexOf(request.imprint);
    const tampered = Buffer.from(issued);
    tampered.writeUInt8(tampered.readUInt8(position) ^ 0x01, position);
    const result = validateTimestampToken({ token: tampered, signatureValue, trust: trustOf(tsa) });
    expect(result.valid).toBe(false);
    expect(result.checks.signedAttributesAreConsistent).toBe(false);
  });

  it('detects a changed token signature', () => {
    const tampered = Buffer.from(token);
    const position = tampered.length - 6;
    tampered.writeUInt8(tampered.readUInt8(position) ^ 0x01, position);
    const result = validateTimestampToken({ token: tampered, signatureValue, trust: trustOf(tsa) });
    expect(result.valid).toBe(false);
    expect(result.checks.signatureIsValid).toBe(false);
  });

  it('rejects a TSA that is not issued by a trusted CA', () => {
    const stranger = createTestTsa({ keyType });
    try {
      const result = validateTimestampToken({ token, signatureValue, trust: trustOf(stranger) });
      expect(result.valid).toBe(false);
      expect(result.checks.chainIsTrusted).toBe(false);
    } finally {
      stranger.dispose();
    }
  });

  it('rejects when no CA is trusted at all', () => {
    const result = validateTimestampToken({ token, signatureValue, trust: { certificates: [] } });
    expect(result.checks.chainIsTrusted).toBe(false);
  });
});

describe('validateTimestampToken: certificate rules', () => {
  it('accepts a TSA certificate with the critical timeStamping usage only', () => {
    const tsa = createTestTsa({ keyType: 'rsa' });
    try {
      const parsed = readToken(issue(tsa).token);
      expect(tsaCertificateAllowed(parsed)).toBe(true);
    } finally {
      tsa.dispose();
    }
  });

  it('rejects a certificate that has no timeStamping usage', () => {
    const tsa = createTestTsa({ keyType: 'rsa' });
    try {
      const parsed = readToken(issue(tsa).token);
      const ordinary = createTestIdentity({ passphrase: toPassphrase('unit-test-passphrase') });
      const swapped = { ...parsed, tsaCertificateDer: new X509Certificate(ordinary.certPem).raw };
      expect(tsaCertificateAllowed(swapped)).toBe(false);
    } finally {
      tsa.dispose();
    }
  });

  it('rejects a genTime in the future', () => {
    const tsa = createTestTsa({ keyType: 'rsa' });
    try {
      const { token } = issue(tsa);
      const past = new Date(Date.now() - 60 * 60 * 1000);
      const result = validateTimestampToken({
        token,
        signatureValue,
        trust: trustOf(tsa),
        now: past,
      });
      expect(result.checks.genTimeIsNotInFuture).toBe(false);
    } finally {
      tsa.dispose();
    }
  });
});
