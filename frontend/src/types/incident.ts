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
  | 'resolved'
  | 'rejected';

export type PriorityTier = 'low' | 'medium' | 'high' | 'critical';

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
  resolved: 'Resolved',
  rejected: 'Rejected',
};

export const PRIORITY_TIER_LABELS: Record<PriorityTier, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};
