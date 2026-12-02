import { PASSPHRASE_ENV_VAR } from '../src/shared.constants.ts';
import { toPassphrase } from '../src/shared.guards.ts';
import { writeTestIdentity } from './lib/testIdentity.ts';
import { IDENTITY_DIRECTORY } from './scripts.constants.ts';

const value = process.env[PASSPHRASE_ENV_VAR];
if (value === undefined) {
  throw new Error(`Set ${PASSPHRASE_ENV_VAR} (see .env.example).`);
}

writeTestIdentity({ directory: IDENTITY_DIRECTORY, passphrase: toPassphrase(value) });
console.log(
  `Wrote ${IDENTITY_DIRECTORY}/key.pem and ${IDENTITY_DIRECTORY}/cert.pem (test only, ignored by git).`,
);
