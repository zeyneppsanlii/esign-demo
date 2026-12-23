import * as argon2 from 'argon2';
import type { PasswordHasher } from './auth.types.ts';

export const passwordHasher: PasswordHasher = {
  hash: (password) => argon2.hash(password, { type: argon2.argon2id }),
  verify: ({ hash, password }) => argon2.verify(hash, password),
};
