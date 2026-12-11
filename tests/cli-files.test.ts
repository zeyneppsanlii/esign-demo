import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MAX_TEXT_FILE_BYTES } from '../src/cli/cli.constants.ts';
import {
  assertWritable,
  readCertificateFile,
  readPdfFile,
  readPrivateKeyFile,
  writeNewFile,
} from '../src/cli/files.ts';
import { MAX_PDF_BYTES, PDF_TOO_LARGE_MESSAGE } from '../src/shared.constants.ts';

let root: string;
let workDirectory: string;
let originalDirectory: string;

beforeAll(() => {
  originalDirectory = process.cwd();
  root = mkdtempSync(join(tmpdir(), 'cli-files-'));
  workDirectory = join(root, 'work');
  mkdirSync(workDirectory);
  writeFileSync(join(root, 'outside.pdf'), '%PDF-1.7 outside');
  writeFileSync(join(workDirectory, 'good.pdf'), '%PDF-1.7 good');
  writeFileSync(join(workDirectory, 'text.pdf'), 'just text with a pdf name');
  writeFileSync(
    join(workDirectory, 'huge.pdf'),
    Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(MAX_PDF_BYTES)]),
  );
  writeFileSync(join(workDirectory, 'big.pem'), Buffer.alloc(MAX_TEXT_FILE_BYTES + 1));
  symlinkSync(join(root, 'outside.pdf'), join(workDirectory, 'link.pdf'));
  process.chdir(workDirectory);
});

afterAll(() => {
  process.chdir(originalDirectory);
  rmSync(root, { recursive: true, force: true });
});

describe('readPdfFile', () => {
  it('reads a PDF inside the working directory', () => {
    expect(readPdfFile({ path: 'good.pdf' }).toString()).toBe('%PDF-1.7 good');
  });

  it('decides by content, not by the file name', () => {
    expect(() => readPdfFile({ path: 'text.pdf' })).toThrow(/not a PDF/);
  });

  it('rejects a file over the size limit', () => {
    expect(() => readPdfFile({ path: 'huge.pdf' })).toThrow(PDF_TOO_LARGE_MESSAGE);
  });

  it('rejects traversal and symbolic links that leave the working directory', () => {
    expect(() => readPdfFile({ path: '../outside.pdf' })).toThrow(/inside the working directory/);
    expect(() => readPdfFile({ path: 'link.pdf' })).toThrow(/inside the working directory/);
  });

  it('reports a missing file clearly', () => {
    expect(() => readPdfFile({ path: 'missing.pdf' })).toThrow(/does not exist/);
  });
});

describe('reading key and certificate files', () => {
  it('rejects a file over the text size limit before reading it', () => {
    expect(() => readPrivateKeyFile({ path: 'big.pem' })).toThrow(/too large/);
    expect(() => readCertificateFile({ path: 'big.pem' })).toThrow(/too large/);
  });

  it('rejects traversal outside the working directory', () => {
    expect(() => readPrivateKeyFile({ path: '../outside.pdf' })).toThrow(
      /inside the working directory/,
    );
  });
});

describe('writing output', () => {
  it('writes a new file and refuses to overwrite it', () => {
    writeNewFile({ path: 'out.pdf', data: Buffer.from('%PDF-1.7 new') });
    expect(existsSync(join(workDirectory, 'out.pdf'))).toBe(true);
    expect(() => assertWritable({ path: 'out.pdf' })).toThrow(/already exists/);
    expect(() => {
      writeNewFile({ path: 'out.pdf', data: Buffer.from('x') });
    }).toThrow();
  });

  it('refuses paths outside the working directory', () => {
    expect(() => assertWritable({ path: '../elsewhere.pdf' })).toThrow(
      /inside the working directory/,
    );
  });

  it('needs an existing folder', () => {
    expect(() => assertWritable({ path: 'nofolder/out.pdf' })).toThrow(/does not exist/);
  });
});
