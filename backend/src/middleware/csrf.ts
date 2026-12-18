import type { NextFunction, Request, Response } from 'express';
import { getEnv } from '../config/env.js';
import { ForbiddenError } from '../utils/errors.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const CSRF_EXEMPT_CREDENTIAL_PATHS = new Set(['/auth/login', '/auth/register']);

function normalizePath(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, '') : path;
}

/**
 * Double-submit CSRF protection for cookie-authenticated state-changing requests.
 * Credential-submission endpoints (login, register) authenticate via request body credentials
 * rather than an ambient session cookie and issue fresh auth/CSRF cookies on success, so a
 * stale session cookie must not lock users out of re-authenticating or registering.
 */
export function verifyCsrf(req: Request, _res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (!MUTATING_METHODS.has(method)) {
    next();
    return;
  }

  if (method === 'POST' && CSRF_EXEMPT_CREDENTIAL_PATHS.has(normalizePath(req.path))) {
    next();
    return;
  }

  const env = getEnv();
  const hasSessionCookie = Boolean(req.cookies?.[env.COOKIE_NAME]);
  if (!hasSessionCookie) {
    next();
    return;
  }

  const csrfCookie = req.cookies?.[env.CSRF_COOKIE_NAME];
  const csrfHeader = req.get('x-csrf-token');

  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    next(new ForbiddenError('Invalid or missing CSRF token', 'CSRF_TOKEN_INVALID'));
    return;
  }

  next();
}
