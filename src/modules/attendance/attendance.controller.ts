import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/response';
import { CheckInInput } from './attendance.schema';
import { checkInAttendee, getEventAttendees } from './attendance.service';

export const getAttendeesController = asyncHandler(async (req: Request, res: Response) => {
  const data = await getEventAttendees(String(req.params.eventId), req.user!);
  sendSuccess(res, data);
});

export const checkInController = asyncHandler(async (req: Request, res: Response) => {
  const booking = await checkInAttendee(
    String(req.params.eventId),
    req.user!,
    req.body as CheckInInput,
  );
  sendSuccess(res, { booking });
});
