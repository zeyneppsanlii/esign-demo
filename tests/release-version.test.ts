import { readFileSync } from 'node:fs';
import { API_VERSION } from '../src/api/api.constants.ts';

const RELEASE = '2.0.0';

function versionIn(path: string): unknown {
  const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'));
  return typeof parsed === 'object' && parsed !== null && 'version' in parsed
    ? parsed.version
    : undefined;
}

describe('release version', () => {
  it.each(['package.json', 'package-lock.json', 'panel/package.json', 'panel/package-lock.json'])(
    'is the release in %s',
    (path) => {
      expect(versionIn(path)).toBe(RELEASE);
    },
  );

  it('is what the API document reports', () => {
    expect(API_VERSION).toBe(RELEASE);
  });
});
