import { UnrecoverableError } from 'bullmq';
import type { OwnedRecord } from '../database/database.types.ts';
import { toUserId, toVerificationId } from '../shared.guards.ts';
import { INVALID_JOB_MESSAGE } from './queue.constants.ts';

export function readJob(data: unknown): OwnedRecord {
  if (
    typeof data === 'object' &&
    data !== null &&
    'id' in data &&
    'ownerId' in data &&
    typeof data.id === 'string' &&
    typeof data.ownerId === 'string'
  ) {
    return { id: toVerificationId(data.id), ownerId: toUserId(data.ownerId) };
  }
  throw new UnrecoverableError(INVALID_JOB_MESSAGE);
}
