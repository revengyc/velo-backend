import { NotFoundError } from '../../utils/errors';
import { Booking } from '../bookings/booking.model';
import { User } from './user.model';
import { UpdateProfileInput } from './users.schema';

export async function getUserProfile(userId: string) {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new NotFoundError('User not found');
  }
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export async function updateUserProfile(userId: string, input: UpdateProfileInput) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { name: input.name } },
    { new: true, runValidators: true },
  ).lean();

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export async function getUserBookingHistory(userId: string, page = 1, limit = 10) {
  const skip = (page - 1) * limit;
  const [bookings, total] = await Promise.all([
    Booking.find({ userId })
      .populate('eventId', 'title category venue startDate endDate status organizerId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments({ userId }),
  ]);

  return {
    items: bookings,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
