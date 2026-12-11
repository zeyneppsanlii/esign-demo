import { parseArgs } from 'node:util';
import {
  COMMAND_HELP,
  COMMAND_SIGN,
  COMMAND_VERIFY,
  FLAG,
  HELP_FLAG,
  OPTION,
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
  if (values[OPTION.help]) {
    return { name: COMMAND_HELP };
  }
  const url = optionalString(values[OPTION.tsaUrl], FLAG.tsaUrl);
  const caPath = optionalString(values[OPTION.tsaCa], FLAG.tsaCa);
  if (url !== undefined && caPath === undefined) {
    throw new Error('--tsa-url needs --tsa-ca: a timestamp must be checked against a trusted CA.');
  }
  if (caPath !== undefined && url === undefined) {
    throw new Error('--tsa-ca needs --tsa-url.');
  }
  return {
    name: COMMAND_SIGN,
    input: requiredString(values[OPTION.in], FLAG.in),
    output: requiredString(values[OPTION.out], FLAG.out),
    keyPath: requiredString(values[OPTION.key], FLAG.key),
    certPath: requiredString(values[OPTION.cert], FLAG.cert),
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
  if (values[OPTION.help]) {
    return { name: COMMAND_HELP };
  }
  const tsaCaPath = optionalString(values[OPTION.tsaCa], FLAG.tsaCa);
  return {
    name: COMMAND_VERIFY,
    input: requiredString(values[OPTION.in], FLAG.in),
    ...(tsaCaPath !== undefined && { tsaCaPath }),
  };
}

export function parseCommandLine(argv: string[]): CommandLine {
  const [name, ...rest] = argv;
  if (name === undefined || name === COMMAND_HELP || name === HELP_FLAG) {
    return { name: COMMAND_HELP };
  }
  if (name === COMMAND_SIGN) {
    return parseSign(rest);
  }
  if (name === COMMAND_VERIFY) {
    return parseVerify(rest);
  }
  throw new Error(`Unknown command "${name}". Use sign, verify or help.`);
}
