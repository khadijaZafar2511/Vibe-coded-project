import type { AuthUser, LoginPayload, RegisterCitizenPayload } from '@/types/auth';
import { apiRequest } from './apiClient';

export async function ensureCsrfCookie(): Promise<string> {
  const res = await apiRequest<{ csrfToken: string }>('/auth/csrf');
  return res.data.csrfToken;
}

export async function registerCitizen(payload: RegisterCitizenPayload): Promise<AuthUser> {
  const res = await apiRequest<{ user: AuthUser }>('/auth/register', {
    method: 'POST',
    body: payload,
  });
  return res.data.user;
}

export async function login(payload: LoginPayload): Promise<AuthUser> {
  const res = await apiRequest<{ user: AuthUser }>('/auth/login', {
    method: 'POST',
    body: payload,
  });
  return res.data.user;
}

export async function logout(): Promise<void> {
  await ensureCsrfCookie();
  await apiRequest<null>('/auth/logout', {
    method: 'POST',
  });
}

export async function getCurrentUser(): Promise<AuthUser> {
  const res = await apiRequest<{ user: AuthUser }>('/auth/me');
  return res.data.user;
}
