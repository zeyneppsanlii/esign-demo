import { LINE_BREAK, LIST_SEPARATOR } from '../shared.constants.ts';
import {
  CHECK_LABEL_WIDTH,
  CHECK_LABELS,
  LABEL_WIDTH,
  LEADER_CHARACTER,
  REPORT_LABEL,
  REPORT_TEXT,
  TIMESTAMP_KIND,
} from './cli.constants.ts';
import type { SignOutcome, TimestampStatus, VerifyOutcome } from './cli.types.ts';

const field = (label: string, value: string): string => `${label}:`.padEnd(LABEL_WIDTH) + value;

function timestampText(status: TimestampStatus): string {
  switch (status.kind) {
    case TIMESTAMP_KIND.absent:
      return REPORT_TEXT.none;
    case TIMESTAMP_KIND.unchecked:
      return REPORT_TEXT.notChecked;
    case TIMESTAMP_KIND.valid:
      return `${REPORT_TEXT.valid} ${status.info.genTime.toISOString()} (TSA: ${status.info.tsa})`;
    case TIMESTAMP_KIND.invalid:
      return `${REPORT_TEXT.notValid} (${status.failed.join(LIST_SEPARATOR)})`;
  }
}

export function formatSigned({ output, level }: SignOutcome): string {
  return `Signed (${level}): ${output}`;
}

export function formatVerification({ file, report, timestamp, ok }: VerifyOutcome): string {
  const checkLines = CHECK_LABELS.map(([key, label]) => {
    const dotted = `  ${label} `.padEnd(CHECK_LABEL_WIDTH, LEADER_CHARACTER);
    return `${dotted} ${report.checks[key] ? REPORT_TEXT.yes : REPORT_TEXT.no}`;
  });
  const { certificate } = report;
  const trust = certificate.selfSigned
    ? REPORT_TEXT.selfSigned
    : `issued by ${certificate.issuer} (chain not checked)`;
  return [
    field(REPORT_LABEL.file, file),
    field(REPORT_LABEL.signature, report.valid ? REPORT_TEXT.valid : REPORT_TEXT.notValid),
    ...checkLines,
    field(REPORT_LABEL.signer, certificate.subject),
    field(REPORT_LABEL.certificate, trust),
    field(REPORT_LABEL.timestamp, timestampText(timestamp)),
    field(REPORT_LABEL.result, ok ? REPORT_TEXT.ok : REPORT_TEXT.failed),
  ].join(LINE_BREAK);
}
