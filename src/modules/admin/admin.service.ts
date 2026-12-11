import { FilterQuery } from 'mongoose';
import { BadRequestError, NotFoundError } from '../../utils/errors';
import { Booking } from '../bookings/booking.model';
import { Event, IEvent } from '../events/event.model';
import { IUser, User } from '../users/user.model';
import {
  ListAdminEventsQuery,
  ListAdminUsersQuery,
  UpdateAdminEventStatusInput,
  UpdateAdminUserInput,
} from './admin.schema';

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function getPlatformStats() {
  const [
    totalUsers,
    totalOrganizers,
    totalEvents,
    publishedEvents,
    totalBookings,
    confirmedBookings,
    checkedInBookings,
    recentBookings,
    recentEvents,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'organizer' }),
    Event.countDocuments({}),
    Event.countDocuments({ status: 'published' }),
    Booking.countDocuments({}),
    Booking.countDocuments({ status: 'confirmed' }),
    Booking.countDocuments({ status: 'confirmed', checkedInAt: { $ne: null } }),
    Booking.find({})
      .populate('userId', 'name email')
      .populate('eventId', 'title')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Event.find({})
      .populate('organizerId', 'name email')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  return {
    stats: {
      totalUsers,
      totalOrganizers,
      totalEvents,
      publishedEvents,
      totalBookings,
      confirmedBookings,
      checkedInBookings,
    },
    recentActivity: {
      recentBookings,
      recentEvents,
    },
  };
}

export async function listAdminUsers(query: ListAdminUsersQuery) {
  const filter: FilterQuery<IUser> = {};
  if (query.role) {
    filter.role = query.role;
  }
  if (query.search) {
    const safeSearch = escapeRegex(query.search);
    filter.$or = [
      { name: { $regex: safeSearch, $options: 'i' } },
      { email: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).lean(),
    User.countDocuments(filter),
  ]);

  return {
    items,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function updateAdminUser(
  targetUserId: string,
  adminUserId: string,
  input: UpdateAdminUserInput,
) {
  if (targetUserId === adminUserId) {
    if (input.isActive === false) {
      throw new BadRequestError('You cannot deactivate your own admin account');
    }
    if (input.role && input.role !== 'admin') {
      throw new BadRequestError('You cannot change your own admin role');
    }
  }

  const user = await User.findByIdAndUpdate(
    targetUserId,
    { $set: input },
    { new: true, runValidators: true },
  ).lean();

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return user;
}

export async function listAdminEvents(query: ListAdminEventsQuery) {
  const filter: FilterQuery<IEvent> = {};
  if (query.status) {
    filter.status = query.status;
  }
  if (query.search) {
    const safeSearch = escapeRegex(query.search);
    filter.$or = [
      { title: { $regex: safeSearch, $options: 'i' } },
      { venue: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Event.find(filter)
      .populate('organizerId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Event.countDocuments(filter),
  ]);

  return {
    items,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function updateAdminEventStatus(
  eventId: string,
  input: UpdateAdminEventStatusInput,
) {
  const event = await Event.findByIdAndUpdate(
    eventId,
    { $set: { status: input.status } },
    { new: true, runValidators: true },
  )
    .populate('organizerId', 'name email')
    .lean();

  if (!event) {
    throw new NotFoundError('Event not found');
  }

  return event;
}
