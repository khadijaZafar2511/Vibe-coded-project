import type mongoose from 'mongoose';
import type { UserRole } from '../../types/common.js';
import {
  IncidentEventModel,
  type IncidentEventAction,
  type IncidentEventDocument,
} from './incidentEvent.model.js';

export interface RecordIncidentEventInput {
  incidentId: string | mongoose.Types.ObjectId;
  action: IncidentEventAction;
  performedBy: string | mongoose.Types.ObjectId;
  actorRole: UserRole;
  previousValue?: Record<string, unknown> | string | null;
  newValue?: Record<string, unknown> | string | null;
  note?: string;
}

export async function recordIncidentEvent(
  input: RecordIncidentEventInput,
): Promise<IncidentEventDocument> {
  return IncidentEventModel.create({
    incidentId: input.incidentId,
    action: input.action,
    performedBy: input.performedBy,
    actorRole: input.actorRole,
    previousValue: input.previousValue ?? null,
    newValue: input.newValue ?? null,
    note: input.note ?? '',
  });
}

export async function listEventsForIncident(
  incidentId: string | mongoose.Types.ObjectId,
): Promise<IncidentEventDocument[]> {
  return IncidentEventModel.find({ incidentId }).sort({ createdAt: 1 });
}
