import { randomBytes, randomUUID } from 'node:crypto';
import { SignJWT, UnsecuredJWT } from 'jose';
import { createAccountService } from '../src/auth/accounts.ts';
import { passwordHasher } from '../src/auth/passwordHashing.ts';
import { createTokenService } from '../src/auth/tokens.ts';
import { toEmail, toJwtSecret, toPassword, toUserId } from '../src/shared.guards.ts';
import { createFakeAudit } from './helpers/fakeAudit.ts';
import { createFakeUsers } from './helpers/fakeUsers.ts';

const secretText = randomBytes(32).toString('hex');
const tokens = createTokenService(toJwtSecret(secretText));
const userId = toUserId(randomUUID());
const email = toEmail('fake.user@example.com');
const password = toPassword('a-long-fake-password');

const forge = ({ expires = '5m', audience = 'esign-demo-api', secret = secretText } = {}) =>
  new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuer('esign-demo')
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(new TextEncoder().encode(secret));

describe('password and secret rules', () => {
  it('asks for 12 to 128 characters', () => {
    expect(() => toPassword('short')).toThrow('12');
    expect(() => toPassword('x'.repeat(129))).toThrow('128');
  });

  it('asks for a token secret of at least 32 characters without repeating it', () => {
    expect(() => toJwtSecret('too-short-secret')).toThrow('32');
    expect(() => toJwtSecret('too-short-secret')).not.toThrow('too-short-secret');
  });
});

describe('password hashing', () => {
  it('stores an argon2id hash that only the same password matches', async () => {
    const hash = await passwordHasher.hash(password);
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(hash).not.toContain(password);
    await expect(passwordHasher.verify({ hash, password })).resolves.toBe(true);
    await expect(
      passwordHasher.verify({ hash, password: toPassword('another-password') }),
    ).resolves.toBe(false);
  });
});

describe('access tokens', () => {
  it('reads back the user of its own token', async () => {
    await expect(tokens.read(await tokens.issue(userId))).resolves.toBe(userId);
  });

  it('accepts a correctly signed token', async () => {
    await expect(tokens.read(await forge())).resolves.toBe(userId);
  });

  it.each([
    ['expired', () => forge({ expires: '-1m' })],
    ['for another audience', () => forge({ audience: 'other' })],
    ['signed with another secret', () => forge({ secret: 'z'.repeat(32) })],
    [
      'unsigned',
      () =>
        Promise.resolve(new UnsecuredJWT({}).setSubject(userId).setExpirationTime('5m').encode()),
    ],
    ['not a token', () => Promise.resolve('garbage')],
  ])('rejects a token that is %s', async (_name, create) => {
    await expect(tokens.read(await create())).resolves.toBeUndefined();
  });

  it('expires after fifteen minutes', async () => {
    const [, payload] = (await tokens.issue(userId)).split('.');
    const claims = JSON.parse(Buffer.from(payload ?? '', 'base64url').toString()) as {
      iat: number;
      exp: number;
    };
    expect(claims.exp - claims.iat).toBe(900);
  });
});

describe('account service', () => {
  const service = (audit = createFakeAudit().audit) =>
    createAccountService({ users: createFakeUsers(), hasher: passwordHasher, tokens, audit });

  it('records every login attempt without the e-mail or the password', async () => {
    const { audit, entries } = createFakeAudit();
    const accounts = service(audit);
    const user = await accounts.register({ email, password });
    await accounts.login({ email, password });
    await accounts.login({ email, password: toPassword('another-password') });
    await accounts.login({ email: toEmail('nobody@example.com'), password });
    expect(entries).toEqual([
      { action: 'LOGIN_SUCCEEDED', actorId: user?.id },
      { action: 'LOGIN_FAILED', actorId: user?.id },
      { action: 'LOGIN_FAILED' },
    ]);
  });

  it('registers a user once', async () => {
    const accounts = service();
    await expect(accounts.register({ email, password })).resolves.toMatchObject({ email });
    await expect(accounts.register({ email, password })).resolves.toBeUndefined();
  });

  it('gives a token for the right password only', async () => {
    const accounts = service();
    const user = await accounts.register({ email, password });
    const token = await accounts.login({ email, password });
    await expect(tokens.read(token ?? '')).resolves.toBe(user?.id);
    await expect(
      accounts.login({ email, password: toPassword('another-password') }),
    ).resolves.toBeUndefined();
    await expect(
      accounts.login({ email: toEmail('nobody@example.com'), password }),
    ).resolves.toBeUndefined();
  });
});
