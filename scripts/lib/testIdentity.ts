import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import forge from 'node-forge';
import { ENCODING } from '../../src/shared.constants.ts';
import { toCertificatePem, toPrivateKeyPem } from '../../src/shared.guards.ts';
import {
  CERT_FILE_NAME,
  CERTIFICATE_COMMON_NAME,
  CERTIFICATE_EXTENSION,
  CERTIFICATE_FIELD,
  CERTIFICATE_ORGANIZATION,
  CERTIFICATE_VALIDITY_DAYS,
  KEY_ENCRYPTION_CIPHER,
  KEY_FILE_NAME,
  KEY_FORMAT,
  KEY_PAIR_TYPE,
  MIN_PASSPHRASE_LENGTH,
  MS_PER_DAY,
  PRIVATE_DIRECTORY_MODE,
  PRIVATE_FILE_MODE,
  PRIVATE_KEY_TYPE,
  PUBLIC_KEY_TYPE,
  RSA_MODULUS_BITS,
  SERIAL_BYTES,
  SERIAL_HIGH_BYTE_FLAG,
  SERIAL_HIGH_BYTE_MASK,
  WRITE_FLAG,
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

  const { publicKey, privateKey } = generateKeyPairSync(KEY_PAIR_TYPE, {
    modulusLength: RSA_MODULUS_BITS,
  });

  const cert = forge.pki.createCertificate();
  cert.publicKey = forge.pki.publicKeyFromPem(
    publicKey.export({ type: PUBLIC_KEY_TYPE, format: KEY_FORMAT }).toString(),
  );

  const serial = randomBytes(SERIAL_BYTES);
  serial.writeUInt8((serial.readUInt8(0) & SERIAL_HIGH_BYTE_MASK) | SERIAL_HIGH_BYTE_FLAG, 0);
  cert.serialNumber = serial.toString(ENCODING.hex);

  const now = new Date();
  cert.validity.notBefore = now;
  cert.validity.notAfter = new Date(now.getTime() + CERTIFICATE_VALIDITY_DAYS * MS_PER_DAY);

  const name = [
    { name: CERTIFICATE_FIELD.commonName, value: CERTIFICATE_COMMON_NAME },
    { name: CERTIFICATE_FIELD.organizationName, value: CERTIFICATE_ORGANIZATION },
  ];
  cert.setSubject(name);
  cert.setIssuer(name);
  cert.setExtensions([
    { name: CERTIFICATE_EXTENSION.basicConstraints, cA: false, critical: true },
    {
      name: CERTIFICATE_EXTENSION.keyUsage,
      digitalSignature: true,
      nonRepudiation: true,
      critical: true,
    },
    { name: CERTIFICATE_EXTENSION.subjectKeyIdentifier },
  ]);

  const signingKey = forge.pki.privateKeyFromPem(
    privateKey.export({ type: PRIVATE_KEY_TYPE, format: KEY_FORMAT }).toString(),
  );
  cert.sign(signingKey, forge.md.sha256.create());

  return {
    keyPem: toPrivateKeyPem(
      privateKey
        .export({
          type: PRIVATE_KEY_TYPE,
          format: KEY_FORMAT,
          cipher: KEY_ENCRYPTION_CIPHER,
          passphrase,
        })
        .toString(),
    ),
    certPem: toCertificatePem(forge.pki.certificateToPem(cert)),
  };
}

export function writeTestIdentity({ directory, passphrase }: WriteTestIdentityCommand): void {
  const keyPath = join(directory, KEY_FILE_NAME);
  const certPath = join(directory, CERT_FILE_NAME);
  const identityExists = existsSync(keyPath) || existsSync(certPath);
  if (identityExists) {
    throw new Error(`A test identity already exists in ${directory}. Delete it first.`);
  }

  const { keyPem, certPem } = createTestIdentity({ passphrase });
  mkdirSync(directory, { recursive: true, mode: PRIVATE_DIRECTORY_MODE });
  writeFileSync(keyPath, keyPem, { flag: WRITE_FLAG, mode: PRIVATE_FILE_MODE });
  writeFileSync(certPath, certPem, { flag: WRITE_FLAG });
}
