import type { CreateAppOptions } from '../../src/api/api.types.ts';

export type StartApiCommand = CreateAppOptions;

export interface RunningApi {
  url: string;
  stop: () => Promise<void>;
}
