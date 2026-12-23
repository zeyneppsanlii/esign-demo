import { createHash, randomUUID } from 'node:crypto';
import { toUserId } from '../src/shared.guards.ts';
import { startApi } from './helpers/apiServer.ts';
import type { RunningApi } from './helpers/apiServer.types.ts';
import { createFakeAccounts } from './helpers/fakeAccounts.ts';

const fake = createFakeAccounts();
const ownerId = toUserId(randomUUID());
const pdf = new TextEncoder().encode('%PDF-1.7 fake');

let api: RunningApi;
let authorization: string;

const upload = ({
  body = pdf,
  query = '',
  type = 'application/pdf',
  headers = { authorization },
}: {
  body?: Uint8Array<ArrayBuffer>;
  query?: string;
  type?: string;
  headers?: Record<string, string>;
} = {}) =>
  fetch(`${api.url}/verifications${query}`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': type },
    body,
  });

beforeAll(async () => {
  api = await startApi({ accounts: fake.accounts, rateLimitMax: 1000 });
  authorization = `Bearer ${await fake.accounts.tokens.issue(ownerId)}`;
});

afterAll(async () => {
  await api.stop();
});

beforeEach(() => {
  fake.records.length = 0;
  fake.queued.length = 0;
  fake.saved.clear();
  fake.state.queueDown = false;
  fake.state.failDown = false;
});

describe('POST /verifications', () => {
  it('accepts a PDF, records it for the token owner and queues ids only', async () => {
    const response = await upload({ query: '?fileName=contract.pdf' });
    expect(response.status).toBe(202);
    const [record] = fake.records;
    expect(record).toMatchObject({
      ownerId,
      fileName: 'contract.pdf',
      sizeBytes: pdf.length,
      sha256: createHash('sha256').update(pdf).digest('hex'),
    });
    expect(await response.json()).toEqual({ id: record?.id, status: 'QUEUED' });
    expect(response.headers.get('location')).toBe(`/verifications/${record?.id ?? ''}`);
    expect(fake.queued).toEqual([{ id: record?.id, ownerId }]);
    expect(fake.saved.size).toBe(1);
  });

  it('refuses a request without a token before storing anything', async () => {
    const response = await upload({ headers: {} });
    expect(response.status).toBe(401);
    expect(fake.records).toHaveLength(0);
  });

  it.each([
    ['not a PDF', { body: new TextEncoder().encode('hello') }, 400],
    ['the wrong content type', { type: 'text/plain' }, 415],
    ['a path as file name', { query: '?fileName=..%2Fetc%2Fpasswd' }, 400],
    ['a control character in the file name', { query: '?fileName=a%00.pdf' }, 400],
    ['a repeated file name', { query: '?fileName=a.pdf&fileName=b.pdf' }, 400],
    ['a body over the limit', { body: new Uint8Array(10 * 1024 * 1024 + 1) }, 413],
  ])('refuses %s', async (_name, request, status) => {
    expect((await upload(request)).status).toBe(status);
    expect(fake.records).toHaveLength(0);
    expect(fake.saved.size).toBe(0);
  });

  it('answers 503, fails the record and keeps no file when the queue is down', async () => {
    fake.state.queueDown = true;
    expect((await upload()).status).toBe(503);
    expect(fake.records[0]?.status).toBe('FAILED');
    expect(fake.saved.size).toBe(0);
  });

  it('still answers 503 and logs the cause when the record cannot be marked failed', async () => {
    fake.state.queueDown = true;
    fake.state.failDown = true;
    const logged: string[] = [];
    const original = console.error;
    console.error = (...parts: unknown[]) => void logged.push(parts.join(' '));
    const response = await upload().finally(() => {
      console.error = original;
    });
    expect(response.status).toBe(503);
    expect(logged.join('\n')).toContain('Connection is closed.');
    expect(logged.join('\n')).toContain('The audit row was refused.');
    expect(fake.saved.size).toBe(0);
  });
});

describe('reading records', () => {
  it('limits list and detail requests together, so reads cannot fill the audit log', async () => {
    const limited = await startApi({ accounts: fake.accounts, readRateLimitMax: 2 });
    const statuses: number[] = [];
    for (const path of ['', `/${randomUUID()}`, `/${randomUUID()}`]) {
      const response = await fetch(`${limited.url}/verifications${path}`, {
        headers: { authorization },
      });
      statuses.push(response.status);
    }
    await limited.stop();
    expect(statuses).toEqual([200, 404, 429]);
  });
});
