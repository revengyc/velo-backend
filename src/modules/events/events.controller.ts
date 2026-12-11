import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendCreated, sendSuccess } from '../../utils/response';
import { CreateEventInput, ListEventsQuery, UpdateEventInput } from './events.schema';
import {
  cancelEvent,
  createEvent,
  getEventById,
  listOrganizerEvents,
  listPublicEvents,
  publishEvent,
  unpublishEvent,
  updateEvent,
} from './events.service';

export const listEventsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await listPublicEvents(req.query as unknown as ListEventsQuery);
  sendSuccess(res, result.items, 200, result.meta);
});

export const getEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await getEventById(String(req.params.id), req.user);
  sendSuccess(res, { event });
});

export const listMyEventsController = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const result = await listOrganizerEvents(req.user!.id, page, limit);
  sendSuccess(res, result.items, 200, result.meta);
});

export const createEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await createEvent(req.user!.id, req.body as CreateEventInput);
  sendCreated(res, { event });
});

export const updateEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await updateEvent(String(req.params.id), req.user!, req.body as UpdateEventInput);
  sendSuccess(res, { event });
});

export const publishEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await publishEvent(String(req.params.id), req.user!);
  sendSuccess(res, { event });
});

export const unpublishEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await unpublishEvent(String(req.params.id), req.user!);
  sendSuccess(res, { event });
});

export const cancelEventController = asyncHandler(async (req: Request, res: Response) => {
  const event = await cancelEvent(String(req.params.id), req.user!);
  sendSuccess(res, { event });
});
