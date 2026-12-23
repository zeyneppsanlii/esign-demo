import type { OwnedRecord, VerificationRepository } from '../database/database.types.ts';
import type { PdfBytes } from '../shared.types.ts';
import type { UploadStore } from '../storage/storage.types.ts';

export interface JobDependencies {
  verifications: Pick<VerificationRepository, 'complete' | 'fail'>;
  uploads: UploadStore;
  inspect: (pdf: PdfBytes) => object;
}

export interface JobHandlers {
  process: (job: OwnedRecord) => Promise<void>;
  abandon: (job: OwnedRecord) => Promise<void>;
}
