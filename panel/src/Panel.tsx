import { useState } from 'react';
import { useNavigate } from 'react-router';
import { APP_TEXT } from './app.constants.ts';
import { SignatureScene } from './art/SignatureScene.tsx';
import type { Session } from './auth/auth.types.ts';
import { AuthScreen } from './auth/AuthScreen.tsx';
import { SignedIn } from './auth/SignedIn.tsx';
import { HOME_ROUTE } from './records/records.constants.ts';
import { Records } from './records/Records.tsx';
import { Shell } from './Shell.tsx';

export function Panel() {
  const [session, setSession] = useState<Session>();
  const [expiredEmail, setExpiredEmail] = useState<string>();
  const navigate = useNavigate();

  if (!session) {
    return (
      <Shell>
        {expiredEmail !== undefined && (
          <p role="status" className="banner">
            {APP_TEXT.sessionExpired}
          </p>
        )}
        <div className="welcome">
          <section className="welcome-story">
            <SignatureScene />
            <p>{APP_TEXT.intro}</p>
            <ul>
              {APP_TEXT.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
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
        </div>
      </Shell>
    );
  }
  return (
    <Shell
      account={
        <SignedIn
          session={session}
          onSignOut={() => {
            setSession(undefined);
          }}
        />
      }
    >
      <Records
        key={session.token}
        token={session.token}
        onExpired={() => {
          setExpiredEmail(session.email);
          setSession(undefined);
        }}
      />
    </Shell>
  );
}
