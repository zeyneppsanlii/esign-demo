import {
  DECIMAL_RADIX,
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

export function readConfig({ env }: ReadConfigCommand): ApiConfig {
  const portText = env[PORT_ENV_VAR];
  const hopsText = env[TRUST_PROXY_ENV_VAR];
  return {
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
