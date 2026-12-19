import { apiRequest } from './apiClient';
import type { IncidentDto, IncidentCategory, IncidentStatus } from '@/types/incident';

export interface CreateIncidentPayload {
  title: string;
  description: string;
  category: IncidentCategory;
  location: {
    coordinates: [number, number];
    addressSummary: string;
    areaName: string;
    confirmedByCitizen: boolean;
  };
}

export interface IncidentListMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface IncidentEventDto {
  id: string;
  incidentId: string;
  action: string;
  actorId?: string;
  actorRole: 'citizen' | 'admin' | 'officer';
  previousValue: Record<string, unknown> | string | null;
  newValue: Record<string, unknown> | string | null;
  note: string;
  createdAt: string;
}

export interface IncidentStats {
  total: number;
  unresolved: number;
  highCritical: number;
  byStatus: Array<{ status: string; count: number }>;
  byCategory: Array<{ category: string; count: number }>;
  byPriority: Array<{ tier: string | null; count: number }>;
}

export interface DuplicateCandidate {
  incident: IncidentDto;
  distanceMeters: number;
  matchScore: number;
  reason: string;
}

export async function createIncident(payload: CreateIncidentPayload): Promise<IncidentDto> {
  const response = await apiRequest<{ incident: IncidentDto }>('/incidents', {
    method: 'POST',
    body: payload,
  });
  return response.data.incident;
}

export async function listIncidents(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  category?: IncidentCategory;
  status?: IncidentStatus;
  sort?: 'createdAt' | '-createdAt' | 'referenceCode' | '-referenceCode';
} = {}): Promise<{ incidents: IncidentDto[]; meta: IncidentListMeta }> {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const query = searchParams.toString();
  const response = await apiRequest<{ incidents: IncidentDto[] }>(
    `/incidents${query ? `?${query}` : ''}`,
  );
  return {
    incidents: response.data.incidents,
    meta: response.meta as unknown as IncidentListMeta,
  };
}

export async function getIncident(id: string): Promise<IncidentDto> {
  const response = await apiRequest<{ incident: IncidentDto }>(`/incidents/${id}`);
  return response.data.incident;
}

export async function getIncidentEvents(id: string): Promise<IncidentEventDto[]> {
  const response = await apiRequest<{ events: IncidentEventDto[] }>(
    `/incidents/${id}/events`,
  );
  return response.data.events;
}

export async function getIncidentStats(): Promise<IncidentStats> {
  const response = await apiRequest<{ stats: IncidentStats }>('/incidents/stats');
  return response.data.stats;
}

export async function getDuplicateCandidates(
  id: string,
): Promise<DuplicateCandidate[]> {
  const response = await apiRequest<{ candidates: DuplicateCandidate[] }>(
    `/incidents/${id}/candidates`,
  );
  return response.data.candidates;
}

export async function assignIncident(
  id: string,
  departmentId: string,
  officerId?: string,
): Promise<IncidentDto> {
  const response = await apiRequest<{ incident: IncidentDto }>(
    `/incidents/${id}/assign`,
    {
      method: 'POST',
      body: { departmentId, ...(officerId ? { officerId } : {}) },
    },
  );
  return response.data.incident;
}

export async function updateIncidentStatus(
  id: string,
  status: 'under_review' | 'in_progress',
  note?: string,
): Promise<IncidentDto> {
  const response = await apiRequest<{ incident: IncidentDto }>(
    `/incidents/${id}/status`,
    {
      method: 'PATCH',
      body: { status, ...(note ? { note } : {}) },
    },
  );
  return response.data.incident;
}

export async function submitProgress(id: string, note: string): Promise<IncidentDto> {
  const response = await apiRequest<{ incident: IncidentDto }>(
    `/incidents/${id}/progress`,
    { method: 'POST', body: { note } },
  );
  return response.data.incident;
}

export async function submitResolution(id: string, note: string): Promise<IncidentDto> {
  const response = await apiRequest<{ incident: IncidentDto }>(
    `/incidents/${id}/resolution`,
    { method: 'POST', body: { note } },
  );
  return response.data.incident;
}

export async function verifyResolution(
  id: string,
  decision: 'approved' | 'rejected',
  note: string,
): Promise<IncidentDto> {
  const response = await apiRequest<{ incident: IncidentDto }>(
    `/incidents/${id}/verification`,
    { method: 'POST', body: { decision, note } },
  );
  return response.data.incident;
}

export async function rejectIncident(id: string, reason: string): Promise<IncidentDto> {
  const response = await apiRequest<{ incident: IncidentDto }>(
    `/incidents/${id}/rejection`,
    { method: 'POST', body: { reason } },
  );
  return response.data.incident;
}

export async function reopenIncident(id: string, reason: string): Promise<IncidentDto> {
  const response = await apiRequest<{ incident: IncidentDto }>(
    `/incidents/${id}/reopen`,
    { method: 'POST', body: { reason } },
  );
  return response.data.incident;
}

export async function reviewDuplicate(
  id: string,
  candidateId: string,
  decision: 'confirmed' | 'rejected',
): Promise<IncidentDto> {
  const response = await apiRequest<{ incident: IncidentDto }>(
    `/incidents/${id}/duplicates/${decision}`,
    { method: 'POST', body: { candidateId } },
  );
  return response.data.incident;
}

export async function overridePriority(
  id: string,
  score: number,
  reason: string,
): Promise<IncidentDto> {
  const response = await apiRequest<{ incident: IncidentDto }>(
    `/incidents/${id}/priority`,
    { method: 'PATCH', body: { score, reason } },
  );
  return response.data.incident;
}
