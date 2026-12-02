import type { HttpErrorDetails } from './api.types.ts';

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor({ status, code, message }: HttpErrorDetails) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}
