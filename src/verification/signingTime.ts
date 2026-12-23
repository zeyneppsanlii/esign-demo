import {
  ISO_OFFSET_TEMPLATE,
  ISO_UTC_TEMPLATE,
  SIGNING_TIME_PATTERN,
  UTC_DESIGNATOR,
} from './verification.constants.ts';

export function parseSigningTime(dictionary: string): Date | undefined {
  const entry = SIGNING_TIME_PATTERN.exec(dictionary)?.[0];
  if (entry === undefined) {
    return undefined;
  }
  const template = entry.endsWith(UTC_DESIGNATOR) ? ISO_UTC_TEMPLATE : ISO_OFFSET_TEMPLATE;
  const time = new Date(entry.replace(SIGNING_TIME_PATTERN, template));
  return Number.isNaN(time.getTime()) ? undefined : time;
}
