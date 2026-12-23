import { randomBytes } from 'node:crypto';
import { createSamplePdf } from '../../scripts/lib/samplePdf.ts';
import { createTestIdentity } from '../../scripts/lib/testIdentity.ts';
import { toPassphrase, toPdfBytes } from '../../src/shared.guards.ts';
import { signPdf } from '../../src/signing/signPdf.ts';

const PASSPHRASE_BYTES = 24;
const VERSION_DIGIT_OFFSET = 7;

export async function createFixtures() {
  const passphrase = toPassphrase(randomBytes(PASSPHRASE_BYTES).toString('hex'));
  const { keyPem, certPem } = createTestIdentity({ passphrase });
  const unsigned = await createSamplePdf();
  const signed = await signPdf({
    pdf: toPdfBytes(unsigned),
    credentials: { keyPem, certPem, passphrase },
  });
  const tampered = Buffer.from(signed);
  tampered.writeUInt8(tampered.readUInt8(VERSION_DIGIT_OFFSET) ^ 0x01, VERSION_DIGIT_OFFSET);
  return { signed, tampered, unsigned };
}
