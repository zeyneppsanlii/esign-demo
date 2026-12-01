import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import forge from 'node-forge';

export interface TestIdentity {
  /** PKCS#8 private key, encrypted with the passphrase. */
  keyPem: string;
  /** Self-signed X.509 certificate. */
  certPem: string;
}

const MIN_PASSPHRASE_LENGTH = 12;

/** Creates a throwaway RSA key and self-signed certificate. For testing only. */
export function createTestIdentity(passphrase: string): TestIdentity {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
    throw new Error(`Passphrase must be at least ${String(MIN_PASSPHRASE_LENGTH)} characters.`);
  }

  // Key generation uses node:crypto; node-forge only builds the certificate.
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072 });

  const cert = forge.pki.createCertificate();
  cert.publicKey = forge.pki.publicKeyFromPem(
    publicKey.export({ type: 'spki', format: 'pem' }).toString(),
  );

  // Random positive serial number: first byte kept in 0x40..0x7f.
  const serial = randomBytes(16);
  serial.writeUInt8((serial.readUInt8(0) & 0x3f) | 0x40, 0);
  cert.serialNumber = serial.toString('hex');

  const now = new Date();
  cert.validity.notBefore = now;
  cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

  const name = [
    { name: 'commonName', value: 'TEST Signer - NOT A QUALIFIED CERTIFICATE' },
    { name: 'organizationName', value: 'esign-demo (fake)' },
  ];
  cert.setSubject(name);
  cert.setIssuer(name);
  cert.setExtensions([
    { name: 'basicConstraints', cA: false, critical: true },
    { name: 'keyUsage', digitalSignature: true, nonRepudiation: true, critical: true },
    { name: 'subjectKeyIdentifier' },
  ]);

  const signingKey = forge.pki.privateKeyFromPem(
    privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
  );
  cert.sign(signingKey, forge.md.sha256.create());

  return {
    keyPem: privateKey
      .export({ type: 'pkcs8', format: 'pem', cipher: 'aes-256-cbc', passphrase })
      .toString(),
    certPem: forge.pki.certificateToPem(cert),
  };
}

/** Writes key.pem and cert.pem into `dir`. Never overwrites existing files. */
export function writeTestIdentity(dir: string, passphrase: string): void {
  const keyPath = join(dir, 'key.pem');
  const certPath = join(dir, 'cert.pem');
  if (existsSync(keyPath) || existsSync(certPath)) {
    throw new Error(`A test identity already exists in ${dir}. Delete it first.`);
  }

  const { keyPem, certPem } = createTestIdentity(passphrase);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  writeFileSync(keyPath, keyPem, { flag: 'wx', mode: 0o600 });
  writeFileSync(certPath, certPem, { flag: 'wx' });
}
