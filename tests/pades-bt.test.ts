import { execFileSync } from 'node:child_process';
import { X509Certificate } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSamplePdf } from '../scripts/lib/samplePdf.ts';
import { createTestIdentity } from '../scripts/lib/testIdentity.ts';
import { toPassphrase, toPdfBytes } from '../src/shared.guards.ts';
import type { SigningCredentials } from '../src/shared.types.ts';
import { signPdf } from '../src/signing/signPdf.ts';
import { SIGNATURE_CAPACITY_BYTES } from '../src/signing/signing.constants.ts';
import { createTimestampProvider } from '../src/timestamp/timestampProvider.ts';
import { validateTimestampToken } from '../src/timestamp/validateTimestampToken.ts';
import { verifyPdf } from '../src/verification/verifyPdf.ts';
import { createTestTsa } from './helpers/openSslTsa.ts';
import type { TestTsa } from './helpers/openSslTsa.types.ts';
import { startTsaServer } from './helpers/tsaServer.ts';
import type { TsaServer } from './helpers/tsaServer.types.ts';

const passphrase = toPassphrase('unit-test-passphrase');

let tsa: TestTsa;
let server: TsaServer;
let credentials: SigningCredentials;
let timestamped: Buffer;

const trust = () => ({ certificates: [new X509Certificate(tsa.caPem)] });

beforeAll(async () => {
  tsa = createTestTsa({ keyType: 'ec' });
  server = await startTsaServer({ tsa });
  const identity = createTestIdentity({ passphrase });
  credentials = { keyPem: identity.keyPem, certPem: identity.certPem, passphrase };
  timestamped = await signPdf({
    pdf: toPdfBytes(await createSamplePdf()),
    credentials,
    timestamp: createTimestampProvider({ url: server.url, trust: trust() }),
  });
});

afterAll(async () => {
  await server.stop();
  tsa.dispose();
});

describe('PAdES-B-T', () => {
  it('keeps the signature valid and exposes the timestamp token', () => {
    const report = verifyPdf({ pdf: toPdfBytes(timestamped) });
    expect(report.valid).toBe(true);
    expect(report.signature.timestampToken).toBeDefined();
  });

  it('carries a token that validates against the signature value', () => {
    const { signature } = verifyPdf({ pdf: toPdfBytes(timestamped) });
    const result = validateTimestampToken({
      token: signature.timestampToken ?? new Uint8Array(),
      signatureValue: signature.value,
      trust: trust(),
    });
    expect(result.valid).toBe(true);
  });

  it('fits into the reserved space', () => {
    const { signature } = verifyPdf({ pdf: toPdfBytes(timestamped) });
    expect(signature.timestampToken?.length).toBeLessThan(SIGNATURE_CAPACITY_BYTES / 2);
  });

  it('is accepted by openssl ts -verify (independent check)', () => {
    const { signature } = verifyPdf({ pdf: toPdfBytes(timestamped) });
    const directory = mkdtempSync(join(tmpdir(), 'bt-'));
    try {
      writeFileSync(join(directory, 'token.der'), signature.timestampToken ?? '');
      writeFileSync(join(directory, 'data.bin'), signature.value);
      writeFileSync(join(directory, 'ca.pem'), tsa.caPem);
      execFileSync(
        'openssl',
        [
          'ts',
          '-verify',
          '-token_in',
          '-in',
          'token.der',
          '-data',
          'data.bin',
          '-CAfile',
          'ca.pem',
        ],
        { cwd: directory, stdio: 'pipe' },
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('still proves the signature time when the document is changed afterwards', () => {
    const tampered = Buffer.from(timestamped);
    tampered.writeUInt8(tampered.readUInt8(7) ^ 0x01, 7);
    const report = verifyPdf({ pdf: toPdfBytes(tampered) });
    expect(report.valid).toBe(false);
    const result = validateTimestampToken({
      token: report.signature.timestampToken ?? new Uint8Array(),
      signatureValue: report.signature.value,
      trust: trust(),
    });
    expect(result.valid).toBe(true);
  });

  it('leaves a plain B-B signature without a token', async () => {
    const plain = await signPdf({ pdf: toPdfBytes(await createSamplePdf()), credentials });
    expect(verifyPdf({ pdf: toPdfBytes(plain) }).signature.timestampToken).toBeUndefined();
  });

  it('does not sign when the timestamp fails', async () => {
    const failing = createTimestampProvider({
      url: 'http://127.0.0.1:9/tsr',
      trust: trust(),
      timeoutMs: 500,
    });
    await expect(
      signPdf({ pdf: toPdfBytes(await createSamplePdf()), credentials, timestamp: failing }),
    ).rejects.toThrow();
  });
});
