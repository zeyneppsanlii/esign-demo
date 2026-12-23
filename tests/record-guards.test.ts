import {
  toEmail,
  toFileName,
  toSha256Hex,
  toUserId,
  toVerificationId,
} from '../src/shared.guards.ts';

describe('record guards', () => {
  it('normalises an e-mail address', () => {
    expect(toEmail('  Test.User@Example.COM ')).toBe('test.user@example.com');
  });

  it.each([
    '',
    'nul\0x@example.com',
    'a@exam\x07ple.com',
    'plain',
    'a@b',
    'a b@example.com',
    `${'a'.repeat(250)}@example.com`,
  ])('rejects the e-mail %s', (value) => {
    expect(() => toEmail(value)).toThrow('e-mail');
  });

  it('accepts UUIDs as ids', () => {
    const id = '0b9f3c2e-1d4a-4f7b-9c2e-5a6b7c8d9e0f';
    expect(toUserId(id)).toBe(id);
    expect(toVerificationId(id)).toBe(id);
  });

  it.each(['1', 'abc', "' OR 1=1 --"])('rejects the id %s', (value) => {
    expect(() => toUserId(value)).toThrow('id');
    expect(() => toVerificationId(value)).toThrow('id');
  });

  it('accepts a lowercase SHA-256 digest only', () => {
    expect(toSha256Hex('a'.repeat(64))).toBe('a'.repeat(64));
    expect(() => toSha256Hex('a'.repeat(40))).toThrow('SHA-256');
  });
});

describe('file names', () => {
  it('keeps an ordinary name', () => {
    expect(toFileName(' sözleşme 1.pdf ')).toBe('sözleşme 1.pdf');
  });

  it.each(['', '  ', 'a/b.pdf', 'a\\b.pdf', 'a\0.pdf', 'x'.repeat(256)])(
    'rejects the name %j',
    (value) => {
      expect(() => toFileName(value)).toThrow('file name');
    },
  );
});
