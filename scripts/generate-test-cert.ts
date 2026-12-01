import { writeTestIdentity } from './lib/testIdentity.ts';

const passphrase = process.env['KEY_PASSPHRASE'];
if (!passphrase) {
  console.error('Set KEY_PASSPHRASE (see .env.example).');
  process.exit(1);
}

try {
  writeTestIdentity('certs', passphrase);
  console.log('Wrote certs/key.pem and certs/cert.pem (test only, ignored by git).');
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Could not create the test identity.');
  process.exit(1);
}
