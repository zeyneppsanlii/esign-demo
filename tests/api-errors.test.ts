import { HTTP_ERRORS } from '../src/api/api.constants.ts';

describe('HTTP_ERRORS', () => {
  it('pairs every error with the status and code the API documents', () => {
    expect(HTTP_ERRORS).toEqual({
      invalidInput: { status: 400, code: 'invalid_input' },
      badRequest: { status: 400, code: 'bad_request' },
      unauthorized: { status: 401, code: 'unauthorized' },
      notFound: { status: 404, code: 'not_found' },
      conflict: { status: 409, code: 'conflict' },
      payloadTooLarge: { status: 413, code: 'payload_too_large' },
      unsupportedMediaType: { status: 415, code: 'unsupported_media_type' },
      rateLimited: { status: 429, code: 'rate_limited' },
      unavailable: { status: 503, code: 'unavailable' },
      internalError: { status: 500, code: 'internal_error' },
    });
  });

  it('uses each error code only once', () => {
    const codes = Object.values(HTTP_ERRORS).map(({ code }) => code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('only holds client and server error statuses', () => {
    for (const { status } of Object.values(HTTP_ERRORS)) {
      expect(status).toBeGreaterThanOrEqual(400);
      expect(status).toBeLessThan(600);
    }
  });
});
