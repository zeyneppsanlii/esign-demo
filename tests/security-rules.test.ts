import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as pkijs from 'pkijs';
import { createSamplePdf } from '../scripts/lib/samplePdf.ts';
import { writeTestIdentity } from '../scripts/lib/testIdentity.ts';
import { PASSPHRASE_ENV_VAR } from '../src/shared.constants.ts';
import { toPassphrase } from '../src/shared.guards.ts';
import { extractSignature } from '../src/verification/signatureExtractor.ts';
import { readCms } from '../src/verification/cmsReader.ts';
import { algorithmsAccepted } from '../src/verification/verificationChecks.ts';
import { toPdfBytes } from '../src/shared.guards.ts';
import { runCli } from './helpers/cliRunner.ts';

const PASSPHRASE = 'security-test-passphrase';
const SHA1_OID = '1.3.14.3.2.26';
const SECRET_MARKERS = [PASSPHRASE, 'BEGIN ENCRYPTED PRIVATE KEY', 'BEGIN PRIVATE KEY'];

function sourceFiles(root: string): string[] {
  return readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.ts'))
    .map((name) => join(root, name));
}

describe('secrets stay out of the repository', () => {
  it('tracks no key, certificate or .env file', () => {
    const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n');
    const secrets = tracked.filter((file) =>
      /\.(pem|key|p12|pfx|crt|cer|der)$|(^|\/)\.env$/.test(file),
    );
    expect(secrets).toEqual([]);
  });

  it('keeps the passphrase empty in .env.example', () => {
    const example = readFileSync('.env.example', 'utf8');
    expect(example).toMatch(new RegExp(`^${PASSPHRASE_ENV_VAR}=$`, 'm'));
  });
});

describe('source code rules', () => {
  const files = [...sourceFiles('src'), ...sourceFiles('scripts')];

  it('finds the source files it is meant to check', () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it('never uses Math.random', () => {
    const offenders = files.filter((file) => readFileSync(file, 'utf8').includes('Math.random'));
    expect(offenders).toEqual([]);
  });

  it('never mentions SHA-1', () => {
    const offenders = files.filter((file) => /sha-?1\b/i.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});

describe('algorithm policy', () => {
  it('rejects a signature that claims a SHA-1 digest', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'sec-policy-'));
    try {
      writeTestIdentity({ directory, passphrase: toPassphrase(PASSPHRASE) });
      writeFileSync(join(directory, 'sample.pdf'), await createSamplePdf());
      const signed = await runCli({
        args: [
          'sign',
          '--in',
          'sample.pdf',
          '--out',
          'signed.pdf',
          '--key',
          'key.pem',
          '--cert',
          'cert.pem',
        ],
        cwd: directory,
        passphrase: PASSPHRASE,
      });
      expect(signed.code).toBe(0);
      const { cms } = extractSignature({
        pdf: toPdfBytes(readFileSync(join(directory, 'signed.pdf'))),
      });
      const parsed = readCms(cms);
      expect(algorithmsAccepted(parsed)).toBe(true);
      parsed.signerInfo.digestAlgorithm = new pkijs.AlgorithmIdentifier({ algorithmId: SHA1_OID });
      expect(algorithmsAccepted(parsed)).toBe(false);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

describe('the CLI never prints secrets', () => {
  let directory: string;

  beforeAll(async () => {
    directory = mkdtempSync(join(tmpdir(), 'sec-cli-'));
    writeTestIdentity({
      directory: join(directory, 'certs'),
      passphrase: toPassphrase(PASSPHRASE),
    });
    writeFileSync(join(directory, 'sample.pdf'), await createSamplePdf());
    writeFileSync(join(directory, 'garbage.pem'), 'not a pem file');
  }, 60_000);

  afterAll(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  const base = [
    '--in',
    'sample.pdf',
    '--out',
    'out.pdf',
    '--key',
    'certs/key.pem',
    '--cert',
    'certs/cert.pem',
  ];
  const scenarios: [string, string[]][] = [
    ['a successful signature', ['sign', ...base]],
    ['a repeated signature (output exists)', ['sign', ...base]],
    [
      'a missing input file',
      [
        'sign',
        ...base.map((value) => (value === 'sample.pdf' ? 'missing.pdf' : value)),
        '--out',
        'o2.pdf',
      ],
    ],
    [
      'a key that is not PEM',
      [
        'sign',
        '--in',
        'sample.pdf',
        '--out',
        'o3.pdf',
        '--key',
        'garbage.pem',
        '--cert',
        'certs/cert.pem',
      ],
    ],
    [
      'a path outside the folder',
      [
        'sign',
        '--in',
        '../sample.pdf',
        '--out',
        'o4.pdf',
        '--key',
        'certs/key.pem',
        '--cert',
        'certs/cert.pem',
      ],
    ],
    ['an unknown option', ['sign', ...base, '--passphrase', PASSPHRASE]],
    ['a verification', ['verify', '--in', 'out.pdf']],
  ];

  it.each(scenarios)('keeps quiet about secrets in %s', async (_name, args) => {
    const result = await runCli({ args, cwd: directory, passphrase: PASSPHRASE });
    const output = `${result.stdout}\n${result.stderr}`;
    for (const marker of SECRET_MARKERS) {
      expect(output).not.toContain(marker);
    }
  });
});
