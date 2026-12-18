import crypto from 'node:crypto';

/**
 * Generates a readable civic incident reference code (e.g., CP-2026-8F3A1C)
 * so internal MongoDB ObjectIds are never the primary user-facing reference.
 */
export function generateIncidentReferenceCode(date = new Date()): string {
  const year = date.getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CP-${year}-${suffix}`;
}
