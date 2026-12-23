import express, { Router, type RequestHandler } from 'express';
import {
  AUTH_BODY_LIMIT_BYTES,
  LOGIN_PATH,
  NO_STORE_HEADER,
  PDF_BODY_LIMIT_BYTES,
  PDF_CONTENT_TYPE,
  REGISTER_PATH,
  VERIFICATION_PATH,
  VERIFICATIONS_PATH,
} from './api.constants.ts';
import type { AccountRouterOptions } from './api.types.ts';
import { requireToken, requireUser } from './authenticate.ts';
import { loginHandler, registerHandler } from './authRoutes.ts';
import { detailHandler, listHandler } from './recordRoutes.ts';
import { uploadHandler } from './uploadRoute.ts';

const noStore: RequestHandler = (_request, response, next) => {
  response.set(NO_STORE_HEADER);
  next();
};

export function createAccountRouter({
  accounts,
  authLimiter,
  uploadLimiter,
  readLimiter,
}: AccountRouterOptions): Router {
  const { service, tokens, verifications } = accounts;
  const router = Router();
  const json = express.json({ limit: AUTH_BODY_LIMIT_BYTES });

  router.post(REGISTER_PATH, noStore, authLimiter, json, registerHandler(service));
  router.post(LOGIN_PATH, noStore, authLimiter, json, loginHandler(service));
  router.get(
    VERIFICATIONS_PATH,
    noStore,
    readLimiter,
    requireUser({ tokens, handler: listHandler(verifications) }),
  );
  router.get(
    VERIFICATION_PATH,
    noStore,
    readLimiter,
    requireUser({ tokens, handler: detailHandler(verifications) }),
  );
  router.post(
    VERIFICATIONS_PATH,
    noStore,
    uploadLimiter,
    requireToken(tokens),
    express.raw({ type: PDF_CONTENT_TYPE, limit: PDF_BODY_LIMIT_BYTES }),
    requireUser({ tokens, handler: uploadHandler(accounts) }),
  );
  return router;
}
