import mongoose, { Schema, type Document, type Model } from 'mongoose';
import { INCIDENT_CATEGORIES, type IncidentCategory } from '../../types/common.js';

export interface DepartmentDocument extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  code: string;
  description: string;
  supportedCategories: IncidentCategory[];
  contactEmail: string;
  contactPhone: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const departmentSchema = new Schema<DepartmentDocument>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 120,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 24,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    supportedCategories: {
      type: [String],
      enum: INCIDENT_CATEGORIES,
      required: true,
      default: [],
    },
    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    contactPhone: {
      type: String,
      default: '',
      trim: true,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

departmentSchema.index({ isActive: 1, supportedCategories: 1 });

export const DepartmentModel: Model<DepartmentDocument> =
  mongoose.models.Department ??
  mongoose.model<DepartmentDocument>('Department', departmentSchema);
