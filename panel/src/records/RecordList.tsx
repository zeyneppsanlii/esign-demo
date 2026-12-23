import { useQuery } from '@tanstack/react-query';
import { formatDate, formatSize } from './format.ts';
import { Link } from 'react-router';
import {
  DETAIL_PREFIX,
  LIST_FAILURES,
  POLL_INTERVAL_MS,
  QUERY_ERROR,
  RECORD_STATUS,
  RECORDS_QUERY_KEY,
  RECORDS_TEXT,
  STATUS_CLASS,
  STATUS_TEXT,
} from './records.constants.ts';
import type { TokenProps } from './records.types.ts';
import { listRecords } from './recordsApi.ts';
import { failureMessage } from './RequestError.ts';

export function RecordList({ token }: TokenProps) {
  const records = useQuery({
    queryKey: RECORDS_QUERY_KEY,
    queryFn: () => listRecords(token),
    refetchInterval: (query) =>
      query.state.status !== QUERY_ERROR &&
      query.state.data?.some((record) => record.status === RECORD_STATUS.queued)
        ? POLL_INTERVAL_MS
        : false,
  });

  if (records.isPending) {
    return <p>{RECORDS_TEXT.loading}</p>;
  }
  if (records.isError) {
    return (
      <p role="alert" className="error">
        {failureMessage({
          error: records.error,
          messages: LIST_FAILURES,
          fallback: RECORDS_TEXT.listFailed,
        })}
      </p>
    );
  }
  if (records.data.length === 0) {
    return <p>{RECORDS_TEXT.empty}</p>;
  }
  return (
    <table className="records">
      <thead>
        <tr>
          <th scope="col">{RECORDS_TEXT.file}</th>
          <th scope="col">{RECORDS_TEXT.size}</th>
          <th scope="col">{RECORDS_TEXT.date}</th>
          <th scope="col">{RECORDS_TEXT.state}</th>
        </tr>
      </thead>
      <tbody>
        {records.data.map((record) => (
          <tr key={record.id}>
            <td>
              <Link to={`${DETAIL_PREFIX}${record.id}`}>{record.fileName}</Link>
            </td>
            <td>{formatSize(record.sizeBytes)}</td>
            <td>{formatDate(record.createdAt)}</td>
            <td className={STATUS_CLASS[record.status]}>{STATUS_TEXT[record.status]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
