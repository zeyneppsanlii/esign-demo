export type TsaKeyType = 'rsa' | 'ec';

export interface CreateTestTsaCommand {
  keyType: TsaKeyType;
}

export interface TestTsa {
  caPem: string;
  tsaPem: string;
  reply: (request: Uint8Array) => Buffer;
  token: (request: Uint8Array) => Buffer;
  dispose: () => void;
}
