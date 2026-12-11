import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  getMyBookingsController,
  getProfileController,
  updateProfileController,
} from './users.controller';
import { updateProfileSchema } from './users.schema';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /users/profile:
 *   get:
 *     tags: [Users]
 *     summary: Get current user's profile
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: User profile
 */
router.get('/profile', getProfileController);

/**
 * @openapi
 * /users/profile:
 *   patch:
 *     tags: [Users]
 *     summary: Update current user's profile
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Updated profile
 */
router.patch('/profile', validate({ body: updateProfileSchema }), updateProfileController);

/**
 * @openapi
 * /users/bookings:
 *   get:
 *     tags: [Users]
 *     summary: Get current user's booking history
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Paginated booking history
 */
router.get('/bookings', getMyBookingsController);

export default router;
