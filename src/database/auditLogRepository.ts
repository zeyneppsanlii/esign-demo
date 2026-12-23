import type { AuditLog, Database } from './database.types.ts';

export function createAuditLogRepository(database: Database): AuditLog {
  return {
    record: async (entry) => {
      await database.auditLog.create({ data: entry });
    },
  };
}
