import { resolveInside } from '../src/cli/safePath.ts';

const base = '/work/project';

describe('resolveInside', () => {
  it.each([
    ['file.pdf', '/work/project/file.pdf'],
    ['certs/key.pem', '/work/project/certs/key.pem'],
    ['./a/../b.pdf', '/work/project/b.pdf'],
    ['/work/project/inside.pdf', '/work/project/inside.pdf'],
  ])('allows %s', (target, expected) => {
    expect(resolveInside({ base, target })).toBe(expected);
  });

  it.each([
    '../outside.pdf',
    'a/../../outside.pdf',
    '/etc/passwd',
    '/work/project-other/x.pdf',
    '.',
    '',
    '..',
  ])('rejects %j', (target) => {
    expect(() => resolveInside({ base, target })).toThrow(/inside the working directory/);
  });

  it('rejects a path with a null byte', () => {
    expect(() => resolveInside({ base, target: 'file.pdf\0.txt' })).toThrow(/invalid character/);
  });

  it('allows a name that merely starts with two dots', () => {
    expect(resolveInside({ base, target: '..hidden.pdf' })).toBe('/work/project/..hidden.pdf');
  });
});
