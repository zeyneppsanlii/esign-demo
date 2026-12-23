import { VerdictFail, VerdictPass } from '../art/Icons.tsx';
import { certificatePeriod } from './certificatePeriod.ts';
import { formatDate } from './format.ts';
import {
  CHECK_CLASS,
  CHECK_NAMES,
  CHECK_TEXT,
  DETAIL_TEXT,
  NO_TIMESTAMP,
  PERIOD_CLASS,
  PERIOD_TEXT,
  SEPARATORS,
  TIMESTAMP_CLASS,
  TIMESTAMP_TEXT,
  VERDICT_CLASS,
} from './records.constants.ts';
import type { ReportProps } from './records.types.ts';

export function ReportView({ report }: ReportProps) {
  const { certificate, checks, claimedSigningTime } = report;
  const period = certificatePeriod({ certificate, now: new Date() });
  return (
    <>
      <div className={report.valid ? VERDICT_CLASS.valid : VERDICT_CLASS.invalid}>
        {report.valid ? <VerdictPass /> : <VerdictFail />}
        <p>
          <strong>{report.valid ? DETAIL_TEXT.valid : DETAIL_TEXT.invalid}</strong>
        </p>
        <p>{certificate.selfSigned ? DETAIL_TEXT.selfSigned : DETAIL_TEXT.chainNotChecked}</p>
        <p className={PERIOD_CLASS[period]}>{PERIOD_TEXT[period]}</p>
        <p>{DETAIL_TEXT.revocation}</p>
      </div>
      <h3>{DETAIL_TEXT.checks}</h3>
      <table className="records">
        <tbody>
          {CHECK_NAMES.map((name) => (
            <tr key={name}>
              <th scope="row">{CHECK_TEXT[name]}</th>
              <td className={checks[name] ? CHECK_CLASS.passed : CHECK_CLASS.failed}>
                {checks[name] ? DETAIL_TEXT.passed : DETAIL_TEXT.notPassed}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>{DETAIL_TEXT.certificate}</h3>
      <dl className="facts">
        <dt>{DETAIL_TEXT.subject}</dt>
        <dd>{certificate.subject}</dd>
        <dt>{DETAIL_TEXT.issuer}</dt>
        <dd>{certificate.issuer}</dd>
        <dt>{DETAIL_TEXT.serialNumber}</dt>
        <dd className="technical">{certificate.serialNumber ?? DETAIL_TEXT.missing}</dd>
        <dt>{DETAIL_TEXT.validity}</dt>
        <dd>
          <span>{formatDate(certificate.validFrom)}</span>
          <span>{SEPARATORS.range}</span>
          <span>{formatDate(certificate.validTo)}</span>
        </dd>
        <dt>{DETAIL_TEXT.signingTime}</dt>
        <dd>
          {claimedSigningTime ? (
            <>
              <span>{formatDate(claimedSigningTime)}</span>
              <span className="hint">{DETAIL_TEXT.claimed}</span>
            </>
          ) : (
            DETAIL_TEXT.missing
          )}
        </dd>
        <dt>{DETAIL_TEXT.timestamp}</dt>
        <dd className={report.timestamp === NO_TIMESTAMP ? undefined : TIMESTAMP_CLASS}>
          {TIMESTAMP_TEXT[report.timestamp]}
        </dd>
      </dl>
    </>
  );
}
