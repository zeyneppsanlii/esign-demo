export const DATABASE_PROTOCOL = 'postgresql';
export const DATABASE_USER = 'esign';
export const DEFAULT_DATABASE_NAME = 'esign';
export const DEFAULT_DATABASE_HOST = '127.0.0.1';
export const DEFAULT_DATABASE_PORT = '55432';
export const MISSING_DATABASE_PASSWORD_MESSAGE = 'Set POSTGRES_PASSWORD in the environment.';
export const MAX_LISTED_VERIFICATIONS = 100;
export const DATABASE_ENV = {
  password: 'POSTGRES_PASSWORD',
  host: 'POSTGRES_HOST',
  port: 'POSTGRES_PORT',
  name: 'POSTGRES_DB',
} as const;
export const NEWEST_FIRST = 'desc';
