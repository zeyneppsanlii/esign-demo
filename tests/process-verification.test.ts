import { randomUUID } from 'node:crypto';
import { createJobHandlers } from '../src/jobs/processVerification.ts';
import { toPdfBytes, toUserId, toVerificationId } from '../src/shared.guards.ts';

const job = { id: toVerificationId(randomUUID()), ownerId: toUserId(randomUUID()) };
const pdf = toPdfBytes(Buffer.from('%PDF-1.7 fake'));

function setup() {
  const calls: unknown[] = [];
  const note = (name: string, value: unknown): void => {
    calls.push([name, value]);
  };
  const handlers = createJobHandlers({
    inspect: () => ({ valid: true }),
    uploads: {
      save: () => Promise.resolve(),
      read: () => Promise.resolve(pdf),
      remove: (id) => {
        note('remove', id);
        return Promise.resolve();
      },
    },
    verifications: {
      complete: (result) => {
        note('complete', result);
        return Promise.resolve(true);
      },
      fail: (lookup) => {
        note('fail', lookup);
        return Promise.resolve(true);
      },
    },
  });
  return { calls, handlers };
}

describe('verification job handlers', () => {
  it('stores the report for the owner and then deletes the upload', async () => {
    const { calls, handlers } = setup();
    await handlers.process(job);
    expect(calls).toEqual([
      ['complete', { ...job, report: { valid: true } }],
      ['remove', job.id],
    ]);
  });

  it('marks an abandoned job as failed and deletes the upload', async () => {
    const { calls, handlers } = setup();
    await handlers.abandon(job);
    expect(calls).toEqual([
      ['fail', job],
      ['remove', job.id],
    ]);
  });

  it('deletes the upload even when the record cannot be marked', async () => {
    const removed: string[] = [];
    const handlers = createJobHandlers({
      inspect: () => ({}),
      uploads: {
        save: () => Promise.resolve(),
        read: () => Promise.resolve(pdf),
        remove: (id) => {
          removed.push(id);
          return Promise.resolve();
        },
      },
      verifications: {
        complete: () => Promise.resolve(true),
        fail: () => Promise.reject(new Error('database down')),
      },
    });
    await expect(handlers.abandon(job)).rejects.toThrow('database down');
    expect(removed).toEqual([job.id]);
  });
});
