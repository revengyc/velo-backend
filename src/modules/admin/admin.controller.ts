import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/response';
import {
  ListAdminEventsQuery,
  ListAdminUsersQuery,
  UpdateAdminEventStatusInput,
  UpdateAdminUserInput,
} from './admin.schema';
import {
  getPlatformStats,
  listAdminEvents,
  listAdminUsers,
  updateAdminEventStatus,
  updateAdminUser,
} from './admin.service';

export const getAdminStatsController = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getPlatformStats();
  sendSuccess(res, data);
});

export const listAdminUsersController = asyncHandler(async (req: Request, res: Response) => {
  const result = await listAdminUsers(req.query as unknown as ListAdminUsersQuery);
  sendSuccess(res, result.items, 200, result.meta);
});

export const updateAdminUserController = asyncHandler(async (req: Request, res: Response) => {
  const user = await updateAdminUser(
    String(req.params.id),
    req.user!.id,
    req.body as UpdateAdminUserInput,
  );
  sendSuccess(res, { user });
});

export const listAdminEventsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await listAdminEvents(req.query as unknown as ListAdminEventsQuery);
  sendSuccess(res, result.items, 200, result.meta);
});

export const updateAdminEventStatusController = asyncHandler(
  async (req: Request, res: Response) => {
    const event = await updateAdminEventStatus(
      String(req.params.id),
      req.body as UpdateAdminEventStatusInput,
    );
    sendSuccess(res, { event });
  },
);
