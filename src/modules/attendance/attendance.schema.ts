import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const attendanceEventParamSchema = z.object({
  eventId: z.string().regex(objectIdRegex, 'Invalid event ID'),
});

export const checkInSchema = z
  .object({
    bookingId: z.string().regex(objectIdRegex, 'Invalid booking ID').optional(),
    bookingReference: z.string().trim().min(4).max(32).toUpperCase().optional(),
  })
  .refine((data) => Boolean(data.bookingId || data.bookingReference), {
    message: 'Either bookingId or bookingReference must be provided',
  });

export type CheckInInput = z.infer<typeof checkInSchema>;
