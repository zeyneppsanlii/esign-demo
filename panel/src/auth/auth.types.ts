import type { AUTH_MODE } from './auth.constants.ts';

export type AccessToken = string & { readonly brand: 'AccessToken' };

export type AuthMode = (typeof AUTH_MODE)[keyof typeof AUTH_MODE];

export interface Credentials {
  email: string;
  password: string;
}

export interface Session {
  email: string;
  token: AccessToken;
}

export type AuthResult = { session: Session } | { message: string };

export type CredentialErrors = Partial<Credentials>;

export interface AuthScreenProps {
  onSignedIn: (session: Session) => void;
}

export interface SignedInProps {
  session: Session;
  onSignOut: () => void;
}

export interface FieldProps {
  name: keyof Credentials;
  label: string;
  type: string;
  autoComplete: string;
}

export interface ValidateCommand {
  mode: AuthMode;
  values: Credentials;
}

export interface PostCommand {
  path: string;
  credentials: Credentials;
}
