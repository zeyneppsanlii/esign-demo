export const AUTH_MODE = { login: 'login', register: 'register' } as const;

export const EMPTY_CREDENTIALS = { email: '', password: '' };

export const EMAIL_PATTERN = /^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+\.[^\s@\p{Cc}]+$/u;
export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;

export const AUTH_PATHS = { login: '/api/auth/login', register: '/api/auth/register' } as const;
export const POST_METHOD = 'POST';
export const JSON_HEADERS = { 'Content-Type': 'application/json' };
export const CREATED_STATUS = 201;

export const AUTH_TEXT = {
  email: 'E-posta',
  password: 'Parola',
  passwordHint: '12 ile 128 karakter arasında.',
  signOut: 'Çıkış yap',
  signedInAs: 'Giriş yapan:',
  emailInvalid: 'Geçerli bir e-posta adresi yazın.',
  passwordMissing: 'Parolanızı yazın.',
  passwordLength: '12 ile 128 karakter arasında olmalı.',
  passwordRule: 'Parola 12 ile 128 karakter arasında olmalı.',
} as const;

export const AUTH_SCREEN_TEXT = {
  login: {
    heading: 'Giriş yap',
    submit: 'Giriş yap',
    toggle: 'Hesabın yok mu? Kayıt ol',
    passwordAutoComplete: 'current-password',
  },
  register: {
    heading: 'Hesap oluştur',
    submit: 'Kayıt ol',
    toggle: 'Hesabın var mı? Giriş yap',
    passwordAutoComplete: 'new-password',
  },
} as const;

export const FAILURE_MESSAGES: Readonly<Record<number, string>> = {
  400: 'E-posta ya da parola kabul edilmedi.',
  401: 'E-posta ya da parola yanlış.',
  409: 'Bu e-posta adresi zaten kayıtlı.',
  429: 'Çok fazla deneme yaptınız. Bir dakika sonra yeniden deneyin.',
};
export const UNKNOWN_FAILURE_MESSAGE =
  'İşlem yapılamadı. Sunucunun çalıştığını kontrol edip yeniden deneyin.';
