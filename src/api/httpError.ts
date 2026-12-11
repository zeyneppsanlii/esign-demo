import { HTTP_ERROR_NAME } from './api.constants.ts';
import type { HttpErrorDetails } from './api.types.ts';

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor({ status, code, message }: HttpErrorDetails) {
    super(message);
    this.name = HTTP_ERROR_NAME;
    this.status = status;
    this.code = code;
  }
}
