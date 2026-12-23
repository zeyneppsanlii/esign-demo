import type { Request } from 'express';
import type { Credentials } from '../auth/auth.types.ts';
import { toEmail, toPassword, toPdfBytes } from '../shared.guards.ts';
import type { PdfBytes } from '../shared.types.ts';
import { ERROR_MESSAGES, HTTP_ERRORS, PDF_CONTENT_TYPE } from './api.constants.ts';
import { HttpError } from './httpError.ts';

export function readCredentials(body: unknown): Credentials {
  if (
    typeof body === 'object' &&
    body !== null &&
    'email' in body &&
    'password' in body &&
    typeof body.email === 'string' &&
    typeof body.password === 'string'
  ) {
    return { email: toEmail(body.email), password: toPassword(body.password) };
  }
  throw new HttpError({
    ...HTTP_ERRORS.invalidInput,
    message: ERROR_MESSAGES.missingCredentials,
  });
}

export function readPdfBody(request: Request): PdfBytes {
  if (request.is(PDF_CONTENT_TYPE) === false) {
    throw new HttpError({
      ...HTTP_ERRORS.unsupportedMediaType,
      message: `Send the PDF with Content-Type: ${PDF_CONTENT_TYPE}.`,
    });
  }
  const body: unknown = request.body;
  if (!Buffer.isBuffer(body) || body.length === 0) {
    throw new HttpError({
      ...HTTP_ERRORS.invalidInput,
      message: `Send the PDF as the request body with Content-Type: ${PDF_CONTENT_TYPE}.`,
    });
  }
  return toPdfBytes(body);
}
