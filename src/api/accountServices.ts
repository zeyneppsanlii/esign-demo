import { createAccountService } from '../auth/accounts.ts';
import { passwordHasher } from '../auth/passwordHashing.ts';
import { createTokenService } from '../auth/tokens.ts';
import { createDatabase } from '../database/client.ts';
import { DATABASE_ENV } from '../database/database.constants.ts';
import { buildDatabaseUrl } from '../database/databaseUrl.ts';
import { createUserRepository } from '../database/userRepository.ts';
import { createVerificationRepository } from '../database/verificationRepository.ts';
import { toJwtSecret } from '../shared.guards.ts';
import { JWT_SECRET_ENV_VAR } from './api.constants.ts';
import type { ConnectedAccounts, ReadConfigCommand } from './api.types.ts';

export function readAccountServices({ env }: ReadConfigCommand): ConnectedAccounts | undefined {
  const secret = env[JWT_SECRET_ENV_VAR];
  if (!secret || !env[DATABASE_ENV.password]) {
    return undefined;
  }
  const tokens = createTokenService(toJwtSecret(secret));
  const database = createDatabase(buildDatabaseUrl(env));
  return {
    accounts: {
      service: createAccountService({
        users: createUserRepository(database),
        hasher: passwordHasher,
        tokens,
      }),
      tokens,
      verifications: createVerificationRepository(database),
    },
    disconnect: () => database.$disconnect(),
  };
}
