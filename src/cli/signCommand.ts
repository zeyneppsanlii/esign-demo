import { X509Certificate } from 'node:crypto';
import { signPdf } from '../signing/signPdf.ts';
import { createTimestampProvider } from '../timestamp/timestampProvider.ts';
import { LEVEL_BASIC, LEVEL_TIMESTAMP } from './cli.constants.ts';
import type { RunSignCommand, SignOutcome } from './cli.types.ts';
import {
  assertWritable,
  readCertificateFile,
  readPdfFile,
  readPrivateKeyFile,
  writeNewFile,
} from './files.ts';

export async function runSign({ command, passphrase }: RunSignCommand): Promise<SignOutcome> {
  assertWritable({ path: command.output });
  const pdf = readPdfFile({ path: command.input });
  const credentials = {
    keyPem: readPrivateKeyFile({ path: command.keyPath }),
    certPem: readCertificateFile({ path: command.certPath }),
    passphrase,
  };
  const timestamp = command.timestamp
    ? createTimestampProvider({
        url: command.timestamp.url,
        trust: {
          certificates: [
            new X509Certificate(readCertificateFile({ path: command.timestamp.caPath })),
          ],
        },
      })
    : undefined;

  const signed = await signPdf({ pdf, credentials, ...(timestamp && { timestamp }) });
  writeNewFile({ path: command.output, data: signed });
  return { output: command.output, level: timestamp ? LEVEL_TIMESTAMP : LEVEL_BASIC };
}
