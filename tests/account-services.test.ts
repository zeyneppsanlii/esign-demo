import { readAccountServices } from '../src/api/accountServices.ts';

const secret = 'x'.repeat(32);

describe('readAccountServices', () => {
  it.each([
    {},
    { JWT_SECRET: secret },
    { POSTGRES_PASSWORD: 'local' },
    { JWT_SECRET: secret, POSTGRES_PASSWORD: 'local' },
  ])('leaves accounts off unless all three settings exist (%o)', (env) => {
    expect(readAccountServices({ env })).toBeUndefined();
  });

  it('refuses to start with a weak token secret', () => {
    expect(() =>
      readAccountServices({
        env: { JWT_SECRET: 'weak', POSTGRES_PASSWORD: 'local', REDIS_PASSWORD: 'local' },
      }),
    ).toThrow('32');
  });
});
