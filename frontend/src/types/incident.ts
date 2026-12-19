export type IncidentCategory =
  | 'pothole'
  | 'garbage'
  | 'water_leakage'
  | 'broken_streetlight'
  | 'sewerage_problem';

export type IncidentStatus =
  | 'submitted'
  | 'under_review'
  | 'assigned'
  | 'in_progress'
  | 'awaiting_verification'
  | 'resolved'
  | 'rejected'
  | 'reopened';

export type PriorityTier = 'low' | 'medium' | 'high' | 'critical';

export interface IncidentLocationDto {
  type: 'Point';
  coordinates: [number, number];
  addressSummary: string;
  areaName: string;
  confirmedByCitizen: boolean;
}

export interface IncidentAiAnalysisDto {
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
  analyzedAt: string | null;
  failureReason: string | null;
}

export interface IncidentPriorityDto {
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
}

export interface IncidentDto {
  id: string;
  referenceCode: string;
  title: string;
  description: string;
  category: IncidentCategory;
  status: IncidentStatus;
  location: IncidentLocationDto;
  createdAt: string;
  updatedAt: string;
  assignment?: {
    departmentId: string | null;
    officerId: string | null;
  };
  aiAnalysis?: IncidentAiAnalysisDto;
  priority?: IncidentPriorityDto;
  duplicateGroupId?: string | null;
  duplicateReviewStatus?: 'none' | 'pending' | 'confirmed' | 'rejected';
  resolution?: {
    submissionId: string | null;
    officerNote: string | null;
    submittedAt: string | null;
    verificationStatus: 'none' | 'pending_review' | 'approved' | 'rejected';
    verifiedAt: string | null;
    verificationNote: string | null;
    submittedBy?: string;
    verifiedBy?: string;
  } | null;
  resolutionHistory?: Array<{
    submissionId: string;
    officerNote: string;
    submittedBy: string;
    submittedAt: string;
    verificationStatus: 'pending_review' | 'approved' | 'rejected';
    verifiedBy?: string;
    verifiedAt: string | null;
    verificationNote: string | null;
  }>;
}

export const INCIDENT_CATEGORY_LABELS: Record<IncidentCategory, string> = {
  pothole: 'Pothole & Road Damage',
  garbage: 'Garbage Accumulation',
  water_leakage: 'Water Leakage',
  broken_streetlight: 'Broken Streetlight',
  sewerage_problem: 'Sewerage Problem',
};

export const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  submitted: 'Submitted',
  under_review: 'Under Review',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  awaiting_verification: 'Awaiting Verification',
  resolved: 'Resolved',
  rejected: 'Rejected',
  reopened: 'Reopened',
};

export const PRIORITY_TIER_LABELS: Record<PriorityTier, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};
