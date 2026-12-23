import { UNAUTHORIZED_STATUS } from './records.constants.ts';
import type { FailureCommand } from './records.types.ts';

export class RequestError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Request failed with status ${String(status)}.`);
    this.status = status;
  }
}

export function isExpired(error: unknown): boolean {
  return error instanceof RequestError && error.status === UNAUTHORIZED_STATUS;
}

export function failureMessage({ error, messages, fallback }: FailureCommand): string {
  return (error instanceof RequestError && messages[error.status]) || fallback;
}
