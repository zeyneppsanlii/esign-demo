import { USER_INPUT_ERROR_NAME } from './shared.constants.ts';

export class UserInputError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = USER_INPUT_ERROR_NAME;
  }
}
