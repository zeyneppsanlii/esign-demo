import { mkdirSync, writeFileSync } from 'node:fs';
import { createSamplePdf } from './lib/samplePdf.ts';

mkdirSync('samples', { recursive: true });
writeFileSync('samples/sample.pdf', await createSamplePdf());
console.log('Wrote samples/sample.pdf');
