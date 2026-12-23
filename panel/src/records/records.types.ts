import type { AccessToken } from '../auth/auth.types.ts';
import type { RECORD_STATUS, TIMESTAMP_TEXT } from './records.constants.ts';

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

export interface ReportChecks {
  algorithmsAccepted: boolean;
  byteRangeCoversDocument: boolean;
  messageDigestMatches: boolean;
  signatureIsValid: boolean;
  signingCertificateIsBound: boolean;
}

export interface ReportCertificate {
  subject: string;
  issuer: string;
  selfSigned: boolean;
  validFrom: string;
  validTo: string;
  serialNumber?: string;
}

export interface Report {
  valid: boolean;
  checks: ReportChecks;
  certificate: ReportCertificate;
  timestamp: ReportTimestamp;
  claimedSigningTime?: string | null;
}

export type ReportTimestamp = keyof typeof TIMESTAMP_TEXT;

export interface RecordDetail extends RecordSummary {
  sha256: string;
  report: Report | null;
}

export interface FindCommand {
  token: AccessToken;
  id: string;
}

export interface DetailProps {
  record: RecordDetail;
}

export interface ReportProps {
  report: Report;
}

export interface PeriodCommand {
  certificate: ReportCertificate;
  now: Date;
}

export interface DropAreaProps {
  file: File | undefined;
  onFiles: (files: File[]) => void;
}
