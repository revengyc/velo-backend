import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  getAdminStatsController,
  listAdminEventsController,
  listAdminUsersController,
  updateAdminEventStatusController,
  updateAdminUserController,
} from './admin.controller';
import {
  adminEventIdParamSchema,
  listAdminEventsQuerySchema,
  listAdminUsersQuerySchema,
  updateAdminEventStatusSchema,
  updateAdminUserSchema,
  userIdParamSchema,
} from './admin.schema';

const router = Router();

router.use(authenticate, authorize('admin'));

/**
 * @openapi
 * /admin/stats:
 *   get:
 *     tags: [Admin]
 *     summary: Get platform statistics and recent activity
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Platform stats
 */
router.get('/stats', getAdminStatsController);

router.get('/users', validate({ query: listAdminUsersQuerySchema }), listAdminUsersController);
router.patch(
  '/users/:id',
  validate({ params: userIdParamSchema, body: updateAdminUserSchema }),
  updateAdminUserController,
);

router.get('/events', validate({ query: listAdminEventsQuerySchema }), listAdminEventsController);
router.patch(
  '/events/:id/status',
  validate({ params: adminEventIdParamSchema, body: updateAdminEventStatusSchema }),
  updateAdminEventStatusController,
);

export default router;
