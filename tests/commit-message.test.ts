import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/** Runs the real git hook against a message file, the way git would. */
function hookAccepts(message: string): boolean {
  const dir = mkdtempSync(join(tmpdir(), 'commit-msg-'));
  const file = join(dir, 'COMMIT_EDITMSG');
  writeFileSync(file, `${message}\n`);
  try {
    return spawnSync('sh', ['-e', resolve('.husky/commit-msg'), file]).status === 0;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('commit-msg hook (Conventional Commits)', () => {
  it.each([
    'feat: add PAdES-B-B signing',
    'fix(timestamp): reject a mismatched nonce',
    'chore: set up commitlint',
  ])('accepts "%s"', (message) => {
    expect(hookAccepts(message)).toBe(true);
  });

  it.each([
    'Add test identity scripts',
    'feature: add signing',
    'feat:add signing',
    'feat: ',
    'wip',
  ])('rejects "%s"', (message) => {
    expect(hookAccepts(message)).toBe(false);
  });
});
