export type UserRole = 'citizen' | 'admin' | 'officer';

export const INCIDENT_CATEGORIES = [
  'pothole',
  'garbage',
  'water_leakage',
  'broken_streetlight',
  'sewerage_problem',
] as const;

export type IncidentCategory = (typeof INCIDENT_CATEGORIES)[number];

export const INCIDENT_STATUSES = [
  'submitted',
  'under_review',
  'assigned',
  'in_progress',
  'awaiting_verification',
  'resolved',
  'rejected',
  'reopened',
] as const;

export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const PRIORITY_TIERS = ['low', 'medium', 'high', 'critical'] as const;

export type PriorityTier = (typeof PRIORITY_TIERS)[number];

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId: string | null;
}
