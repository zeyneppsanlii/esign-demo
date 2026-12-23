import {
  AUTH_MODE,
  AUTH_TEXT,
  EMAIL_PATTERN,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
} from './auth.constants.ts';
import type { CredentialErrors, ValidateCommand } from './auth.types.ts';

export function validateCredentials({ mode, values }: ValidateCommand): CredentialErrors {
  const errors: CredentialErrors = {};
  if (!EMAIL_PATTERN.test(values.email)) {
    errors.email = AUTH_TEXT.emailInvalid;
  }
  const { length } = values.password;
  if (mode === AUTH_MODE.register) {
    if (length < MIN_PASSWORD_LENGTH || length > MAX_PASSWORD_LENGTH) {
      errors.password = AUTH_TEXT.passwordRule;
    }
  } else if (length === 0) {
    errors.password = AUTH_TEXT.passwordMissing;
  }
  return errors;
}
