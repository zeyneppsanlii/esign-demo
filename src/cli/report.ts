import { CHECK_LABEL_WIDTH, CHECK_LABELS, LABEL_WIDTH } from './cli.constants.ts';
import type { SignOutcome, TimestampStatus, VerifyOutcome } from './cli.types.ts';

const field = (label: string, value: string): string => `${label}:`.padEnd(LABEL_WIDTH) + value;

function timestampText(status: TimestampStatus): string {
  switch (status.kind) {
    case 'absent':
      return 'none';
    case 'unchecked':
      return 'present, not checked (add --tsa-ca)';
    case 'valid':
      return `VALID ${status.info.genTime.toISOString()} (TSA: ${status.info.tsa})`;
    case 'invalid':
      return `NOT VALID (${status.failed.join(', ')})`;
  }
}

export function formatSigned({ output, level }: SignOutcome): string {
  return `Signed (${level}): ${output}`;
}

export function formatVerification({ file, report, timestamp, ok }: VerifyOutcome): string {
  const checkLines = CHECK_LABELS.map(([key, label]) => {
    const dotted = `  ${label} `.padEnd(CHECK_LABEL_WIDTH, '.');
    return `${dotted} ${report.checks[key] ? 'yes' : 'NO'}`;
  });
  const { certificate } = report;
  const trust = certificate.selfSigned
    ? 'self-signed, not trusted (expected for a test certificate)'
    : `issued by ${certificate.issuer} (chain not checked)`;
  return [
    field('File', file),
    field('Signature', report.valid ? 'VALID' : 'NOT VALID'),
    ...checkLines,
    field('Signer', certificate.subject),
    field('Certificate', trust),
    field('Timestamp', timestampText(timestamp)),
    field('Result', ok ? 'OK' : 'FAILED'),
  ].join('\n');
}
