import type { AccessToken } from '../auth/auth.types.ts';
import type { RECORD_STATUS } from './records.constants.ts';

export type RecordStatus = (typeof RECORD_STATUS)[keyof typeof RECORD_STATUS];

export interface RecordSummary {
  id: string;
  fileName: string;
  sizeBytes: number;
  status: RecordStatus;
  createdAt: string;
}

export interface UploadCommand {
  token: AccessToken;
  file: File;
}

export interface FailureCommand {
  error: unknown;
  messages: Readonly<Record<number, string>>;
  fallback: string;
}

export interface RecordsProps {
  token: AccessToken;
  onExpired: () => void;
}

export interface TokenProps {
  token: AccessToken;
}
