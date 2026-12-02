export interface RunCliCommand {
  args: string[];
  cwd: string;
  passphrase?: string;
}

export interface CliResult {
  code: number;
  stdout: string;
  stderr: string;
}
