import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendSuccess } from '../../utils/response';
import { CreateBookingInput } from './bookings.schema';
import { cancelBooking, createBooking, getBookingById } from './bookings.service';

export const createBookingController = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as CreateBookingInput;
  const headerKey = req.header('idempotency-key')?.trim();
  const idempotencyKey = headerKey || body.idempotencyKey;

  const result = await createBooking(req.user!.id, body.eventId, idempotencyKey);
  if (result.idempotentReplay) {
    sendSuccess(res, { booking: result.booking, idempotentReplay: true }, 200);
    return;
  }
  sendCreated(res, { booking: result.booking, idempotentReplay: false });
});

export const cancelBookingController = asyncHandler(async (req: Request, res: Response) => {
  const booking = await cancelBooking(req.user!.id, String(req.params.id));
  sendSuccess(res, { booking });
});

export const getBookingController = asyncHandler(async (req: Request, res: Response) => {
  const booking = await getBookingById(req.user!.id, String(req.params.id));
  sendSuccess(res, { booking });
});
