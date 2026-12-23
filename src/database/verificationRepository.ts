import { AuditAction, VerificationStatus } from '../generated/prisma/enums.ts';
import type { VerificationModel } from '../generated/prisma/models.ts';
import { toSha256Hex, toUserId, toVerificationId } from '../shared.guards.ts';
import { MAX_LISTED_VERIFICATIONS, NEWEST_FIRST } from './database.constants.ts';
import type {
  Database,
  FinishedVerification,
  VerificationRecord,
  VerificationRepository,
} from './database.types.ts';

function toRecord(row: VerificationModel): VerificationRecord {
  return {
    ...row,
    id: toVerificationId(row.id),
    ownerId: toUserId(row.ownerId),
    sha256: toSha256Hex(row.sha256),
  };
}

function finishQueued(database: Database): (finished: FinishedVerification) => Promise<boolean> {
  return ({ id, ownerId, data, action }) =>
    database.$transaction(async (transaction) => {
      const { count } = await transaction.verification.updateMany({
        where: { id, ownerId, status: VerificationStatus.QUEUED },
        data,
      });
      if (count === 0) {
        return false;
      }
      await transaction.auditLog.create({ data: { action, actorId: ownerId, targetId: id } });
      return true;
    });
}

export function createVerificationRepository(database: Database): VerificationRepository {
  const finish = finishQueued(database);
  return {
    create: (verification) =>
      database.$transaction(async (transaction) => {
        const row = await transaction.verification.create({ data: verification });
        await transaction.auditLog.create({
          data: {
            action: AuditAction.VERIFICATION_UPLOADED,
            actorId: row.ownerId,
            targetId: row.id,
          },
        });
        return toRecord(row);
      }),
    find: async ({ id, ownerId }) => {
      const row = await database.verification.findFirst({ where: { id, ownerId } });
      const action = row ? AuditAction.VERIFICATION_VIEWED : AuditAction.VERIFICATION_NOT_FOUND;
      await database.auditLog.create({ data: { action, actorId: ownerId, targetId: id } });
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
    complete: ({ id, ownerId, report }) =>
      finish({
        id,
        ownerId,
        data: { status: VerificationStatus.COMPLETED, report: { toJSON: () => report } },
        action: AuditAction.VERIFICATION_COMPLETED,
      }),
    fail: ({ id, ownerId }) =>
      finish({
        id,
        ownerId,
        data: { status: VerificationStatus.FAILED },
        action: AuditAction.VERIFICATION_FAILED,
      }),
  };
}
