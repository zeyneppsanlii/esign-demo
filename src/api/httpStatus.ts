import { CLIENT_ERROR_FLOOR, SERVER_ERROR_FLOOR } from './api.constants.ts';

export function isClientError(status: number): boolean {
  return status >= CLIENT_ERROR_FLOOR && status < SERVER_ERROR_FLOOR;
}
