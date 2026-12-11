import { FilterQuery } from 'mongoose';
import { AuthenticatedUser } from '../../types/express';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../utils/errors';
import { Event, IEvent } from './event.model';
import { CreateEventInput, ListEventsQuery, UpdateEventInput } from './events.schema';

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listPublicEvents(query: ListEventsQuery) {
  const filter: FilterQuery<IEvent> = {
    status: 'published',
    endDate: { $gte: new Date() },
  };

  if (query.category) {
    filter.category = query.category;
  }

  if (query.location) {
    filter.venue = { $regex: escapeRegex(query.location), $options: 'i' };
  }

  if (query.availableOnly) {
    filter.availableSeats = { $gt: 0 };
  }

  if (query.dateFrom || query.dateTo) {
    filter.startDate = {};
    if (query.dateFrom) {
      filter.startDate.$gte = query.dateFrom;
    }
    if (query.dateTo) {
      filter.startDate.$lte = query.dateTo;
    }
  }

  if (query.search) {
    const safeSearch = escapeRegex(query.search);
    filter.$or = [
      { title: { $regex: safeSearch, $options: 'i' } },
      { description: { $regex: safeSearch, $options: 'i' } },
      { venue: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    Event.find(filter)
      .populate('organizerId', 'name email')
      .sort({ startDate: 1 })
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

export async function getEventById(eventId: string, requester?: AuthenticatedUser) {
  const event = await Event.findById(eventId).populate('organizerId', 'name email').lean();
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  const organizerObj = event.organizerId as unknown as { _id: { toString(): string } };
  const isOwner = requester && organizerObj?._id?.toString() === requester.id;
  const isAdmin = requester?.role === 'admin';

  if (event.status !== 'published' && !isOwner && !isAdmin) {
    throw new NotFoundError('Event not found');
  }

  return event;
}

export async function listOrganizerEvents(organizerId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Event.find({ organizerId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Event.countDocuments({ organizerId }),
  ]);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createEvent(organizerId: string, input: CreateEventInput) {
  const event = await Event.create({
    ...input,
    organizerId,
    availableSeats: input.capacity,
    status: input.status ?? 'draft',
  });

  return event.toJSON();
}

async function findOwnedEventOrThrow(eventId: string, requester: AuthenticatedUser) {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  if (requester.role !== 'admin' && event.organizerId.toString() !== requester.id) {
    throw new ForbiddenError('You do not have permission to manage this event');
  }
  return event;
}

export async function updateEvent(
  eventId: string,
  requester: AuthenticatedUser,
  input: UpdateEventInput,
) {
  const event = await findOwnedEventOrThrow(eventId, requester);

  if (event.status === 'cancelled') {
    throw new BadRequestError('Cancelled events cannot be edited');
  }

  const nextStartDate = input.startDate ?? event.startDate;
  const nextEndDate = input.endDate ?? event.endDate;
  const nextDeadline = input.registrationDeadline ?? event.registrationDeadline;

  if (nextEndDate <= nextStartDate) {
    throw new BadRequestError('End date must be after start date');
  }
  if (nextDeadline > nextStartDate) {
    throw new BadRequestError('Registration deadline cannot be after event start date');
  }

  if (input.capacity !== undefined) {
    const bookedSeats = event.capacity - event.availableSeats;
    if (input.capacity < bookedSeats) {
      throw new BadRequestError(
        `Capacity cannot be less than already booked seats (${bookedSeats})`,
      );
    }
    event.availableSeats = input.capacity - bookedSeats;
    event.capacity = input.capacity;
  }

  if (input.title !== undefined) event.title = input.title;
  if (input.description !== undefined) event.description = input.description;
  if (input.category !== undefined) event.category = input.category;
  if (input.venue !== undefined) event.venue = input.venue;
  if (input.startDate !== undefined) event.startDate = input.startDate;
  if (input.endDate !== undefined) event.endDate = input.endDate;
  if (input.registrationDeadline !== undefined) {
    event.registrationDeadline = input.registrationDeadline;
  }

  await event.save();
  return event.toJSON();
}

export async function publishEvent(eventId: string, requester: AuthenticatedUser) {
  const event = await findOwnedEventOrThrow(eventId, requester);
  if (event.status === 'cancelled') {
    throw new BadRequestError('Cancelled events cannot be published');
  }
  event.status = 'published';
  await event.save();
  return event.toJSON();
}

export async function unpublishEvent(eventId: string, requester: AuthenticatedUser) {
  const event = await findOwnedEventOrThrow(eventId, requester);
  if (event.status === 'cancelled') {
    throw new BadRequestError('Cancelled events cannot be unpublished');
  }
  event.status = 'draft';
  await event.save();
  return event.toJSON();
}

export async function cancelEvent(eventId: string, requester: AuthenticatedUser) {
  const event = await findOwnedEventOrThrow(eventId, requester);
  event.status = 'cancelled';
  await event.save();
  return event.toJSON();
}
