import { useNavigate } from 'react-router';
import { HOME_ROUTE } from '../records/records.constants.ts';
import { AUTH_TEXT } from './auth.constants.ts';
import type { SignedInProps } from './auth.types.ts';

export function SignedIn({ session, onSignOut }: SignedInProps) {
  const navigate = useNavigate();
  return (
    <p className="account">
      <span>{AUTH_TEXT.signedInAs}</span> <strong>{session.email}</strong>
      <button
        type="button"
        className="link"
        onClick={() => {
          onSignOut();
          void navigate(HOME_ROUTE);
        }}
      >
        {AUTH_TEXT.signOut}
      </button>
    </p>
  );
}
