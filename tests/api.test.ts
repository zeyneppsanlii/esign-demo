import { X509Certificate } from 'node:crypto';
import { createSamplePdf } from '../scripts/lib/samplePdf.ts';
import { createTestIdentity } from '../scripts/lib/testIdentity.ts';
import { openApiDocument } from '../src/api/openapi.constants.ts';
import { MAX_PDF_BYTES } from '../src/shared.constants.ts';
import { toPassphrase, toPdfBytes } from '../src/shared.guards.ts';
import type { SigningCredentials } from '../src/shared.types.ts';
import { signPdf } from '../src/signing/signPdf.ts';
import { createTimestampProvider } from '../src/timestamp/timestampProvider.ts';
import { inspectSignedPdf } from './helpers/signedPdfInspector.ts';
import { startApi } from './helpers/apiServer.ts';
import type { RunningApi } from './helpers/apiServer.types.ts';
import { createTestTsa } from './helpers/openSslTsa.ts';
import { startTsaServer } from './helpers/tsaServer.ts';

const passphrase = toPassphrase('api-test-passphrase');

let api: RunningApi;
let credentials: SigningCredentials;
let unsigned: Buffer;
let signed: Buffer;

function postPdf(body: Uint8Array, contentType = 'application/pdf'): Promise<Response> {
  return fetch(`${api.url}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body: new Uint8Array(body),
  });
}

beforeAll(async () => {
  api = await startApi({ rateLimitMax: 1000 });
  const identity = createTestIdentity({ passphrase });
  credentials = { keyPem: identity.keyPem, certPem: identity.certPem, passphrase };
  unsigned = await createSamplePdf();
  signed = await signPdf({ pdf: toPdfBytes(unsigned), credentials });
}, 60_000);

afterAll(async () => {
  await api.stop();
});

describe('GET /health', () => {
  it('answers ok with safe headers', async () => {
    const response = await fetch(`${api.url}/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('x-powered-by')).toBeNull();
    expect(response.headers.get('content-security-policy')).not.toBeNull();
  });
});

describe('POST /verify', () => {
  it('reports a valid signature', async () => {
    const response = await postPdf(signed);
    expect(response.status).toBe(200);
    const body: unknown = await response.json();
    expect(body).toMatchObject({
      valid: true,
      checks: {
        algorithmsAccepted: true,
        byteRangeCoversDocument: true,
        messageDigestMatches: true,
        signatureIsValid: true,
        signingCertificateIsBound: true,
      },
      certificate: { selfSigned: true },
      timestamp: 'none',
    });
    expect(body).toHaveProperty('certificate.validityWhenChecked', 'within');
    expect(body).toHaveProperty('certificate.serialNumber', expect.stringMatching(/^\d+$/));
    expect(body).toHaveProperty('claimedSigningTime', expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/));
    expect(JSON.stringify(body)).toContain('not a qualified electronic signature');
  });

  it('reports a changed document as not valid, still with status 200', async () => {
    const tampered = Buffer.from(signed);
    tampered.writeUInt8(tampered.readUInt8(7) ^ 0x01, 7);
    const body: unknown = await (await postPdf(tampered)).json();
    expect(body).toMatchObject({ valid: false, checks: { messageDigestMatches: false } });
  });

  it('says a timestamp is present but not checked', async () => {
    const tsa = createTestTsa({ keyType: 'rsa' });
    const tsaServer = await startTsaServer({ tsa });
    try {
      const timestamp = createTimestampProvider({
        url: tsaServer.url,
        trust: { certificates: [new X509Certificate(tsa.caPem)] },
      });
      const stamped = await signPdf({ pdf: toPdfBytes(unsigned), credentials, timestamp });
      const body: unknown = await (await postPdf(stamped)).json();
      expect(body).toMatchObject({ valid: true, timestamp: 'present-not-checked' });
    } finally {
      await tsaServer.stop();
      tsa.dispose();
    }
  });

  it('never answers 500 for damaged signatures', async () => {
    const { byteRange, cms } = inspectSignedPdf(signed);
    const first = byteRange[1] + 1;
    const steps = 40;
    const stride = Math.floor((cms.length * 2) / steps);
    const statuses = new Set<number>();
    for (let index = 0; index < steps; index += 1) {
      const damaged = Buffer.from(signed);
      const position = first + index * stride;
      damaged.write(
        damaged.toString('latin1', position, position + 1) === '0' ? '1' : '0',
        position,
      );
      const response = await postPdf(damaged);
      statuses.add(response.status);
      expect(response.headers.get('content-type')).toContain('application/json');
      await response.json();
    }
    expect([...statuses].every((status) => status === 200 || status === 400)).toBe(true);
  });

  it('answers 400 when the certificate dates are damaged', async () => {
    const { byteRange, cms } = inspectSignedPdf(signed);
    const dateStart = cms.toString('latin1').search(/\d{12}Z/);
    const damaged = Buffer.from(signed);
    damaged.write('3939', byteRange[1] + 1 + (dateStart + 2) * 2);
    const response = await postPdf(damaged);
    expect(response.status).toBe(400);
    expect(JSON.stringify(await response.json())).toContain('certificate');
  });

  it('answers 400 for damaged /Contents text', async () => {
    const { byteRange } = inspectSignedPdf(signed);
    const damaged = Buffer.from(signed);
    damaged.write('zz', byteRange[1] + 5);
    const response = await postPdf(damaged);
    expect(response.status).toBe(400);
  });
});

describe('POST /verify: rejected input', () => {
  it('rejects a PDF without a signature', async () => {
    const response = await postPdf(unsigned);
    expect(response.status).toBe(400);
    const body: unknown = await response.json();
    expect(body).toMatchObject({ error: { code: 'invalid_input' } });
    expect(JSON.stringify(body)).toContain('no signature');
  });

  it('detects a non-PDF by content', async () => {
    const response = await postPdf(Buffer.from('plain text, not a pdf'));
    expect(response.status).toBe(400);
    expect(JSON.stringify(await response.json())).toContain('not a PDF');
  });

  it('rejects an empty body', async () => {
    const response = await postPdf(Buffer.alloc(0));
    expect(response.status).toBe(400);
  });

  it('rejects another content type', async () => {
    const response = await postPdf(signed, 'text/plain');
    expect(response.status).toBe(415);
    expect(await response.json()).toMatchObject({ error: { code: 'unsupported_media_type' } });
  });

  it('rejects a body over the size limit', async () => {
    const huge = Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(MAX_PDF_BYTES)]);
    const response = await postPdf(huge);
    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ error: { code: 'payload_too_large' } });
  });

  it('answers 404 as JSON for unknown addresses', async () => {
    const response = await fetch(`${api.url}/nope`);
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: { code: 'not_found' } });
  });

  it('does not leak internals in errors', async () => {
    const texts = await Promise.all(
      [Buffer.from('nope'), unsigned, Buffer.alloc(0)].map(async (body) =>
        (await postPdf(body)).text(),
      ),
    );
    for (const text of texts) {
      expect(text).not.toMatch(/node_modules|\.ts:|\n\s+at /);
    }
  });
});

describe('rate limit', () => {
  it('answers 429 after too many verify requests and keeps /health open', async () => {
    const limited = await startApi({ rateLimitMax: 3 });
    try {
      const statuses: number[] = [];
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const response = await fetch(`${limited.url}/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/pdf' },
          body: new Uint8Array(signed),
        });
        statuses.push(response.status);
        if (response.status === 429) {
          expect(await response.json()).toMatchObject({ error: { code: 'rate_limited' } });
        }
      }
      expect(statuses).toEqual([200, 200, 200, 429]);
      expect((await fetch(`${limited.url}/health`)).status).toBe(200);
    } finally {
      await limited.stop();
    }
  });
});

describe('Swagger and OpenAPI', () => {
  it('serves the OpenAPI document', async () => {
    const response = await fetch(`${api.url}/openapi.json`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(JSON.parse(JSON.stringify(openApiDocument)));
    expect(openApiDocument.openapi).toMatch(/^3\./);
    expect(openApiDocument.info.description).toContain('not a qualified electronic signature');
  });

  it('serves the Swagger UI page and its scripts', async () => {
    const page = await fetch(`${api.url}/docs/`);
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('swagger-ui');
    expect((await fetch(`${api.url}/docs/swagger-ui-init.js`)).status).toBe(200);
  });

  it('documents every route, and every answer stays inside the documented statuses', async () => {
    for (const [path, operations] of Object.entries(openApiDocument.paths)) {
      for (const [method, operation] of Object.entries(operations)) {
        const response = await fetch(`${api.url}${path}`, { method: method.toUpperCase() });
        expect(Object.keys(operation.responses)).toContain(String(response.status));
        await response.text();
      }
    }
    expect(Object.keys(openApiDocument.paths).sort()).toEqual(['/health', '/verify']);
  });
});
