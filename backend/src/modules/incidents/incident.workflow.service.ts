import mongoose, { type ClientSession } from 'mongoose';
import { logger } from '../../config/logger.js';
import { DepartmentModel } from '../departments/department.model.js';
import { recordIncidentEvent } from '../incident-events/incidentEvent.service.js';
import { UserModel, type UserDocument } from '../users/user.model.js';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import type { AuthenticatedUser } from '../../types/common.js';
import { toIncidentDto, type IncidentDto } from './incident.dto.js';
import { IncidentModel, type IncidentDocument } from './incident.model.js';
import { canOfficerActOnIncident } from './incident.policy.js';
import type {
  AssignIncidentInput,
  ProgressNoteInput,
  ResolutionNoteInput,
  StatusUpdateInput,
  VerificationInput,
  ReasonInput,
} from './incident.workflow.validator.js';

interface MutationSnapshot<T> {
  incident: IncidentDocument;
  result: T;
}

function effectiveWorkflowRevision(current: number | undefined): number {
  return typeof current === 'number' &&
    Number.isSafeInteger(current) &&
    current >= 0
    ? current
    : 0;
}

function workflowRevisionFilter(revision: number): Record<string, unknown> {
  if (revision === 0) {
    return {
      $or: [
        { workflowRevision: 0 },
        { workflowRevision: { $exists: false } },
      ],
    };
  }
  return { workflowRevision: revision };
}

async function compensateWorkflowState(
  filter: Record<string, unknown>,
  update: Record<string, unknown>,
): Promise<void> {
  const result = await IncidentModel.updateOne(filter, update, { runValidators: true });
  if (result.matchedCount !== 1) {
    throw new AppError(
      409,
      'COMPENSATION_SKIPPED',
      'Incident changed again; compensation was not applied',
    );
  }
}

function buildVerifiedResolutionHistory(
  existingHistory: IncidentDocument['resolutionHistory'],
  currentResolution: IncidentDocument['resolution'],
  verificationStatus: 'approved' | 'rejected',
  verifiedBy: string,
  verifiedAt: Date,
  verificationNote: string | null,
): IncidentDocument['resolutionHistory'] {
  const submissionId = currentResolution.submissionId;
  if (
    !submissionId ||
    !currentResolution.submittedBy ||
    !currentResolution.submittedAt ||
    !currentResolution.officerNote
  ) {
    return existingHistory;
  }
  const submittedBy = currentResolution.submittedBy;
  const submittedAt = currentResolution.submittedAt;
  const officerNote = currentResolution.officerNote;

  const existingIndex = existingHistory.findIndex(
    (record) => record.submissionId.toString() === submissionId.toString(),
  );
  const record = {
    submissionId,
    officerNote,
    submittedBy,
    submittedAt,
    verificationStatus,
    verifiedBy: new mongoose.Types.ObjectId(verifiedBy),
    verifiedAt,
    verificationNote,
  };

  if (existingIndex >= 0) {
    return existingHistory.map((item, index) => (index === existingIndex ? record : item));
  }
  return [...existingHistory, record];
}

function isTransactionUnsupported(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const mongoError = error as Error & { code?: number };
  const message = error.message.toLowerCase();
  const isTransactionNumberStandaloneError =
    mongoError.code === 20 &&
    message.includes('transaction numbers are only allowed') &&
    message.includes('replica set');
  const isExplicitStandaloneTransactionError =
    message.includes('transaction numbers are only allowed') &&
    message.includes('mongos');

  return isTransactionNumberStandaloneError || isExplicitStandaloneTransactionError;
}

async function executeConsistentMutation<T>(
  transactionMutation: (session: ClientSession) => Promise<MutationSnapshot<T>>,
  standaloneMutation: () => Promise<MutationSnapshot<T>>,
  createEvents: (value: T, session?: ClientSession) => Promise<void>,
  rollback: (value: T) => Promise<void>,
): Promise<T> {
  const session = await mongoose.startSession();
  try {
    const holder: { snapshot: MutationSnapshot<T> | null } = { snapshot: null };
    try {
      await session.withTransaction(async () => {
        holder.snapshot = await transactionMutation(session);
        await createEvents(holder.snapshot.result, session);
      });
      if (holder.snapshot) {
        return holder.snapshot.result;
      }
    } catch (error) {
      if (!isTransactionUnsupported(error)) {
        throw error;
      }

      const standalone = await standaloneMutation();
      try {
        await createEvents(standalone.result, undefined);
      } catch (eventError) {
        try {
          await rollback(standalone.result);
        } catch (compensationError) {
          logger.error(
            {
              incidentId: standalone.incident._id.toString(),
              eventError,
              compensationError,
            },
            'Incident workflow mutation and audit event persistence could not be compensated safely',
          );
          throw new AppError(
            500,
            'INCIDENT_PERSISTENCE_FAILED',
            'Incident change could not be completed safely',
          );
        }
        logger.error(
          {
            incidentId: standalone.incident._id.toString(),
            eventError,
          },
          'Incident workflow mutation was compensated after audit event persistence failed',
        );
        throw new AppError(
          500,
          'INCIDENT_PERSISTENCE_FAILED',
          'Incident change could not be completed safely',
        );
      }
      return standalone.result;
    }
  } finally {
    await session.endSession();
  }

  throw new AppError(
    500,
    'INCIDENT_PERSISTENCE_FAILED',
    'Incident change could not be completed safely',
  );
}

async function createEventSafely(
  input: Parameters<typeof recordIncidentEvent>[0],
  session?: ClientSession,
): Promise<void> {
  try {
    await recordIncidentEvent({ ...input, session });
  } catch {
    throw new AppError(
      500,
      'AUDIT_EVENT_PERSISTENCE_FAILED',
      'Incident audit event could not be persisted',
    );
  }
}

function requireAdmin(user: AuthenticatedUser): void {
  if (user.role !== 'admin') {
    throw new ForbiddenError('Administrator access required');
  }
}

function requireOfficer(user: AuthenticatedUser): void {
  if (user.role !== 'officer') {
    throw new ForbiddenError('Department officer access required');
  }
}

export async function updateIncidentStatus(
  id: string,
  input: StatusUpdateInput,
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  if (input.status === 'under_review') {
    return beginIncidentReview(id, input.note, user);
  }
  return startIncidentWork(id, input.note, user);
}

async function beginIncidentReview(
  id: string,
  note: string | undefined,
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  requireAdmin(user);
  let previousReviewStatus: IncidentDocument['status'] | null = null;
  let previousReviewRevision: number | null = null;

  const transactionMutation = async (session: ClientSession) => {
    const current = await IncidentModel.findById(id).session(session);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (current.status !== 'submitted' && current.status !== 'reopened') {
      throw new ConflictError('Incident status changed; reload the incident and retry');
    }
    const previousStatus = current.status;
    previousReviewStatus = previousStatus;
    previousReviewRevision = effectiveWorkflowRevision(current.workflowRevision);

    const updated = await IncidentModel.findOneAndUpdate(
      { _id: id, status: previousStatus, ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)) },
      { $set: { status: 'under_review' }, $inc: { workflowRevision: 1 } },
      { new: true, runValidators: true, session },
    );
    if (!updated) {
      throw new ConflictError('Incident status changed; reload the incident and retry');
    }
    return {
      incident: current,
      result: updated,
    };
  };

  const standaloneMutation = async () => {
    const current = await IncidentModel.findById(id);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (current.status !== 'submitted' && current.status !== 'reopened') {
      throw new ConflictError('Incident status changed; reload the incident and retry');
    }
    const previousStatus = current.status;
    previousReviewStatus = previousStatus;
    previousReviewRevision = effectiveWorkflowRevision(current.workflowRevision);
    const updated = await IncidentModel.findOneAndUpdate(
      { _id: id, status: previousStatus, ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)) },
      { $set: { status: 'under_review' }, $inc: { workflowRevision: 1 } },
      { new: true, runValidators: true },
    );
    if (!updated) {
      throw new ConflictError('Incident status changed; reload the incident and retry');
    }
    return { incident: current, result: updated };
  };

  const updated = await executeConsistentMutation(
    transactionMutation,
    standaloneMutation,
    async (incident, session) =>
      createEventSafely(
        {
          incidentId: incident._id,
          action: 'status_changed',
          performedBy: user.id,
          actorRole: user.role,
          previousValue: { status: previousReviewStatus },
          newValue: { status: 'under_review' },
          note: note ?? 'Administrator began incident review',
        },
        session,
      ),
    async (incident) => {
      if (!previousReviewStatus) {
        throw new Error('Missing review compensation snapshot');
      }
      await compensateWorkflowState(
        {
          _id: incident._id,
          status: 'under_review',
          ...workflowRevisionFilter((previousReviewRevision ?? 0) + 1),
        },
        { $set: { status: previousReviewStatus, workflowRevision: previousReviewRevision ?? 0 } },
      );
    },
  );
  return toIncidentDto(updated, user);
}

export async function verifyResolution(
  id: string,
  input: VerificationInput,
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  requireAdmin(user);
  let previousStatus: IncidentDocument['status'] | null = null;
  let previousResolution: IncidentDocument['resolution'] | null = null;
  let previousResolutionHistory: IncidentDocument['resolutionHistory'] | null = null;
  let previousRevision: number | null = null;

  const transactionMutation = async (session: ClientSession) => {
    const current = await IncidentModel.findById(id).session(session);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (current.status !== 'awaiting_verification') {
      throw new ConflictError('Only awaiting-verification incidents can be reviewed');
    }
    previousStatus = current.status;
    previousResolution = current.resolution;
    previousResolutionHistory = current.resolutionHistory;
    previousRevision = effectiveWorkflowRevision(current.workflowRevision);

    const verifiedAt = new Date();
    const nextStatus = input.decision === 'approved' ? 'resolved' : 'in_progress';
    const verificationStatus = input.decision === 'approved' ? 'approved' : 'rejected';
    const updated = await IncidentModel.findOneAndUpdate(
      { _id: id, status: 'awaiting_verification', ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)) },
      {
        $set: {
          status: nextStatus,
          resolution: {
            submissionId: current.resolution.submissionId,
            officerNote: current.resolution.officerNote,
            afterImages: current.resolution.afterImages,
            submittedBy: current.resolution.submittedBy,
            submittedAt: current.resolution.submittedAt,
            verificationStatus,
            verifiedBy: new mongoose.Types.ObjectId(user.id),
            verifiedAt,
            verificationNote: input.note ?? null,
          },
          resolutionHistory: buildVerifiedResolutionHistory(
            current.resolutionHistory,
            current.resolution,
            verificationStatus,
            user.id,
            verifiedAt,
            input.note ?? null,
          ),
        },
        $inc: { workflowRevision: 1 },
      },
      { new: true, runValidators: true, session },
    );
    if (!updated) {
      throw new ConflictError('Incident changed; reload the incident and retry');
    }
    return { incident: current, result: updated };
  };

  const standaloneMutation = async () => {
    const current = await IncidentModel.findById(id);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (current.status !== 'awaiting_verification') {
      throw new ConflictError('Only awaiting-verification incidents can be reviewed');
    }
    previousStatus = current.status;
    previousResolution = current.resolution;
    previousResolutionHistory = current.resolutionHistory;
    previousRevision = effectiveWorkflowRevision(current.workflowRevision);

    const verifiedAt = new Date();
    const nextStatus = input.decision === 'approved' ? 'resolved' : 'in_progress';
    const verificationStatus = input.decision === 'approved' ? 'approved' : 'rejected';
    const updated = await IncidentModel.findOneAndUpdate(
      { _id: id, status: 'awaiting_verification', ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)) },
      {
        $set: {
          status: nextStatus,
          resolution: {
            submissionId: current.resolution.submissionId,
            officerNote: current.resolution.officerNote,
            afterImages: current.resolution.afterImages,
            submittedBy: current.resolution.submittedBy,
            submittedAt: current.resolution.submittedAt,
            verificationStatus,
            verifiedBy: new mongoose.Types.ObjectId(user.id),
            verifiedAt,
            verificationNote: input.note ?? null,
          },
          resolutionHistory: buildVerifiedResolutionHistory(
            current.resolutionHistory,
            current.resolution,
            verificationStatus,
            user.id,
            verifiedAt,
            input.note ?? null,
          ),
        },
        $inc: { workflowRevision: 1 },
      },
      { new: true, runValidators: true },
    );
    if (!updated) {
      throw new ConflictError('Incident changed; reload the incident and retry');
    }
    return { incident: current, result: updated };
  };

  const updated = await executeConsistentMutation(
    transactionMutation,
    standaloneMutation,
    async (incident, session) =>
      createEventSafely(
        {
          incidentId: incident._id,
          action:
            input.decision === 'approved' ? 'resolution_verified' : 'resolution_rejected',
          performedBy: user.id,
          actorRole: user.role,
          previousValue: {
            status: 'awaiting_verification',
            verificationStatus: incident.resolution.verificationStatus,
          },
          newValue: {
            status: input.decision === 'approved' ? 'resolved' : 'in_progress',
            verificationStatus: input.decision === 'approved' ? 'approved' : 'rejected',
          },
          note: input.note ?? 'Resolution approved',
        },
        session,
      ),
    async (incident) => {
      if (!previousStatus || !previousResolution || !previousResolutionHistory || previousRevision === null) {
        throw new Error('Missing verification compensation snapshot');
      }
      await compensateWorkflowState(
        {
          _id: incident._id,
          status: input.decision === 'approved' ? 'resolved' : 'in_progress',
          ...workflowRevisionFilter(previousRevision + 1),
        },
        {
          $set: {
            status: previousStatus,
            resolution: previousResolution,
            resolutionHistory: previousResolutionHistory,
            workflowRevision: previousRevision,
          },
        },
      );
    },
  );
  return toIncidentDto(updated, user);
}

export async function rejectIncident(
  id: string,
  input: ReasonInput,
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  requireAdmin(user);
  let previousRevision: number | null = null;

  const transactionMutation = async (session: ClientSession) => {
    const current = await IncidentModel.findById(id).session(session);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (current.status !== 'under_review') {
      throw new ConflictError('Only incidents under review can be rejected');
    }
    previousRevision = effectiveWorkflowRevision(current.workflowRevision);
    const updated = await IncidentModel.findOneAndUpdate(
      { _id: id, status: 'under_review', ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)) },
      { $set: { status: 'rejected' }, $inc: { workflowRevision: 1 } },
      { new: true, runValidators: true, session },
    );
    if (!updated) {
      throw new ConflictError('Incident changed; reload the incident and retry');
    }
    return { incident: current, result: updated };
  };

  const standaloneMutation = async () => {
    const current = await IncidentModel.findById(id);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (current.status !== 'under_review') {
      throw new ConflictError('Only incidents under review can be rejected');
    }
    previousRevision = effectiveWorkflowRevision(current.workflowRevision);
    const updated = await IncidentModel.findOneAndUpdate(
      { _id: id, status: 'under_review', ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)) },
      { $set: { status: 'rejected' }, $inc: { workflowRevision: 1 } },
      { new: true, runValidators: true },
    );
    if (!updated) {
      throw new ConflictError('Incident changed; reload the incident and retry');
    }
    return { incident: current, result: updated };
  };

  const updated = await executeConsistentMutation(
    transactionMutation,
    standaloneMutation,
    async (incident, session) =>
      createEventSafely(
        {
          incidentId: incident._id,
          action: 'incident_rejected',
          performedBy: user.id,
          actorRole: user.role,
          previousValue: { status: 'under_review' },
          newValue: { status: 'rejected' },
          note: input.reason,
        },
        session,
      ),
    async (incident) => {
      if (previousRevision === null) {
        throw new Error('Missing rejection compensation snapshot');
      }
      await compensateWorkflowState(
        {
          _id: incident._id,
          status: 'rejected',
          ...workflowRevisionFilter(previousRevision + 1),
        },
        { $set: { status: 'under_review', workflowRevision: previousRevision } },
      );
    },
  );
  return toIncidentDto(updated, user);
}

export async function reopenIncident(
  id: string,
  input: ReasonInput,
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  requireAdmin(user);
  let previousReopenStatus: IncidentDocument['status'] | null = null;
  let previousReopenRevision: number | null = null;

  const transactionMutation = async (session: ClientSession) => {
    const current = await IncidentModel.findById(id).session(session);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (current.status !== 'resolved' && current.status !== 'rejected') {
      throw new ConflictError('Only resolved or rejected incidents can be reopened');
    }
    const previousStatus = current.status;
    previousReopenStatus = previousStatus;
    previousReopenRevision = effectiveWorkflowRevision(current.workflowRevision);
    const updated = await IncidentModel.findOneAndUpdate(
      { _id: id, status: previousStatus, ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)) },
      { $set: { status: 'reopened' }, $inc: { workflowRevision: 1 } },
      { new: true, runValidators: true, session },
    );
    if (!updated) {
      throw new ConflictError('Incident changed; reload the incident and retry');
    }
    return { incident: current, result: updated };
  };

  const standaloneMutation = async () => {
    const current = await IncidentModel.findById(id);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (current.status !== 'resolved' && current.status !== 'rejected') {
      throw new ConflictError('Only resolved or rejected incidents can be reopened');
    }
    const previousStatus = current.status;
    previousReopenStatus = previousStatus;
    previousReopenRevision = effectiveWorkflowRevision(current.workflowRevision);
    const updated = await IncidentModel.findOneAndUpdate(
      { _id: id, status: previousStatus, ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)) },
      { $set: { status: 'reopened' }, $inc: { workflowRevision: 1 } },
      { new: true, runValidators: true },
    );
    if (!updated) {
      throw new ConflictError('Incident changed; reload the incident and retry');
    }
    return { incident: current, result: updated };
  };

  const updated = await executeConsistentMutation(
    transactionMutation,
    standaloneMutation,
    async (incident, session) => {
      await createEventSafely(
        {
          incidentId: incident._id,
          action: 'incident_reopened',
          performedBy: user.id,
          actorRole: user.role,
          previousValue: { status: previousReopenStatus },
          newValue: { status: 'reopened' },
          note: input.reason,
        },
        session,
      );
    },
    async (incident) => {
      if (!previousReopenStatus || previousReopenRevision === null) {
        throw new Error('Missing reopen compensation snapshot');
      }
      await compensateWorkflowState(
        {
          _id: incident._id,
          status: 'reopened',
          ...workflowRevisionFilter(previousReopenRevision + 1),
        },
        { $set: { status: previousReopenStatus, workflowRevision: previousReopenRevision } },
      );
    },
  );
  return toIncidentDto(updated, user);
}

export async function submitProgressNote(
  id: string,
  input: ProgressNoteInput,
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  requireOfficer(user);
  let previousRevision: number | null = null;

  const transactionMutation = async (session: ClientSession) => {
    const current = await IncidentModel.findById(id).session(session);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (!canOfficerActOnIncident(user, current)) {
      throw new ForbiddenError('Incident is outside your authorized assignment');
    }
    if (current.status !== 'in_progress') {
      throw new ConflictError('Progress can only be submitted while work is in progress');
    }
    previousRevision = effectiveWorkflowRevision(current.workflowRevision);
    const updated = await IncidentModel.findOneAndUpdate(
      {
        _id: id,
        status: 'in_progress',
        assignedTo: new mongoose.Types.ObjectId(user.id),
        ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)),
      },
      { $inc: { workflowRevision: 1 } },
      { new: true, runValidators: true, session },
    );
    if (!updated) {
      throw new ConflictError('Incident assignment or revision changed; reload and retry');
    }
    return { incident: current, result: updated };
  };

  const standaloneMutation = async () => {
    const current = await IncidentModel.findById(id);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (!canOfficerActOnIncident(user, current)) {
      throw new ForbiddenError('Incident is outside your authorized assignment');
    }
    if (current.status !== 'in_progress') {
      throw new ConflictError('Progress can only be submitted while work is in progress');
    }
    previousRevision = effectiveWorkflowRevision(current.workflowRevision);
    const updated = await IncidentModel.findOneAndUpdate(
      {
        _id: id,
        status: 'in_progress',
        assignedTo: new mongoose.Types.ObjectId(user.id),
        ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)),
      },
      { $inc: { workflowRevision: 1 } },
      { new: true, runValidators: true },
    );
    if (!updated) {
      throw new ConflictError('Incident assignment or revision changed; reload and retry');
    }
    return { incident: current, result: updated };
  };

  const current = await executeConsistentMutation(
    transactionMutation,
    standaloneMutation,
    async (incident, session) =>
      createEventSafely(
        {
          incidentId: incident._id,
          action: 'progress_note_submitted',
          performedBy: user.id,
          actorRole: user.role,
          previousValue: { status: incident.status },
          newValue: { status: incident.status, note: input.note },
          note: input.note,
        },
        session,
      ),
    async (incident) => {
      if (previousRevision === null) {
        throw new Error('Missing progress compensation snapshot');
      }
      await compensateWorkflowState(
        {
          _id: incident._id,
          status: 'in_progress',
          assignedTo: incident.assignedTo ?? null,
          ...workflowRevisionFilter(previousRevision + 1),
        },
        { $set: { workflowRevision: previousRevision } },
      );
    },
  );
  return toIncidentDto(current, user);
}

export async function submitResolution(
  id: string,
  input: ResolutionNoteInput,
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  requireOfficer(user);
  let previousResolution: IncidentDocument['resolution'] | null = null;
  let previousStatus: IncidentDocument['status'] | null = null;
  let previousResolutionHistory: IncidentDocument['resolutionHistory'] | null = null;
  let previousRevision: number | null = null;

  const transactionMutation = async (session: ClientSession) => {
    const current = await IncidentModel.findById(id).session(session);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (!canOfficerActOnIncident(user, current)) {
      throw new ForbiddenError('Incident is outside your authorized assignment');
    }
    if (current.status !== 'in_progress') {
      throw new ConflictError('Resolution can only be submitted while work is in progress');
    }
    previousResolution = current.resolution;
    previousStatus = current.status;
    previousResolutionHistory = current.resolutionHistory;
    previousRevision = effectiveWorkflowRevision(current.workflowRevision);

    const submittedAt = new Date();
    const submissionId = new mongoose.Types.ObjectId();
    const resolutionHistoryEntry = {
      submissionId,
      officerNote: input.note,
      submittedBy: new mongoose.Types.ObjectId(user.id),
      submittedAt,
      verificationStatus: 'pending_review' as const,
      verifiedBy: null,
      verifiedAt: null,
      verificationNote: null,
    };
    const updated = await IncidentModel.findOneAndUpdate(
      {
        _id: id,
        status: 'in_progress',
        assignedTo: new mongoose.Types.ObjectId(user.id),
        ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)),
      },
      {
        $set: {
          status: 'awaiting_verification',
          resolution: {
            submissionId,
            officerNote: input.note,
            afterImages: current.resolution.afterImages,
            submittedBy: new mongoose.Types.ObjectId(user.id),
            submittedAt,
            verificationStatus: 'pending_review',
            verifiedBy: null,
            verifiedAt: null,
            verificationNote: null,
          },
          resolutionHistory: [...current.resolutionHistory, resolutionHistoryEntry],
        },
        $inc: { workflowRevision: 1 },
      },
      { new: true, runValidators: true, session },
    );
    if (!updated) {
      throw new ConflictError('Incident changed; reload the incident and retry');
    }
    return { incident: current, result: updated };
  };

  const standaloneMutation = async () => {
    const current = await IncidentModel.findById(id);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (!canOfficerActOnIncident(user, current)) {
      throw new ForbiddenError('Incident is outside your authorized assignment');
    }
    if (current.status !== 'in_progress') {
      throw new ConflictError('Resolution can only be submitted while work is in progress');
    }
    previousResolution = current.resolution;
    previousStatus = current.status;
    previousResolutionHistory = current.resolutionHistory;
    previousRevision = effectiveWorkflowRevision(current.workflowRevision);
    const submittedAt = new Date();
    const submissionId = new mongoose.Types.ObjectId();
    const resolutionHistoryEntry = {
      submissionId,
      officerNote: input.note,
      submittedBy: new mongoose.Types.ObjectId(user.id),
      submittedAt,
      verificationStatus: 'pending_review' as const,
      verifiedBy: null,
      verifiedAt: null,
      verificationNote: null,
    };
    const updated = await IncidentModel.findOneAndUpdate(
      {
        _id: id,
        status: 'in_progress',
        assignedTo: new mongoose.Types.ObjectId(user.id),
        ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)),
      },
      {
        $set: {
          status: 'awaiting_verification',
          resolution: {
            submissionId,
            officerNote: input.note,
            afterImages: current.resolution.afterImages,
            submittedBy: new mongoose.Types.ObjectId(user.id),
            submittedAt,
            verificationStatus: 'pending_review',
            verifiedBy: null,
            verifiedAt: null,
            verificationNote: null,
          },
          resolutionHistory: [...current.resolutionHistory, resolutionHistoryEntry],
        },
        $inc: { workflowRevision: 1 },
      },
      { new: true, runValidators: true },
    );
    if (!updated) {
      throw new ConflictError('Incident changed; reload the incident and retry');
    }
    return { incident: current, result: updated };
  };

  const updated = await executeConsistentMutation(
    transactionMutation,
    standaloneMutation,
    async (incident, session) =>
      createEventSafely(
        {
          incidentId: incident._id,
          action: 'resolution_submitted',
          performedBy: user.id,
          actorRole: user.role,
          previousValue: { status: 'in_progress', verificationStatus: incident.resolution.verificationStatus },
          newValue: { status: 'awaiting_verification', verificationStatus: 'pending_review', note: input.note },
          note: input.note,
        },
        session,
      ),
    async (incident) => {
      if (
        !previousResolution ||
        !previousStatus ||
        !previousResolutionHistory ||
        previousRevision === null
      ) {
        throw new Error('Missing resolution compensation snapshot');
      }
      await compensateWorkflowState(
        {
          _id: incident._id,
          status: 'awaiting_verification',
          assignedTo: incident.assignedTo ?? null,
          ...workflowRevisionFilter(previousRevision + 1),
        },
        {
          $set: {
            status: previousStatus,
            resolution: previousResolution,
            resolutionHistory: previousResolutionHistory,
            workflowRevision: previousRevision,
          },
        },
      );
    },
  );
  return toIncidentDto(updated, user);
}

export async function assignIncident(
  id: string,
  input: AssignIncidentInput,
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  requireAdmin(user);

  const department = await DepartmentModel.findById(input.departmentId);
  if (!department || !department.isActive) {
    throw new NotFoundError('Department not found or inactive');
  }

  let officer: UserDocument | null = null;
  if (input.officerId) {
    officer = await UserModel.findById(input.officerId);
    if (!officer || !officer.isActive || officer.role !== 'officer') {
      throw new NotFoundError('Officer not found, inactive, or invalid');
    }
    if (!officer.departmentId || officer.departmentId.toString() !== department._id.toString()) {
      throw new ConflictError('Officer does not belong to the selected department');
    }
  }

  const allowedStatuses = new Set(['under_review', 'assigned', 'in_progress']);
  let previousAssignment: {
    status: IncidentDocument['status'];
    assignedDepartment: mongoose.Types.ObjectId | null;
    assignedTo: mongoose.Types.ObjectId | null;
    workflowRevision: number;
  } | null = null;

  const transactionMutation = async (session: ClientSession) => {
    const current = await IncidentModel.findById(id).session(session);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (!allowedStatuses.has(current.status)) {
      throw new ConflictError('Incident cannot be assigned from its current status');
    }
    previousAssignment = {
      status: current.status,
      assignedDepartment: current.assignedDepartment,
      assignedTo: current.assignedTo,
      workflowRevision: effectiveWorkflowRevision(current.workflowRevision),
    };

    const nextStatus =
      current.status === 'under_review' ? 'assigned' : current.status;
    const filter: Record<string, unknown> = {
      _id: id,
      status: current.status,
      assignedDepartment:
        current.assignedDepartment ?? null,
      assignedTo: current.assignedTo ?? null,
      ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)),
    };
    const updated = await IncidentModel.findOneAndUpdate(
      filter,
      {
        $set: {
          status: nextStatus,
          assignedDepartment: department._id,
          assignedTo: officer?._id ?? null,
        },
        $inc: { workflowRevision: 1 },
      },
      { new: true, runValidators: true, session },
    );
    if (!updated) {
      throw new ConflictError('Incident assignment changed; reload and retry');
    }
    return { incident: current, result: updated };
  };

  const standaloneMutation = async () => {
    const current = await IncidentModel.findById(id);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (!allowedStatuses.has(current.status)) {
      throw new ConflictError('Incident cannot be assigned from its current status');
    }
    previousAssignment = {
      status: current.status,
      assignedDepartment: current.assignedDepartment,
      assignedTo: current.assignedTo,
      workflowRevision: effectiveWorkflowRevision(current.workflowRevision),
    };
    const nextStatus =
      current.status === 'under_review' ? 'assigned' : current.status;
    const filter: Record<string, unknown> = {
      _id: id,
      status: current.status,
      assignedDepartment: current.assignedDepartment ?? null,
      assignedTo: current.assignedTo ?? null,
      ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)),
    };
    const updated = await IncidentModel.findOneAndUpdate(
      filter,
      {
        $set: {
          status: nextStatus,
          assignedDepartment: department._id,
          assignedTo: officer?._id ?? null,
        },
        $inc: { workflowRevision: 1 },
      },
      { new: true, runValidators: true },
    );
    if (!updated) {
      throw new ConflictError('Incident assignment changed; reload and retry');
    }
    return { incident: current, result: updated };
  };

  const updated = await executeConsistentMutation(
    transactionMutation,
    standaloneMutation,
    async (incident, session) => {
      const previousDepartment = incident.assignedDepartment?.toString() ?? null;
      const previousOfficer = incident.assignedTo?.toString() ?? null;
      const nextDepartment = department._id.toString();
      const nextOfficer = officer?._id.toString() ?? null;
      const nextStatus =
        incident.status === 'under_review' ? 'assigned' : incident.status;
      await createEventSafely(
        {
          incidentId: incident._id,
          action: previousDepartment || previousOfficer ? 'incident_reassigned' : 'incident_assigned',
          performedBy: user.id,
          actorRole: user.role,
          previousValue: {
            departmentId: previousDepartment,
            officerId: previousOfficer,
            status: incident.status,
          },
          newValue: {
            departmentId: nextDepartment,
            officerId: nextOfficer,
            status: nextStatus,
          },
          note: previousDepartment || previousOfficer
            ? 'Incident reassigned'
            : 'Incident assigned',
        },
        session,
      );
    },
    async (result) => {
      if (!previousAssignment) {
        throw new Error('Missing assignment compensation snapshot');
      }
      await compensateWorkflowState(
        {
          _id: result._id,
          status: result.status,
          assignedDepartment: result.assignedDepartment ?? null,
          assignedTo: result.assignedTo ?? null,
          ...workflowRevisionFilter(previousAssignment.workflowRevision + 1),
        },
        {
          $set: {
            status: previousAssignment.status,
            assignedDepartment: previousAssignment.assignedDepartment,
            assignedTo: previousAssignment.assignedTo,
            workflowRevision: previousAssignment.workflowRevision,
          },
        },
      );
    },
  );
  return toIncidentDto(updated, user);
}

async function startIncidentWork(
  id: string,
  note: string | undefined,
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  requireOfficer(user);
  let previousRevision: number | null = null;

  const transactionMutation = async (session: ClientSession) => {
    const current = await IncidentModel.findById(id).session(session);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (!canOfficerActOnIncident(user, current)) {
      throw new ForbiddenError('Incident is outside your authorized assignment');
    }
    if (current.status !== 'assigned') {
      throw new ConflictError('Only assigned incidents can be started');
    }
    previousRevision = effectiveWorkflowRevision(current.workflowRevision);
    const updated = await IncidentModel.findOneAndUpdate(
      {
        _id: id,
        status: 'assigned',
        assignedTo: new mongoose.Types.ObjectId(user.id),
        ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)),
      },
      { $set: { status: 'in_progress' }, $inc: { workflowRevision: 1 } },
      { new: true, runValidators: true, session },
    );
    if (!updated) {
      throw new ConflictError('Incident changed; reload the incident and retry');
    }
    return { incident: current, result: updated };
  };

  const standaloneMutation = async () => {
    const current = await IncidentModel.findById(id);
    if (!current) {
      throw new NotFoundError('Incident not found');
    }
    if (!canOfficerActOnIncident(user, current)) {
      throw new ForbiddenError('Incident is outside your authorized assignment');
    }
    if (current.status !== 'assigned') {
      throw new ConflictError('Only assigned incidents can be started');
    }
    previousRevision = effectiveWorkflowRevision(current.workflowRevision);
    const updated = await IncidentModel.findOneAndUpdate(
      {
        _id: id,
        status: 'assigned',
        assignedTo: new mongoose.Types.ObjectId(user.id),
        ...workflowRevisionFilter(effectiveWorkflowRevision(current.workflowRevision)),
      },
      { $set: { status: 'in_progress' }, $inc: { workflowRevision: 1 } },
      { new: true, runValidators: true },
    );
    if (!updated) {
      throw new ConflictError('Incident changed; reload the incident and retry');
    }
    return { incident: current, result: updated };
  };

  const updated = await executeConsistentMutation(
    transactionMutation,
    standaloneMutation,
    async (incident, session) =>
      createEventSafely(
        {
          incidentId: incident._id,
          action: 'status_changed',
          performedBy: user.id,
          actorRole: user.role,
          previousValue: { status: 'assigned' },
          newValue: { status: 'in_progress' },
          note: note ?? 'Officer started work',
        },
        session,
      ),
    async (incident) => {
      if (previousRevision === null) {
        throw new Error('Missing start-work compensation snapshot');
      }
      await compensateWorkflowState(
        {
          _id: incident._id,
          status: 'in_progress',
          assignedTo: incident.assignedTo ?? null,
          ...workflowRevisionFilter(previousRevision + 1),
        },
        { $set: { status: 'assigned', workflowRevision: previousRevision } },
      );
    },
  );
  return toIncidentDto(updated, user);
}
