import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.tsx';

const EMAIL = 'fake.user@example.com';
const PASSWORD = 'a-long-fake-password';

const answer = (status: number, body: object = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const request = vi.fn<typeof fetch>();
const calledPaths = () =>
  request.mock.calls
    .map(([input]) => input)
    .filter((input) => typeof input === 'string' && input.startsWith('/api/auth/'));

beforeEach(() => {
  request.mockReset();
  request.mockImplementation(() => Promise.resolve(answer(200, { items: [] })));
  vi.stubGlobal('fetch', request);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function fill({ email = EMAIL, password = PASSWORD, submit = 'Giriş yap' } = {}) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('E-posta'), email);
  await user.type(screen.getByLabelText('Parola'), password);
  await user.click(screen.getByRole('button', { name: submit }));
  return user;
}

async function openRegistration() {
  await userEvent.setup().click(screen.getByRole('button', { name: 'Hesabın yok mu? Kayıt ol' }));
}

const token = () => answer(200, { accessToken: 'fake-token', tokenType: 'Bearer', expiresIn: 900 });

describe('sign in', () => {
  it('explains missing fields and sends nothing', async () => {
    render(<App />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Giriş yap' }));
    expect(await screen.findByText('Geçerli bir e-posta adresi yazın.')).toBeTruthy();
    expect(screen.getByText('Parolanızı yazın.')).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
  });

  it('signs in, keeps the token out of browser storage and signs out again', async () => {
    request.mockResolvedValueOnce(token());
    render(<App />);
    const user = await fill();
    expect(await screen.findByText(EMAIL)).toBeTruthy();
    expect(calledPaths()).toEqual(['/api/auth/login']);
    expect(request.mock.calls[0]?.[1]?.body).toBe(
      JSON.stringify({ email: EMAIL, password: PASSWORD }),
    );
    expect(screen.queryByLabelText('Parola')).toBeNull();
    expect([window.localStorage.length, window.sessionStorage.length, document.cookie]).toEqual([
      0,
      0,
      '',
    ]);
    await user.click(screen.getByRole('button', { name: 'Çıkış yap' }));
    expect(screen.getByLabelText('Parola')).toBeTruthy();
  });

  it.each([
    [401, 'E-posta ya da parola yanlış.'],
    [429, 'Çok fazla deneme yaptınız. Bir dakika sonra yeniden deneyin.'],
    [500, 'İşlem yapılamadı. Sunucunun çalıştığını kontrol edip yeniden deneyin.'],
  ])('explains a %i answer', async (status, message) => {
    request.mockResolvedValueOnce(answer(status));
    render(<App />);
    await fill();
    expect((await screen.findByRole('alert')).textContent).toBe(message);
  });

  it('does not sign in when the answer has no token', async () => {
    request.mockResolvedValueOnce(answer(200, { something: 'else' }));
    render(<App />);
    await fill();
    expect((await screen.findByRole('alert')).textContent).toContain('İşlem yapılamadı');
  });

  it('explains a network failure', async () => {
    request.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    render(<App />);
    await fill();
    expect((await screen.findByRole('alert')).textContent).toContain('İşlem yapılamadı');
  });
});

describe('registration', () => {
  it('asks for a password of 12 to 128 characters', async () => {
    render(<App />);
    await openRegistration();
    await fill({ password: 'short', submit: 'Kayıt ol' });
    expect(await screen.findByText('Parola 12 ile 128 karakter arasında olmalı.')).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
  });

  it('registers and then signs in', async () => {
    request.mockResolvedValueOnce(answer(201, { id: 'fake', email: EMAIL }));
    request.mockResolvedValueOnce(token());
    render(<App />);
    await openRegistration();
    await fill({ submit: 'Kayıt ol' });
    expect(await screen.findByText(EMAIL)).toBeTruthy();
    expect(calledPaths()).toEqual(['/api/auth/register', '/api/auth/login']);
  });

  it('says that the address is taken', async () => {
    request.mockResolvedValueOnce(answer(409));
    render(<App />);
    await openRegistration();
    await fill({ submit: 'Kayıt ol' });
    expect((await screen.findByRole('alert')).textContent).toBe('Bu e-posta adresi zaten kayıtlı.');
  });
});
