import { createDatabase } from '../database/client.ts';
import { buildDatabaseUrl } from '../database/databaseUrl.ts';
import { createVerificationRepository } from '../database/verificationRepository.ts';
import { createJobHandlers } from '../jobs/processVerification.ts';
import { buildRedisConnection } from '../queue/redisConnection.ts';
import { createVerificationWorker } from '../queue/verificationWorker.ts';
import { createUploadStore, uploadDirectory } from '../storage/uploadStore.ts';
import { inspectPdf } from './inspectPdf.ts';
import { SHUTDOWN_SIGNALS, WORKER_READY_MESSAGE } from './worker.constants.ts';

const database = createDatabase(buildDatabaseUrl(process.env));
const worker = createVerificationWorker({
  connection: buildRedisConnection(process.env),
  handlers: createJobHandlers({
    verifications: createVerificationRepository(database),
    uploads: createUploadStore(uploadDirectory(process.env)),
    inspect: inspectPdf,
  }),
});
console.log(WORKER_READY_MESSAGE);

async function shutdown(): Promise<void> {
  await worker.close();
  await database.$disconnect();
}

for (const signal of SHUTDOWN_SIGNALS) {
  process.once(signal, () => {
    void shutdown();
  });
}
