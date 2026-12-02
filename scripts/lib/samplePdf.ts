import { PDFDocument, StandardFonts } from 'pdf-lib';
import {
  A4_PAGE_SIZE,
  SAMPLE_TEXT,
  SAMPLE_TEXT_SIZE,
  SAMPLE_TEXT_X,
  SAMPLE_TEXT_Y,
} from './samplePdf.constants.ts';

export async function createSamplePdf(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const page = doc.addPage(A4_PAGE_SIZE);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText(SAMPLE_TEXT, {
    x: SAMPLE_TEXT_X,
    y: SAMPLE_TEXT_Y,
    size: SAMPLE_TEXT_SIZE,
    font,
  });
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}
