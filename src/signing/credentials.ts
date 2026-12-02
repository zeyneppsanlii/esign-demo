import { createPrivateKey, X509Certificate, type KeyObject } from 'node:crypto';
import type { SigningCredentials } from '../shared.types.ts';
import { SUPPORTED_KEY_TYPE } from './signing.constants.ts';
import type { SigningIdentity } from './signing.types.ts';

function readPrivateKey({ keyPem, passphrase }: SigningCredentials): KeyObject {
  try {
    return createPrivateKey({ key: keyPem, passphrase });
  } catch (cause) {
    throw new Error('Could not read the private key. Check the key file and passphrase.', {
      cause,
    });
  }
}

export function loadSigningIdentity(credentials: SigningCredentials): SigningIdentity {
  const privateKey = readPrivateKey(credentials);
  if (privateKey.asymmetricKeyType !== SUPPORTED_KEY_TYPE) {
    throw new Error('Only RSA private keys are supported.');
  }
  const certificate = new X509Certificate(credentials.certPem);
  if (!certificate.checkPrivateKey(privateKey)) {
    throw new Error('The certificate does not match the private key.');
  }
  return { privateKey, certificate };
}
