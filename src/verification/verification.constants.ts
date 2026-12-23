export const BYTE_RANGE_PATTERN = /\/ByteRange \[(\d+) (\d+) (\d+) (\d+)\s*\]/g;
export const CONTENTS_PATTERN = /^<([0-9a-fA-F]*)>$/;
export const BYTE_RANGE_LENGTH = 4;
export const PADDING_BYTE = 0;
export const SUBJECT_LINE_SEPARATOR = '\n';
export const SUBJECT_JOINER = ', ';
export const SIGNING_TIME_PATTERN =
  /\/M\s*\(D:(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:Z|([+-]\d{2})'(\d{2})'?)/;
export const OBJECT_START = ' obj';
export const OBJECT_END = 'endobj';
export const HEX_PREFIX = '0x';
export const HEX_SERIAL_PATTERN = /^[0-9a-f]+$/i;
export const UTC_DESIGNATOR = 'Z';
export const ISO_UTC_TEMPLATE = '$1-$2-$3T$4:$5:$6Z';
export const ISO_OFFSET_TEMPLATE = '$1-$2-$3T$4:$5:$6$7:$8';
export const CERTIFICATE_VALIDITY = {
  within: 'within',
  expired: 'expired',
  notYetValid: 'not-yet-valid',
} as const;
