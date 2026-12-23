import type { Request } from 'express';
import { sha256 } from '../shared.crypto.ts';
import { ENCODING } from '../shared.constants.ts';
import { toFileName, toSha256Hex } from '../shared.guards.ts';
import type { FileName } from '../shared.types.ts';
import {
  ACCEPTED_STATUS,
  DEFAULT_FILE_NAME,
  ERROR_MESSAGES,
  FILE_NAME_QUERY,
  HTTP_ERRORS,
  VERIFICATIONS_PATH,
} from './api.constants.ts';
import type { Accounts, AuthenticatedHandler } from './api.types.ts';
import { HttpError } from './httpError.ts';
import { readPdfBody } from './requestBody.ts';

function readFileName(request: Request): FileName {
  const value = request.query[FILE_NAME_QUERY] ?? DEFAULT_FILE_NAME;
  if (typeof value !== 'string') {
    throw new HttpError({ ...HTTP_ERRORS.invalidInput, message: ERROR_MESSAGES.oneFileName });
  }
  return toFileName(value);
}

export function uploadHandler({ verifications, uploads, queue }: Accounts): AuthenticatedHandler {
  return async ({ ownerId, request, response }) => {
    const pdf = readPdfBody(request);
    const { id, status } = await verifications.create({
      ownerId,
      fileName: readFileName(request),
      sha256: toSha256Hex(sha256(pdf).toString(ENCODING.hex)),
      sizeBytes: pdf.length,
    });
    await uploads
      .save({ id, pdf })
      .then(() => queue.add({ id, ownerId }))
      .catch(async (error: unknown) => {
        console.error(ERROR_MESSAGES.notQueued, String(error));
        await uploads.remove(id);
        await verifications.fail({ id, ownerId }).catch((failure: unknown) => {
          console.error(ERROR_MESSAGES.notMarkedFailed, String(failure));
        });
        throw new HttpError({ ...HTTP_ERRORS.unavailable, message: ERROR_MESSAGES.notQueued });
      });
    response.status(ACCEPTED_STATUS).location(`${VERIFICATIONS_PATH}/${id}`).json({ id, status });
  };
}
