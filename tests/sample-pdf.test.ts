import { createSamplePdf } from '../scripts/lib/samplePdf.ts';

describe('createSamplePdf', () => {
  it('creates a PDF with a classic xref table (needed by the signing placeholder)', async () => {
    const pdf = await createSamplePdf();
    const text = pdf.toString('latin1');

    expect(text.startsWith('%PDF-')).toBe(true);
    expect(text).toMatch(/\nxref\n/);
    expect(text).not.toContain('/XRef');
  });
});
