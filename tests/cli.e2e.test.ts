import { X509Certificate } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSamplePdf } from '../scripts/lib/samplePdf.ts';
import { writeTestIdentity } from '../scripts/lib/testIdentity.ts';
import { toPassphrase } from '../src/shared.guards.ts';
import { runCli } from './helpers/cliRunner.ts';
import { createTestTsa } from './helpers/openSslTsa.ts';
import type { TestTsa } from './helpers/openSslTsa.types.ts';
import { startTsaServer } from './helpers/tsaServer.ts';
import type { TsaServer } from './helpers/tsaServer.types.ts';

const PASSPHRASE = 'cli-test-passphrase';

let directory: string;
let tsa: TestTsa;
let server: TsaServer;

const signArguments = (output: string): string[] => [
  'sign',
  '--in',
  'sample.pdf',
  '--out',
  output,
  '--key',
  'certs/key.pem',
  '--cert',
  'certs/cert.pem',
];

beforeAll(async () => {
  directory = mkdtempSync(join(tmpdir(), 'cli-e2e-'));
  writeTestIdentity({ directory: join(directory, 'certs'), passphrase: toPassphrase(PASSPHRASE) });
  writeFileSync(join(directory, 'sample.pdf'), await createSamplePdf());
  writeFileSync(join(directory, 'not-a-pdf.pdf'), 'plain text');
  tsa = createTestTsa({ keyType: 'rsa' });
  writeFileSync(join(directory, 'tsa-ca.pem'), tsa.caPem);
  server = await startTsaServer({ tsa });
}, 60_000);

afterAll(async () => {
  await server.stop();
  tsa.dispose();
  rmSync(directory, { recursive: true, force: true });
});

describe('esign CLI: B-B signature', () => {
  it('signs, then verifies the result', async () => {
    const signed = await runCli({
      args: signArguments('signed.pdf'),
      cwd: directory,
      passphrase: PASSPHRASE,
    });
    expect(signed.code).toBe(0);
    expect(signed.stdout).toContain('Signed (PAdES-B-B): signed.pdf');
    expect(readFileSync(join(directory, 'signed.pdf')).subarray(0, 5).toString()).toBe('%PDF-');

    const verified = await runCli({ args: ['verify', '--in', 'signed.pdf'], cwd: directory });
    expect(verified.code).toBe(0);
    expect(verified.stdout).toContain('Signature:   VALID');
    expect(verified.stdout).toContain('Timestamp:   none');
    expect(verified.stdout).toContain('self-signed');
    expect(verified.stdout).toContain('Result:      OK');
  });

  it('reports a changed document with exit code 1', async () => {
    const bytes = readFileSync(join(directory, 'signed.pdf'));
    bytes.writeUInt8(bytes.readUInt8(7) ^ 0x01, 7);
    writeFileSync(join(directory, 'changed.pdf'), bytes);
    const result = await runCli({ args: ['verify', '--in', 'changed.pdf'], cwd: directory });
    expect(result.code).toBe(1);
    expect(result.stdout).toContain('Signature:   NOT VALID');
    expect(result.stdout).toContain('Result:      FAILED');
  });

  it('prints help without arguments', async () => {
    const result = await runCli({ args: [], cwd: directory });
    expect(result.code).toBe(0);
    expect(result.stdout).toContain('Usage');
  });
});

describe('esign CLI: B-T signature', () => {
  const timestampArguments = ['--tsa-url', 'placeholder', '--tsa-ca', 'tsa-ca.pem'];

  it('adds a timestamp and verifies it against the trusted CA', async () => {
    const args = [
      ...signArguments('timestamped.pdf'),
      ...timestampArguments.map((value) => (value === 'placeholder' ? server.url : value)),
    ];
    const signed = await runCli({ args, cwd: directory, passphrase: PASSPHRASE });
    expect(signed.code).toBe(0);
    expect(signed.stdout).toContain('Signed (PAdES-B-T): timestamped.pdf');

    const checked = await runCli({
      args: ['verify', '--in', 'timestamped.pdf', '--tsa-ca', 'tsa-ca.pem'],
      cwd: directory,
    });
    expect(checked.code).toBe(0);
    expect(checked.stdout).toContain('Timestamp:   VALID');

    const unchecked = await runCli({ args: ['verify', '--in', 'timestamped.pdf'], cwd: directory });
    expect(unchecked.code).toBe(0);
    expect(unchecked.stdout).toContain('present, not checked');
  });

  it('rejects a timestamp from a TSA that is not trusted', async () => {
    const stranger = createTestTsa({ keyType: 'rsa' });
    try {
      writeFileSync(join(directory, 'other-ca.pem'), stranger.caPem);
      const result = await runCli({
        args: ['verify', '--in', 'timestamped.pdf', '--tsa-ca', 'other-ca.pem'],
        cwd: directory,
      });
      expect(result.code).toBe(1);
      expect(result.stdout).toContain('Timestamp:   NOT VALID (chainIsTrusted)');
    } finally {
      stranger.dispose();
    }
  });

  it('does not create an output file when the timestamp fails', async () => {
    const args = [
      ...signArguments('never.pdf'),
      '--tsa-url',
      'http://127.0.0.1:9/tsr',
      '--tsa-ca',
      'tsa-ca.pem',
    ];
    const result = await runCli({ args, cwd: directory, passphrase: PASSPHRASE });
    expect(result.code).toBe(2);
    expect(existsSync(join(directory, 'never.pdf'))).toBe(false);
  });
});

describe('esign CLI: mistakes exit with code 2', () => {
  it('needs the passphrase from the environment', async () => {
    const result = await runCli({ args: signArguments('x1.pdf'), cwd: directory });
    expect(result.code).toBe(2);
    expect(result.stderr).toContain('KEY_PASSPHRASE');
  });

  it('does not reveal a wrong passphrase', async () => {
    const result = await runCli({
      args: signArguments('x2.pdf'),
      cwd: directory,
      passphrase: 'wrong-secret-value',
    });
    expect(result.code).toBe(2);
    expect(result.stderr).toContain('private key');
    expect(result.stderr + result.stdout).not.toContain('wrong-secret-value');
  });

  it('refuses to overwrite an existing output file', async () => {
    const result = await runCli({
      args: signArguments('signed.pdf'),
      cwd: directory,
      passphrase: PASSPHRASE,
    });
    expect(result.code).toBe(2);
    expect(result.stderr).toContain('already exists');
  });

  it('refuses paths that leave the working directory', async () => {
    const result = await runCli({ args: ['verify', '--in', '../sample.pdf'], cwd: directory });
    expect(result.code).toBe(2);
    expect(result.stderr).toContain('inside the working directory');
  });

  it('detects a non-PDF by content', async () => {
    const result = await runCli({ args: ['verify', '--in', 'not-a-pdf.pdf'], cwd: directory });
    expect(result.code).toBe(2);
    expect(result.stderr).toContain('not a PDF');
  });

  it('requires the TSA options together', async () => {
    const result = await runCli({
      args: [...signArguments('x3.pdf'), '--tsa-url', 'https://freetsa.org/tsr'],
      cwd: directory,
      passphrase: PASSPHRASE,
    });
    expect(result.code).toBe(2);
    expect(result.stderr).toContain('--tsa-ca');
  });

  it('keeps the copied certificate valid (sanity check of the fixture)', () => {
    copyFileSync(join(directory, 'certs', 'cert.pem'), join(directory, 'copy.pem'));
    expect(new X509Certificate(readFileSync(join(directory, 'copy.pem'))).subject).toContain(
      'TEST Signer',
    );
  });
});
