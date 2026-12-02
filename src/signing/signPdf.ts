import { SignPdf } from '@signpdf/signpdf';
import { BYTE_RANGE_MARKER } from '../shared.constants.ts';
import type { PdfBytes } from '../shared.types.ts';
import { CmsSigner } from './cmsSigner.ts';
import { loadSigningIdentity } from './credentials.ts';
import { addSignaturePlaceholder } from './pdfPlaceholder.ts';
import type { SignPdfCommand } from './signing.types.ts';

function assertNotSigned(pdf: PdfBytes): void {
  if (pdf.includes(BYTE_RANGE_MARKER)) {
    throw new Error('The PDF is already signed. Multiple signatures are not supported.');
  }
}

export async function signPdf({
  pdf,
  credentials,
  timestamp,
  signingTime = new Date(),
}: SignPdfCommand): Promise<Buffer> {
  assertNotSigned(pdf);
  const identity = loadSigningIdentity(credentials);
  const withPlaceholder = await addSignaturePlaceholder({ pdf, signingTime });
  const signer = new CmsSigner({ ...identity, ...(timestamp && { timestamp }) });
  return new SignPdf().sign(withPlaceholder, signer);
}
