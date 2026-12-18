import pino from 'pino';
import { getEnv } from './env.js';

const env = process.env.NODE_ENV ?? 'development';

export const logger = pino({
  level: env === 'test' ? 'silent' : env === 'production' ? 'info' : 'debug',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.headers["x-csrf-token"]',
      'res.headers["set-cookie"]',
      'password',
      'passwordHash',
      'token',
      'jwt',
    ],
    censor: '[REDACTED]',
  },
});

export function getSafeLogLevel(): string {
  return getEnv().NODE_ENV === 'production' ? 'info' : 'debug';
}
