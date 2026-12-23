import { readFileSync } from 'node:fs';

function lines(path: string): string[] {
  return readFileSync(path, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

const dockerfile = lines('panel/Dockerfile');
const ignored = lines('panel/.dockerignore');
const nginx = readFileSync('panel/nginx.conf', 'utf8');
const nodeMajor = readFileSync('.nvmrc', 'utf8').trim();

describe('panel image', () => {
  it('builds with Node and serves with a pinned unprivileged nginx', () => {
    expect(dockerfile.filter((line) => line.startsWith('FROM '))).toEqual([
      `FROM node:${nodeMajor}-slim AS build`,
      'FROM nginxinc/nginx-unprivileged:1.30-alpine',
    ]);
  });

  it('installs without running package scripts', () => {
    expect(dockerfile).toContain('RUN npm ci --ignore-scripts');
  });

  it('upgrades the Alpine packages and returns to the unprivileged user', () => {
    const upgrade = dockerfile.indexOf('&& apk upgrade --no-cache');
    expect(upgrade).toBeGreaterThan(dockerfile.indexOf('USER root'));
    expect(dockerfile.filter((line) => line.startsWith('USER ')).at(-1)).toBe('USER 101');
  });

  it('takes nginx from its vendor and drops the modules it does not use', () => {
    const text = dockerfile.join('\n');
    expect(text).toContain('apk del nginx-module-geoip');
    expect(text).toContain('https://nginx.org/packages/alpine/');
  });

  it.each(['node_modules', 'dist', '.env', '.env.*', '*.pem', '*.key', '*.p12', '*.pfx'])(
    'keeps %s out of the build context',
    (entry) => {
      expect(ignored).toContain(entry);
    },
  );
});

describe('panel web server', () => {
  it.each([
    "default-src 'self'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    'X-Content-Type-Options "nosniff" always',
    'Referrer-Policy "no-referrer" always',
    'server_tokens off;',
  ])('sends or sets %s', (rule) => {
    expect(nginx).toContain(rule);
  });

  it('never loosens the content policy', () => {
    expect(nginx).not.toMatch(/unsafe-|\*/);
  });

  it('keeps the security headers in every location', () => {
    for (const [, block] of nginx.matchAll(/location [^{]+\{([^}]*)\}/g)) {
      expect(block).not.toContain('add_header');
    }
  });

  it('passes /api to the API without the prefix and names the real client', () => {
    expect(nginx).toContain('location /api/ {');
    expect(nginx).toContain('proxy_pass http://api:3000/;');
    expect(nginx).toContain('proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;');
  });

  it('accepts a body a little above the upload limit of the API', () => {
    expect(nginx).toContain('client_max_body_size 11m;');
  });
});
