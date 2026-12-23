import { readFileSync } from 'node:fs';

const compose = readFileSync('compose.yaml', 'utf8');
const envExample = readFileSync('.env.example', 'utf8').split('\n');

const PUBLISHED_PORT = /^\s*-\s*'([^']*:\d+)'\s*$/gm;
const LOOPBACK = '127.0.0.1:';

const APP_SERVICES = ['migrate', 'api', 'worker', 'panel'];

function service(name: string): string {
  const [, block] = new RegExp(`\\n  ${name}:\\n((?:(?: {4}.*)?\\n)+)`).exec(compose) ?? [];
  return block ?? '';
}

describe('compose application services', () => {
  it.each(APP_SERVICES)('starts %s only with the app profile', (name) => {
    expect(service(name)).toContain("profiles: ['app']");
  });

  it.each(['postgres', 'redis'])('always starts %s', (name) => {
    expect(service(name)).not.toContain('profiles:');
  });

  it.each(APP_SERVICES)('locks down the %s container', (name) => {
    expect(service(name)).toContain('<<: *locked');
    expect(compose).toContain('read_only: true');
    expect(compose).toContain("cap_drop: ['ALL']");
    expect(compose).toContain("security_opt: ['no-new-privileges']");
  });

  it('creates the tables before the API and the worker start', () => {
    expect(service('migrate')).toContain('target: migrate');
    for (const name of ['api', 'worker']) {
      expect(service(name)).toContain('condition: service_completed_successfully');
    }
  });

  it('runs the worker from the API image with the same upload volume', () => {
    expect(service('api')).toContain('image: esign-demo:compose');
    expect(service('worker')).toContain('image: esign-demo:compose');
    expect(service('worker')).toContain('dist/worker/main.js');
    expect(service('api')).toContain('- uploads:/data/uploads');
    expect(service('worker')).toContain('- uploads:/data/uploads');
  });

  it('keeps the container queue apart from a developer queue', () => {
    expect(compose).toContain("REDIS_DB: '2'");
  });

  it('makes the panel the only door to the application', () => {
    expect(service('panel')).toContain("- '127.0.0.1:8080:8080'");
    expect(service('api')).not.toContain('ports:');
    expect(service('api')).toContain("TRUST_PROXY_HOPS: '1'");
  });

  it('gives the token secret to the API only', () => {
    expect(service('api')).toContain('JWT_SECRET: ${JWT_SECRET:-}');
    expect(service('worker')).not.toContain('JWT_SECRET');
    expect(service('migrate')).not.toContain('JWT_SECRET');
    expect(service('panel')).not.toContain('environment:');
  });
});

describe('compose file rules', () => {
  it.each(['postgres:17-alpine', 'redis:8-alpine'])('pins the %s image', (image) => {
    expect(compose).toContain(`image: ${image}\n`);
  });

  it('publishes ports on the loopback address only', () => {
    const ports = [...compose.matchAll(PUBLISHED_PORT)].map((match) => match[1]);
    expect(ports).toEqual(['127.0.0.1:55432:5432', '127.0.0.1:56379:6379', '127.0.0.1:8080:8080']);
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

  it('checks the health of both data services', () => {
    expect(service('postgres')).toContain('healthcheck:');
    expect(service('redis')).toContain('healthcheck:');
    expect(compose).toContain("['CMD', 'redis-cli', '-e', 'ping']");
  });
});
