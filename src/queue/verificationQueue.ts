import { Queue } from 'bullmq';
import { withDeadline } from './deadline.ts';
import {
  JOB_ATTEMPTS,
  JOB_BACKOFF,
  JOB_NAME,
  KEPT_FAILED_JOBS,
  PRODUCER_RETRIES,
  QUEUE_ERROR_EVENT,
  QUEUE_NAME,
  QUEUE_TIMEOUT_MESSAGE,
  QUEUE_TIMEOUT_MS,
} from './queue.constants.ts';
import type { QueueOptions, VerificationQueue } from './queue.types.ts';
import { logQueueError } from './queueErrors.ts';

export function createVerificationQueue({ connection, prefix }: QueueOptions): VerificationQueue {
  const queue = new Queue(QUEUE_NAME, {
    connection: {
      ...connection,
      enableOfflineQueue: false,
      maxRetriesPerRequest: PRODUCER_RETRIES,
    },
    ...(prefix !== undefined && { prefix }),
  });
  queue.on(QUEUE_ERROR_EVENT, logQueueError);
  const bounded = <Result>(work: Promise<Result>): Promise<Result> =>
    withDeadline({ work, milliseconds: QUEUE_TIMEOUT_MS, message: QUEUE_TIMEOUT_MESSAGE });
  return {
    add: async ({ id, ownerId }) => {
      await bounded(
        queue.add(
          JOB_NAME,
          { id, ownerId },
          {
            jobId: id,
            attempts: JOB_ATTEMPTS,
            backoff: JOB_BACKOFF,
            removeOnComplete: true,
            removeOnFail: { count: KEPT_FAILED_JOBS },
          },
        ),
      );
    },
    close: () => bounded(queue.close()).catch(() => queue.disconnect()),
  };
}
