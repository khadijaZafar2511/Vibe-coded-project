import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { UserRole } from '../../types/common.js';

export const INCIDENT_EVENT_ACTIONS = [
  'incident_created',
  'ai_analysis_completed',
  'ai_analysis_failed',
  'duplicate_flagged',
  'duplicate_confirmed',
  'duplicate_rejected',
  'priority_calculated',
  'priority_overridden',
  'incident_assigned',
  'incident_reassigned',
  'department_changed',
  'status_changed',
  'progress_note_submitted',
  'resolution_submitted',
  'resolution_verified',
  'resolution_rejected',
  'incident_rejected',
  'incident_reopened',
  'review_requested',
] as const;

export type IncidentEventAction = (typeof INCIDENT_EVENT_ACTIONS)[number];

export interface IncidentEventDocument extends Document {
  _id: mongoose.Types.ObjectId;
  incidentId: mongoose.Types.ObjectId;
  action: IncidentEventAction;
  performedBy: mongoose.Types.ObjectId;
  actorRole: UserRole;
  previousValue: Record<string, unknown> | string | null;
  newValue: Record<string, unknown> | string | null;
  note: string;
  createdAt: Date;
}

const incidentEventSchema = new Schema<IncidentEventDocument>(
  {
    incidentId: {
      type: Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
    },
    action: {
      type: String,
      enum: INCIDENT_EVENT_ACTIONS,
      required: true,
    },
    performedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actorRole: {
      type: String,
      enum: ['citizen', 'admin', 'officer'],
      required: true,
    },
    previousValue: {
      type: Schema.Types.Mixed,
      default: null,
    },
    newValue: {
      type: Schema.Types.Mixed,
      default: null,
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

incidentEventSchema.index({ incidentId: 1, createdAt: 1 });

function blockMutation(): never {
  throw new Error('IncidentEvent records are immutable and append-only');
}

incidentEventSchema.pre('save', function blockExistingDocumentMutation() {
  if (!this.isNew) {
    blockMutation();
  }
});

incidentEventSchema.pre('updateOne', { document: true, query: true }, blockMutation);
incidentEventSchema.pre('updateMany', blockMutation);
incidentEventSchema.pre('findOneAndUpdate', blockMutation);
incidentEventSchema.pre('replaceOne', blockMutation);
incidentEventSchema.pre('findOneAndReplace', blockMutation);
incidentEventSchema.pre('deleteOne', { document: true, query: true }, blockMutation);
incidentEventSchema.pre('deleteMany', blockMutation);
incidentEventSchema.pre('findOneAndDelete', blockMutation);

export const IncidentEventModel: Model<IncidentEventDocument> =
  mongoose.models.IncidentEvent ??
  mongoose.model<IncidentEventDocument>('IncidentEvent', incidentEventSchema);
