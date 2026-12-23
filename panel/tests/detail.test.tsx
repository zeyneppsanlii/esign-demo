import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.tsx';

const answer = (status: number, body: object = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const summary = {
  id: 'record-1',
  fileName: 'contract.pdf',
  sha256: 'ab'.repeat(32),
  sizeBytes: 67_700,
  status: 'COMPLETED',
  createdAt: '2026-12-23T16:40:00.000Z',
};

const checks = {
  algorithmsAccepted: true,
  byteRangeCoversDocument: true,
  messageDigestMatches: true,
  signatureIsValid: true,
  signingCertificateIsBound: true,
};

const report = {
  valid: true,
  checks,
  certificate: {
    subject: 'O=esign-demo (fake), CN=TEST Signer',
    issuer: 'O=esign-demo (fake), CN=TEST Signer',
    selfSigned: true,
    validFrom: '2026-12-02T20:02:00.000Z',
    validTo: '2999-12-02T20:02:00.000Z',
    serialNumber: '144045813060686443534023486575937802388',
  },
  claimedSigningTime: '2026-12-02T20:05:44.000Z',
  timestamp: 'none',
};

const detail =
  (overrides: object = {}) =>
  () =>
    answer(200, { ...summary, report, ...overrides });

const request = vi.fn<typeof fetch>();
let detailAnswers: (() => Response)[];

beforeEach(() => {
  detailAnswers = [detail()];
  request.mockReset();
  request.mockImplementation((input) => {
    if (input === '/api/auth/login') {
      return Promise.resolve(answer(200, { accessToken: 'fake-token' }));
    }
    if (input === '/api/verifications') {
      return Promise.resolve(answer(200, { items: [summary] }));
    }
    const next = detailAnswers.length > 1 ? detailAnswers.shift() : detailAnswers[0];
    return Promise.resolve((next ?? detail())());
  });
  vi.stubGlobal('fetch', request);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
});

async function signIn(email = 'fake.user@example.com') {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('E-posta'), email);
  await user.type(screen.getByLabelText('Parola'), 'a-long-fake-password');
  await user.click(screen.getByRole('button', { name: 'Giriş yap' }));
  return user;
}

async function open() {
  render(<App />);
  const user = await signIn();
  await user.click(await screen.findByRole('link', { name: 'contract.pdf' }));
  return user;
}

const page = () => document.body.textContent;

describe('record detail', () => {
  it('shows the verdict, what was not verified, the checks and the certificate', async () => {
    await open();
    expect(
      await screen.findByText('İmza geçerli: belge imzalandığından beri değişmemiş'),
    ).toBeTruthy();
    expect(page()).toContain('Sertifika kendinden imzalı. İmzalayanın kimliği doğrulanmadı.');
    expect(screen.getAllByText('Geçti')).toHaveLength(5);
    expect(page()).toContain(report.certificate.serialNumber);
    expect(page()).toContain('İmzalayanın beyanı');
    expect(page()).toContain(summary.sha256);
    expect(screen.getByText('Yok')).toBeTruthy();
    expect(window.location.pathname).toBe('/records/record-1');
    const [url, init] = request.mock.calls.at(-1) ?? [];
    expect(url).toBe('/api/verifications/record-1');
    expect(init?.headers).toEqual({ Authorization: 'Bearer fake-token' });
  });

  it('never calls a failed check valid', async () => {
    detailAnswers = [
      detail({
        report: { ...report, valid: false, checks: { ...checks, messageDigestMatches: false } },
      }),
    ];
    await open();
    expect(
      await screen.findByText('İmza geçersiz: aşağıdaki denetimlerden biri geçmedi'),
    ).toBeTruthy();
    expect(screen.getByText('Geçmedi')).toBeTruthy();
    expect(page()).not.toContain('İmza geçerli');
  });

  it('says that a timestamp was not checked', async () => {
    detailAnswers = [detail({ report: { ...report, timestamp: 'present-not-checked' } })];
    await open();
    expect(await screen.findByText('Var, kontrol edilmedi')).toBeTruthy();
  });

  it('copes with a record stored before the serial number and signing time existed', async () => {
    const certificate = { ...report.certificate, serialNumber: undefined };
    const older = { ...report, certificate, claimedSigningTime: undefined };
    detailAnswers = [detail({ report: older })];
    await open();
    expect(await screen.findAllByText('Bu kayıtta yok')).toHaveLength(2);
  });

  it('waits for a queued record and then shows the result', async () => {
    detailAnswers = [detail({ status: 'QUEUED', report: null }), detail()];
    await open();
    expect(await screen.findByText('Sırada: inceleme henüz bitmedi.')).toBeTruthy();
    expect(await screen.findByText(/İmza geçerli/, {}, { timeout: 5000 })).toBeTruthy();
  }, 10_000);

  it('explains a failed inspection', async () => {
    detailAnswers = [detail({ status: 'FAILED', report: null })];
    await open();
    expect(await screen.findByText(/İncelenemedi/)).toBeTruthy();
    expect(page()).not.toContain('İmza geçerli');
  });

  it('says that there is no such record and offers the way back', async () => {
    detailAnswers = [() => answer(404)];
    const user = await open();
    expect((await screen.findByRole('alert')).textContent).toBe('Böyle bir kaydınız yok.');
    await user.click(screen.getByRole('link', { name: 'Kayıtlarım' }));
    expect(await screen.findByRole('link', { name: 'contract.pdf' })).toBeTruthy();
  });

  it('shows no verdict for a report it does not understand', async () => {
    detailAnswers = [detail({ report: { valid: true } })];
    await open();
    expect((await screen.findByRole('alert')).textContent).toContain('Kayıt alınamadı');
    expect(page()).not.toContain('İmza geçerli');
  });

  it('returns to the same record after signing in again', async () => {
    detailAnswers = [() => answer(401), detail()];
    await open();
    expect((await screen.findByRole('status')).textContent).toContain('Oturumunuz sona erdi');
    await signIn();
    expect(await screen.findByText(/İmza geçerli/)).toBeTruthy();
  });

  it('forgets the record address on sign out', async () => {
    const user = await open();
    await screen.findByText(/İmza geçerli/);
    await user.click(screen.getByRole('button', { name: 'Çıkış yap' }));
    expect(window.location.pathname).toBe('/');
  });

  it('says that the certificate is within its period and revocation was not checked', async () => {
    await open();
    await screen.findByText(/İmza geçerli/);
    expect(page()).toContain('Sertifika bugün süresi içinde.');
    expect(page()).toContain('İptal durumu kontrol edilmedi.');
  });

  it.each([
    [
      { validTo: '2020-01-01T00:00:00.000Z' },
      'Sertifikanın süresi dolmuş. İmza atıldığında geçerli olup olmadığı kanıtlanmadı.',
    ],
    [{ validFrom: '2998-01-01T00:00:00.000Z' }, 'Sertifikanın geçerlilik süresi henüz başlamamış.'],
  ])('warns about the period %o and keeps the integrity verdict', async (period, warning) => {
    detailAnswers = [
      detail({ report: { ...report, certificate: { ...report.certificate, ...period } } }),
    ];
    await open();
    expect(await screen.findByText(warning)).toBeTruthy();
    expect(screen.getByText(/İmza geçerli/)).toBeTruthy();
    expect(page()).not.toContain('bugün süresi içinde');
  });

  it('presents the certificate name as unverified', async () => {
    await open();
    expect(await screen.findByText('Sertifikadaki ad (doğrulanmadı)')).toBeTruthy();
    expect(screen.queryByText('İmzalayan')).toBeNull();
  });

  it('shows an error instead of going blank for a broken date', async () => {
    detailAnswers = [
      detail({
        report: { ...report, certificate: { ...report.certificate, validTo: 'tomorrow' } },
      }),
    ];
    await open();
    expect((await screen.findByRole('alert')).textContent).toContain('Kayıt alınamadı');
  });

  it('does not take another account to the record of the expired one', async () => {
    detailAnswers = [() => answer(401), detail()];
    await open();
    await screen.findByRole('status');
    await signIn('other.user@example.com');
    expect(await screen.findByRole('link', { name: 'contract.pdf' })).toBeTruthy();
    expect(window.location.pathname).toBe('/');
  });
});
