import { createHash } from 'node:crypto';
import { HASH_ALGORITHM_NAME } from './shared.constants.ts';

export const sha256 = (data: Uint8Array): Buffer =>
  createHash(HASH_ALGORITHM_NAME).update(data).digest();
