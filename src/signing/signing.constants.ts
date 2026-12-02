import { KIBIBYTE } from '../shared.constants.ts';

export const TAG_CLASS_CONTEXT_SPECIFIC = 3;
export const DIRECTORY_NAME_TAG_NUMBER = 4;

export const SIGNED_ATTRIBUTES_TYPE = 0;
export const UNSIGNED_ATTRIBUTES_TYPE = 1;
export const SIGNED_DATA_VERSION = 1;
export const SIGNER_INFO_VERSION = 1;

export const SIGNATURE_CAPACITY_BYTES = 32 * KIBIBYTE;
export const SIGNATURE_REASON = 'Test signature (not a qualified electronic signature)';
export const SIGNER_NAME = 'TEST Signer';
export const NO_CONTACT_INFO = '';
export const NO_LOCATION = '';
