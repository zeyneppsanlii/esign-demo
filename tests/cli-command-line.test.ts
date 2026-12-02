import { parseCommandLine } from '../src/cli/commandLine.ts';

const signArguments = [
  '--in',
  'a.pdf',
  '--out',
  'b.pdf',
  '--key',
  'certs/key.pem',
  '--cert',
  'certs/cert.pem',
];

describe('parseCommandLine: sign', () => {
  it('reads the required options', () => {
    expect(parseCommandLine(['sign', ...signArguments])).toEqual({
      name: 'sign',
      input: 'a.pdf',
      output: 'b.pdf',
      keyPath: 'certs/key.pem',
      certPath: 'certs/cert.pem',
    });
  });

  it('adds timestamp settings when both TSA options are given', () => {
    const command = parseCommandLine([
      'sign',
      ...signArguments,
      '--tsa-url',
      'https://freetsa.org/tsr',
      '--tsa-ca',
      'certs/ca.pem',
    ]);
    expect(command).toMatchObject({
      timestamp: { url: 'https://freetsa.org/tsr', caPath: 'certs/ca.pem' },
    });
  });

  it.each([
    [['--tsa-url', 'https://freetsa.org/tsr'], /--tsa-ca/],
    [['--tsa-ca', 'certs/ca.pem'], /--tsa-url/],
  ])('requires the TSA options together: %j', (extra, message) => {
    expect(() => parseCommandLine(['sign', ...signArguments, ...extra])).toThrow(message);
  });

  it.each(['--in', '--out', '--key', '--cert'])('requires %s', (option) => {
    const index = signArguments.indexOf(option);
    const without = signArguments.filter(
      (_, position) => position !== index && position !== index + 1,
    );
    expect(() => parseCommandLine(['sign', ...without])).toThrow(`Missing ${option}`);
  });
});

describe('parseCommandLine: verify', () => {
  it('reads the input and the optional TSA CA', () => {
    expect(parseCommandLine(['verify', '--in', 'signed.pdf'])).toEqual({
      name: 'verify',
      input: 'signed.pdf',
    });
    expect(parseCommandLine(['verify', '--in', 'signed.pdf', '--tsa-ca', 'ca.pem'])).toEqual({
      name: 'verify',
      input: 'signed.pdf',
      tsaCaPath: 'ca.pem',
    });
  });
});

describe('parseCommandLine: help and mistakes', () => {
  it.each([[[]], [['help']], [['--help']], [['sign', '--help']], [['verify', '--help']]])(
    'shows help for %j',
    (argv) => {
      expect(parseCommandLine(argv)).toEqual({ name: 'help' });
    },
  );

  it('rejects an unknown command', () => {
    expect(() => parseCommandLine(['encrypt'])).toThrow(/Unknown command/);
  });

  it('rejects unexpected positional arguments', () => {
    expect(() => parseCommandLine(['verify', '--in', 'a.pdf', 'extra'])).toThrow();
  });

  it('has no way to pass the passphrase on the command line', () => {
    const attempt = () =>
      parseCommandLine(['sign', ...signArguments, '--passphrase', 'topsecret-value']);
    expect(attempt).toThrow();
    expect(attempt).not.toThrow(/topsecret-value/);
  });
});
