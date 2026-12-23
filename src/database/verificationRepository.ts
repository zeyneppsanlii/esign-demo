import { VerificationStatus } from '../generated/prisma/enums.ts';
import type { VerificationModel } from '../generated/prisma/models.ts';
import { toSha256Hex, toUserId, toVerificationId } from '../shared.guards.ts';
import { MAX_LISTED_VERIFICATIONS, NEWEST_FIRST } from './database.constants.ts';
import type { Database, VerificationRecord, VerificationRepository } from './database.types.ts';

function toRecord(row: VerificationModel): VerificationRecord {
  return {
    ...row,
    id: toVerificationId(row.id),
    ownerId: toUserId(row.ownerId),
    sha256: toSha256Hex(row.sha256),
  };
}

export function createVerificationRepository(database: Database): VerificationRepository {
  return {
    create: async (verification) =>
      toRecord(await database.verification.create({ data: verification })),
    find: async ({ id, ownerId }) => {
      const row = await database.verification.findFirst({ where: { id, ownerId } });
      return row ? toRecord(row) : undefined;
    },
    list: async ({ ownerId }) => {
      const rows = await database.verification.findMany({
        where: { ownerId },
        orderBy: { createdAt: NEWEST_FIRST },
        take: MAX_LISTED_VERIFICATIONS,
      });
      return rows.map(toRecord);
    },
    complete: async ({ id, ownerId, report }) => {
      const { count } = await database.verification.updateMany({
        where: { id, ownerId },
        data: { status: VerificationStatus.COMPLETED, report: { toJSON: () => report } },
      });
      return count === 1;
    },
    fail: async ({ id, ownerId }) => {
      const { count } = await database.verification.updateMany({
        where: { id, ownerId },
        data: { status: VerificationStatus.FAILED },
      });
      return count === 1;
    },
  };
}
