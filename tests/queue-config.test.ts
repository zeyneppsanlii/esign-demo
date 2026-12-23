import { buildRedisConnection } from '../src/queue/redisConnection.ts';

describe('buildRedisConnection', () => {
  it('uses the local compose defaults', () => {
    expect(buildRedisConnection({ REDIS_PASSWORD: 'local' })).toEqual({
      host: '127.0.0.1',
      port: 56379,
      password: 'local',
    });
  });

  it('takes host and port from the environment', () => {
    expect(
      buildRedisConnection({ REDIS_PASSWORD: 'x', REDIS_HOST: 'redis', REDIS_PORT: '6379' }),
    ).toMatchObject({ host: 'redis', port: 6379 });
  });

  it.each([{}, { REDIS_PASSWORD: '' }])('requires the password (%o)', (env) => {
    expect(() => buildRedisConnection(env)).toThrow('REDIS_PASSWORD');
  });
});
