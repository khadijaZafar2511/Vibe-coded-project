import mongoose, { type FilterQuery, type SortOrder } from 'mongoose';
import { logger } from '../../config/logger.js';
import { generateIncidentReferenceCode } from '../../utils/referenceCode.js';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import type { AuthenticatedUser } from '../../types/common.js';
import { recordIncidentEvent } from '../incident-events/incidentEvent.service.js';
import { toIncidentDto, type IncidentDto } from './incident.dto.js';
import { IncidentModel, type IncidentDocument } from './incident.model.js';
import { canUserViewIncident } from './incident.policy.js';
import type { CreateIncidentInput, ListIncidentsQuery } from './incident.validator.js';

export interface IncidentListResult {
  incidents: IncidentDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const SEVERITY_BY_CATEGORY: Record<string, number> = {
  pothole: 62,
  garbage: 48,
  water_leakage: 82,
  broken_streetlight: 35,
  sewerage_problem: 88,
};

export function calculatePriority(incident: IncidentDocument): IncidentDocument['priority'] {
  const severity = SEVERITY_BY_CATEGORY[incident.category] ?? 50;
  const affectedPopulation = 50;
  const sensitiveLocationProximity = incident.location.confirmedByCitizen ? 50 : 0;
  const unresolvedHours =
    (Date.now() - incident.createdAt.getTime()) / (1000 * 60 * 60);
  const timeUnresolved = Math.min(100, Math.round((unresolvedHours / 168) * 100));
  const recurrence = 0;
  const calculatedScore = Math.round(
    severity * 0.30 +
      affectedPopulation * 0.25 +
      sensitiveLocationProximity * 0.20 +
      timeUnresolved * 0.15 +
      recurrence * 0.10,
  );
  const calculatedTier =
    calculatedScore >= 75
      ? 'critical'
      : calculatedScore >= 50
        ? 'high'
        : calculatedScore >= 25
          ? 'medium'
          : 'low';
  return {
    calculatedScore,
    calculatedTier,
    factors: {
      severity,
      affectedPopulation,
      sensitiveLocationProximity,
      timeUnresolved,
      recurrence,
    },
    rationale: [
      `${incident.category} baseline severity`,
      'Affected population estimated at a neutral baseline',
      'Confirmed citizen location contributes to sensitive-location proximity',
      'Score increases with unresolved time',
    ],
    isOverridden: false,
    overriddenScore: null,
    overriddenTier: null,
    overrideReason: null,
    overriddenBy: null,
    overriddenAt: null,
  };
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

async function persistIncidentAndEvent(
  data: CreateIncidentInput,
  user: AuthenticatedUser,
): Promise<IncidentDocument> {
  let referenceCode = generateIncidentReferenceCode();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) {
      referenceCode = generateIncidentReferenceCode();
    }

    const incidentData = {
      referenceCode,
      title: data.title,
      description: data.description,
      category: data.category,
      location: {
        type: 'Point' as const,
        coordinates: data.location.coordinates,
        addressSummary: data.location.addressSummary,
        areaName: data.location.areaName,
        confirmedByCitizen: data.location.confirmedByCitizen,
      },
      reportedBy: new mongoose.Types.ObjectId(user.id),
      isDemoData: false,
      aiAnalysis: {
        status: 'skipped',
        suggestedCategory: null,
        suggestedSeverity: null,
        visibleEvidence: [],
        explanation: null,
        confidence: null,
        needsHumanReview: true,
        reviewReason: 'AI provider is not configured',
        provider: null,
        model: null,
        analyzedAt: null,
        failureReason: 'AI provider configuration is unavailable',
      },
    };

    const session = await mongoose.startSession();
    try {
      let incident: IncidentDocument | null = null;

      try {
        await session.withTransaction(async () => {
          const created = await IncidentModel.create([incidentData], { session });
          incident = created[0];
          incident.priority = calculatePriority(incident);
          await incident.save({ session });
          await recordIncidentEvent({
            incidentId: incident._id,
            action: 'incident_created',
            performedBy: user.id,
            actorRole: user.role,
            previousValue: null,
            newValue: { status: 'submitted' },
            note: 'Initial report created',
            session,
          });
        });
        if (incident) {
          return incident;
        }
      } catch (error) {
        if (!isTransactionUnsupported(error)) {
          throw error;
        }
        const created = await IncidentModel.create(incidentData);
        created.priority = calculatePriority(created);
        await created.save();
        try {
          await recordIncidentEvent({
            incidentId: created._id,
            action: 'incident_created',
            performedBy: user.id,
            actorRole: user.role,
            previousValue: null,
            newValue: { status: 'submitted' },
            note: 'Initial report created',
          });
        } catch (eventError) {
          try {
            const compensation = await IncidentModel.deleteOne({ _id: created._id });
            if (compensation.deletedCount !== 1) {
              throw new Error('Incident compensation deleted no incident');
            }
          } catch (compensationError) {
            logger.error(
              {
                incidentId: created._id.toString(),
                referenceCode: created.referenceCode,
                userId: user.id,
                eventError,
                compensationError,
              },
              'Incident event persistence failed and incident compensation also failed',
            );
            throw new AppError(
              500,
              'INCIDENT_PERSISTENCE_FAILED',
              'Incident creation could not be completed safely',
            );
          }

          logger.error(
            {
              incidentId: created._id.toString(),
              referenceCode: created.referenceCode,
              userId: user.id,
              eventError,
            },
            'Incident event persistence failed; created incident was compensated',
          );
          throw new AppError(
            500,
            'INCIDENT_PERSISTENCE_FAILED',
            'Incident creation could not be completed safely',
          );
        }
        return created;
      }
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: number }).code === 11000
      ) {
        continue;
      }
      throw error;
    } finally {
      await session.endSession();
    }
  }

  throw new ConflictError('Could not generate a unique incident reference code');
}

export async function createIncident(
  data: CreateIncidentInput,
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  const incident = await persistIncidentAndEvent(data, user);
  return toIncidentDto(incident, user);
}

function getListVisibilityFilter(user: AuthenticatedUser): FilterQuery<IncidentDocument> {
  if (user.role === 'admin') {
    return {};
  }
  if (user.role === 'citizen') {
    return { reportedBy: new mongoose.Types.ObjectId(user.id) };
  }
  if (user.role === 'officer' && user.departmentId) {
    return {
      $or: [
        { assignedTo: new mongoose.Types.ObjectId(user.id) },
        { assignedDepartment: new mongoose.Types.ObjectId(user.departmentId) },
      ],
    };
  }
  return { _id: null };
}

export async function listIncidents(
  user: AuthenticatedUser,
  query: ListIncidentsQuery,
): Promise<IncidentListResult> {
  const filter: FilterQuery<IncidentDocument> = getListVisibilityFilter(user);

  if (query.category) {
    filter.category = query.category;
  }
  if (query.status) {
    filter.status = query.status;
  }
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$and = [
      {
        $or: [
          { title: { $regex: escaped, $options: 'i' } },
          { description: { $regex: escaped, $options: 'i' } },
          { referenceCode: { $regex: escaped, $options: 'i' } },
        ],
      },
    ];
  }

  const sortField = query.sort.replace(/^-/, '');
  const direction: SortOrder = query.sort.startsWith('-') ? -1 : 1;
  const sort: Record<string, SortOrder> = { [sortField]: direction };

  const skip = (query.page - 1) * query.pageSize;
  const [incidents, total] = await Promise.all([
    IncidentModel.find(filter).sort(sort).skip(skip).limit(query.pageSize),
    IncidentModel.countDocuments(filter),
  ]);

  return {
    incidents: incidents.map((incident) => toIncidentDto(incident, user)),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.ceil(total / query.pageSize),
  };
}

export async function getIncidentById(
  id: string,
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  const incident = await IncidentModel.findById(id);
  if (!incident) {
    throw new NotFoundError('Incident not found');
  }

  if (!canUserViewIncident(user, incident)) {
    throw new ForbiddenError('You do not have permission to access this incident');
  }

  return toIncidentDto(incident, user);
}

export interface IncidentStats {
  total: number;
  unresolved: number;
  highCritical: number;
  byStatus: Array<{ status: string; count: number }>;
  byCategory: Array<{ category: string; count: number }>;
  byPriority: Array<{ tier: string; count: number }>;
}

export async function getIncidentStats(user: AuthenticatedUser): Promise<IncidentStats> {
  if (user.role !== 'admin') {
    throw new ForbiddenError('Administrator access required');
  }

  const [total, unresolved, highCritical, byStatus, byCategory, byPriority] =
    await Promise.all([
      IncidentModel.countDocuments({}),
      IncidentModel.countDocuments({
        status: { $in: ['submitted', 'under_review', 'assigned', 'in_progress', 'awaiting_verification'] },
      }),
      IncidentModel.countDocuments({
        $or: [
          { 'priority.calculatedTier': 'high' },
          { 'priority.calculatedTier': 'critical' },
          { 'priority.overriddenTier': 'high' },
          { 'priority.overriddenTier': 'critical' },
        ],
      }),
      IncidentModel.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      IncidentModel.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      IncidentModel.aggregate([
        {
          $group: {
            _id: {
              $cond: [
                { $ifNull: ['$priority.overriddenTier', false] },
                '$priority.overriddenTier',
                '$priority.calculatedTier',
              ],
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

  return {
    total,
    unresolved,
    highCritical,
    byStatus: byStatus.map((item) => ({ status: item._id, count: item.count })),
    byCategory: byCategory.map((item) => ({ category: item._id, count: item.count })),
    byPriority: byPriority.map((item) => ({ tier: item._id, count: item.count })),
  };
}

function haversineMeters(
  first: [number, number],
  second: [number, number],
): number {
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const [lng1, lat1] = first;
  const [lng2, lat2] = second;
  const earthRadius = 6371000;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function findDuplicateCandidates(
  id: string,
  user: AuthenticatedUser,
): Promise<Array<{
  incident: IncidentDto;
  distanceMeters: number;
  matchScore: number;
  reason: string;
}>> {
  if (user.role !== 'admin') {
    throw new ForbiddenError('Administrator access required');
  }
  const incident = await IncidentModel.findById(id);
  if (!incident) {
    throw new NotFoundError('Incident not found');
  }

  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const candidates = await IncidentModel.find({
    _id: { $ne: incident._id },
    category: incident.category,
    createdAt: { $gte: cutoff },
  }).limit(30);

  return candidates
    .map((candidate) => {
      const distanceMeters = Math.round(
        haversineMeters(
          incident.location.coordinates,
          candidate.location.coordinates,
        ),
      );
      const sameArea =
        incident.location.areaName &&
        candidate.location.areaName &&
        incident.location.areaName.toLowerCase() === candidate.location.areaName.toLowerCase();
      const matchScore = Math.max(
        0,
        Math.min(
          99,
          Math.round(
            (distanceMeters <= 250 ? 70 : distanceMeters <= 1000 ? 45 : 15) +
              (sameArea ? 20 : 0),
          ),
        ),
      );
      return {
        incident: toIncidentDto(candidate, user),
        distanceMeters,
        matchScore,
        reason:
          distanceMeters <= 1000
            ? 'Nearby report in the same category and configured time window.'
            : 'Same-category report within the configured time window.',
      };
    })
    .filter((candidate) => candidate.distanceMeters <= 2500)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 10);
}

export async function reviewDuplicate(
  id: string,
  candidateId: string,
  decision: 'confirmed' | 'rejected',
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  if (user.role !== 'admin') {
    throw new ForbiddenError('Administrator access required');
  }
  const incident = await IncidentModel.findById(id);
  if (!incident) {
    throw new NotFoundError('Incident not found');
  }
  const candidate = await IncidentModel.findById(candidateId);
  if (!candidate) {
    throw new NotFoundError('Candidate incident not found');
  }

  const effectiveRevision =
    typeof incident.workflowRevision === 'number' &&
    Number.isSafeInteger(incident.workflowRevision) &&
    incident.workflowRevision >= 0
      ? incident.workflowRevision
      : 0;
  const revisionFilter =
    effectiveRevision === 0
      ? {
          $or: [
            { workflowRevision: 0 },
            { workflowRevision: { $exists: false } },
          ],
        }
      : { workflowRevision: effectiveRevision };

  const updated = await IncidentModel.findOneAndUpdate(
    { _id: id, ...revisionFilter },
    {
      $set: {
        duplicateGroupId: decision === 'confirmed' ? candidateId : null,
        duplicateReviewStatus: decision,
      },
      $inc: { workflowRevision: 1 },
    },
    { new: true, runValidators: true },
  );
  if (!updated) {
    throw new ConflictError('Incident changed; reload and retry');
  }
  try {
    await recordIncidentEvent({
      incidentId: incident._id,
      action: decision === 'confirmed' ? 'duplicate_confirmed' : 'duplicate_rejected',
      performedBy: user.id,
      actorRole: user.role,
      previousValue: { duplicateReviewStatus: incident.duplicateReviewStatus },
      newValue: { duplicateReviewStatus: decision, candidateId },
      note: decision === 'confirmed'
        ? 'Administrator confirmed a duplicate candidate'
        : 'Administrator rejected a duplicate candidate',
    });
  } catch {
    await IncidentModel.updateOne(
      { _id: id, workflowRevision: effectiveRevision + 1 },
      {
        $set: {
          duplicateGroupId: incident.duplicateGroupId,
          duplicateReviewStatus: incident.duplicateReviewStatus,
          workflowRevision: effectiveRevision,
        },
      },
    );
    throw new AppError(
      500,
      'INCIDENT_PERSISTENCE_FAILED',
      'Duplicate review could not be completed safely',
    );
  }
  return toIncidentDto(updated, user);
}

export async function overridePriority(
  id: string,
  score: number,
  reason: string,
  user: AuthenticatedUser,
): Promise<IncidentDto> {
  if (user.role !== 'admin') {
    throw new ForbiddenError('Administrator access required');
  }
  const incident = await IncidentModel.findById(id);
  if (!incident) {
    throw new NotFoundError('Incident not found');
  }
  const effectiveRevision =
    typeof incident.workflowRevision === 'number' &&
    Number.isSafeInteger(incident.workflowRevision) &&
    incident.workflowRevision >= 0
      ? incident.workflowRevision
      : 0;
  const revisionFilter =
    effectiveRevision === 0
      ? {
          $or: [
            { workflowRevision: 0 },
            { workflowRevision: { $exists: false } },
          ],
        }
      : { workflowRevision: effectiveRevision };
  const tier =
    score >= 75
      ? 'critical'
      : score >= 50
        ? 'high'
        : score >= 25
          ? 'medium'
          : 'low';
  const updated = await IncidentModel.findOneAndUpdate(
    { _id: id, ...revisionFilter },
    {
      $set: {
        priority: {
          ...incident.priority,
          isOverridden: true,
          overriddenScore: score,
          overriddenTier: tier,
          overrideReason: reason,
          overriddenBy: new mongoose.Types.ObjectId(user.id),
          overriddenAt: new Date(),
        },
      },
      $inc: { workflowRevision: 1 },
    },
    { new: true, runValidators: true },
  );
  if (!updated) {
    throw new ConflictError('Incident changed; reload and retry');
  }
  try {
    await recordIncidentEvent({
      incidentId: incident._id,
      action: 'priority_overridden',
      performedBy: user.id,
      actorRole: user.role,
      previousValue: {
        score: incident.priority.calculatedScore,
        tier: incident.priority.calculatedTier,
      },
      newValue: { score, tier },
      note: reason,
    });
  } catch {
    await IncidentModel.updateOne(
      { _id: id, workflowRevision: effectiveRevision + 1 },
      {
        $set: {
          priority: incident.priority,
          workflowRevision: effectiveRevision,
        },
      },
    );
    throw new AppError(
      500,
      'INCIDENT_PERSISTENCE_FAILED',
      'Priority override could not be completed safely',
    );
  }
  return toIncidentDto(updated, user);
}
