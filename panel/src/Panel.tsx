import { useState } from 'react';
import { useNavigate } from 'react-router';
import { APP_TEXT } from './app.constants.ts';
import type { Session } from './auth/auth.types.ts';
import { AuthScreen } from './auth/AuthScreen.tsx';
import { SignedIn } from './auth/SignedIn.tsx';
import { HOME_ROUTE } from './records/records.constants.ts';
import { Records } from './records/Records.tsx';

export function Panel() {
  const [session, setSession] = useState<Session>();
  const [expiredEmail, setExpiredEmail] = useState<string>();
  const navigate = useNavigate();

  if (!session) {
    return (
      <>
        {expiredEmail !== undefined && <p role="status">{APP_TEXT.sessionExpired}</p>}
        <AuthScreen
          onSignedIn={(signedIn) => {
            const previous = expiredEmail?.toLowerCase();
            if (previous !== undefined && previous !== signedIn.email.toLowerCase()) {
              void navigate(HOME_ROUTE);
            }
            setExpiredEmail(undefined);
            setSession(signedIn);
          }}
        />
      </>
    );
  }
  return (
    <>
      <SignedIn
        session={session}
        onSignOut={() => {
          setSession(undefined);
        }}
      />
      <Records
        key={session.token}
        token={session.token}
        onExpired={() => {
          setExpiredEmail(session.email);
          setSession(undefined);
        }}
      />
    </>
  );
}
