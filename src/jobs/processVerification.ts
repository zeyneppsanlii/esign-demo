import type { JobDependencies, JobHandlers } from './jobs.types.ts';

export function createJobHandlers({
  verifications,
  uploads,
  inspect,
}: JobDependencies): JobHandlers {
  return {
    process: async ({ id, ownerId }) => {
      const report = inspect(await uploads.read(id));
      await verifications.complete({ id, ownerId, report });
      await uploads.remove(id);
    },
    abandon: async ({ id, ownerId }) => {
      await verifications.fail({ id, ownerId }).finally(() => uploads.remove(id));
    },
  };
}
