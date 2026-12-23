import { toVerifyResponse } from '../api/verifyResponse.ts';
import type { PdfBytes } from '../shared.types.ts';
import { verifyPdf } from '../verification/verifyPdf.ts';

export function inspectPdf(pdf: PdfBytes): object {
  return toVerifyResponse(verifyPdf({ pdf }));
}
