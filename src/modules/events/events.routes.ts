import { Router } from 'express';
import { authenticate, authorize, optionalAuthenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  cancelEventController,
  createEventController,
  getEventController,
  listEventsController,
  listMyEventsController,
  publishEventController,
  unpublishEventController,
  updateEventController,
} from './events.controller';
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from './events.schema';

const router = Router();

/**
 * @openapi
 * /events:
 *   get:
 *     tags: [Events]
 *     summary: List published upcoming tech events with search, filters, and pagination
 *     responses:
 *       200:
 *         description: Paginated list of published events
 */
router.get('/', validate({ query: listEventsQuerySchema }), listEventsController);

/**
 * @openapi
 * /events/organizer/mine:
 *   get:
 *     tags: [Events]
 *     summary: List events created by the authenticated organizer
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Organizer's events
 */
router.get(
  '/organizer/mine',
  authenticate,
  authorize('organizer', 'admin'),
  listMyEventsController,
);

/**
 * @openapi
 * /events/{id}:
 *   get:
 *     tags: [Events]
 *     summary: Get event details by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Event details
 */
router.get(
  '/:id',
  optionalAuthenticate,
  validate({ params: eventIdParamSchema }),
  getEventController,
);

/**
 * @openapi
 * /events:
 *   post:
 *     tags: [Events]
 *     summary: Create a new event (Organizer/Admin)
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       201:
 *         description: Created event
 */
router.post(
  '/',
  authenticate,
  authorize('organizer', 'admin'),
  validate({ body: createEventSchema }),
  createEventController,
);

/**
 * @openapi
 * /events/{id}:
 *   patch:
 *     tags: [Events]
 *     summary: Update an event (Organizer owner or Admin)
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Updated event
 */
router.patch(
  '/:id',
  authenticate,
  authorize('organizer', 'admin'),
  validate({ params: eventIdParamSchema, body: updateEventSchema }),
  updateEventController,
);

router.post(
  '/:id/publish',
  authenticate,
  authorize('organizer', 'admin'),
  validate({ params: eventIdParamSchema }),
  publishEventController,
);

router.post(
  '/:id/unpublish',
  authenticate,
  authorize('organizer', 'admin'),
  validate({ params: eventIdParamSchema }),
  unpublishEventController,
);

router.post(
  '/:id/cancel',
  authenticate,
  authorize('organizer', 'admin'),
  validate({ params: eventIdParamSchema }),
  cancelEventController,
);

export default router;
