import { execFileSync } from 'node:child_process';

/** Asks git itself whether a path would be ignored (exit code 0 = ignored). */
function isIgnored(path: string): boolean {
  try {
    execFileSync('git', ['check-ignore', '--quiet', '--no-index', path]);
    return true;
  } catch {
    return false;
  }
}

describe('repository hygiene', () => {
  it.each([
    'key.pem',
    'certs/signer.p12',
    'certs/signer.key',
    'certs/signer.pfx',
    'certs/ca.crt',
    '.env',
    '.env.local',
    'node_modules/x/index.js',
  ])('never commits %s', (path) => {
    expect(isIgnored(path)).toBe(true);
  });

  it.each(['.env.example', 'src/types.ts', 'package-lock.json'])('keeps %s', (path) => {
    expect(isIgnored(path)).toBe(false);
  });
});
