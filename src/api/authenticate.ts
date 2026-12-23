import type { Request, RequestHandler } from 'express';
import type { TokenService } from '../auth/auth.types.ts';
import {
  AUTHORIZATION_HEADER,
  BEARER_PATTERN,
  ERROR_MESSAGES,
  HTTP_ERRORS,
} from './api.constants.ts';
import type { UserId } from '../shared.types.ts';
import type { AuthenticatedHandler } from './api.types.ts';
import { HttpError } from './httpError.ts';

function bearerToken(request: Request): string | undefined {
  const header = request.get(AUTHORIZATION_HEADER);
  return header === undefined ? undefined : BEARER_PATTERN.exec(header)?.[1];
}

async function readOwner({
  tokens,
  request,
}: {
  tokens: TokenService;
  request: Request;
}): Promise<UserId> {
  const token = bearerToken(request);
  const ownerId = token === undefined ? undefined : await tokens.read(token);
  if (ownerId === undefined) {
    throw new HttpError({ ...HTTP_ERRORS.unauthorized, message: ERROR_MESSAGES.unauthorized });
  }
  return ownerId;
}

export function requireToken(tokens: TokenService): RequestHandler {
  return async (request, _response, next) => {
    await readOwner({ tokens, request });
    next();
  };
}

export function requireUser({
  tokens,
  handler,
}: {
  tokens: TokenService;
  handler: AuthenticatedHandler;
}): RequestHandler {
  return async (request, response) => {
    await handler({ ownerId: await readOwner({ tokens, request }), request, response });
  };
}
