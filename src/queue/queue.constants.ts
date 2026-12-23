export const QUEUE_NAME = 'verifications';
export const JOB_NAME = 'verify';
export const QUEUE_ERROR_EVENT = 'error';
export const WORKER_FAILED_EVENT = 'failed';
export const JOB_ATTEMPTS = 3;
export const JOB_BACKOFF = { type: 'exponential', delay: 1000 } as const;
export const KEPT_FAILED_JOBS = 100;
export const PRODUCER_RETRIES = 1;
export const DEFAULT_REDIS_HOST = '127.0.0.1';
export const DEFAULT_REDIS_PORT = 56379;
export const REDIS_ENV = {
  password: 'REDIS_PASSWORD',
  host: 'REDIS_HOST',
  port: 'REDIS_PORT',
  database: 'REDIS_DB',
} as const;
export const MAX_REDIS_DATABASE = 15;
export const INVALID_REDIS_DATABASE_MESSAGE = 'REDIS_DB must be a whole number from 0 to 15.';
export const REDIS_DATABASE_PATTERN = /^\d{1,2}$/;
export const MISSING_REDIS_PASSWORD_MESSAGE = 'Set REDIS_PASSWORD in the environment.';
export const INVALID_JOB_MESSAGE = 'The job data is not valid.';
export const QUEUE_ERROR_PREFIX = 'Queue connection error:';
export const QUEUE_TIMEOUT_MS = 5000;
export const QUEUE_TIMEOUT_MESSAGE = 'The queue operation timed out.';
