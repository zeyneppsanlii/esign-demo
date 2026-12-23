import {
  BYTES_PER_KIBIBYTE,
  DATE_FORMAT,
  LOCALE,
  SIZE_FORMAT,
  SIZE_UNITS,
} from './records.constants.ts';

const numbers = new Intl.NumberFormat(LOCALE, SIZE_FORMAT);
const dates = new Intl.DateTimeFormat(LOCALE, DATE_FORMAT);

export function formatSize(bytes: number): string {
  const kilo = bytes / BYTES_PER_KIBIBYTE;
  return kilo < BYTES_PER_KIBIBYTE
    ? `${numbers.format(kilo)} ${SIZE_UNITS.kilo}`
    : `${numbers.format(kilo / BYTES_PER_KIBIBYTE)} ${SIZE_UNITS.mega}`;
}

export const formatDate = (isoDate: string): string => dates.format(new Date(isoDate));
