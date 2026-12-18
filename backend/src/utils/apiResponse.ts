import type { Response } from 'express';

export interface ApiSuccessEnvelope<T, M = Record<string, unknown>> {
  success: true;
  message: string;
  data: T;
  meta?: M;
}

export interface ApiErrorEnvelope {
  success: false;
  code: string;
  message: string;
  details?: unknown;
}

export function sendSuccess<T, M = Record<string, unknown>>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
  meta?: M,
): Response<ApiSuccessEnvelope<T, M>> {
  const payload: ApiSuccessEnvelope<T, M> = {
    success: true,
    message,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}
