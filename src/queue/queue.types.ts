import type { OwnedRecord } from '../database/database.types.ts';
import type { JobHandlers } from '../jobs/jobs.types.ts';

export interface RedisConnection {
  host: string;
  port: number;
  password: string;
  db?: number;
}

export interface QueueOptions {
  connection: RedisConnection;
  prefix?: string;
}

export interface WorkerOptions extends QueueOptions {
  handlers: JobHandlers;
}

export interface VerificationQueue {
  add: (job: OwnedRecord) => Promise<void>;
  close: () => Promise<void>;
}

export interface VerificationWorker {
  close: () => Promise<void>;
}

export interface DeadlineCommand<Result> {
  work: Promise<Result>;
  milliseconds: number;
  message: string;
}

export interface CleanUpCommand {
  job: { data: unknown; isFailed: () => Promise<boolean> };
  handlers: JobHandlers;
}
