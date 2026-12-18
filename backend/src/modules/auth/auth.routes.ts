import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { authRateLimiter } from '../../middleware/rateLimiter.js';
import { validateRequest } from '../../middleware/validate.js';
import {
  issueCsrfController,
  loginController,
  logoutController,
  meController,
  registerController,
} from './auth.controller.js';
import { loginSchema, registerCitizenSchema } from './auth.validator.js';

export const authRouter = Router();

authRouter.get('/csrf', issueCsrfController);
authRouter.post(
  '/register',
  authRateLimiter,
  validateRequest({ body: registerCitizenSchema }),
  registerController,
);
authRouter.post('/login', authRateLimiter, validateRequest({ body: loginSchema }), loginController);
authRouter.post('/logout', logoutController);
authRouter.get('/me', requireAuth, meController);
