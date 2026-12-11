import type { COMMANDS } from './cli.constants.ts';
import type { TimestampInfo } from '../timestamp/timestamp.types.ts';
import type { Passphrase } from '../shared.types.ts';
import type { VerificationReport } from '../verification/verification.types.ts';

export type OptionValue = string | boolean | (string | boolean)[] | undefined;

export type SignatureLevel = 'PAdES-B-B' | 'PAdES-B-T';

export interface TimestampSettings {
  url: string;
  caPath: string;
}

export interface SignCommand {
  name: typeof COMMANDS.sign;
  input: string;
  output: string;
  keyPath: string;
  certPath: string;
  timestamp?: TimestampSettings;
}

export interface VerifyCommand {
  name: typeof COMMANDS.verify;
  input: string;
  tsaCaPath?: string;
}

export interface HelpCommand {
  name: typeof COMMANDS.help;
}

export type CommandLine = SignCommand | VerifyCommand | HelpCommand;

export interface RunSignCommand {
  command: SignCommand;
  passphrase: Passphrase;
}

export interface SignOutcome {
  output: string;
  level: SignatureLevel;
}

export type TimestampStatus =
  | { kind: 'absent' }
  | { kind: 'unchecked' }
  | { kind: 'valid'; info: TimestampInfo }
  | { kind: 'invalid'; failed: string[] };

export interface VerifyOutcome {
  file: string;
  report: VerificationReport;
  timestamp: TimestampStatus;
  ok: boolean;
}

export interface BoundedReadRequest {
  path: string;
  maxBytes: number;
  tooLargeMessage: string;
}

export interface ResolveCommand {
  base: string;
  target: string;
}

export interface FileRequest {
  path: string;
}

export interface WriteCommand extends FileRequest {
  data: Uint8Array;
}
