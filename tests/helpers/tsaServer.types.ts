import type { TestTsa } from './openSslTsa.types.ts';

export type ServerBehavior =
  'normal' | 'replay' | 'rejection' | 'serverError' | 'wrongContentType' | 'oversize' | 'hang';

export interface StartTsaServerCommand {
  tsa: TestTsa;
  behavior?: ServerBehavior;
}

export interface TsaServer {
  url: string;
  requestCount: () => number;
  stop: () => Promise<void>;
}
