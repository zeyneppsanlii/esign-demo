import type { RequestHandler } from 'express';
import type { AccountService } from '../auth/auth.types.ts';
import { TOKEN_LIFETIME_SECONDS } from '../auth/auth.constants.ts';
import { CREATED_STATUS, ERROR_MESSAGES, HTTP_ERRORS, TOKEN_TYPE } from './api.constants.ts';
import { HttpError } from './httpError.ts';
import { readCredentials } from './requestBody.ts';

export function registerHandler(accounts: AccountService): RequestHandler {
  return async (request, response) => {
    const user = await accounts.register(readCredentials(request.body));
    if (!user) {
      throw new HttpError({ ...HTTP_ERRORS.conflict, message: ERROR_MESSAGES.emailTaken });
    }
    response.status(CREATED_STATUS).json({ id: user.id, email: user.email });
  };
}

export function loginHandler(accounts: AccountService): RequestHandler {
  return async (request, response) => {
    const accessToken = await accounts.login(readCredentials(request.body));
    if (accessToken === undefined) {
      throw new HttpError({
        ...HTTP_ERRORS.unauthorized,
        message: ERROR_MESSAGES.wrongCredentials,
      });
    }
    response.json({ accessToken, tokenType: TOKEN_TYPE, expiresIn: TOKEN_LIFETIME_SECONDS });
  };
}
