import { buildDatabaseUrl } from '../src/database/databaseUrl.ts';

describe('buildDatabaseUrl', () => {
  it('uses the local compose defaults', () => {
    expect(buildDatabaseUrl({ POSTGRES_PASSWORD: 'local-dev' })).toBe(
      'postgresql://esign:local-dev@127.0.0.1:55432/esign',
    );
  });

  it('percent encodes characters that have a meaning in a URL', () => {
    expect(buildDatabaseUrl({ POSTGRES_PASSWORD: 'a@b:c/d?e#f g' })).toContain(
      'esign:a%40b%3Ac%2Fd%3Fe%23f%20g@',
    );
  });

  it('takes host, port and database from the environment', () => {
    const env = {
      POSTGRES_PASSWORD: 'x',
      POSTGRES_HOST: 'postgres',
      POSTGRES_PORT: '5432',
      POSTGRES_DB: 'esign_test',
    };
    expect(buildDatabaseUrl(env)).toBe('postgresql://esign:x@postgres:5432/esign_test');
  });

  it.each([{}, { POSTGRES_PASSWORD: '' }])('requires the password (%o)', (env) => {
    expect(() => buildDatabaseUrl(env)).toThrow('POSTGRES_PASSWORD');
  });
});
