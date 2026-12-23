import { AuditAction } from '../generated/prisma/enums.ts';
import { toEmail, toUserId } from '../shared.guards.ts';
import type { Database, UserRecord, UserRepository } from './database.types.ts';

function toRecord(row: {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
}): UserRecord {
  return { ...row, id: toUserId(row.id), email: toEmail(row.email) };
}

export function createUserRepository(database: Database): UserRepository {
  return {
    create: (user) =>
      database.$transaction(async (transaction) => {
        const [row] = await transaction.user.createManyAndReturn({
          data: [user],
          skipDuplicates: true,
        });
        if (!row) {
          return undefined;
        }
        await transaction.auditLog.create({
          data: { action: AuditAction.USER_REGISTERED, actorId: row.id },
        });
        return toRecord(row);
      }),
    findByEmail: async (email) => {
      const row = await database.user.findUnique({ where: { email } });
      return row ? toRecord(row) : undefined;
    },
  };
}
