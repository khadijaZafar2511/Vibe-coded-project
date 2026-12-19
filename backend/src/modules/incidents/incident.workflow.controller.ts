import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { UnauthorizedError } from '../../utils/errors.js';
import type {
  AssignIncidentInput,
  ProgressNoteInput,
  ResolutionNoteInput,
  StatusUpdateInput,
  VerificationInput,
  ReasonInput,
} from './incident.workflow.validator.js';
import {
  assignIncident,
  reopenIncident,
  rejectIncident,
  submitProgressNote,
  submitResolution,
  updateIncidentStatus,
  verifyResolution,
} from './incident.workflow.service.js';

function requireUser(req: Request) {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return req.user;
}

export const updateIncidentStatusController = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const incident = await updateIncidentStatus(
    req.params.id,
    req.body as StatusUpdateInput,
    user,
  );
  return sendSuccess(res, 200, 'Incident status updated successfully', { incident });
});

export const assignIncidentController = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const incident = await assignIncident(req.params.id, req.body as AssignIncidentInput, user);
  return sendSuccess(res, 200, 'Incident assignment updated successfully', { incident });
});

export const submitProgressController = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const incident = await submitProgressNote(
    req.params.id,
    req.body as ProgressNoteInput,
    user,
  );
  return sendSuccess(res, 200, 'Progress note submitted successfully', { incident });
});

export const submitResolutionController = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const incident = await submitResolution(
    req.params.id,
    req.body as ResolutionNoteInput,
    user,
  );
  return sendSuccess(res, 200, 'Resolution submitted for verification', { incident });
});

export const verifyResolutionController = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const incident = await verifyResolution(
    req.params.id,
    req.body as VerificationInput,
    user,
  );
  return sendSuccess(res, 200, 'Resolution decision recorded successfully', { incident });
});

export const rejectIncidentController = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const incident = await rejectIncident(req.params.id, req.body as ReasonInput, user);
  return sendSuccess(res, 200, 'Incident rejected successfully', { incident });
});

export const reopenIncidentController = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const incident = await reopenIncident(req.params.id, req.body as ReasonInput, user);
  return sendSuccess(res, 200, 'Incident reopened successfully', { incident });
});
