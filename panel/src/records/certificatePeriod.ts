import { PERIOD, type PERIOD_TEXT } from './records.constants.ts';
import type { PeriodCommand } from './records.types.ts';

export function certificatePeriod({ certificate, now }: PeriodCommand): keyof typeof PERIOD_TEXT {
  if (now < new Date(certificate.validFrom)) {
    return PERIOD.notYetValid;
  }
  return now > new Date(certificate.validTo) ? PERIOD.expired : PERIOD.within;
}
