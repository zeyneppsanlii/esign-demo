import { randomUUID } from 'node:crypto';
import { createVerificationQueue } from '../src/queue/verificationQueue.ts';
import { toUserId, toVerificationId } from '../src/shared.guards.ts';

describe('queue without a reachable Redis', () => {
  it('rejects a new job instead of waiting for ever', async () => {
    const queue = createVerificationQueue({
      connection: { host: '127.0.0.1', port: 1, password: 'unused' },
    });
    await expect(
      queue.add({ id: toVerificationId(randomUUID()), ownerId: toUserId(randomUUID()) }),
    ).rejects.toThrow('timed out');
    await queue.close();
  }, 15_000);
});
