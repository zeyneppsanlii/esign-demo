import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import type { CliResult, RunCliCommand } from './cliRunner.types.ts';

const MAIN = resolve('src/cli/main.ts');

export function runCli({ args, cwd, passphrase }: RunCliCommand): Promise<CliResult> {
  const env = { ...process.env };
  delete env['KEY_PASSPHRASE'];
  if (passphrase !== undefined) {
    env['KEY_PASSPHRASE'] = passphrase;
  }
  return new Promise((resolveResult) => {
    execFile(process.execPath, [MAIN, ...args], { cwd, env }, (error, stdout, stderr) => {
      resolveResult({ code: typeof error?.code === 'number' ? error.code : 0, stdout, stderr });
    });
  });
}
