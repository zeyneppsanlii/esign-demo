import { PDFDocument, StandardFonts } from 'pdf-lib';

/** Builds a one-page PDF with obviously fake content. */
export async function createSamplePdf(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText('Sample document - fake content for signing tests.', {
    x: 50,
    y: 780,
    size: 14,
    font,
  });

  // A classic xref table (no object streams) is required by @signpdf/placeholder-plain.
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}
