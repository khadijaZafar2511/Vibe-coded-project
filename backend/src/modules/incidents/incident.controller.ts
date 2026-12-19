import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../utils/errors.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import type { CreateIncidentInput, ListIncidentsQuery } from './incident.validator.js';
import { createIncident, getIncidentById, listIncidents } from './incident.service.js';
import {
  findDuplicateCandidates,
  getIncidentStats,
  overridePriority,
  reviewDuplicate,
} from './incident.service.js';

export const createIncidentController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const incident = await createIncident(req.body as CreateIncidentInput, req.user);
  return sendSuccess(res, 201, 'Incident report submitted successfully', { incident });
});

export const listIncidentsController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const query = req.query as unknown as ListIncidentsQuery;
  const result = await listIncidents(req.user, query);
  return sendSuccess(
    res,
    200,
    'Incidents retrieved successfully',
    { incidents: result.incidents },
    {
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
      totalPages: result.totalPages,
    },
  );
});

export const getIncidentController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const incident = await getIncidentById(req.params.id, req.user);
  return sendSuccess(res, 200, 'Incident retrieved successfully', { incident });
});

export const getIncidentStatsController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const stats = await getIncidentStats(req.user);
  return sendSuccess(res, 200, 'Incident statistics retrieved successfully', { stats });
});

export const findDuplicateCandidatesController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const candidates = await findDuplicateCandidates(req.params.id, req.user);
    return sendSuccess(res, 200, 'Duplicate candidates retrieved successfully', {
      candidates,
    });
  },
);

export const confirmDuplicateController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const incident = await reviewDuplicate(
      req.params.id,
      req.body.candidateId,
      'confirmed',
      req.user,
    );
    return sendSuccess(res, 200, 'Duplicate confirmed successfully', { incident });
  },
);

export const rejectDuplicateController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const incident = await reviewDuplicate(
      req.params.id,
      req.body.candidateId,
      'rejected',
      req.user,
    );
    return sendSuccess(res, 200, 'Duplicate rejected successfully', { incident });
  },
);

export const overridePriorityController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const incident = await overridePriority(
      req.params.id,
      req.body.score,
      req.body.reason,
      req.user,
    );
    return sendSuccess(res, 200, 'Priority override recorded successfully', { incident });
  },
);
