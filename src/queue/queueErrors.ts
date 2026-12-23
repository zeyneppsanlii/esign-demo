import { QUEUE_ERROR_PREFIX } from './queue.constants.ts';

export function logQueueError(error: Error): void {
  console.error(QUEUE_ERROR_PREFIX, error.message);
}
