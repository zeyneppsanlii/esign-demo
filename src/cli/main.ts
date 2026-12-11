import { PASSPHRASE_ENV_VAR } from '../shared.constants.ts';
import { toPassphrase } from '../shared.guards.ts';
import type { Passphrase } from '../shared.types.ts';
import {
  ARGV_OFFSET,
  COMMAND_HELP,
  COMMAND_SIGN,
  EXIT_ERROR,
  EXIT_INVALID,
  EXIT_OK,
  HELP_TEXT,
  UNEXPECTED_ERROR_MESSAGE,
} from './cli.constants.ts';
import { parseCommandLine } from './commandLine.ts';
import { formatSigned, formatVerification } from './report.ts';
import { runSign } from './signCommand.ts';
import { runVerify } from './verifyCommand.ts';

function readPassphrase(): Passphrase {
  const value = process.env[PASSPHRASE_ENV_VAR];
  if (value === undefined) {
    throw new Error(`Set ${PASSPHRASE_ENV_VAR} (see .env.example).`);
  }
  return toPassphrase(value);
}

async function execute(argv: string[]): Promise<number> {
  const command = parseCommandLine(argv);
  if (command.name === COMMAND_HELP) {
    console.log(HELP_TEXT);
    return EXIT_OK;
  }
  if (command.name === COMMAND_SIGN) {
    console.log(formatSigned(await runSign({ command, passphrase: readPassphrase() })));
    return EXIT_OK;
  }
  const outcome = runVerify(command);
  console.log(formatVerification(outcome));
  return outcome.ok ? EXIT_OK : EXIT_INVALID;
}

void execute(process.argv.slice(ARGV_OFFSET)).then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    console.error(`Error: ${error instanceof Error ? error.message : UNEXPECTED_ERROR_MESSAGE}`);
    process.exitCode = EXIT_ERROR;
  },
);
