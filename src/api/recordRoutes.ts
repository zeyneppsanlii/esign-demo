import type { VerificationRecord, VerificationRepository } from '../database/database.types.ts';
import { toVerificationId } from '../shared.guards.ts';
import { ERROR_MESSAGES, HTTP_ERRORS } from './api.constants.ts';
import type { AuthenticatedHandler, VerificationSummary } from './api.types.ts';
import { HttpError } from './httpError.ts';

function toSummary(record: VerificationRecord): VerificationSummary {
  return {
    id: record.id,
    fileName: record.fileName,
    sha256: record.sha256,
    sizeBytes: record.sizeBytes,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
  };
}

export function listHandler(verifications: VerificationRepository): AuthenticatedHandler {
  return async ({ ownerId, response }) => {
    const records = await verifications.list({ ownerId });
    response.json({ items: records.map(toSummary) });
  };
}

export function detailHandler(verifications: VerificationRepository): AuthenticatedHandler {
  return async ({ ownerId, request, response }) => {
    const { id } = request.params;
    const record =
      typeof id === 'string'
        ? await verifications.find({ id: toVerificationId(id), ownerId })
        : undefined;
    if (!record) {
      throw new HttpError({ ...HTTP_ERRORS.notFound, message: ERROR_MESSAGES.recordNotFound });
    }
    response.json({ ...toSummary(record), report: record.report });
  };
}
