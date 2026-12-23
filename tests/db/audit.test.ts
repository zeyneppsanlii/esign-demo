import { randomUUID } from 'node:crypto';
import { createDatabase } from '../../src/database/client.ts';
import { buildDatabaseUrl } from '../../src/database/databaseUrl.ts';
import { createUserRepository } from '../../src/database/userRepository.ts';
import { createVerificationRepository } from '../../src/database/verificationRepository.ts';
import { toEmail, toSha256Hex } from '../../src/shared.guards.ts';
import type { UserId } from '../../src/shared.types.ts';

const database = createDatabase(buildDatabaseUrl({ ...process.env, POSTGRES_DB: 'esign_test' }));
const users = createUserRepository(database);
const verifications = createVerificationRepository(database);

const newEmail = () => toEmail(`${randomUUID()}@example.com`);

const newUser = async (email = newEmail()) => {
  const user = await users.create({ email, passwordHash: 'fake-hash' });
  if (!user) {
    throw new Error('The user was not created.');
  }
  return user;
};

const newVerification = (ownerId: UserId) =>
  verifications.create({
    ownerId,
    fileName: 'fake.pdf',
    sha256: toSha256Hex('a'.repeat(64)),
    sizeBytes: 1024,
  });

const trail = async (actorId: UserId) => {
  const rows = await database.auditLog.findMany({
    where: { actorId },
    orderBy: { id: 'asc' },
  });
  return rows.map(({ action, targetId }) => [action, targetId]);
};

afterAll(async () => {
  await database.$disconnect();
});

describe('audit log', () => {
  it('records a registration once, not a refused one', async () => {
    const user = await newUser();
    await users.create({ email: user.email, passwordHash: 'other' });
    await expect(trail(user.id)).resolves.toEqual([['USER_REGISTERED', null]]);
  });

  it('records upload, result and read of a record', async () => {
    const owner = await newUser();
    const { id } = await newVerification(owner.id);
    await verifications.complete({ id, ownerId: owner.id, report: { valid: true } });
    await verifications.find({ id, ownerId: owner.id });
    await expect(trail(owner.id)).resolves.toEqual([
      ['USER_REGISTERED', null],
      ['VERIFICATION_UPLOADED', id],
      ['VERIFICATION_COMPLETED', id],
      ['VERIFICATION_VIEWED', id],
    ]);
  });

  it('records the attempt to read the record of another user under the one who tried', async () => {
    const owner = await newUser();
    const attacker = await newUser();
    const { id } = await newVerification(owner.id);
    await verifications.find({ id, ownerId: attacker.id });
    await expect(trail(attacker.id)).resolves.toEqual([
      ['USER_REGISTERED', null],
      ['VERIFICATION_NOT_FOUND', id],
    ]);
  });

  it('records a failure once and never changes a finished record', async () => {
    const owner = await newUser();
    const { id } = await newVerification(owner.id);
    await expect(verifications.fail({ id, ownerId: owner.id })).resolves.toBe(true);
    await expect(verifications.fail({ id, ownerId: owner.id })).resolves.toBe(false);
    await expect(
      verifications.complete({ id, ownerId: owner.id, report: { valid: true } }),
    ).resolves.toBe(false);
    await expect(trail(owner.id)).resolves.toEqual([
      ['USER_REGISTERED', null],
      ['VERIFICATION_UPLOADED', id],
      ['VERIFICATION_FAILED', id],
    ]);
  });

  it('keeps only who, what, which record and when, also after the user is deleted', async () => {
    const owner = await newUser();
    await database.user.delete({ where: { id: owner.id } });
    const rows = await database.auditLog.findMany({ where: { actorId: owner.id } });
    expect(rows).toHaveLength(1);
    expect(Object.keys(rows[0] ?? {}).sort()).toEqual([
      'action',
      'actorId',
      'createdAt',
      'id',
      'targetId',
    ]);
  });

  it('keeps no change whose audit row could not be written', async () => {
    const owner = await newUser();
    const { id } = await newVerification(owner.id);
    const email = newEmail();
    await database.$executeRawUnsafe(
      'ALTER TABLE audit_logs ADD CONSTRAINT refuse_all CHECK (false) NOT VALID',
    );
    try {
      await expect(users.create({ email, passwordHash: 'fake-hash' })).rejects.toThrow();
      await expect(newVerification(owner.id)).rejects.toThrow();
      await expect(verifications.fail({ id, ownerId: owner.id })).rejects.toThrow();
    } finally {
      await database.$executeRawUnsafe('ALTER TABLE audit_logs DROP CONSTRAINT refuse_all');
    }
    await expect(users.findByEmail(email)).resolves.toBeUndefined();
    const records = await verifications.list({ ownerId: owner.id });
    expect(records.map((record) => [record.id, record.status])).toEqual([[id, 'QUEUED']]);
  });
});
