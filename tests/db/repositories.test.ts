import { randomUUID } from 'node:crypto';
import { createDatabase } from '../../src/database/client.ts';
import { buildDatabaseUrl } from '../../src/database/databaseUrl.ts';
import { createUserRepository } from '../../src/database/userRepository.ts';
import { createVerificationRepository } from '../../src/database/verificationRepository.ts';
import { toEmail, toSha256Hex, toVerificationId } from '../../src/shared.guards.ts';

const database = createDatabase(buildDatabaseUrl({ ...process.env, POSTGRES_DB: 'esign_test' }));
const users = createUserRepository(database);
const verifications = createVerificationRepository(database);

const newUser = async () => {
  const user = await users.create({
    email: toEmail(`${randomUUID()}@example.com`),
    passwordHash: 'fake-hash',
  });
  if (!user) {
    throw new Error('The user was not created.');
  }
  return user;
};

const newVerification = (ownerId: Awaited<ReturnType<typeof newUser>>['id']) =>
  verifications.create({
    ownerId,
    fileName: 'fake.pdf',
    sha256: toSha256Hex('a'.repeat(64)),
    sizeBytes: 1024,
  });

beforeEach(async () => {
  await database.verification.deleteMany();
  await database.user.deleteMany();
});

afterAll(async () => {
  await database.$disconnect();
});

describe('user repository', () => {
  it('finds a created user by e-mail', async () => {
    const created = await newUser();
    await expect(users.findByEmail(created.email)).resolves.toEqual(created);
  });

  it('refuses a second user with the same e-mail', async () => {
    const created = await newUser();
    await expect(
      users.create({ email: created.email, passwordHash: 'other' }),
    ).resolves.toBeUndefined();
  });

  it('returns nothing for an unknown e-mail', async () => {
    await expect(users.findByEmail(toEmail('nobody@example.com'))).resolves.toBeUndefined();
  });
});

describe('verification repository', () => {
  it('creates a queued record without a report', async () => {
    const owner = await newUser();
    const record = await newVerification(owner.id);
    expect(record).toMatchObject({ ownerId: owner.id, status: 'QUEUED', report: null });
  });

  it('stores the report when the job completes', async () => {
    const owner = await newUser();
    const { id } = await newVerification(owner.id);
    await expect(
      verifications.complete({ id, ownerId: owner.id, report: { valid: true } }),
    ).resolves.toBe(true);
    await expect(verifications.find({ id, ownerId: owner.id })).resolves.toMatchObject({
      status: 'COMPLETED',
      report: { valid: true },
    });
  });

  it('lists only the records of the owner', async () => {
    const owner = await newUser();
    const other = await newUser();
    const { id } = await newVerification(owner.id);
    await newVerification(other.id);
    const list = await verifications.list({ ownerId: owner.id });
    expect(list.map((record) => record.id)).toEqual([id]);
  });

  it('hides a record from another user', async () => {
    const owner = await newUser();
    const attacker = await newUser();
    const { id } = await newVerification(owner.id);
    await expect(verifications.find({ id, ownerId: attacker.id })).resolves.toBeUndefined();
  });

  it('does not let another user change a record', async () => {
    const owner = await newUser();
    const attacker = await newUser();
    const { id } = await newVerification(owner.id);
    await expect(
      verifications.complete({ id, ownerId: attacker.id, report: { valid: true } }),
    ).resolves.toBe(false);
    await expect(verifications.fail({ id, ownerId: attacker.id })).resolves.toBe(false);
    await expect(verifications.find({ id, ownerId: owner.id })).resolves.toMatchObject({
      status: 'QUEUED',
    });
  });

  it('returns nothing for an unknown id', async () => {
    const owner = await newUser();
    await expect(
      verifications.find({ id: toVerificationId(randomUUID()), ownerId: owner.id }),
    ).resolves.toBeUndefined();
  });
});
