import type { PrismaClient } from '../generated/prisma/client.ts';
import type { AuditAction, VerificationStatus } from '../generated/prisma/enums.ts';
import type { JsonValue } from '../generated/prisma/internal/prismaNamespace.ts';
import type { Email, Sha256Hex, UserId, VerificationId } from '../shared.types.ts';

export type Database = PrismaClient;

export type DatabaseEnvironment = Readonly<Record<string, string | undefined>>;

export interface UserRecord {
  id: UserId;
  email: Email;
  passwordHash: string;
  createdAt: Date;
}

export interface NewUser {
  email: Email;
  passwordHash: string;
}

export interface VerificationRecord {
  id: VerificationId;
  ownerId: UserId;
  fileName: string;
  sha256: Sha256Hex;
  sizeBytes: number;
  status: VerificationStatus;
  report: JsonValue;
  createdAt: Date;
}

export interface NewVerification {
  ownerId: UserId;
  fileName: string;
  sha256: Sha256Hex;
  sizeBytes: number;
}

export interface OwnedRecords {
  ownerId: UserId;
}

export interface OwnedRecord extends OwnedRecords {
  id: VerificationId;
}

export interface CompletedVerification extends OwnedRecord {
  report: object;
}

export interface AuditEntry {
  action: AuditAction;
  actorId?: UserId;
  targetId?: VerificationId;
}

export interface AuditLog {
  record: (entry: AuditEntry) => Promise<void>;
}

export interface FinishedVerification extends OwnedRecord {
  data: { status: VerificationStatus; report?: { toJSON: () => object } };
  action: AuditAction;
}

export interface UserRepository {
  create: (user: NewUser) => Promise<UserRecord | undefined>;
  findByEmail: (email: Email) => Promise<UserRecord | undefined>;
}

export interface VerificationRepository {
  create: (verification: NewVerification) => Promise<VerificationRecord>;
  find: (lookup: OwnedRecord) => Promise<VerificationRecord | undefined>;
  list: (lookup: OwnedRecords) => Promise<VerificationRecord[]>;
  complete: (result: CompletedVerification) => Promise<boolean>;
  fail: (lookup: OwnedRecord) => Promise<boolean>;
}
