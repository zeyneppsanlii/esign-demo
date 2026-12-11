import { isAbsolute, relative, resolve, sep } from 'node:path';
import { EMPTY_STRING } from '../shared.constants.ts';
import { NULL_CHARACTER, PARENT_SEGMENT } from './cli.constants.ts';
import type { ResolveCommand } from './cli.types.ts';

export function resolveInside({ base, target }: ResolveCommand): string {
  if (target.includes(NULL_CHARACTER)) {
    throw new Error('The path contains an invalid character.');
  }
  const resolved = resolve(base, target);
  const relation = relative(base, resolved);
  const escapes =
    relation === EMPTY_STRING ||
    relation === PARENT_SEGMENT ||
    relation.startsWith(`${PARENT_SEGMENT}${sep}`) ||
    isAbsolute(relation);
  if (escapes) {
    throw new Error('The path must stay inside the working directory.');
  }
  return resolved;
}
