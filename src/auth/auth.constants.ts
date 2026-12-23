export const TOKEN_ALGORITHM = 'HS256';
export const TOKEN_ISSUER = 'esign-demo';
export const TOKEN_AUDIENCE = 'esign-demo-api';
export const TOKEN_LIFETIME_SECONDS = 900;
export const TOKEN_REQUIRED_CLAIMS = ['sub', 'exp'];
export const DUMMY_PASSWORD_BYTES = 32;
export const MS_PER_SECOND = 1000;
export const LOGIN_ACTIONS = {
  succeeded: 'LOGIN_SUCCEEDED',
  failed: 'LOGIN_FAILED',
} as const;
