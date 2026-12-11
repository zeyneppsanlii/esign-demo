import { isClientError } from '../src/api/httpStatus.ts';

describe('isClientError', () => {
  it('accepts 4xx statuses', () => {
    expect([400, 404, 413, 499].every(isClientError)).toBe(true);
  });

  it('rejects everything else', () => {
    expect([200, 302, 399, 500, 503].some(isClientError)).toBe(false);
  });
});
