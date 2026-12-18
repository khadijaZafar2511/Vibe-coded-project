import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';

describe('Environment configuration validation', () => {
  it('accepts valid development configuration', () => {
    const env = parseEnv({
      NODE_ENV: 'development',
      PORT: '5000',
      FRONTEND_ORIGIN: 'http://localhost:5173',
      MONGODB_URI: 'mongodb://localhost:27017/civicpulse',
      JWT_SECRET: 'a-very-secure-jwt-secret-at-least-32-chars',
    });

    expect(env.PORT).toBe(5000);
    expect(env.COOKIE_SAME_SITE).toBe('lax');
    expect(env.COOKIE_SECURE).toBe(false);
  });

  it('rejects short JWT_SECRET values', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'development',
        MONGODB_URI: 'mongodb://localhost:27017/civicpulse',
        JWT_SECRET: 'too-short',
      }),
    ).toThrow(/JWT_SECRET/);
  });

  it('requires MONGODB_URI outside test mode', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        JWT_SECRET: 'a-very-secure-jwt-secret-at-least-32-chars',
      }),
    ).toThrow(/MONGODB_URI/);
  });

  it('rejects COOKIE_SAME_SITE=none when COOKIE_SECURE=false', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'development',
        MONGODB_URI: 'mongodb://localhost:27017/civicpulse',
        JWT_SECRET: 'a-very-secure-jwt-secret-at-least-32-chars',
        COOKIE_SAME_SITE: 'none',
        COOKIE_SECURE: 'false',
      }),
    ).toThrow(/COOKIE_SECURE/);
  });
});
