import { UnrecoverableError, Worker, type Job } from 'bullmq';
import { UserInputError } from '../shared.errors.ts';
import { cleanUpFailedJob } from './cleanUpFailedJob.ts';
import { QUEUE_ERROR_EVENT, QUEUE_NAME, WORKER_FAILED_EVENT } from './queue.constants.ts';
import type { VerificationWorker, WorkerOptions } from './queue.types.ts';
import { logQueueError } from './queueErrors.ts';
import { readJob } from './readJob.ts';

function stopRetryingBadInput(error: unknown): never {
  throw error instanceof UserInputError ? new UnrecoverableError(error.message) : error;
}

export function createVerificationWorker({
  connection,
  prefix,
  handlers,
}: WorkerOptions): VerificationWorker {
  const run = (job: Job<unknown>): Promise<void> =>
    handlers.process(readJob(job.data)).catch(stopRetryingBadInput);
  const worker = new Worker(QUEUE_NAME, run, {
    connection,
    ...(prefix !== undefined && { prefix }),
  });
  worker.on(QUEUE_ERROR_EVENT, logQueueError);
  worker.on(WORKER_FAILED_EVENT, (job) => {
    if (job) {
      cleanUpFailedJob({ job, handlers }).catch(logQueueError);
    }
  });
  return { close: () => worker.close() };
}
