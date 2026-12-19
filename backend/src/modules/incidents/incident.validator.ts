import { z } from 'zod';
import { INCIDENT_CATEGORIES, INCIDENT_STATUSES } from '../../types/common.js';

const locationSchema = z
  .object({
    coordinates: z
      .tuple([
        z.number().min(-180).max(180),
        z.number().min(-90).max(90),
      ])
      .describe('[longitude, latitude]'),
    addressSummary: z.string().trim().max(240).optional().default(''),
    areaName: z.string().trim().max(120).optional().default(''),
    confirmedByCitizen: z.boolean(),
  })
  .strict()
  .refine((location) => location.confirmedByCitizen, {
    message: 'Citizen location confirmation is required',
    path: ['confirmedByCitizen'],
  });

export const createIncidentSchema = z
  .object({
    title: z.string().trim().min(4).max(140),
    description: z.string().trim().min(10).max(2500),
    category: z.enum(INCIDENT_CATEGORIES),
    location: locationSchema,
  })
  .strict();

export const listIncidentsQuerySchema = z
  .object({
    page: z.coerce.number().int().safe().min(1).max(10000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    category: z.enum(INCIDENT_CATEGORIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    search: z.string().trim().max(140).optional(),
    sort: z
      .enum(['createdAt', '-createdAt', 'referenceCode', '-referenceCode'])
      .default('-createdAt'),
  })
  .strict();

export const incidentIdParamsSchema = z
  .object({
    id: z.string().regex(/^[a-f\d]{24}$/i, 'A valid MongoDB ObjectId is required'),
  })
  .strict();

export const duplicateReviewSchema = z
  .object({
    candidateId: z.string().regex(/^[a-f\d]{24}$/i),
  })
  .strict();

export const priorityOverrideSchema = z
  .object({
    score: z.number().int().min(0).max(100),
    reason: z.string().trim().min(1).max(1000),
  })
  .strict();

export type CreateIncidentInput = z.infer<typeof createIncidentSchema>;
export type ListIncidentsQuery = z.infer<typeof listIncidentsQuerySchema>;
