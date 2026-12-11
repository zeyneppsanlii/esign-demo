import {
  COMMANDS,
  FLAG,
  HELP_TEXT,
  OPTION,
  SIGN_OPTIONS,
  VERIFY_OPTIONS,
} from '../src/cli/cli.constants.ts';

describe('CLI command names', () => {
  it('are the three words users type', () => {
    expect(COMMANDS).toEqual({ sign: 'sign', verify: 'verify', help: 'help' });
  });

  it('all appear in the help text', () => {
    for (const command of Object.values(COMMANDS)) {
      expect(HELP_TEXT).toContain(`esign ${command}`);
    }
  });
});

describe('CLI option names', () => {
  it('give every flag its option name with two dashes', () => {
    for (const [key, flag] of Object.entries(FLAG)) {
      expect(flag).toBe(`--${OPTION[key as keyof typeof FLAG]}`);
    }
  });

  it('are the only options the sign and verify commands accept', () => {
    expect(Object.keys(SIGN_OPTIONS).sort()).toEqual(
      ['cert', 'help', 'in', 'key', 'out', 'tsa-ca', 'tsa-url'].sort(),
    );
    expect(Object.keys(VERIFY_OPTIONS).sort()).toEqual(['help', 'in', 'tsa-ca'].sort());
  });

  it('all appear in the help text', () => {
    for (const flag of Object.values(FLAG)) {
      expect(HELP_TEXT).toContain(flag);
    }
  });
});
