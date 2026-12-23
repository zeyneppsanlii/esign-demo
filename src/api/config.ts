import { isIP } from 'node:net';
import {
  DECIMAL_RADIX,
  DEFAULT_HOST,
  HOST_ENV_VAR,
  DEFAULT_PORT,
  MAX_PORT,
  MAX_PROXY_HOPS,
  PORT_ENV_VAR,
  TRUST_PROXY_ENV_VAR,
} from './api.constants.ts';
import type { ApiConfig, ReadConfigCommand } from './api.types.ts';

function integerInRange({
  text,
  name,
  min,
  max,
}: {
  text: string;
  name: string;
  min: number;
  max: number;
}): number {
  const value = Number.parseInt(text, DECIMAL_RADIX);
  const isNotWholeNumber = !/^\d+$/.test(text);
  const isOutsideRange = value < min || value > max;
  if (isNotWholeNumber || isOutsideRange) {
    throw new Error(`${name} must be a whole number from ${String(min)} to ${String(max)}.`);
  }
  return value;
}

function ipAddress({ text, name }: { text: string; name: string }): string {
  if (isIP(text) === 0) {
    throw new Error(`${name} must be an IP address such as 127.0.0.1 or 0.0.0.0.`);
  }
  return text;
}

export function readConfig({ env }: ReadConfigCommand): ApiConfig {
  const portText = env[PORT_ENV_VAR];
  const hopsText = env[TRUST_PROXY_ENV_VAR];
  const host = ipAddress({ text: env[HOST_ENV_VAR] ?? DEFAULT_HOST, name: HOST_ENV_VAR });
  return {
    host,
    port:
      portText === undefined
        ? DEFAULT_PORT
        : integerInRange({ text: portText, name: PORT_ENV_VAR, min: 1, max: MAX_PORT }),
    ...(hopsText !== undefined && {
      trustProxyHops: integerInRange({
        text: hopsText,
        name: TRUST_PROXY_ENV_VAR,
        min: 0,
        max: MAX_PROXY_HOPS,
      }),
    }),
  };
}
