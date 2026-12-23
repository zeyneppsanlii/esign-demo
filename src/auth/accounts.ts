import { randomBytes } from 'node:crypto';
import { ENCODING } from '../shared.constants.ts';
import { toPassword } from '../shared.guards.ts';
import { DUMMY_PASSWORD_BYTES, LOGIN_ACTIONS } from './auth.constants.ts';
import type { AccountService, AccountServiceDependencies } from './auth.types.ts';

export function createAccountService({
  users,
  hasher,
  tokens,
  audit,
}: AccountServiceDependencies): AccountService {
  let dummyHash: Promise<string> | undefined;
  const hashForUnknownUser = (): Promise<string> => {
    dummyHash ??= hasher.hash(toPassword(randomBytes(DUMMY_PASSWORD_BYTES).toString(ENCODING.hex)));
    return dummyHash;
  };

  return {
    register: async ({ email, password }) =>
      users.create({ email, passwordHash: await hasher.hash(password) }),
    login: async ({ email, password }) => {
      const user = await users.findByEmail(email);
      const hash = user?.passwordHash ?? (await hashForUnknownUser());
      const matches = await hasher.verify({ hash, password });
      const succeeded = user !== undefined && matches;
      await audit.record({
        action: succeeded ? LOGIN_ACTIONS.succeeded : LOGIN_ACTIONS.failed,
        ...(user && { actorId: user.id }),
      });
      return succeeded ? tokens.issue(user.id) : undefined;
    },
  };
}
