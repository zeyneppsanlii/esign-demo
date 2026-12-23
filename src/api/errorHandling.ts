import type { NextFunction, Request, Response } from 'express';
import { UserInputError } from '../shared.errors.ts';
import { PDF_BODY_LIMIT_BYTES, ERROR_MESSAGES, HTTP_ERRORS } from './api.constants.ts';
import type { ApiErrorBody, ErrorWithStatus, HttpErrorDetails } from './api.types.ts';
import { HttpError } from './httpError.ts';
import { isClientError } from './httpStatus.ts';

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
    return { ...HTTP_ERRORS.invalidInput, message: error.message };
  }
  if (hasStatus(error) && error.status === HTTP_ERRORS.payloadTooLarge.status) {
    return {
      ...HTTP_ERRORS.payloadTooLarge,
      message:
        'limit' in error && error.limit === PDF_BODY_LIMIT_BYTES
          ? `The PDF is larger than ${String(PDF_BODY_LIMIT_BYTES)} bytes.`
          : ERROR_MESSAGES.bodyTooLarge,
    };
  }
  if (hasStatus(error) && isClientError(error.status)) {
    return {
      ...HTTP_ERRORS.badRequest,
      message: ERROR_MESSAGES.unreadableRequest,
    };
  }
  return {
    ...HTTP_ERRORS.internalError,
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
  if (details.status === HTTP_ERRORS.internalError.status) {
    console.error(error);
  }
  response.status(details.status).json(errorBody(details));
}
