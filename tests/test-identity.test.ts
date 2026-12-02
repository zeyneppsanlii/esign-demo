import { createPrivateKey, X509Certificate } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import forge from 'node-forge';
import { createTestIdentity, writeTestIdentity } from '../scripts/lib/testIdentity.ts';
import { toPassphrase } from '../src/shared.guards.ts';

const passphrase = toPassphrase('unit-test-passphrase');

describe('createTestIdentity', () => {
  let keyPem: string;
  let certPem: string;

  beforeAll(() => {
    ({ keyPem, certPem } = createTestIdentity({ passphrase }));
  });

  it('returns an encrypted private key that needs the passphrase', () => {
    expect(keyPem).toContain('BEGIN ENCRYPTED PRIVATE KEY');
    expect(createPrivateKey({ key: keyPem, passphrase }).asymmetricKeyType).toBe('rsa');
    expect(() => createPrivateKey({ key: keyPem, passphrase: 'wrong-passphrase' })).toThrow();
  });

  it('returns a self-signed certificate that matches the key', () => {
    const cert = new X509Certificate(certPem);
    expect(cert.checkPrivateKey(createPrivateKey({ key: keyPem, passphrase }))).toBe(true);
    expect(cert.verify(cert.publicKey)).toBe(true);
    expect(cert.publicKey.asymmetricKeyDetails?.modulusLength).toBe(3072);
  });

  it('marks the certificate as a test signing certificate using SHA-256', () => {
    const cert = forge.pki.certificateFromPem(certPem);
    expect(cert.siginfo.algorithmOid).toBe(forge.pki.oids.sha256WithRSAEncryption);
    const commonName = cert.subject.getField('CN') as { value: string };
    expect(commonName.value).toMatch(/TEST/);
    expect(cert.getExtension('basicConstraints')).toMatchObject({ cA: false, critical: true });
    expect(cert.getExtension('keyUsage')).toMatchObject({
      digitalSignature: true,
      nonRepudiation: true,
      keyCertSign: false,
    });
  });

  it('rejects a short passphrase without echoing it', () => {
    expect(() => createTestIdentity({ passphrase: toPassphrase('abc123') })).toThrow(
      /at least 12 characters/,
    );
    expect(() => createTestIdentity({ passphrase: toPassphrase('abc123') })).not.toThrow(/abc123/);
  });
});

describe('writeTestIdentity', () => {
  let dir: string;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'esign-'));
    writeTestIdentity({ directory: join(dir, 'certs'), passphrase });
  });

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('writes key and certificate, with the key readable by the owner only', () => {
    expect(readFileSync(join(dir, 'certs', 'cert.pem'), 'utf8')).toContain('BEGIN CERTIFICATE');
    expect(statSync(join(dir, 'certs', 'key.pem')).mode & 0o777).toBe(0o600);
  });

  it('refuses to overwrite an existing identity', () => {
    expect(() => {
      writeTestIdentity({ directory: join(dir, 'certs'), passphrase });
    }).toThrow(/already exists/);
  });
});
