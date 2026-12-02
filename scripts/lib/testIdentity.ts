import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import forge from 'node-forge';
import { toCertificatePem, toPrivateKeyPem } from '../../src/shared.guards.ts';
import {
  CERT_FILE_NAME,
  CERTIFICATE_COMMON_NAME,
  CERTIFICATE_ORGANIZATION,
  CERTIFICATE_VALIDITY_DAYS,
  KEY_ENCRYPTION_CIPHER,
  KEY_FILE_NAME,
  MIN_PASSPHRASE_LENGTH,
  MS_PER_DAY,
  PRIVATE_DIRECTORY_MODE,
  PRIVATE_FILE_MODE,
  RSA_MODULUS_BITS,
  SERIAL_BYTES,
  SERIAL_HIGH_BYTE_FLAG,
  SERIAL_HIGH_BYTE_MASK,
} from './testIdentity.constants.ts';
import type {
  CreateTestIdentityCommand,
  TestIdentity,
  WriteTestIdentityCommand,
} from './testIdentity.types.ts';

export function createTestIdentity({ passphrase }: CreateTestIdentityCommand): TestIdentity {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
    throw new Error(`Passphrase must be at least ${String(MIN_PASSPHRASE_LENGTH)} characters.`);
  }

  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: RSA_MODULUS_BITS,
  });

  const cert = forge.pki.createCertificate();
  cert.publicKey = forge.pki.publicKeyFromPem(
    publicKey.export({ type: 'spki', format: 'pem' }).toString(),
  );

  const serial = randomBytes(SERIAL_BYTES);
  serial.writeUInt8((serial.readUInt8(0) & SERIAL_HIGH_BYTE_MASK) | SERIAL_HIGH_BYTE_FLAG, 0);
  cert.serialNumber = serial.toString('hex');

  const now = new Date();
  cert.validity.notBefore = now;
  cert.validity.notAfter = new Date(now.getTime() + CERTIFICATE_VALIDITY_DAYS * MS_PER_DAY);

  const name = [
    { name: 'commonName', value: CERTIFICATE_COMMON_NAME },
    { name: 'organizationName', value: CERTIFICATE_ORGANIZATION },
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
    keyPem: toPrivateKeyPem(
      privateKey
        .export({ type: 'pkcs8', format: 'pem', cipher: KEY_ENCRYPTION_CIPHER, passphrase })
        .toString(),
    ),
    certPem: toCertificatePem(forge.pki.certificateToPem(cert)),
  };
}

export function writeTestIdentity({ directory, passphrase }: WriteTestIdentityCommand): void {
  const keyPath = join(directory, KEY_FILE_NAME);
  const certPath = join(directory, CERT_FILE_NAME);
  if (existsSync(keyPath) || existsSync(certPath)) {
    throw new Error(`A test identity already exists in ${directory}. Delete it first.`);
  }

  const { keyPem, certPem } = createTestIdentity({ passphrase });
  mkdirSync(directory, { recursive: true, mode: PRIVATE_DIRECTORY_MODE });
  writeFileSync(keyPath, keyPem, { flag: 'wx', mode: PRIVATE_FILE_MODE });
  writeFileSync(certPath, certPem, { flag: 'wx' });
}
