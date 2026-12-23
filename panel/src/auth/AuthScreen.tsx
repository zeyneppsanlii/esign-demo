import { Form, Formik } from 'formik';
import { useState } from 'react';
import { register, signIn } from './accountApi.ts';
import { AUTH_MODE, AUTH_SCREEN_TEXT, AUTH_TEXT, EMPTY_CREDENTIALS } from './auth.constants.ts';
import type { AuthMode, AuthScreenProps } from './auth.types.ts';
import { CredentialField } from './CredentialField.tsx';
import { validateCredentials } from './validateCredentials.ts';

export function AuthScreen({ onSignedIn }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>(AUTH_MODE.login);
  const text = AUTH_SCREEN_TEXT[mode];
  const isRegistration = mode === AUTH_MODE.register;

  return (
    <section className="card auth">
      <h2>{text.heading}</h2>
      <Formik
        key={mode}
        initialValues={EMPTY_CREDENTIALS}
        validate={(values) => validateCredentials({ mode, values })}
        onSubmit={async (values, { setStatus }) => {
          setStatus(undefined);
          const result = await (isRegistration ? register(values) : signIn(values));
          if ('session' in result) {
            onSignedIn(result.session);
          } else {
            setStatus(result.message);
          }
        }}
      >
        {({ isSubmitting, status }) => (
          <Form noValidate>
            <CredentialField
              name="email"
              label={AUTH_TEXT.email}
              type="email"
              autoComplete="email"
            />
            <CredentialField
              name="password"
              label={AUTH_TEXT.password}
              type="password"
              autoComplete={text.passwordAutoComplete}
            />
            {isRegistration && <p className="hint">{AUTH_TEXT.passwordHint}</p>}
            {typeof status === 'string' && (
              <p role="alert" className="error">
                {status}
              </p>
            )}
            <button type="submit" className="primary" disabled={isSubmitting}>
              {text.submit}
            </button>
          </Form>
        )}
      </Formik>
      <button
        type="button"
        className="link"
        onClick={() => {
          setMode(isRegistration ? AUTH_MODE.login : AUTH_MODE.register);
        }}
      >
        {text.toggle}
      </button>
    </section>
  );
}
