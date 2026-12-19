import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/authorize.js';
import { validateRequest } from '../../middleware/validate.js';
import {
  createIncidentController,
  getIncidentController,
  listIncidentsController,
} from './incident.controller.js';
import {
  createIncidentSchema,
  incidentIdParamsSchema,
  listIncidentsQuerySchema,
} from './incident.validator.js';
import {
  assignIncidentController,
  rejectIncidentController,
  reopenIncidentController,
  submitProgressController,
  submitResolutionController,
  updateIncidentStatusController,
  verifyResolutionController,
} from './incident.workflow.controller.js';
import {
  assignIncidentSchema,
  incidentWorkflowIdParamsSchema,
  progressNoteSchema,
  reasonSchema,
  resolutionNoteSchema,
  statusUpdateSchema,
  verificationSchema,
} from './incident.workflow.validator.js';
import {
  confirmDuplicateController,
  findDuplicateCandidatesController,
  getIncidentStatsController,
  overridePriorityController,
  rejectDuplicateController,
} from './incident.controller.js';
import {
  duplicateReviewSchema,
  priorityOverrideSchema,
} from './incident.validator.js';
import { IncidentModel } from './incident.model.js';
import { canUserViewIncident } from './incident.policy.js';
import {
  listEventsForIncident,
  toIncidentEventDto,
} from '../incident-events/incidentEvent.service.js';
import { ForbiddenError, NotFoundError, UnauthorizedError } from '../../utils/errors.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const incidentRouter = Router();

incidentRouter.post(
  '/',
  requireAuth,
  requireRole('citizen'),
  validateRequest({ body: createIncidentSchema }),
  createIncidentController,
);

incidentRouter.get(
  '/',
  requireAuth,
  validateRequest({ query: listIncidentsQuerySchema }),
  listIncidentsController,
);

incidentRouter.get('/stats', requireAuth, getIncidentStatsController);

incidentRouter.get(
  '/:id/events',
  requireAuth,
  validateRequest({ params: incidentIdParamsSchema }),
  asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const incident = await IncidentModel.findById(req.params.id);
    if (!incident) {
      throw new NotFoundError('Incident not found');
    }
    if (!canUserViewIncident(req.user, incident)) {
      throw new ForbiddenError('You do not have permission to access this incident');
    }
    const events = await listEventsForIncident(incident._id);
    return sendSuccess(
      res,
      200,
      'Incident history retrieved successfully',
      { events: events.map((event) => toIncidentEventDto(event, req.user?.role)) },
    );
  }),
);

incidentRouter.get(
  '/:id/candidates',
  requireAuth,
  validateRequest({ params: incidentIdParamsSchema }),
  findDuplicateCandidatesController,
);

incidentRouter.post(
  '/:id/duplicates/confirm',
  requireAuth,
  validateRequest({
    params: incidentIdParamsSchema,
    body: duplicateReviewSchema,
  }),
  confirmDuplicateController,
);

incidentRouter.post(
  '/:id/duplicates/reject',
  requireAuth,
  validateRequest({
    params: incidentIdParamsSchema,
    body: duplicateReviewSchema,
  }),
  rejectDuplicateController,
);

incidentRouter.patch(
  '/:id/priority',
  requireAuth,
  validateRequest({
    params: incidentIdParamsSchema,
    body: priorityOverrideSchema,
  }),
  overridePriorityController,
);

incidentRouter.get(
  '/:id',
  requireAuth,
  validateRequest({ params: incidentIdParamsSchema }),
  getIncidentController,
);

incidentRouter.patch(
  '/:id/status',
  requireAuth,
  validateRequest({
    params: incidentWorkflowIdParamsSchema,
    body: statusUpdateSchema,
  }),
  updateIncidentStatusController,
);

incidentRouter.post(
  '/:id/assign',
  requireAuth,
  validateRequest({
    params: incidentWorkflowIdParamsSchema,
    body: assignIncidentSchema,
  }),
  assignIncidentController,
);

incidentRouter.post(
  '/:id/progress',
  requireAuth,
  validateRequest({
    params: incidentWorkflowIdParamsSchema,
    body: progressNoteSchema,
  }),
  submitProgressController,
);

incidentRouter.post(
  '/:id/resolution',
  requireAuth,
  validateRequest({
    params: incidentWorkflowIdParamsSchema,
    body: resolutionNoteSchema,
  }),
  submitResolutionController,
);

incidentRouter.post(
  '/:id/verification',
  requireAuth,
  validateRequest({
    params: incidentWorkflowIdParamsSchema,
    body: verificationSchema,
  }),
  verifyResolutionController,
);

incidentRouter.post(
  '/:id/rejection',
  requireAuth,
  validateRequest({
    params: incidentWorkflowIdParamsSchema,
    body: reasonSchema,
  }),
  rejectIncidentController,
);

incidentRouter.post(
  '/:id/reopen',
  requireAuth,
  validateRequest({
    params: incidentWorkflowIdParamsSchema,
    body: reasonSchema,
  }),
  reopenIncidentController,
);
