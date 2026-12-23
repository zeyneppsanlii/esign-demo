import type { PdfBytes, VerificationId } from '../shared.types.ts';

export interface StoredUpload {
  id: VerificationId;
  pdf: PdfBytes;
}

export interface UploadStore {
  save: (upload: StoredUpload) => Promise<void>;
  read: (id: VerificationId) => Promise<PdfBytes>;
  remove: (id: VerificationId) => Promise<void>;
}
