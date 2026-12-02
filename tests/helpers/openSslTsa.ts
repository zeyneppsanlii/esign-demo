import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CreateTestTsaCommand, TestTsa, TsaKeyType } from './openSslTsa.types.ts';

const KEY_OPTIONS: Record<TsaKeyType, string[]> = {
  rsa: ['-newkey', 'rsa:2048'],
  ec: ['-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:P-384'],
};

const SIGNER_DIGEST: Record<TsaKeyType, string> = { rsa: 'sha256', ec: 'sha384' };

function tsaConfig(keyType: TsaKeyType): string {
  return [
    '[ tsa ]',
    'default_tsa = tsa_config',
    '[ tsa_config ]',
    'serial = ./tsaserial',
    'crypto_device = builtin',
    'signer_cert = ./tsa.pem',
    'certs = ./ca.pem',
    'signer_key = ./tsa.key',
    `signer_digest = ${SIGNER_DIGEST[keyType]}`,
    'default_policy = 1.2.3.4.1',
    'digests = sha256, sha384, sha512',
    'accuracy = secs:1',
    'ordering = yes',
    'tsa_name = yes',
    'ess_cert_id_chain = yes',
    'ess_cert_id_alg = sha256',
    '',
  ].join('\n');
}

export function createTestTsa({ keyType }: CreateTestTsaCommand): TestTsa {
  const directory = mkdtempSync(join(tmpdir(), 'tsa-'));
  const run = (args: string[]): void => {
    execFileSync('openssl', args, { cwd: directory, stdio: 'pipe' });
  };

  run([
    'req',
    '-x509',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-keyout',
    'ca.key',
    '-out',
    'ca.pem',
    '-subj',
    '/CN=Test TSA CA',
    '-days',
    '2',
    '-addext',
    'basicConstraints=critical,CA:TRUE',
    '-addext',
    'keyUsage=critical,keyCertSign',
  ]);
  run([
    'req',
    '-new',
    ...KEY_OPTIONS[keyType],
    '-nodes',
    '-keyout',
    'tsa.key',
    '-out',
    'tsa.csr',
    '-subj',
    '/CN=Test TSA',
  ]);
  writeFileSync(
    join(directory, 'tsa.ext'),
    [
      'basicConstraints = critical,CA:FALSE',
      'keyUsage = critical,digitalSignature',
      'extendedKeyUsage = critical,timeStamping',
      '',
    ].join('\n'),
  );
  run([
    'x509',
    '-req',
    '-in',
    'tsa.csr',
    '-CA',
    'ca.pem',
    '-CAkey',
    'ca.key',
    '-CAcreateserial',
    '-out',
    'tsa.pem',
    '-days',
    '2',
    '-sha256',
    '-extfile',
    'tsa.ext',
  ]);
  const answer = (request: Uint8Array, extraArguments: string[]): Buffer => {
    writeFileSync(join(directory, 'query.tsq'), request);
    run([
      'ts',
      '-reply',
      '-config',
      'tsa.cnf',
      '-section',
      'tsa_config',
      '-queryfile',
      'query.tsq',
      '-out',
      'reply.tsr',
      ...extraArguments,
    ]);
    return readFileSync(join(directory, 'reply.tsr'));
  };
  writeFileSync(join(directory, 'tsa.cnf'), tsaConfig(keyType));
  writeFileSync(join(directory, 'tsaserial'), '01\n');

  return {
    caPem: readFileSync(join(directory, 'ca.pem'), 'utf8'),
    tsaPem: readFileSync(join(directory, 'tsa.pem'), 'utf8'),
    reply: (request) => answer(request, []),
    token: (request) => answer(request, ['-token_out']),
    dispose: () => {
      rmSync(directory, { recursive: true, force: true });
    },
  };
}
