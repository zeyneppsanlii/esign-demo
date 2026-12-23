import { randomBytes } from 'node:crypto';
import { createAccountService } from '../src/auth/accounts.ts';
import { passwordHasher } from '../src/auth/passwordHashing.ts';
import { createTokenService } from '../src/auth/tokens.ts';
import type { VerificationRepository } from '../src/database/database.types.ts';
import { toJwtSecret } from '../src/shared.guards.ts';
import { startApi } from './helpers/apiServer.ts';
import type { RunningApi } from './helpers/apiServer.types.ts';
import { createFakeUsers } from './helpers/fakeUsers.ts';

const noRecords: VerificationRepository = {
  create: () => Promise.reject(new Error('unused')),
  find: () => Promise.resolve(undefined),
  list: () => Promise.resolve([]),
  complete: () => Promise.resolve(false),
  fail: () => Promise.resolve(false),
};

const tokens = createTokenService(toJwtSecret(randomBytes(32).toString('hex')));
const accounts = {
  service: createAccountService({ users: createFakeUsers(), hasher: passwordHasher, tokens }),
  tokens,
  verifications: noRecords,
};
const credentials = { email: 'fake.user@example.com', password: 'a-long-fake-password' };

let api: RunningApi;

const post = (path: string, body: unknown, contentType = 'application/json') =>
  fetch(`${api.url}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

beforeAll(async () => {
  api = await startApi({ accounts, authRateLimitMax: 1000 });
});

afterAll(async () => {
  await api.stop();
});

describe('POST /auth/register and /auth/login', () => {
  it('registers without returning the password or its hash', async () => {
    const response = await post('/auth/register', credentials);
    expect(response.status).toBe(201);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(Object.keys((await response.json()) as object).sort()).toEqual(['email', 'id']);
  });

  it('refuses a taken e-mail', async () => {
    expect((await post('/auth/register', credentials)).status).toBe(409);
  });

  it('returns a bearer token that expires', async () => {
    const response = await post('/auth/login', credentials);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ tokenType: 'Bearer', expiresIn: 900 });
  });

  it('answers a wrong password and an unknown e-mail the same way', async () => {
    const wrong = await post('/auth/login', { ...credentials, password: 'wrong-password-here' });
    const unknown = await post('/auth/login', { ...credentials, email: 'nobody@example.com' });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(await wrong.json()).toEqual(await unknown.json());
  });

  it.each([
    ['a missing password', { email: 'a@example.com' }],
    ['a number as password', { email: 'a@example.com', password: 123456789012 }],
    ['a short password', { email: 'a@example.com', password: 'short' }],
    ['a bad e-mail', { email: 'nope', password: 'a-long-fake-password' }],
    ['broken JSON', '{'],
  ])('answers 400 for %s', async (_name, body) => {
    expect((await post('/auth/register', body)).status).toBe(400);
  });

  it('does not call a large JSON body a PDF', async () => {
    const response = await post('/auth/register', { email: 'x'.repeat(5000) });
    expect(response.status).toBe(413);
    expect(await response.text()).not.toContain('PDF');
  });
});

describe('protected routes', () => {
  it.each([undefined, 'Bearer garbage', 'Basic abc'])(
    'answers 401 for the authorization %s',
    async (authorization) => {
      const response = await fetch(`${api.url}/verifications`, {
        headers: authorization ? { authorization } : {},
      });
      expect(response.status).toBe(401);
    },
  );
});

describe('limits and configuration', () => {
  it('limits sign-in attempts', async () => {
    const limited = await startApi({ accounts, authRateLimitMax: 2 });
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await fetch(`${limited.url}/auth/login`, { method: 'POST' });
      statuses.push(response.status);
    }
    await limited.stop();
    expect(statuses).toEqual([400, 400, 429]);
  });

  it('documents the account routes only when accounts are configured', async () => {
    const plain = await startApi();
    const without = await (await fetch(`${plain.url}/openapi.json`)).text();
    const absent = await fetch(`${plain.url}/auth/login`, { method: 'POST' });
    await plain.stop();
    const withAccounts = await (await fetch(`${api.url}/openapi.json`)).text();
    expect(absent.status).toBe(404);
    expect(without).not.toContain('/auth/login');
    expect(withAccounts).toContain('/auth/login');
  });
});
