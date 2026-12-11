import type { NextFunction, Request, Response } from 'express';
import { UserInputError } from '../shared.errors.ts';
import {
  PDF_BODY_LIMIT_BYTES,
  CLIENT_ERROR_FLOOR,
  ERROR_CODES,
  ERROR_MESSAGES,
  SERVER_ERROR_FLOOR,
  STATUS,
} from './api.constants.ts';
import type { ApiErrorBody, ErrorWithStatus, HttpErrorDetails } from './api.types.ts';
import { HttpError } from './httpError.ts';

function hasStatus(value: unknown): value is ErrorWithStatus {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    typeof value.status === 'number'
  );
}

function describeError(error: unknown): HttpErrorDetails {
  if (error instanceof HttpError) {
    return { status: error.status, code: error.code, message: error.message };
  }
  if (error instanceof UserInputError) {
    return { status: STATUS.badRequest, code: ERROR_CODES.invalidInput, message: error.message };
  }
  if (hasStatus(error) && error.status === STATUS.payloadTooLarge) {
    return {
      status: STATUS.payloadTooLarge,
      code: ERROR_CODES.payloadTooLarge,
      message: `The PDF is larger than ${String(PDF_BODY_LIMIT_BYTES)} bytes.`,
    };
  }
  if (hasStatus(error) && error.status >= CLIENT_ERROR_FLOOR && error.status < SERVER_ERROR_FLOOR) {
    return {
      status: STATUS.badRequest,
      code: ERROR_CODES.badRequest,
      message: ERROR_MESSAGES.unreadableRequest,
    };
  }
  return {
    status: STATUS.internalError,
    code: ERROR_CODES.internalError,
    message: ERROR_MESSAGES.internal,
  };
}

export function errorBody({ code, message }: HttpErrorDetails): ApiErrorBody {
  return { error: { code, message } };
}

export function errorHandler(
  error: unknown,
  _request: Request,
  response: Response,
  next: NextFunction,
): void {
  if (response.headersSent) {
    next(error);
    return;
  }
  const details = describeError(error);
  if (details.status === STATUS.internalError) {
    console.error(error);
  }
  response.status(details.status).json(errorBody(details));
}
