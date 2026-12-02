import type { CertificatePem, Passphrase, PrivateKeyPem } from '../../src/shared.types.ts';

export interface TestIdentity {
  keyPem: PrivateKeyPem;
  certPem: CertificatePem;
}

export interface CreateTestIdentityCommand {
  passphrase: Passphrase;
}

export interface WriteTestIdentityCommand extends CreateTestIdentityCommand {
  directory: string;
}
