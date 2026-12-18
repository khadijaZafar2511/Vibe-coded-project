import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { requireRole } from '../../src/middleware/authorize.js';
import { ForbiddenError, UnauthorizedError } from '../../src/utils/errors.js';

describe('requireRole RBAC middleware', () => {
  it('passes UnauthorizedError when req.user is missing', () => {
    const middleware = requireRole('admin');
    const req = {} as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect((next as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
  });

  it('passes ForbiddenError when role is not allowed', () => {
    const middleware = requireRole('admin');
    const req = {
      user: {
        id: '123',
        name: 'Citizen User',
        email: 'citizen@example.org',
        role: 'citizen',
        departmentId: null,
      },
    } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect((next as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBeInstanceOf(ForbiddenError);
  });

  it('calls next() with no error when role is allowed', () => {
    const middleware = requireRole('admin', 'officer');
    const req = {
      user: {
        id: '456',
        name: 'Officer User',
        email: 'officer@example.org',
        role: 'officer',
        departmentId: 'dept-1',
      },
    } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalledExactlyOnceWith();
  });
});
