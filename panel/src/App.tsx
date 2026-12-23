import { useState } from 'react';
import { APP_TEXT } from './app.constants.ts';
import type { Session } from './auth/auth.types.ts';
import { AuthScreen } from './auth/AuthScreen.tsx';
import { SignedIn } from './auth/SignedIn.tsx';

export function App() {
  const [session, setSession] = useState<Session>();
  return (
    <>
      <header className="masthead">
        <h1>{APP_TEXT.title}</h1>
      </header>
      <main className="page">
        <p>{APP_TEXT.intro}</p>
        {session ? (
          <SignedIn
            session={session}
            onSignOut={() => {
              setSession(undefined);
            }}
          />
        ) : (
          <AuthScreen onSignedIn={setSession} />
        )}
      </main>
      <footer className="page notice">{APP_TEXT.notice}</footer>
    </>
  );
}
