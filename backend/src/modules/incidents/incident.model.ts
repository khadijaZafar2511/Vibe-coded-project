import mongoose, { Schema, type Document, type Model } from 'mongoose';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_STATUSES,
  PRIORITY_TIERS,
  type IncidentCategory,
  type IncidentStatus,
  type PriorityTier,
} from '../../types/common.js';

export interface IncidentImageSubdoc {
  url: string;
  publicId: string;
  mimeType: string;
  bytes: number;
  uploadedAt: Date;
}

export interface IncidentAiAnalysisSubdoc {
  status: 'pending' | 'completed' | 'failed' | 'skipped';
  suggestedCategory: IncidentCategory | null;
  suggestedSeverity: 'low' | 'medium' | 'high' | 'critical' | null;
  visibleEvidence: string[];
  explanation: string | null;
  confidence: number | null;
  needsHumanReview: boolean;
  reviewReason: string | null;
  provider: string | null;
  model: string | null;
  analyzedAt: Date | null;
  failureReason: string | null;
}

export interface IncidentPrioritySubdoc {
  calculatedScore: number | null;
  calculatedTier: PriorityTier | null;
  factors: {
    severity: number | null;
    affectedPopulation: number | null;
    sensitiveLocationProximity: number | null;
    timeUnresolved: number | null;
    recurrence: number | null;
  };
  rationale: string[];
  isOverridden: boolean;
  overriddenScore: number | null;
  overriddenTier: PriorityTier | null;
  overrideReason: string | null;
  overriddenBy: mongoose.Types.ObjectId | null;
  overriddenAt: Date | null;
}

export interface IncidentResolutionSubdoc {
  submissionId: mongoose.Types.ObjectId | null;
  officerNote: string | null;
  afterImages: IncidentImageSubdoc[];
  submittedBy: mongoose.Types.ObjectId | null;
  submittedAt: Date | null;
  verificationStatus: 'none' | 'pending_review' | 'approved' | 'rejected';
  verifiedBy: mongoose.Types.ObjectId | null;
  verifiedAt: Date | null;
  verificationNote: string | null;
}

export interface IncidentResolutionHistorySubdoc {
  submissionId: mongoose.Types.ObjectId;
  officerNote: string;
  submittedBy: mongoose.Types.ObjectId;
  submittedAt: Date;
  verificationStatus: 'pending_review' | 'approved' | 'rejected';
  verifiedBy: mongoose.Types.ObjectId | null;
  verifiedAt: Date | null;
  verificationNote: string | null;
}

export interface IncidentDocument extends Document {
  _id: mongoose.Types.ObjectId;
  referenceCode: string;
  title: string;
  description: string;
  category: IncidentCategory;
  status: IncidentStatus;
  location: {
    type: 'Point';
    coordinates: [number, number]; // GeoJSON [longitude, latitude]
    addressSummary: string;
    areaName: string;
    confirmedByCitizen: boolean;
  };
  images: IncidentImageSubdoc[];
  reportedBy: mongoose.Types.ObjectId;
  aiAnalysis: IncidentAiAnalysisSubdoc;
  duplicateGroupId: string | null;
  duplicateReviewStatus: 'none' | 'pending' | 'confirmed' | 'rejected';
  descriptionEmbedding: number[];
  priority: IncidentPrioritySubdoc;
  assignedDepartment: mongoose.Types.ObjectId | null;
  assignedTo: mongoose.Types.ObjectId | null;
  resolution: IncidentResolutionSubdoc;
  resolutionHistory: IncidentResolutionHistorySubdoc[];
  workflowRevision: number;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const incidentImageSchema = new Schema<IncidentImageSubdoc>(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    mimeType: { type: String, required: true },
    bytes: { type: Number, required: true, min: 1 },
    uploadedAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false },
);

const incidentResolutionHistorySchema = new Schema<IncidentResolutionHistorySubdoc>(
  {
    submissionId: { type: Schema.Types.ObjectId, required: true },
    officerNote: { type: String, required: true, trim: true, maxlength: 1000 },
    submittedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    submittedAt: { type: Date, required: true },
    verificationStatus: {
      type: String,
      enum: ['pending_review', 'approved', 'rejected'],
      required: true,
    },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
    verificationNote: { type: String, default: null, trim: true, maxlength: 1000 },
  },
  { _id: false },
);

const incidentSchema = new Schema<IncidentDocument>(
  {
    referenceCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 4,
      maxlength: 140,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2500,
    },
    category: {
      type: String,
      enum: INCIDENT_CATEGORIES,
      required: true,
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      required: true,
      default: 'submitted',
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (coords: number[]) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'Location coordinates must be [longitude, latitude] within valid bounds',
        },
      },
      addressSummary: { type: String, default: '', trim: true, maxlength: 240 },
      areaName: { type: String, default: '', trim: true, maxlength: 120 },
      confirmedByCitizen: { type: Boolean, required: true, default: false },
    },
    images: {
      type: [incidentImageSchema],
      default: [],
    },
    reportedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    aiAnalysis: {
      status: {
        type: String,
        enum: ['pending', 'completed', 'failed', 'skipped'],
        default: 'pending',
      },
      suggestedCategory: {
        type: String,
        enum: [...INCIDENT_CATEGORIES, null],
        default: null,
      },
      suggestedSeverity: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical', null],
        default: null,
      },
      visibleEvidence: { type: [String], default: [] },
      explanation: { type: String, default: null },
      confidence: { type: Number, min: 0, max: 1, default: null },
      needsHumanReview: { type: Boolean, default: true },
      reviewReason: { type: String, default: null },
      provider: { type: String, default: null },
      model: { type: String, default: null },
      analyzedAt: { type: Date, default: null },
      failureReason: { type: String, default: null },
    },
    duplicateGroupId: {
      type: String,
      default: null,
    },
    duplicateReviewStatus: {
      type: String,
      enum: ['none', 'pending', 'confirmed', 'rejected'],
      default: 'none',
    },
    descriptionEmbedding: {
      type: [Number],
      default: [],
      select: false,
    },
    priority: {
      calculatedScore: { type: Number, min: 0, max: 100, default: null },
      calculatedTier: {
        type: String,
        enum: [...PRIORITY_TIERS, null],
        default: null,
      },
      factors: {
        severity: { type: Number, min: 0, max: 100, default: null },
        affectedPopulation: { type: Number, min: 0, max: 100, default: null },
        sensitiveLocationProximity: { type: Number, min: 0, max: 100, default: null },
        timeUnresolved: { type: Number, min: 0, max: 100, default: null },
        recurrence: { type: Number, min: 0, max: 100, default: null },
      },
      rationale: { type: [String], default: [] },
      isOverridden: { type: Boolean, default: false },
      overriddenScore: { type: Number, min: 0, max: 100, default: null },
      overriddenTier: {
        type: String,
        enum: [...PRIORITY_TIERS, null],
        default: null,
      },
      overrideReason: { type: String, default: null },
      overriddenBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      overriddenAt: { type: Date, default: null },
    },
    assignedDepartment: {
      type: Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolution: {
      submissionId: { type: Schema.Types.ObjectId, default: null },
      officerNote: { type: String, default: null },
      afterImages: { type: [incidentImageSchema], default: [] },
      submittedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      submittedAt: { type: Date, default: null },
      verificationStatus: {
        type: String,
        enum: ['none', 'pending_review', 'approved', 'rejected'],
        default: 'none',
      },
      verifiedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      verifiedAt: { type: Date, default: null },
      verificationNote: { type: String, default: null },
    },
    resolutionHistory: {
      type: [incidentResolutionHistorySchema],
      default: [],
    },
    workflowRevision: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    isDemoData: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

incidentSchema.index({ location: '2dsphere' });
incidentSchema.index({ category: 1, status: 1 });
incidentSchema.index({ createdAt: -1 });
incidentSchema.index({ reportedBy: 1, createdAt: -1 });
incidentSchema.index({ duplicateGroupId: 1 });
incidentSchema.index({ assignedDepartment: 1, status: 1 });
incidentSchema.index({ assignedTo: 1, status: 1 });

export const IncidentModel: Model<IncidentDocument> =
  mongoose.models.Incident ?? mongoose.model<IncidentDocument>('Incident', incidentSchema);
