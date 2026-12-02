import { parseArgs } from 'node:util';
import {
  COMMAND_HELP,
  COMMAND_SIGN,
  COMMAND_VERIFY,
  HELP_FLAG,
  SIGN_OPTIONS,
  VERIFY_OPTIONS,
} from './cli.constants.ts';
import type { CommandLine, OptionValue } from './cli.types.ts';

function optionalString(value: OptionValue, option: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'string') {
    throw new Error(`${option} needs a value.`);
  }
  return value;
}

function requiredString(value: OptionValue, option: string): string {
  const text = optionalString(value, option);
  if (text === undefined) {
    throw new Error(`Missing ${option}.`);
  }
  return text;
}

function parseSign(args: string[]): CommandLine {
  const { values } = parseArgs({
    args,
    options: SIGN_OPTIONS,
    strict: true,
    allowPositionals: false,
  });
  if (values['help']) {
    return { name: 'help' };
  }
  const url = optionalString(values['tsa-url'], '--tsa-url');
  const caPath = optionalString(values['tsa-ca'], '--tsa-ca');
  if (url !== undefined && caPath === undefined) {
    throw new Error('--tsa-url needs --tsa-ca: a timestamp must be checked against a trusted CA.');
  }
  if (caPath !== undefined && url === undefined) {
    throw new Error('--tsa-ca needs --tsa-url.');
  }
  return {
    name: 'sign',
    input: requiredString(values['in'], '--in'),
    output: requiredString(values['out'], '--out'),
    keyPath: requiredString(values['key'], '--key'),
    certPath: requiredString(values['cert'], '--cert'),
    ...(url !== undefined && caPath !== undefined && { timestamp: { url, caPath } }),
  };
}

function parseVerify(args: string[]): CommandLine {
  const { values } = parseArgs({
    args,
    options: VERIFY_OPTIONS,
    strict: true,
    allowPositionals: false,
  });
  if (values['help']) {
    return { name: 'help' };
  }
  const tsaCaPath = optionalString(values['tsa-ca'], '--tsa-ca');
  return {
    name: 'verify',
    input: requiredString(values['in'], '--in'),
    ...(tsaCaPath !== undefined && { tsaCaPath }),
  };
}

export function parseCommandLine(argv: string[]): CommandLine {
  const [name, ...rest] = argv;
  if (name === undefined || name === COMMAND_HELP || name === HELP_FLAG) {
    return { name: 'help' };
  }
  if (name === COMMAND_SIGN) {
    return parseSign(rest);
  }
  if (name === COMMAND_VERIFY) {
    return parseVerify(rest);
  }
  throw new Error(`Unknown command "${name}". Use sign, verify or help.`);
}
