export interface StartApiCommand {
  rateLimitMax?: number;
}

export interface RunningApi {
  url: string;
  stop: () => Promise<void>;
}
