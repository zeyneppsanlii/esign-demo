import type { AuditEntry, AuditLog } from '../../src/database/database.types.ts';

export function createFakeAudit() {
  const entries: AuditEntry[] = [];
  const audit: AuditLog = {
    record: (entry) => Promise.resolve(void entries.push(entry)),
  };
  return { audit, entries };
}
