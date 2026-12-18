import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';
import { ValidationError } from '../utils/errors.js';

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const fieldErrors: Record<string, string[]> = {};

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const key = `params.${issue.path.join('.') || 'root'}`;
          fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
        }
      } else {
        req.params = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const key = `query.${issue.path.join('.') || 'root'}`;
          fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
        }
      } else {
        req.query = result.data;
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const key = issue.path.join('.') || 'body';
          fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
        }
      } else {
        req.body = result.data;
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      next(new ValidationError('Request validation failed', fieldErrors));
      return;
    }

    next();
  };
}
