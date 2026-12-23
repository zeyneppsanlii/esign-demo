import { readFileSync } from 'node:fs';

const compose = readFileSync('compose.yaml', 'utf8');
const envExample = readFileSync('.env.example', 'utf8').split('\n');

const PUBLISHED_PORT = /^\s*-\s*'([^']*:\d+)'\s*$/gm;
const LOOPBACK = '127.0.0.1:';

describe('compose file rules', () => {
  it.each(['postgres:17-alpine', 'redis:8-alpine'])('pins the %s image', (image) => {
    expect(compose).toContain(`image: ${image}\n`);
  });

  it('publishes ports on the loopback address only', () => {
    const ports = [...compose.matchAll(PUBLISHED_PORT)].map((match) => match[1]);
    expect(ports).toEqual(['127.0.0.1:55432:5432', '127.0.0.1:56379:6379']);
    expect(ports.every((port) => port?.startsWith(LOOPBACK))).toBe(true);
  });

  it.each(['POSTGRES_PASSWORD', 'REDIS_PASSWORD'])(
    'takes %s from the environment and requires it',
    (name) => {
      expect(compose).toContain(`\${${name}:?`);
      expect(envExample).toContain(`${name}=`);
    },
  );

  it('keeps queued jobs: no eviction and an append only file', () => {
    expect(compose).toContain('--maxmemory-policy');
    expect(compose).toContain('noeviction');
    expect(compose).toContain('--appendonly');
  });

  it('checks the health of both services', () => {
    expect(compose.match(/healthcheck:/g)).toHaveLength(2);
    expect(compose).toContain("['CMD', 'redis-cli', '-e', 'ping']");
  });
});
