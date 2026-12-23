import { randomBytes, randomUUID } from 'node:crypto';
import { createAccountService } from '../../src/auth/accounts.ts';
import { passwordHasher } from '../../src/auth/passwordHashing.ts';
import { createTokenService } from '../../src/auth/tokens.ts';
import { createAuditLogRepository } from '../../src/database/auditLogRepository.ts';
import { createDatabase } from '../../src/database/client.ts';
import { buildDatabaseUrl } from '../../src/database/databaseUrl.ts';
import { createUserRepository } from '../../src/database/userRepository.ts';
import { createVerificationRepository } from '../../src/database/verificationRepository.ts';
import { toJwtSecret, toSha256Hex, toUserId } from '../../src/shared.guards.ts';
import { startApi } from '../helpers/apiServer.ts';
import { createFakeAccounts } from '../helpers/fakeAccounts.ts';
import type { RunningApi } from '../helpers/apiServer.types.ts';

const database = createDatabase(buildDatabaseUrl({ ...process.env, POSTGRES_DB: 'esign_test' }));
const verifications = createVerificationRepository(database);
const tokens = createTokenService(toJwtSecret(randomBytes(32).toString('hex')));
const service = createAccountService({
  users: createUserRepository(database),
  hasher: passwordHasher,
  tokens,
  audit: createAuditLogRepository(database),
});

let api: RunningApi;

async function signUp(): Promise<{ id: string; headers: { authorization: string } }> {
  const body = JSON.stringify({
    email: `${randomUUID()}@example.com`,
    password: 'a-long-fake-password',
  });
  const init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body };
  const user = (await (await fetch(`${api.url}/auth/register`, init)).json()) as { id: string };
  const login = (await (await fetch(`${api.url}/auth/login`, init)).json()) as {
    accessToken: string;
  };
  return { id: user.id, headers: { authorization: `Bearer ${login.accessToken}` } };
}

beforeAll(async () => {
  api = await startApi({
    accounts: { ...createFakeAccounts().accounts, service, tokens, verifications },
    rateLimitMax: 1000,
    authRateLimitMax: 1000,
  });
});

afterAll(async () => {
  await api.stop();
  await database.$disconnect();
});

describe('records of another user (IDOR)', () => {
  it('shows a record to its owner and to nobody else', async () => {
    const owner = await signUp();
    const attacker = await signUp();
    const record = await verifications.create({
      ownerId: toUserId(owner.id),
      fileName: 'fake.pdf',
      sha256: toSha256Hex('a'.repeat(64)),
      sizeBytes: 10,
    });
    const get = (path: string, headers: { authorization: string }) =>
      fetch(`${api.url}${path}`, { headers });

    const own = await get(`/verifications/${record.id}`, owner.headers);
    expect(own.status).toBe(200);
    const ownBody = (await own.json()) as object;
    expect(ownBody).toMatchObject({ id: record.id, fileName: 'fake.pdf', report: null });
    expect(ownBody).not.toHaveProperty('ownerId');

    const foreign = await get(`/verifications/${record.id}`, attacker.headers);
    const missing = await get(`/verifications/${randomUUID()}`, attacker.headers);
    expect([foreign.status, missing.status]).toEqual([404, 404]);
    expect(await foreign.json()).toEqual(await missing.json());

    const attackerList = await get('/verifications', attacker.headers);
    expect(await attackerList.json()).toEqual({ items: [] });
    const ownerList = (await (await get('/verifications', owner.headers)).json()) as {
      items: { id: string }[];
    };
    expect(ownerList.items.map((item) => item.id)).toEqual([record.id]);
  });
});
