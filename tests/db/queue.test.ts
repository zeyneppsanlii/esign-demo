import { randomUUID } from 'node:crypto';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Queue } from 'bullmq';
import { createSamplePdf } from '../../scripts/lib/samplePdf.ts';
import { createTestIdentity } from '../../scripts/lib/testIdentity.ts';
import { createDatabase } from '../../src/database/client.ts';
import { buildDatabaseUrl } from '../../src/database/databaseUrl.ts';
import { createUserRepository } from '../../src/database/userRepository.ts';
import { createVerificationRepository } from '../../src/database/verificationRepository.ts';
import { createJobHandlers } from '../../src/jobs/processVerification.ts';
import { QUEUE_NAME } from '../../src/queue/queue.constants.ts';
import { buildRedisConnection } from '../../src/queue/redisConnection.ts';
import { createVerificationQueue } from '../../src/queue/verificationQueue.ts';
import { createVerificationWorker } from '../../src/queue/verificationWorker.ts';
import { toEmail, toPassphrase, toPdfBytes, toSha256Hex } from '../../src/shared.guards.ts';
import type { PdfBytes } from '../../src/shared.types.ts';
import { signPdf } from '../../src/signing/signPdf.ts';
import { createUploadStore } from '../../src/storage/uploadStore.ts';
import { inspectPdf } from '../../src/worker/inspectPdf.ts';

const database = createDatabase(buildDatabaseUrl({ ...process.env, POSTGRES_DB: 'esign_test' }));
const verifications = createVerificationRepository(database);
const connection = buildRedisConnection(process.env);
const prefix = `test-${randomUUID()}`;

let directory: string;
let queue: ReturnType<typeof createVerificationQueue>;
let worker: ReturnType<typeof createVerificationWorker>;

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'queue-test-'));
  const uploads = createUploadStore(directory);
  queue = createVerificationQueue({ connection, prefix });
  worker = createVerificationWorker({
    connection,
    prefix,
    handlers: createJobHandlers({ verifications, uploads, inspect: inspectPdf }),
  });
});

afterAll(async () => {
  await worker.close();
  await queue.close();
  const leftovers = new Queue(QUEUE_NAME, { connection, prefix });
  await leftovers.obliterate({ force: true });
  await leftovers.close();
  await database.$disconnect();
  await rm(directory, { recursive: true, force: true });
});

async function runJob(pdf: PdfBytes) {
  const user = await createUserRepository(database).create({
    email: toEmail(`${randomUUID()}@example.com`),
    passwordHash: 'fake-hash',
  });
  if (!user) {
    throw new Error('The user was not created.');
  }
  const { id } = await verifications.create({
    ownerId: user.id,
    fileName: 'fake.pdf',
    sha256: toSha256Hex('a'.repeat(64)),
    sizeBytes: pdf.length,
  });
  await createUploadStore(directory).save({ id, pdf });
  await queue.add({ id, ownerId: user.id });
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const record = await verifications.find({ id, ownerId: user.id });
    const files = await readdir(directory);
    if (record && record.status !== 'QUEUED' && files.length === 0) {
      return record;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('The job did not finish.');
}

describe('queue and worker with real Redis and PostgreSQL', () => {
  it('completes a signed PDF with its report', async () => {
    const passphrase = toPassphrase('queue-test-passphrase');
    const { keyPem, certPem } = createTestIdentity({ passphrase });
    const signed = await signPdf({
      pdf: toPdfBytes(await createSamplePdf()),
      credentials: { keyPem, certPem, passphrase },
    });
    const record = await runJob(toPdfBytes(signed));
    expect(record.status).toBe('COMPLETED');
    expect(record.report).toMatchObject({ valid: true, timestamp: 'none' });
  });

  it('fails an unsigned PDF without keeping the file', async () => {
    const record = await runJob(toPdfBytes(await createSamplePdf()));
    expect(record.status).toBe('FAILED');
  });
});
