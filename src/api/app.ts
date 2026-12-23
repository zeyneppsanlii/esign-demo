import express, { type Express } from 'express';
import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import {
  DEFAULT_AUTH_RATE_LIMIT_MAX,
  DEFAULT_RATE_LIMIT_MAX,
  DEFAULT_READ_RATE_LIMIT_MAX,
  DOCS_PATH,
  ERROR_MESSAGES,
  HEALTH_BODY,
  HEALTH_PATH,
  HTTP_ERRORS,
  OPENAPI_PATH,
  PDF_BODY_LIMIT_BYTES,
  PDF_CONTENT_TYPE,
  RATE_LIMIT_HEADER_STANDARD,
  RATE_LIMIT_WINDOW_MS,
  TRUST_PROXY_SETTING,
  VERIFY_PATH,
} from './api.constants.ts';
import { createAccountRouter } from './accountRouter.ts';
import type { CreateAppOptions } from './api.types.ts';
import { errorBody, errorHandler } from './errorHandling.ts';
import { HttpError } from './httpError.ts';
import { openApiDocumentWithAccounts } from './openapi.accounts.constants.ts';
import { openApiDocument } from './openapi.constants.ts';
import { verifyHandler } from './verifyRoute.ts';

function createLimiter(limit: number): RateLimitRequestHandler {
  return rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    limit,
    standardHeaders: RATE_LIMIT_HEADER_STANDARD,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(HTTP_ERRORS.rateLimited.status).json(
        errorBody({
          ...HTTP_ERRORS.rateLimited,
          message: ERROR_MESSAGES.rateLimited,
        }),
      );
    },
  });
}

export function createApp({
  rateLimitMax = DEFAULT_RATE_LIMIT_MAX,
  trustProxyHops,
  accounts,
  authRateLimitMax = DEFAULT_AUTH_RATE_LIMIT_MAX,
  readRateLimitMax = DEFAULT_READ_RATE_LIMIT_MAX,
}: CreateAppOptions = {}): Express {
  const document = accounts ? openApiDocumentWithAccounts : openApiDocument;
  const app = express();
  if (trustProxyHops !== undefined) {
    app.set(TRUST_PROXY_SETTING, trustProxyHops);
  }

  app.use(
    DOCS_PATH,
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: { 'upgrade-insecure-requests': null },
      },
    }),
    swaggerUi.serve,
    swaggerUi.setup(document),
  );
  app.use(helmet());

  app.get(HEALTH_PATH, (_request, response) => {
    response.json(HEALTH_BODY);
  });
  app.get(OPENAPI_PATH, (_request, response) => {
    response.json(document);
  });
  app.post(
    VERIFY_PATH,
    createLimiter(rateLimitMax),
    express.raw({ type: PDF_CONTENT_TYPE, limit: PDF_BODY_LIMIT_BYTES }),
    verifyHandler,
  );

  if (accounts) {
    app.use(
      createAccountRouter({
        accounts,
        authLimiter: createLimiter(authRateLimitMax),
        uploadLimiter: createLimiter(rateLimitMax),
        readLimiter: createLimiter(readRateLimitMax),
      }),
    );
  }

  app.use(() => {
    throw new HttpError({
      ...HTTP_ERRORS.notFound,
      message: ERROR_MESSAGES.notFound,
    });
  });
  app.use(errorHandler);
  return app;
}
