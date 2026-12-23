import { execFileSync } from 'node:child_process';
import process from 'node:process';

export default function globalSetup() {
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, POSTGRES_DB: 'esign_test' },
    stdio: 'pipe',
  });
}
