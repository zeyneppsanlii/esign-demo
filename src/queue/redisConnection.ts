import {
  DEFAULT_REDIS_HOST,
  DEFAULT_REDIS_PORT,
  MISSING_REDIS_PASSWORD_MESSAGE,
  REDIS_ENV,
} from './queue.constants.ts';
import type { RedisConnection } from './queue.types.ts';

export function buildRedisConnection(
  env: Readonly<Record<string, string | undefined>>,
): RedisConnection {
  const password = env[REDIS_ENV.password];
  if (!password) {
    throw new Error(MISSING_REDIS_PASSWORD_MESSAGE);
  }
  return {
    host: env[REDIS_ENV.host] ?? DEFAULT_REDIS_HOST,
    port: Number(env[REDIS_ENV.port] ?? DEFAULT_REDIS_PORT),
    password,
  };
}
