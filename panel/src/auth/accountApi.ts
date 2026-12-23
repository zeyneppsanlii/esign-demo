import {
  AUTH_PATHS,
  CREATED_STATUS,
  FAILURE_MESSAGES,
  JSON_HEADERS,
  POST_METHOD,
  UNKNOWN_FAILURE_MESSAGE,
} from './auth.constants.ts';
import type { AccessToken, AuthResult, Credentials, PostCommand } from './auth.types.ts';

function isAccessToken(value: unknown): value is AccessToken {
  return typeof value === 'string' && value.length > 0;
}

function post({ path, credentials }: PostCommand): Promise<Response | undefined> {
  return fetch(path, {
    method: POST_METHOD,
    headers: JSON_HEADERS,
    body: JSON.stringify(credentials),
  }).catch(() => undefined);
}

function failure(response: Response | undefined): AuthResult {
  const message = response && FAILURE_MESSAGES[response.status];
  return { message: message ?? UNKNOWN_FAILURE_MESSAGE };
}

export async function signIn(credentials: Credentials): Promise<AuthResult> {
  const response = await post({ path: AUTH_PATHS.login, credentials });
  if (!response?.ok) {
    return failure(response);
  }
  const body: unknown = await response.json().catch(() => undefined);
  if (
    typeof body === 'object' &&
    body !== null &&
    'accessToken' in body &&
    isAccessToken(body.accessToken)
  ) {
    return { session: { email: credentials.email, token: body.accessToken } };
  }
  return { message: UNKNOWN_FAILURE_MESSAGE };
}

export async function register(credentials: Credentials): Promise<AuthResult> {
  const response = await post({ path: AUTH_PATHS.register, credentials });
  return response?.status === CREATED_STATUS ? signIn(credentials) : failure(response);
}
