import {
  DEFAULT_REDIS_HOST,
  DEFAULT_REDIS_PORT,
  INVALID_REDIS_DATABASE_MESSAGE,
  MAX_REDIS_DATABASE,
  MISSING_REDIS_PASSWORD_MESSAGE,
  REDIS_DATABASE_PATTERN,
  REDIS_ENV,
} from './queue.constants.ts';
import type { RedisConnection } from './queue.types.ts';

function toDatabaseNumber(text: string): number {
  if (!REDIS_DATABASE_PATTERN.test(text) || Number(text) > MAX_REDIS_DATABASE) {
    throw new Error(INVALID_REDIS_DATABASE_MESSAGE);
  }
  return Number(text);
}

export function buildRedisConnection(
  env: Readonly<Record<string, string | undefined>>,
): RedisConnection {
  const password = env[REDIS_ENV.password];
  if (!password) {
    throw new Error(MISSING_REDIS_PASSWORD_MESSAGE);
  }
  const database = env[REDIS_ENV.database];
  return {
    ...(database !== undefined && { db: toDatabaseNumber(database) }),
    host: env[REDIS_ENV.host] ?? DEFAULT_REDIS_HOST,
    port: Number(env[REDIS_ENV.port] ?? DEFAULT_REDIS_PORT),
    password,
  };
}
