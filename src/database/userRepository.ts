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
    create: async (user) => {
      const [row] = await database.user.createManyAndReturn({
        data: [user],
        skipDuplicates: true,
      });
      return row ? toRecord(row) : undefined;
    },
    findByEmail: async (email) => {
      const row = await database.user.findUnique({ where: { email } });
      return row ? toRecord(row) : undefined;
    },
  };
}
