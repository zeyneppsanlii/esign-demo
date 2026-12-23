import { randomUUID } from 'node:crypto';
import { cleanUpFailedJob } from '../src/queue/cleanUpFailedJob.ts';

const data = { id: randomUUID(), ownerId: randomUUID() };

function setup(failed: boolean) {
  const abandoned: unknown[] = [];
  const handlers = {
    process: () => Promise.resolve(),
    abandon: (record: unknown) => {
      abandoned.push(record);
      return Promise.resolve();
    },
  };
  return { abandoned, handlers, job: { data, isFailed: () => Promise.resolve(failed) } };
}

describe('cleanUpFailedJob', () => {
  it('abandons a job that has failed for good, also when the processor never ran', async () => {
    const { abandoned, handlers, job } = setup(true);
    await cleanUpFailedJob({ job, handlers });
    expect(abandoned).toEqual([data]);
  });

  it('keeps the upload of a job that will be retried', async () => {
    const { abandoned, handlers, job } = setup(false);
    await cleanUpFailedJob({ job, handlers });
    expect(abandoned).toEqual([]);
  });
});
