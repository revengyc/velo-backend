import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  cancelBookingController,
  createBookingController,
  getBookingController,
} from './bookings.controller';
import { bookingIdParamSchema, createBookingSchema } from './bookings.schema';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /bookings:
 *   post:
 *     tags: [Bookings]
 *     summary: Book a seat for an event (supports Idempotency-Key header)
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       201:
 *         description: Booking confirmed
 */
router.post('/', validate({ body: createBookingSchema }), createBookingController);

/**
 * @openapi
 * /bookings/{id}:
 *   get:
 *     tags: [Bookings]
 *     summary: Get booking details for current user
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Booking details
 */
router.get('/:id', validate({ params: bookingIdParamSchema }), getBookingController);

/**
 * @openapi
 * /bookings/{id}/cancel:
 *   post:
 *     tags: [Bookings]
 *     summary: Cancel a confirmed booking
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Booking cancelled
 */
router.post('/:id/cancel', validate({ params: bookingIdParamSchema }), cancelBookingController);

export default router;
