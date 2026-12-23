import {
  DATABASE_ENV,
  DATABASE_PROTOCOL,
  DATABASE_USER,
  DEFAULT_DATABASE_HOST,
  DEFAULT_DATABASE_NAME,
  DEFAULT_DATABASE_PORT,
  MISSING_DATABASE_PASSWORD_MESSAGE,
} from './database.constants.ts';
import type { DatabaseEnvironment } from './database.types.ts';

export function buildDatabaseUrl(env: DatabaseEnvironment): string {
  const password = env[DATABASE_ENV.password];
  if (!password) {
    throw new Error(MISSING_DATABASE_PASSWORD_MESSAGE);
  }
  const host = env[DATABASE_ENV.host] ?? DEFAULT_DATABASE_HOST;
  const port = env[DATABASE_ENV.port] ?? DEFAULT_DATABASE_PORT;
  const name = env[DATABASE_ENV.name] ?? DEFAULT_DATABASE_NAME;
  return `${DATABASE_PROTOCOL}://${DATABASE_USER}:${encodeURIComponent(password)}@${host}:${port}/${name}`;
}
