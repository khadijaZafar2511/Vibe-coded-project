import { z } from 'zod';

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'A valid MongoDB ObjectId is required');

export const statusUpdateSchema = z
  .object({
    status: z.enum(['under_review', 'in_progress']),
    note: z.string().trim().min(1).max(1000).optional(),
  })
  .strict();

export const assignIncidentSchema = z
  .object({
    departmentId: objectIdSchema,
    officerId: objectIdSchema.optional(),
  })
  .strict();

export const progressNoteSchema = z
  .object({
    note: z.string().trim().min(1).max(1000),
  })
  .strict();

export const resolutionNoteSchema = z
  .object({
    note: z.string().trim().min(1).max(1000),
  })
  .strict();

export const verificationSchema = z
  .object({
    decision: z.enum(['approved', 'rejected']),
    note: z.string().trim().max(1000).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.decision === 'rejected' && (!value.note || value.note.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['note'],
        message: 'A reason is required when requesting further work',
      });
    }
  });

export const reasonSchema = z
  .object({
    reason: z.string().trim().min(1).max(1000),
  })
  .strict();

export const incidentWorkflowIdParamsSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export type StatusUpdateInput = z.infer<typeof statusUpdateSchema>;
export type AssignIncidentInput = z.infer<typeof assignIncidentSchema>;
export type ProgressNoteInput = z.infer<typeof progressNoteSchema>;
export type ResolutionNoteInput = z.infer<typeof resolutionNoteSchema>;
export type VerificationInput = z.infer<typeof verificationSchema>;
export type ReasonInput = z.infer<typeof reasonSchema>;
