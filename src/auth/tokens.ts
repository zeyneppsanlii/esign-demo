import { errors, jwtVerify, SignJWT } from 'jose';
import { toUserId } from '../shared.guards.ts';
import type { JwtSecret } from '../shared.types.ts';
import {
  MS_PER_SECOND,
  TOKEN_ALGORITHM,
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
  TOKEN_LIFETIME_SECONDS,
  TOKEN_REQUIRED_CLAIMS,
} from './auth.constants.ts';
import type { TokenService } from './auth.types.ts';

function rejectInvalidToken(error: unknown): undefined {
  if (error instanceof errors.JOSEError) {
    return undefined;
  }
  throw error;
}

export function createTokenService(secret: JwtSecret): TokenService {
  const key = new TextEncoder().encode(secret);
  return {
    issue: (userId) => {
      const issuedAt = Math.floor(Date.now() / MS_PER_SECOND);
      return new SignJWT()
        .setProtectedHeader({ alg: TOKEN_ALGORITHM })
        .setSubject(userId)
        .setIssuer(TOKEN_ISSUER)
        .setAudience(TOKEN_AUDIENCE)
        .setIssuedAt(issuedAt)
        .setExpirationTime(issuedAt + TOKEN_LIFETIME_SECONDS)
        .sign(key);
    },
    read: async (token) => {
      const verified = await jwtVerify(token, key, {
        algorithms: [TOKEN_ALGORITHM],
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
        requiredClaims: TOKEN_REQUIRED_CLAIMS,
      }).catch(rejectInvalidToken);
      const subject = verified?.payload.sub;
      return subject === undefined ? undefined : toUserId(subject);
    },
  };
}
