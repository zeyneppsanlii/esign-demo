import { AUTH_TEXT } from './auth.constants.ts';
import type { SignedInProps } from './auth.types.ts';

export function SignedIn({ session, onSignOut }: SignedInProps) {
  return (
    <p className="account">
      <span>{AUTH_TEXT.signedInAs}</span> <strong>{session.email}</strong>
      <button type="button" className="link" onClick={onSignOut}>
        {AUTH_TEXT.signOut}
      </button>
    </p>
  );
}
