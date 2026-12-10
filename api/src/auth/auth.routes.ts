import { loginInput, type LoginResponse, type SessionInfo } from '@portfolio/shared';
import { Router, type CookieOptions } from 'express';
import { rateLimit } from 'express-rate-limit';
import { HttpError, parseOrThrow, unauthorized } from '../http/errors';
import { SESSION_COOKIE, type SessionService } from './session';

export function authRoutes(sessions: SessionService): Router {
  const router = Router();

  // Slow down password guessing: 10 failed attempts per 15 minutes per IP.
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new HttpError(429, 'TOO_MANY_ATTEMPTS', 'Too many sign-in attempts. Try again later.'));
    },
  });

  router.post('/login', loginLimiter, async (req, res) => {
    const { password } = parseOrThrow(loginInput, req.body);
    if (!sessions.passwordMatches(password)) throw unauthorized('Incorrect password');

    const { token, session } = await sessions.issue();
    const cookie: CookieOptions = {
      httpOnly: true,
      // Behind Caddy (TRUST_PROXY=1) req.secure reflects the visitor's HTTPS.
      secure: req.secure,
      sameSite: 'strict',
      path: '/api',
      expires: session.expiresAt,
    };
    res.cookie(SESSION_COOKIE, token, cookie);

    const body: LoginResponse = {
      authenticated: true,
      expiresAt: session.expiresAt.toISOString(),
      token,
    };
    res.json(body);
  });

  router.post('/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE, { path: '/api' });
    res.status(204).end();
  });

  router.get('/session', async (req, res) => {
    const session = await sessions.fromRequest(req);
    const body: SessionInfo = {
      authenticated: session !== null,
      expiresAt: session?.expiresAt.toISOString() ?? null,
    };
    res.set('Cache-Control', 'no-store').json(body);
  });

  return router;
}
