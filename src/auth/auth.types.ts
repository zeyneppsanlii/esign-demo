import type { AuditLog, UserRecord, UserRepository } from '../database/database.types.ts';
import type { Email, Password, UserId } from '../shared.types.ts';

export interface PasswordCheck {
  hash: string;
  password: Password;
}

export interface PasswordHasher {
  hash: (password: Password) => Promise<string>;
  verify: (check: PasswordCheck) => Promise<boolean>;
}

export interface TokenService {
  issue: (userId: UserId) => Promise<string>;
  read: (token: string) => Promise<UserId | undefined>;
}

export interface Credentials {
  email: Email;
  password: Password;
}

export interface AccountServiceDependencies {
  users: UserRepository;
  hasher: PasswordHasher;
  tokens: TokenService;
  audit: AuditLog;
}

export interface AccountService {
  register: (credentials: Credentials) => Promise<UserRecord | undefined>;
  login: (credentials: Credentials) => Promise<string | undefined>;
}
