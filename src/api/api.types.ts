import type { VerificationChecks } from '../verification/verification.types.ts';

export interface CreateAppOptions {
  rateLimitMax?: number;
  trustProxyHops?: number;
}

export interface ApiConfig {
  port: number;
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
  };
  timestamp: TimestampPresence;
  notice: string;
}

export type OpenApiOperation = {
  summary: string;
  description?: string;
  tags?: string[];
  requestBody?: object;
  responses: Record<string, object>;
};

export type OpenApiDocument = {
  openapi: string;
  info: { title: string; version: string; description: string };
  tags: { name: string; description: string }[];
  paths: Record<string, Record<string, OpenApiOperation>>;
  components: { schemas: Record<string, object> };
};
