import { lstat, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { toPdfBytes } from '../shared.guards.ts';
import type { VerificationId } from '../shared.types.ts';
import {
  DEFAULT_UPLOAD_FOLDER,
  EXCLUSIVE_WRITE_FLAG,
  NOT_PRIVATE_DIRECTORY_MESSAGE,
  OTHERS_PERMISSION_MASK,
  PRIVATE_DIRECTORY_MODE,
  PRIVATE_FILE_MODE,
  UPLOAD_DIR_ENV_VAR,
  UPLOAD_EXTENSION,
} from './storage.constants.ts';
import type { UploadStore } from './storage.types.ts';

export function uploadDirectory(env: Readonly<Record<string, string | undefined>>): string {
  return env[UPLOAD_DIR_ENV_VAR] ?? join(tmpdir(), DEFAULT_UPLOAD_FOLDER);
}

async function requirePrivateDirectory(directory: string): Promise<void> {
  await mkdir(directory, { recursive: true, mode: PRIVATE_DIRECTORY_MODE });
  const info = await lstat(directory);
  const isOwnedByUs = info.uid === process.getuid?.();
  const isClosedToOthers = (info.mode & OTHERS_PERMISSION_MASK) === 0;
  if (!info.isDirectory() || !isOwnedByUs || !isClosedToOthers) {
    throw new Error(NOT_PRIVATE_DIRECTORY_MESSAGE);
  }
}

export function createUploadStore(directory: string): UploadStore {
  const pathOf = (id: VerificationId): string => join(directory, `${id}${UPLOAD_EXTENSION}`);
  return {
    save: async ({ id, pdf }) => {
      await requirePrivateDirectory(directory);
      await writeFile(pathOf(id), pdf, {
        mode: PRIVATE_FILE_MODE,
        flag: EXCLUSIVE_WRITE_FLAG,
      });
    },
    read: async (id) => toPdfBytes(await readFile(pathOf(id))),
    remove: (id) => rm(pathOf(id), { force: true }),
  };
}
