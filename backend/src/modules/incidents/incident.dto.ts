import type { IncidentDocument } from './incident.model.js';
import type { AuthenticatedUser } from '../../types/common.js';

export interface IncidentResolutionDto {
  submissionId: string | null;
  officerNote: string | null;
  submittedAt: Date | null;
  verificationStatus: IncidentDocument['resolution']['verificationStatus'];
  verifiedAt: Date | null;
  verificationNote: string | null;
  submittedBy?: string;
  verifiedBy?: string;
}

export interface IncidentResolutionHistoryDto extends IncidentResolutionDto {
  submissionId: string;
  officerNote: string;
  submittedBy: string;
  submittedAt: Date;
  verificationStatus: 'pending_review' | 'approved' | 'rejected';
}

export interface IncidentDto {
  id: string;
  referenceCode: string;
  title: string;
  description: string;
  category: IncidentDocument['category'];
  status: IncidentDocument['status'];
  location: {
    type: 'Point';
    coordinates: [number, number];
    addressSummary: string;
    areaName: string;
    confirmedByCitizen: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
  assignment?: {
    departmentId: string | null;
    officerId: string | null;
  };
  resolution?: IncidentResolutionDto | null;
  resolutionHistory?: IncidentResolutionHistoryDto[];
  aiAnalysis?: IncidentDocument['aiAnalysis'];
  priority?: IncidentDocument['priority'];
  duplicateGroupId?: string | null;
  duplicateReviewStatus?: IncidentDocument['duplicateReviewStatus'];
}

export function toIncidentDto(
  incident: IncidentDocument,
  user?: AuthenticatedUser,
): IncidentDto {
  const base: IncidentDto = {
    id: incident._id.toString(),
    referenceCode: incident.referenceCode,
    title: incident.title,
    description: incident.description,
    category: incident.category,
    status: incident.status,
    location: {
      type: 'Point',
      coordinates: [incident.location.coordinates[0], incident.location.coordinates[1]],
      addressSummary: incident.location.addressSummary,
      areaName: incident.location.areaName,
      confirmedByCitizen: incident.location.confirmedByCitizen,
    },
    createdAt: incident.createdAt,
    updatedAt: incident.updatedAt,
    aiAnalysis: incident.aiAnalysis,
    priority: incident.priority,
    duplicateGroupId: incident.duplicateGroupId,
    duplicateReviewStatus: incident.duplicateReviewStatus,
  };

  if (!user) {
    return base;
  }

  if (user.role === 'admin' || user.role === 'officer') {
    base.assignment = {
      departmentId: incident.assignedDepartment?.toString() ?? null,
      officerId: incident.assignedTo?.toString() ?? null,
    };
  }

  if (incident.resolution) {
    base.resolution = {
      submissionId: incident.resolution.submissionId?.toString() ?? null,
      officerNote: incident.resolution.officerNote,
      submittedAt: incident.resolution.submittedAt,
      verificationStatus: incident.resolution.verificationStatus,
      verifiedAt: incident.resolution.verifiedAt,
      verificationNote: incident.resolution.verificationNote,
      ...(user.role === 'admin' || user.role === 'officer'
        ? {
            submittedBy: incident.resolution.submittedBy?.toString(),
            verifiedBy: incident.resolution.verifiedBy?.toString(),
          }
        : {}),
    };
  }

  if (user.role === 'admin') {
    base.resolutionHistory = incident.resolutionHistory.map((record) => ({
      submissionId: record.submissionId.toString(),
      officerNote: record.officerNote,
      submittedBy: record.submittedBy.toString(),
      submittedAt: record.submittedAt,
      verificationStatus: record.verificationStatus,
      verifiedBy: record.verifiedBy?.toString(),
      verifiedAt: record.verifiedAt,
      verificationNote: record.verificationNote,
    }));
  }

  return base;
}
