import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { checkInController, getAttendeesController } from './attendance.controller';
import { attendanceEventParamSchema, checkInSchema } from './attendance.schema';

const router = Router();

router.use(authenticate, authorize('organizer', 'admin'));

/**
 * @openapi
 * /attendance/events/{eventId}:
 *   get:
 *     tags: [Attendance]
 *     summary: Get attendee list and check-in stats for an event
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Attendee list and stats
 */
router.get(
  '/events/:eventId',
  validate({ params: attendanceEventParamSchema }),
  getAttendeesController,
);

/**
 * @openapi
 * /attendance/events/{eventId}/check-in:
 *   post:
 *     tags: [Attendance]
 *     summary: Mark a confirmed booking as checked-in
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Attendee checked in
 */
router.post(
  '/events/:eventId/check-in',
  validate({ params: attendanceEventParamSchema, body: checkInSchema }),
  checkInController,
);

export default router;
