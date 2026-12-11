import { existsSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import {
  ENCODING,
  EXCLUSIVE_CREATE_FLAG,
  MAX_PDF_BYTES,
  PDF_TOO_LARGE_MESSAGE,
} from '../shared.constants.ts';
import { toCertificatePem, toPdfBytes, toPrivateKeyPem } from '../shared.guards.ts';
import type { CertificatePem, PdfBytes, PrivateKeyPem } from '../shared.types.ts';
import { MAX_TEXT_FILE_BYTES } from './cli.constants.ts';
import type { BoundedReadRequest, FileRequest, WriteCommand } from './cli.types.ts';
import { resolveInside } from './safePath.ts';

const workingDirectory = (): string => realpathSync(process.cwd());

function existingFile({ path }: FileRequest): string {
  const resolved = resolveInside({ base: workingDirectory(), target: path });
  if (!existsSync(resolved)) {
    throw new Error(`The file "${path}" does not exist.`);
  }
  return resolveInside({ base: workingDirectory(), target: realpathSync(resolved) });
}

function readBoundedFile({ path, maxBytes, tooLargeMessage }: BoundedReadRequest): Buffer {
  const real = existingFile({ path });
  if (statSync(real).size > maxBytes) {
    throw new Error(tooLargeMessage);
  }
  return readFileSync(real);
}

function readText({ path }: FileRequest): string {
  return readBoundedFile({
    path,
    maxBytes: MAX_TEXT_FILE_BYTES,
    tooLargeMessage: `The file "${path}" is too large to be a key or certificate.`,
  }).toString(ENCODING.utf8);
}

export function readPdfFile({ path }: FileRequest): PdfBytes {
  return toPdfBytes(
    readBoundedFile({ path, maxBytes: MAX_PDF_BYTES, tooLargeMessage: PDF_TOO_LARGE_MESSAGE }),
  );
}

export function readPrivateKeyFile({ path }: FileRequest): PrivateKeyPem {
  return toPrivateKeyPem(readText({ path }));
}

export function readCertificateFile({ path }: FileRequest): CertificatePem {
  return toCertificatePem(readText({ path }));
}

export function assertWritable({ path }: FileRequest): string {
  const base = workingDirectory();
  const resolved = resolveInside({ base, target: path });
  const folder = dirname(resolved);
  if (!existsSync(folder)) {
    throw new Error(`The folder for "${path}" does not exist.`);
  }
  const realFolder = realpathSync(folder);
  if (realFolder !== base) {
    resolveInside({ base, target: realFolder });
  }
  if (existsSync(resolved)) {
    throw new Error(`The file "${path}" already exists. Choose another name.`);
  }
  return resolved;
}

export function writeNewFile({ path, data }: WriteCommand): void {
  writeFileSync(assertWritable({ path }), data, { flag: EXCLUSIVE_CREATE_FLAG });
}
