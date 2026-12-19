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
  session?: mongoose.ClientSession;
}

export interface IncidentEventDto {
  id: string;
  incidentId: string;
  action: IncidentEventAction;
  actorId?: string;
  actorRole: UserRole;
  previousValue: Record<string, unknown> | string | null;
  newValue: Record<string, unknown> | string | null;
  note: string;
  createdAt: Date;
}

export function toIncidentEventDto(
  event: IncidentEventDocument,
  user?: UserRole,
): IncidentEventDto {
  const dto: IncidentEventDto = {
    id: event._id.toString(),
    incidentId: event.incidentId.toString(),
    action: event.action,
    actorRole: event.actorRole,
    previousValue: event.previousValue,
    newValue: event.newValue,
    note: event.note,
    createdAt: event.createdAt,
  };
  if (user === 'admin') {
    dto.actorId = event.performedBy.toString();
  }
  return dto;
}

export async function recordIncidentEvent(
  input: RecordIncidentEventInput,
): Promise<IncidentEventDocument> {
  const eventData = {
    incidentId: input.incidentId,
    action: input.action,
    performedBy: input.performedBy,
    actorRole: input.actorRole,
    previousValue: input.previousValue ?? null,
    newValue: input.newValue ?? null,
    note: input.note ?? '',
  };

  if (input.session) {
    const created = await IncidentEventModel.create([eventData], { session: input.session });
    return created[0];
  }

  return IncidentEventModel.create(eventData);
}

export async function listEventsForIncident(
  incidentId: string | mongoose.Types.ObjectId,
): Promise<IncidentEventDocument[]> {
  return IncidentEventModel.find({ incidentId }).sort({ createdAt: 1 });
}
