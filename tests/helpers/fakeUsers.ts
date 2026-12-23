import { randomUUID } from 'node:crypto';
import type { UserRecord, UserRepository } from '../../src/database/database.types.ts';
import { toUserId } from '../../src/shared.guards.ts';

export function createFakeUsers(): UserRepository {
  const rows = new Map<string, UserRecord>();
  return {
    create: (user) => {
      if (rows.has(user.email)) {
        return Promise.resolve(undefined);
      }
      const row = { ...user, id: toUserId(randomUUID()), createdAt: new Date() };
      rows.set(user.email, row);
      return Promise.resolve(row);
    },
    findByEmail: (email) => Promise.resolve(rows.get(email)),
  };
}
