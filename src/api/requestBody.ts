import type { Credentials } from '../auth/auth.types.ts';
import { toEmail, toPassword } from '../shared.guards.ts';
import { ERROR_MESSAGES, HTTP_ERRORS } from './api.constants.ts';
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
