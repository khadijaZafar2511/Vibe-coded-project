import type { AuthenticatedUser } from '../../types/common.js';
import type { IncidentDocument } from './incident.model.js';

/**
 * Enforces backend ownership and role-based access rules for incident records.
 * Citizens may access only reports they created.
 * Department officers may access only incidents assigned to them or their department.
 * Administrators have citywide operational visibility.
 */
export function canUserViewIncident(
  user: AuthenticatedUser,
  incident: Pick<IncidentDocument, 'reportedBy' | 'assignedDepartment' | 'assignedTo'>,
): boolean {
  if (user.role === 'admin') {
    return true;
  }

  if (user.role === 'citizen') {
    return incident.reportedBy.toString() === user.id;
  }

  if (user.role === 'officer') {
    const assignedToMatch = incident.assignedTo?.toString() === user.id;
    const departmentMatch =
      Boolean(user.departmentId) && incident.assignedDepartment?.toString() === user.departmentId;
    return Boolean(assignedToMatch || departmentMatch);
  }

  return false;
}

/**
 * Officers may only mutate progress or submit resolution evidence on incidents
 * assigned directly to them or to their authorized department.
 */
export function canOfficerActOnIncident(
  user: AuthenticatedUser,
  incident: Pick<IncidentDocument, 'assignedDepartment' | 'assignedTo'>,
): boolean {
  if (user.role !== 'officer') {
    return false;
  }

  const assignedToMatch = incident.assignedTo?.toString() === user.id;
  if (!assignedToMatch) {
    return false;
  }

  if (!incident.assignedDepartment) {
    return false;
  }

  return Boolean(
    user.departmentId &&
      incident.assignedDepartment.toString() === user.departmentId,
  );
}
