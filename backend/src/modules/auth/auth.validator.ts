import { z } from 'zod';

/**
 * Strict schema prevents mass assignment or role escalation.
 * Public registration is restricted to Citizens only.
 */
export const registerCitizenSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters'),
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters'),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  })
  .strict();

export type RegisterCitizenInput = z.infer<typeof registerCitizenSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
