import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

const HOOK = resolve('.husky/pre-commit');
const FAKE_GIT = '#!/bin/sh\n[ -n "$FAKE_BRANCH" ] || exit 1\necho "$FAKE_BRANCH"\n';

let fakeBin: string;

beforeAll(() => {
  fakeBin = mkdtempSync(join(tmpdir(), 'branch-guard-'));
  writeFileSync(join(fakeBin, 'git'), FAKE_GIT);
  chmodSync(join(fakeBin, 'git'), 0o755);
});

afterAll(() => {
  rmSync(fakeBin, { recursive: true, force: true });
});

function runHook(branch: string): { status: number | null; stderr: string } {
  const { status, stderr } = spawnSync('sh', ['-e', HOOK], {
    encoding: 'utf8',
    env: { PATH: `${fakeBin}${delimiter}${process.env['PATH'] ?? ''}`, FAKE_BRANCH: branch },
  });
  return { status, stderr };
}

describe('pre-commit branch guard', () => {
  it.each(['main', 'staging'])('rejects a commit on %s', (branch) => {
    const { status, stderr } = runHook(branch);
    expect(status).toBe(1);
    expect(stderr).toContain(branch);
    expect(stderr).toContain('feature/');
  });

  it.each(['development', 'feature/v2-infra', 'hotfix/urgent', 'maintenance'])(
    'allows a commit on %s',
    (branch) => {
      expect(runHook(branch).status).toBe(0);
    },
  );

  it('allows a commit with a detached HEAD', () => {
    expect(runHook('').status).toBe(0);
  });
});
