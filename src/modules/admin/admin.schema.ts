import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const userIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid user ID'),
});

export const adminEventIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid event ID'),
});

export const listAdminUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  role: z.enum(['user', 'organizer', 'admin']).optional(),
  search: z.string().trim().optional(),
});

export const updateAdminUserSchema = z
  .object({
    role: z.enum(['user', 'organizer', 'admin']).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => data.role !== undefined || data.isActive !== undefined, {
    message: 'At least one field (role or isActive) must be provided',
  });

export const listAdminEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(['draft', 'published', 'cancelled']).optional(),
  search: z.string().trim().optional(),
});

export const updateAdminEventStatusSchema = z.object({
  status: z.enum(['draft', 'published', 'cancelled']),
});

export type UpdateAdminUserInput = z.infer<typeof updateAdminUserSchema>;
export type ListAdminUsersQuery = z.infer<typeof listAdminUsersQuerySchema>;
export type ListAdminEventsQuery = z.infer<typeof listAdminEventsQuerySchema>;
export type UpdateAdminEventStatusInput = z.infer<typeof updateAdminEventStatusSchema>;
