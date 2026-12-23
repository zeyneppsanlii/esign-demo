import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.tsx';

const answer = (status: number, body: object = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const record = (overrides: object = {}) => ({
  id: 'record-1',
  fileName: 'contract.pdf',
  sha256: 'a'.repeat(64),
  sizeBytes: 67_700,
  status: 'COMPLETED',
  createdAt: '2026-12-23T16:40:00.000Z',
  ...overrides,
});

const request = vi.fn<typeof fetch>();
let listAnswers: (() => Response)[];
let uploadAnswer: () => Response;

const items =
  (...records: object[]) =>
  () =>
    answer(200, { items: records });
const address = (input: unknown) => (typeof input === 'string' ? input : '');
const uploads = () => request.mock.calls.filter(([url]) => address(url).includes('?fileName='));

beforeEach(() => {
  listAnswers = [items()];
  uploadAnswer = () => answer(202, { id: 'record-2', status: 'QUEUED' });
  request.mockReset();
  request.mockImplementation((input, init) => {
    const url = address(input);
    if (url === '/api/auth/login') {
      return Promise.resolve(answer(200, { accessToken: 'fake-token' }));
    }
    if (init?.method === 'POST') {
      return Promise.resolve(uploadAnswer());
    }
    const next = listAnswers.length > 1 ? listAnswers.shift() : listAnswers[0];
    return Promise.resolve((next ?? items())());
  });
  vi.stubGlobal('fetch', request);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function signIn(email = 'fake.user@example.com') {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('E-posta'), email);
  await user.type(screen.getByLabelText('Parola'), 'a-long-fake-password');
  await user.click(screen.getByRole('button', { name: 'Giriş yap' }));
  return user;
}

async function start() {
  render(<App />);
  return signIn();
}

async function upload(user: ReturnType<typeof userEvent.setup>, file?: File) {
  if (file) {
    await user.upload(await screen.findByLabelText('PDF dosyası'), file);
  }
  await user.click(await screen.findByRole('button', { name: 'PDF yükle' }));
}

const pdf = (name = 'contract.pdf', bytes = 10) =>
  new File([new Uint8Array(bytes)], name, { type: 'application/pdf' });

describe('record list', () => {
  it('says so when there are no records and sends the token', async () => {
    await start();
    expect(await screen.findByText('Henüz kaydınız yok.')).toBeTruthy();
    const [, init] = request.mock.calls.find(([url]) => url === '/api/verifications') ?? [];
    expect(init?.headers).toEqual({ Authorization: 'Bearer fake-token' });
  });

  it('shows name, size and state without calling a finished check valid', async () => {
    listAnswers = [
      items(record(), record({ id: 'record-3', fileName: 'broken.pdf', status: 'FAILED' })),
    ];
    await start();
    const rows = await screen.findAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(within(rows[1] as HTMLElement).getByText('contract.pdf')).toBeTruthy();
    expect(rows[1]?.textContent).toContain('66,1 KB');
    expect(rows[1]?.textContent).toContain('İncelendi');
    expect(rows[2]?.textContent).toContain('İncelenemedi');
    expect(document.body.textContent).not.toContain('Geçerli');
  });

  it('refreshes by itself while a record is waiting', async () => {
    listAnswers = [items(record({ status: 'QUEUED' })), items(record())];
    await start();
    expect(await screen.findByText('Sırada')).toBeTruthy();
    expect(await screen.findByText('İncelendi', {}, { timeout: 5000 })).toBeTruthy();
  }, 10_000);

  it('explains a failed list request', async () => {
    listAnswers = [() => answer(500)];
    await start();
    expect((await screen.findByRole('alert')).textContent).toContain('Kayıtlar alınamadı');
  });

  it('does not treat an unexpected answer as an empty list', async () => {
    listAnswers = [() => answer(200, { items: [{ id: 1 }] })];
    await start();
    expect((await screen.findByRole('alert')).textContent).toContain('Kayıtlar alınamadı');
  });

  it('returns to sign in when the token has expired', async () => {
    listAnswers = [() => answer(401)];
    await start();
    expect((await screen.findByRole('status')).textContent).toBe(
      'Oturumunuz sona erdi. Yeniden giriş yapın.',
    );
    expect(screen.getByLabelText('Parola')).toBeTruthy();
  });

  it('keeps nothing of one user for the next', async () => {
    listAnswers = [items(record()), () => answer(500)];
    const user = await start();
    expect(await screen.findByText('contract.pdf')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Çıkış yap' }));
    await signIn('other.user@example.com');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByText('contract.pdf')).toBeNull();
  });
});

describe('old sessions and failures', () => {
  it('does not sign the next user out when a late answer of the previous one expires', async () => {
    let release: (response: Response) => void = () => undefined;
    const late = new Promise<Response>((resolve) => {
      release = resolve;
    });
    const usual = request.getMockImplementation();
    request.mockImplementation((input, init) =>
      address(input).includes('?fileName=')
        ? late
        : (usual?.(input, init) ?? Promise.resolve(answer(500))),
    );
    const user = await start();
    await upload(user, pdf());
    await user.click(screen.getByRole('button', { name: 'Çıkış yap' }));
    await signIn('other.user@example.com');
    release(answer(401));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.getByText('other.user@example.com')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('stops asking after a failed refresh', async () => {
    listAnswers = [items(record({ status: 'QUEUED' })), () => answer(429)];
    await start();
    await screen.findByRole('alert', {}, { timeout: 5000 });
    const asked = request.mock.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 3500));
    expect(request.mock.calls.length).toBe(asked);
  }, 12_000);

  it('shows an error instead of going blank for a broken date', async () => {
    listAnswers = [items(record({ createdAt: 'yesterday' }))];
    await start();
    expect((await screen.findByRole('alert')).textContent).toContain('Kayıtlar alınamadı');
  });
});

describe('upload', () => {
  it('sends the chosen file and reloads the list', async () => {
    listAnswers = [items(), items(record({ fileName: 'my file.pdf', status: 'QUEUED' }))];
    const user = await start();
    const file = pdf('my file.pdf');
    await upload(user, file);
    expect(await screen.findByText('Sırada')).toBeTruthy();
    const [[url, init] = []] = uploads();
    expect(url).toBe('/api/verifications?fileName=my%20file.pdf');
    expect(init?.body).toBe(file);
    expect(init?.headers).toEqual({
      Authorization: 'Bearer fake-token',
      'Content-Type': 'application/pdf',
    });
  });

  it('asks for a file before sending', async () => {
    const user = await start();
    await upload(user);
    expect((await screen.findByRole('alert')).textContent).toBe('Bir PDF dosyası seçin.');
    expect(uploads()).toHaveLength(0);
  });

  it('refuses a file over 10 MiB before sending', async () => {
    const user = await start();
    await upload(user, pdf('big.pdf', 10 * 1024 * 1024 + 1));
    expect((await screen.findByRole('alert')).textContent).toBe('Dosya 10 MiB sınırından büyük.');
    expect(uploads()).toHaveLength(0);
  });

  it.each([
    [400, 'Dosya kabul edilmedi. PDF olduğundan emin olun.'],
    [429, 'Çok fazla istek gönderdiniz. Bir dakika sonra yeniden deneyin.'],
    [503, 'Kuyruk şu anda kullanılamıyor. Daha sonra yeniden deneyin.'],
  ])('explains a %i answer', async (status, message) => {
    uploadAnswer = () => answer(status);
    const user = await start();
    await upload(user, pdf());
    expect((await screen.findByRole('alert')).textContent).toBe(message);
  });

  const drop = (...files: File[]) =>
    fireEvent.drop(screen.getByTestId('drop-area'), { dataTransfer: { files } });

  it('takes a file dropped on the area and shows its name', async () => {
    const user = await start();
    await screen.findByLabelText('PDF dosyası');
    const file = pdf('dropped.pdf');
    drop(file);
    expect(screen.getByText('dropped.pdf')).toBeTruthy();
    await upload(user);
    const [[, init] = []] = uploads();
    expect(init?.body).toBe(file);
  });

  it('takes one file at a time', async () => {
    await start();
    await screen.findByLabelText('PDF dosyası');
    drop(pdf('one.pdf'), pdf('two.pdf'));
    expect((await screen.findByRole('alert')).textContent).toBe('Tek bir dosya bırakın.');
    expect(screen.queryByText('one.pdf')).toBeNull();
  });

  it('does not let a file dropped beside the area replace the page', async () => {
    await start();
    await screen.findByLabelText('PDF dosyası');
    expect(fireEvent.dragOver(window)).toBe(false);
    expect(fireEvent.drop(window)).toBe(false);
  });
});
