import { useState } from 'react';
import { APP_TEXT } from './app.constants.ts';
import type { Session } from './auth/auth.types.ts';
import { AuthScreen } from './auth/AuthScreen.tsx';
import { SignedIn } from './auth/SignedIn.tsx';
import { Records } from './records/Records.tsx';

export function App() {
  const [session, setSession] = useState<Session>();
  const [expired, setExpired] = useState(false);
  return (
    <>
      <header className="masthead">
        <h1>{APP_TEXT.title}</h1>
      </header>
      <main className="page">
        <p>{APP_TEXT.intro}</p>
        {session ? (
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
                setExpired(true);
                setSession(undefined);
              }}
            />
          </>
        ) : (
          <>
            {expired && <p role="status">{APP_TEXT.sessionExpired}</p>}
            <AuthScreen
              onSignedIn={(signedIn) => {
                setExpired(false);
                setSession(signedIn);
              }}
            />
          </>
        )}
      </main>
      <footer className="page notice">{APP_TEXT.notice}</footer>
    </>
  );
}
