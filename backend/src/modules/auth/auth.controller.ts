import type { CookieOptions, Request, Response } from 'express';
import { getEnv } from '../../config/env.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { UnauthorizedError } from '../../utils/errors.js';
import {
  generateCsrfToken,
  getCurrentUserProfile,
  loginUser,
  registerCitizen,
} from './auth.service.js';
import type { LoginInput, RegisterCitizenInput } from './auth.validator.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getAuthCookieOptions(): CookieOptions {
  const env = getEnv();
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
    maxAge: SEVEN_DAYS_MS,
  };
}

function getCsrfCookieOptions(): CookieOptions {
  const env = getEnv();
  return {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
    maxAge: SEVEN_DAYS_MS,
  };
}

function issueAuthAndCsrfCookies(res: Response, token: string): string {
  const env = getEnv();
  const csrfToken = generateCsrfToken();
  res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
  res.cookie(env.CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());
  return csrfToken;
}

export function issueCsrfController(_req: Request, res: Response): Response {
  const env = getEnv();
  const csrfToken = generateCsrfToken();
  res.cookie(env.CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());
  return sendSuccess(res, 200, 'CSRF token issued', { csrfToken });
}

export const registerController = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as RegisterCitizenInput;
  const { user, token } = await registerCitizen(input);
  issueAuthAndCsrfCookies(res, token);

  return sendSuccess(res, 201, 'Citizen account registered successfully', { user });
});

export const loginController = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as LoginInput;
  const { user, token } = await loginUser(input);
  issueAuthAndCsrfCookies(res, token);

  return sendSuccess(res, 200, 'Signed in successfully', { user });
});

export function logoutController(_req: Request, res: Response): Response {
  const env = getEnv();
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  });
  res.clearCookie(env.CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  });

  return sendSuccess(res, 200, 'Signed out successfully', null);
}

export const meController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const user = await getCurrentUserProfile(req.user.id);
  return sendSuccess(res, 200, 'Current user profile retrieved', { user });
});
