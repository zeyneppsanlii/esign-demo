import type { CleanUpCommand } from './queue.types.ts';
import { readJob } from './readJob.ts';

export async function cleanUpFailedJob({ job, handlers }: CleanUpCommand): Promise<void> {
  if (await job.isFailed()) {
    await handlers.abandon(readJob(job.data));
  }
}
