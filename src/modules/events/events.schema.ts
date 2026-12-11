import { z } from 'zod';
import { EVENT_CATEGORIES } from './event.model';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const eventIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid event ID'),
});

const baseEventSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
  category: z.enum(EVENT_CATEGORIES),
  venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(240),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  registrationDeadline: z.coerce.date(),
  capacity: z.coerce.number().int().min(1, 'Capacity must be at least 1').max(100000),
  status: z.enum(['draft', 'published']).optional(),
});

export const createEventSchema = baseEventSchema.superRefine((data, ctx) => {
  if (data.endDate <= data.startDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['endDate'],
      message: 'End date must be after start date',
    });
  }
  if (data.registrationDeadline > data.startDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['registrationDeadline'],
      message: 'Registration deadline cannot be after event start date',
    });
  }
});

export const updateEventSchema = baseEventSchema.omit({ status: true }).partial();

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  search: z.string().trim().optional(),
  category: z.enum(EVENT_CATEGORIES).optional(),
  location: z.string().trim().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  availableOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
