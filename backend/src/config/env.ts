import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const booleanStringSchema = z
  .enum(['true', 'false'])
  .optional()
  .transform((val) => (val === undefined ? undefined : val === 'true'));

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),
    MONGODB_URI: z.string().optional().default(''),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
    JWT_EXPIRES_IN: z.string().min(1).default('7d'),
    COOKIE_NAME: z.string().min(1).default('civicpulse_token'),
    CSRF_COOKIE_NAME: z.string().min(1).default('civicpulse_csrf'),
    COOKIE_SECURE: booleanStringSchema,
    COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).optional(),
    DEFAULT_CITY_NAME: z.string().min(1).default('Configurable Metro Area'),
    DEFAULT_MAP_CENTER_LAT: z.coerce.number().min(-90).max(90).default(0),
    DEFAULT_MAP_CENTER_LNG: z.coerce.number().min(-180).max(180).default(0),
    DEFAULT_MAP_ZOOM: z.coerce.number().int().min(1).max(20).default(12),
    DEFAULT_MAP_BOUNDS: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV !== 'test' && !data.MONGODB_URI.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MONGODB_URI'],
        message: 'MONGODB_URI is required outside test environment',
      });
    }

    const effectiveSameSite =
      data.COOKIE_SAME_SITE ?? (data.NODE_ENV === 'production' ? 'none' : 'lax');
    const effectiveSecure = data.COOKIE_SECURE ?? data.NODE_ENV === 'production';

    if (effectiveSameSite === 'none' && !effectiveSecure) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['COOKIE_SECURE'],
        message: 'COOKIE_SECURE must be true when COOKIE_SAME_SITE is "none"',
      });
    }
  });

export type AppEnv = Omit<z.infer<typeof envSchema>, 'COOKIE_SECURE' | 'COOKIE_SAME_SITE'> & {
  COOKIE_SECURE: boolean;
  COOKIE_SAME_SITE: 'lax' | 'strict' | 'none';
};

export function parseEnv(rawEnv: Record<string, string | undefined>): AppEnv {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  const data = result.data;
  return {
    ...data,
    COOKIE_SAME_SITE: data.COOKIE_SAME_SITE ?? (data.NODE_ENV === 'production' ? 'none' : 'lax'),
    COOKIE_SECURE: data.COOKIE_SECURE ?? data.NODE_ENV === 'production',
  };
}

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}

export function resetEnvCacheForTests(): void {
  cachedEnv = null;
}
