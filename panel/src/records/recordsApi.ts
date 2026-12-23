import { POST_METHOD } from '../auth/auth.constants.ts';
import type { AccessToken } from '../auth/auth.types.ts';
import {
  FILE_NAME_QUERY,
  PDF_CONTENT_TYPE,
  RECORD_STATUS,
  RECORDS_PATH,
} from './records.constants.ts';
import type {
  FindCommand,
  RecordDetail,
  RecordStatus,
  RecordSummary,
  UploadCommand,
} from './records.types.ts';
import { isDate, isReport } from './reportGuards.ts';
import { RequestError } from './RequestError.ts';

const authorization = (token: AccessToken) => ({ Authorization: `Bearer ${token}` });

function isStatus(value: unknown): value is RecordStatus {
  return Object.values<unknown>(RECORD_STATUS).includes(value);
}

function isSummary(value: unknown): value is RecordSummary {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'fileName' in value &&
    typeof value.fileName === 'string' &&
    'sizeBytes' in value &&
    typeof value.sizeBytes === 'number' &&
    'createdAt' in value &&
    isDate(value.createdAt) &&
    'status' in value &&
    isStatus(value.status)
  );
}

export async function listRecords(token: AccessToken): Promise<RecordSummary[]> {
  const response = await fetch(RECORDS_PATH, { headers: authorization(token) });
  if (!response.ok) {
    throw new RequestError(response.status);
  }
  const body: unknown = await response.json();
  if (
    typeof body === 'object' &&
    body !== null &&
    'items' in body &&
    Array.isArray(body.items) &&
    body.items.every(isSummary)
  ) {
    return body.items;
  }
  throw new RequestError(response.status);
}

export async function uploadRecord({ token, file }: UploadCommand): Promise<void> {
  const query = `${FILE_NAME_QUERY}=${encodeURIComponent(file.name)}`;
  const response = await fetch(`${RECORDS_PATH}?${query}`, {
    method: POST_METHOD,
    headers: { ...authorization(token), 'Content-Type': PDF_CONTENT_TYPE },
    body: file,
  });
  if (!response.ok) {
    throw new RequestError(response.status);
  }
}

function isDetail(value: unknown): value is RecordDetail {
  return (
    isSummary(value) &&
    'sha256' in value &&
    typeof value.sha256 === 'string' &&
    'report' in value &&
    (value.report === null || isReport(value.report))
  );
}

export async function findRecord({ token, id }: FindCommand): Promise<RecordDetail> {
  const response = await fetch(`${RECORDS_PATH}/${encodeURIComponent(id)}`, {
    headers: authorization(token),
  });
  if (!response.ok) {
    throw new RequestError(response.status);
  }
  const body: unknown = await response.json();
  if (isDetail(body)) {
    return body;
  }
  throw new RequestError(response.status);
}
