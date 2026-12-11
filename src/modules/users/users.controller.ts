import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/response';
import { UpdateProfileInput } from './users.schema';
import { getUserBookingHistory, getUserProfile, updateUserProfile } from './users.service';

export const getProfileController = asyncHandler(async (req: Request, res: Response) => {
  const profile = await getUserProfile(req.user!.id);
  sendSuccess(res, { user: profile });
});

export const updateProfileController = asyncHandler(async (req: Request, res: Response) => {
  const profile = await updateUserProfile(req.user!.id, req.body as UpdateProfileInput);
  sendSuccess(res, { user: profile });
});

export const getMyBookingsController = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const result = await getUserBookingHistory(req.user!.id, page, limit);
  sendSuccess(res, result.items, 200, result.meta);
});
