import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request, RequestHandler } from 'express';
import { jwtVerify, SignJWT } from 'jose';
import type { Config } from '../config';
import { unauthorized } from '../http/errors';

export const SESSION_COOKIE = 'portfolio_session';

const ISSUER = 'portfolio-api';
const AUDIENCE = 'portfolio-admin';

export interface Session {
  expiresAt: Date;
}

/**
 * Stateless admin sessions: a signed JWT, sent either as an httpOnly cookie
 * (the dashboard) or as `Authorization: Bearer <token>` (scripts, curl).
 */
export class SessionService {
  private readonly key: Uint8Array;

  constructor(private readonly config: Config['auth']) {
    this.key = new TextEncoder().encode(config.jwtSecret);
  }

  /** Constant-time comparison so response timing doesn't leak the password. */
  passwordMatches(candidate: string): boolean {
    const digest = (value: string) => createHash('sha256').update(value).digest();
    return timingSafeEqual(digest(candidate), digest(this.config.adminPassword));
  }

  async issue(): Promise<{ token: string; session: Session }> {
    const expiresAt = new Date(Date.now() + this.config.sessionTtlSeconds * 1000);
    const token = await new SignJWT()
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('admin')
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
      .sign(this.key);
    return { token, session: { expiresAt } };
  }

  /** Returns the session carried by the request, or null if absent/invalid. */
  async fromRequest(req: Request): Promise<Session | null> {
    const token = tokenFrom(req);
    if (!token) return null;
    try {
      const { payload } = await jwtVerify(token, this.key, {
        issuer: ISSUER,
        audience: AUDIENCE,
        algorithms: ['HS256'],
      });
      return payload.exp ? { expiresAt: new Date(payload.exp * 1000) } : null;
    } catch {
      return null;
    }
  }

  /** Middleware for write routes: 401 unless the request carries a valid session. */
  readonly requireAuth: RequestHandler = async (req, _res, next) => {
    if (await this.fromRequest(req)) return next();
    throw unauthorized();
  };
}

function tokenFrom(req: Request): string | undefined {
  const header = req.get('authorization');
  if (header?.startsWith('Bearer ')) return header.slice('Bearer '.length).trim();
  const cookie: unknown = req.cookies?.[SESSION_COOKIE];
  return typeof cookie === 'string' ? cookie : undefined;
}
