import { randomBytes, X509Certificate } from 'node:crypto';
import { createTimestampProvider } from '../src/timestamp/timestampProvider.ts';
import { validateTimestampToken } from '../src/timestamp/validateTimestampToken.ts';
import { createTestTsa } from './helpers/openSslTsa.ts';
import type { TestTsa } from './helpers/openSslTsa.types.ts';
import { startTsaServer } from './helpers/tsaServer.ts';
import type { ServerBehavior, TsaServer } from './helpers/tsaServer.types.ts';

const signatureValue = randomBytes(256);

let tsa: TestTsa;
const trust = () => ({ certificates: [new X509Certificate(tsa.caPem)] });

beforeAll(() => {
  tsa = createTestTsa({ keyType: 'rsa' });
});

afterAll(() => {
  tsa.dispose();
});

async function withServer<Result>(
  behavior: ServerBehavior,
  action: (server: TsaServer) => Promise<Result>,
): Promise<Result> {
  const server = await startTsaServer({ tsa, behavior });
  try {
    return await action(server);
  } finally {
    await server.stop();
  }
}

describe('createTimestampProvider', () => {
  it('returns a token that validates for the signature value', async () => {
    await withServer('normal', async (server) => {
      const provider = createTimestampProvider({ url: server.url, trust: trust() });
      const token = await provider(signatureValue);
      expect(validateTimestampToken({ token, signatureValue, trust: trust() }).valid).toBe(true);
      expect(server.requestCount()).toBe(1);
    });
  });

  it('rejects a replayed response through the nonce', async () => {
    await withServer('replay', async (server) => {
      const provider = createTimestampProvider({ url: server.url, trust: trust() });
      await provider(signatureValue);
      await expect(provider(signatureValue)).rejects.toThrow(/nonceMatches/);
    });
  });

  it('rejects a response that is not granted', async () => {
    await withServer('rejection', async (server) => {
      const provider = createTimestampProvider({ url: server.url, trust: trust() });
      await expect(provider(signatureValue)).rejects.toThrow(/not granted/);
    });
  });

  it('rejects a token from an untrusted TSA', async () => {
    await withServer('normal', async (server) => {
      const other = createTestTsa({ keyType: 'rsa' });
      try {
        const provider = createTimestampProvider({
          url: server.url,
          trust: { certificates: [new X509Certificate(other.caPem)] },
        });
        await expect(provider(signatureValue)).rejects.toThrow(/chainIsTrusted/);
      } finally {
        other.dispose();
      }
    });
  });

  it.each([
    ['serverError', /HTTP 500/],
    ['wrongContentType', /content type/],
    ['oversize', /too large/],
  ] as const)('rejects a bad HTTP answer: %s', async (behavior, message) => {
    await withServer(behavior, async (server) => {
      const provider = createTimestampProvider({ url: server.url, trust: trust() });
      await expect(provider(signatureValue)).rejects.toThrow(message);
    });
  });

  it('gives up when the server does not answer in time', async () => {
    await withServer('hang', async (server) => {
      const provider = createTimestampProvider({ url: server.url, trust: trust(), timeoutMs: 300 });
      await expect(provider(signatureValue)).rejects.toThrow(/timed out/);
    });
  });
});

describe('createTimestampProvider: endpoint rules', () => {
  it.each([
    ['http://freetsa.org/tsr', /HTTPS/],
    ['ftp://freetsa.org/tsr', /HTTPS/],
    ['https://user:secret@freetsa.org/tsr', /credentials/],
    ['not a url', /valid URL/],
  ])('refuses %s', (url, message) => {
    expect(() => createTimestampProvider({ url, trust: { certificates: [] } })).toThrow(message);
  });

  it('allows plain HTTP only for a local test server', () => {
    expect(() =>
      createTimestampProvider({ url: 'http://127.0.0.1:9/tsr', trust: { certificates: [] } }),
    ).not.toThrow();
  });
});
