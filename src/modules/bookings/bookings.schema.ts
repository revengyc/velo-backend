import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const createBookingSchema = z.object({
  eventId: z.string().regex(objectIdRegex, 'Invalid event ID'),
  idempotencyKey: z.string().trim().min(1).max(128).optional(),
});

export const bookingIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid booking ID'),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
