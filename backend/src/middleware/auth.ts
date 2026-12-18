import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { UserModel } from '../modules/users/user.model.js';
import type { UserRole } from '../types/common.js';
import { UnauthorizedError } from '../utils/errors.js';

interface JwtPayload {
  sub: string;
  role: UserRole;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const env = getEnv();
    const token = req.cookies?.[env.COOKIE_NAME] as string | undefined;

    if (!token) {
      next(new UnauthorizedError('Authentication cookie is missing'));
      return;
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!decoded.sub) {
      next(new UnauthorizedError('Invalid authentication token'));
      return;
    }

    const user = await UserModel.findById(decoded.sub).select('name email role departmentId isActive');
    if (!user || !user.isActive) {
      next(new UnauthorizedError('Account is inactive or no longer exists'));
      return;
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      departmentId: user.departmentId ? user.departmentId.toString() : null,
    };

    next();
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError || err instanceof jwt.TokenExpiredError) {
      next(new UnauthorizedError('Session is invalid or has expired'));
      return;
    }
    next(err);
  }
}
