import { mkdirSync, writeFileSync } from 'node:fs';
import { createSamplePdf } from './lib/samplePdf.ts';
import { SAMPLE_DIRECTORY, SAMPLE_PDF_PATH } from './scripts.constants.ts';

mkdirSync(SAMPLE_DIRECTORY, { recursive: true });
writeFileSync(SAMPLE_PDF_PATH, await createSamplePdf());
console.log(`Wrote ${SAMPLE_PDF_PATH}`);
