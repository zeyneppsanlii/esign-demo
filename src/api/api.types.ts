import type { Request, RequestHandler, Response } from 'express';
import type { AccountService, TokenService } from '../auth/auth.types.ts';
import type { VerificationRepository } from '../database/database.types.ts';
import type { VerificationQueue } from '../queue/queue.types.ts';
import type { UserId } from '../shared.types.ts';
import type { UploadStore } from '../storage/storage.types.ts';
import type {
  CertificateValidity,
  VerificationChecks,
} from '../verification/verification.types.ts';

export interface CreateAppOptions {
  rateLimitMax?: number;
  trustProxyHops?: number;
  accounts?: Accounts;
  authRateLimitMax?: number;
  readRateLimitMax?: number;
}

export interface Accounts {
  service: AccountService;
  tokens: TokenService;
  verifications: VerificationRepository;
  uploads: UploadStore;
  queue: VerificationQueue;
}

export interface ConnectedAccounts {
  accounts: Accounts;
  disconnect: () => Promise<void>;
}

export interface AccountRouterOptions {
  accounts: Accounts;
  authLimiter: RequestHandler;
  uploadLimiter: RequestHandler;
  readLimiter: RequestHandler;
}

export interface AuthenticatedRequest {
  ownerId: UserId;
  request: Request;
  response: Response;
}

export type AuthenticatedHandler = (authenticated: AuthenticatedRequest) => Promise<void>;

export interface VerificationSummary {
  id: string;
  fileName: string;
  sha256: string;
  sizeBytes: number;
  status: string;
  createdAt: string;
}

export interface ApiConfig {
  port: number;
  host: string;
  trustProxyHops?: number;
}

export interface ReadConfigCommand {
  env: Record<string, string | undefined>;
}

export interface HttpErrorDetails {
  status: number;
  code: string;
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}

export interface ErrorWithStatus {
  status: number;
}

export type TimestampPresence = 'none' | 'present-not-checked';

export interface VerifyResponseBody {
  valid: boolean;
  checks: VerificationChecks;
  certificate: {
    subject: string;
    issuer: string;
    selfSigned: boolean;
    validFrom: string;
    validTo: string;
    serialNumber: string;
    validityWhenChecked: CertificateValidity;
  };
  claimedSigningTime: string | null;
  timestamp: TimestampPresence;
  notice: string;
}

export type OpenApiOperation = {
  summary: string;
  description?: string;
  tags?: string[];
  requestBody?: object;
  security?: object[];
  parameters?: object[];
  responses: Record<string, object>;
};

export type OpenApiDocument = {
  openapi: string;
  info: { title: string; version: string; description: string };
  tags: { name: string; description: string }[];
  paths: Record<string, Record<string, OpenApiOperation>>;
  components: { schemas: Record<string, object>; securitySchemes?: Record<string, object> };
};
