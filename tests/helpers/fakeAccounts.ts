import { randomUUID } from 'node:crypto';
import type { Accounts } from '../../src/api/api.types.ts';
import { createAccountService } from '../../src/auth/accounts.ts';
import { passwordHasher } from '../../src/auth/passwordHashing.ts';
import { createTokenService } from '../../src/auth/tokens.ts';
import type { VerificationRecord } from '../../src/database/database.types.ts';
import { toJwtSecret, toVerificationId } from '../../src/shared.guards.ts';
import { createFakeAudit } from './fakeAudit.ts';
import { createFakeUsers } from './fakeUsers.ts';

export function createFakeAccounts() {
  const records: VerificationRecord[] = [];
  const saved = new Map<string, Buffer>();
  const queued: object[] = [];
  const state = { queueDown: false, failDown: false };
  const tokens = createTokenService(toJwtSecret('t'.repeat(32)));
  const accounts: Accounts = {
    service: createAccountService({
      users: createFakeUsers(),
      hasher: passwordHasher,
      tokens,
      audit: createFakeAudit().audit,
    }),
    tokens,
    verifications: {
      create: (input) => {
        const record: VerificationRecord = {
          ...input,
          id: toVerificationId(randomUUID()),
          status: 'QUEUED',
          report: null,
          createdAt: new Date(),
        };
        records.push(record);
        return Promise.resolve(record);
      },
      find: () => Promise.resolve(undefined),
      list: () => Promise.resolve([]),
      complete: () => Promise.resolve(true),
      fail: ({ id }) => {
        if (state.failDown) {
          return Promise.reject(new Error('The audit row was refused.'));
        }
        const record = records.find((item) => item.id === id);
        if (record) {
          record.status = 'FAILED';
        }
        return Promise.resolve(true);
      },
    },
    uploads: {
      save: ({ id, pdf }) => Promise.resolve(void saved.set(id, pdf)),
      read: () => Promise.reject(new Error('unused')),
      remove: (id) => Promise.resolve(void saved.delete(id)),
    },
    queue: {
      add: (job) =>
        state.queueDown
          ? Promise.reject(new Error('Connection is closed.'))
          : Promise.resolve(void queued.push(job)),
      close: () => Promise.resolve(),
    },
  };
  return { accounts, records, saved, queued, state };
}
