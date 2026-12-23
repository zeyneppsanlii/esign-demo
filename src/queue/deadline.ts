import type { DeadlineCommand } from './queue.types.ts';

export function withDeadline<Result>({
  work,
  milliseconds,
  message,
}: DeadlineCommand<Result>): Promise<Result> {
  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error(message));
    }, milliseconds);
  });
  return Promise.race([work, deadline]).finally(() => {
    clearTimeout(timer);
  });
}
