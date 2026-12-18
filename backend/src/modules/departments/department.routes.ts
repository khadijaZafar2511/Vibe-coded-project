import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { getDepartmentsController } from './department.controller.js';

export const departmentRouter = Router();

departmentRouter.get('/', requireAuth, getDepartmentsController);
