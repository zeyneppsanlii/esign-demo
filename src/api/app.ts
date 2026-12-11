import express, { type Express } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import {
  DEFAULT_RATE_LIMIT_MAX,
  DOCS_PATH,
  ERROR_CODES,
  ERROR_MESSAGES,
  HEALTH_BODY,
  HEALTH_PATH,
  OPENAPI_PATH,
  PDF_BODY_LIMIT_BYTES,
  PDF_CONTENT_TYPE,
  RATE_LIMIT_HEADER_STANDARD,
  RATE_LIMIT_WINDOW_MS,
  STATUS,
  TRUST_PROXY_SETTING,
  VERIFY_PATH,
} from './api.constants.ts';
import type { CreateAppOptions } from './api.types.ts';
import { errorBody, errorHandler } from './errorHandling.ts';
import { HttpError } from './httpError.ts';
import { openApiDocument } from './openapi.constants.ts';
import { verifyHandler } from './verifyRoute.ts';

export function createApp({
  rateLimitMax = DEFAULT_RATE_LIMIT_MAX,
  trustProxyHops,
}: CreateAppOptions = {}): Express {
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
    swaggerUi.setup(openApiDocument),
  );
  app.use(helmet());

  const limiter = rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    limit: rateLimitMax,
    standardHeaders: RATE_LIMIT_HEADER_STANDARD,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(STATUS.tooManyRequests).json(
        errorBody({
          status: STATUS.tooManyRequests,
          code: ERROR_CODES.rateLimited,
          message: ERROR_MESSAGES.rateLimited,
        }),
      );
    },
  });

  app.get(HEALTH_PATH, (_request, response) => {
    response.json(HEALTH_BODY);
  });
  app.get(OPENAPI_PATH, (_request, response) => {
    response.json(openApiDocument);
  });
  app.post(
    VERIFY_PATH,
    limiter,
    express.raw({ type: PDF_CONTENT_TYPE, limit: PDF_BODY_LIMIT_BYTES }),
    verifyHandler,
  );

  app.use(() => {
    throw new HttpError({
      status: STATUS.notFound,
      code: ERROR_CODES.notFound,
      message: ERROR_MESSAGES.notFound,
    });
  });
  app.use(errorHandler);
  return app;
}
