import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { formatDate, formatSize } from './format.ts';
import {
  DETAIL_FAILURES,
  DETAIL_TEXT,
  HASH_LABEL,
  HOME_ROUTE,
  NO_ID,
  POLL_INTERVAL_MS,
  QUERY_ERROR,
  RECORD_STATUS,
  RECORDS_QUERY_KEY,
  SEPARATORS,
} from './records.constants.ts';
import type { DetailProps, TokenProps } from './records.types.ts';
import { findRecord } from './recordsApi.ts';
import { ReportView } from './ReportView.tsx';
import { failureMessage } from './RequestError.ts';

function RecordDetailView({ record }: DetailProps) {
  return (
    <>
      <h2>{record.fileName}</h2>
      <p className="hint">
        <span>{formatSize(record.sizeBytes)}</span>
        <span>{SEPARATORS.item}</span>
        <span>{formatDate(record.createdAt)}</span>
      </p>
      <p className="hint technical">
        <span>{HASH_LABEL}</span>
        <span>{record.sha256}</span>
      </p>
      {record.report ? (
        <ReportView report={record.report} />
      ) : (
        <p>{record.status === RECORD_STATUS.queued ? DETAIL_TEXT.queued : DETAIL_TEXT.failed}</p>
      )}
    </>
  );
}

export function RecordDetailPage({ token }: TokenProps) {
  const { id = NO_ID } = useParams();
  const record = useQuery({
    queryKey: [...RECORDS_QUERY_KEY, id],
    queryFn: () => findRecord({ token, id }),
    refetchInterval: (query) =>
      query.state.status !== QUERY_ERROR && query.state.data?.status === RECORD_STATUS.queued
        ? POLL_INTERVAL_MS
        : false,
  });

  return (
    <section className="card">
      <Link to={HOME_ROUTE}>{DETAIL_TEXT.back}</Link>
      {record.isPending && <p>{DETAIL_TEXT.loading}</p>}
      {record.isError && (
        <p role="alert" className="error">
          {failureMessage({
            error: record.error,
            messages: DETAIL_FAILURES,
            fallback: DETAIL_TEXT.loadFailed,
          })}
        </p>
      )}
      {record.isSuccess && <RecordDetailView record={record.data} />}
    </section>
  );
}
