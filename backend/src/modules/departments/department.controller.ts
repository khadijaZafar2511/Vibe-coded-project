import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { listActiveDepartments } from './department.service.js';

export const getDepartmentsController = asyncHandler(async (_req: Request, res: Response) => {
  const departments = await listActiveDepartments();
  return sendSuccess(res, 200, 'Active departments retrieved', { departments });
});
