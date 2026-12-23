import express, { Router, type RequestHandler } from 'express';
import {
  AUTH_BODY_LIMIT_BYTES,
  LOGIN_PATH,
  NO_STORE_HEADER,
  REGISTER_PATH,
  VERIFICATION_PATH,
  VERIFICATIONS_PATH,
} from './api.constants.ts';
import type { AccountRouterOptions } from './api.types.ts';
import { requireUser } from './authenticate.ts';
import { loginHandler, registerHandler } from './authRoutes.ts';
import { detailHandler, listHandler } from './recordRoutes.ts';

const noStore: RequestHandler = (_request, response, next) => {
  response.set(NO_STORE_HEADER);
  next();
};

export function createAccountRouter({ accounts, authLimiter }: AccountRouterOptions): Router {
  const { service, tokens, verifications } = accounts;
  const router = Router();
  const json = express.json({ limit: AUTH_BODY_LIMIT_BYTES });

  router.post(REGISTER_PATH, noStore, authLimiter, json, registerHandler(service));
  router.post(LOGIN_PATH, noStore, authLimiter, json, loginHandler(service));
  router.get(
    VERIFICATIONS_PATH,
    noStore,
    requireUser({ tokens, handler: listHandler(verifications) }),
  );
  router.get(
    VERIFICATION_PATH,
    noStore,
    requireUser({ tokens, handler: detailHandler(verifications) }),
  );
  return router;
}
