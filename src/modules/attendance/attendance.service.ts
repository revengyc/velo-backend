import { AuthenticatedUser } from '../../types/express';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors';
import { Booking } from '../bookings/booking.model';
import { Event } from '../events/event.model';
import { CheckInInput } from './attendance.schema';

async function verifyEventOwnership(eventId: string, requester: AuthenticatedUser) {
  const event = await Event.findById(eventId).lean();
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  if (requester.role !== 'admin' && event.organizerId.toString() !== requester.id) {
    throw new ForbiddenError('You do not have permission to manage attendance for this event');
  }
  return event;
}

export async function getEventAttendees(eventId: string, requester: AuthenticatedUser) {
  const event = await verifyEventOwnership(eventId, requester);

  const bookings = await Booking.find({ eventId })
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const checkedInCount = bookings.filter((b) => b.status === 'confirmed' && b.checkedInAt).length;

  return {
    event: {
      id: event._id.toString(),
      title: event.title,
      capacity: event.capacity,
      availableSeats: event.availableSeats,
      startDate: event.startDate,
      status: event.status,
    },
    stats: {
      confirmedCount,
      checkedInCount,
      remainingSeats: event.availableSeats,
    },
    attendees: bookings,
  };
}

export async function checkInAttendee(
  eventId: string,
  requester: AuthenticatedUser,
  input: CheckInInput,
) {
  await verifyEventOwnership(eventId, requester);

  const query: Record<string, unknown> = { eventId };
  if (input.bookingId) {
    query._id = input.bookingId;
  } else if (input.bookingReference) {
    query.bookingReference = input.bookingReference;
  }

  const existing = await Booking.findOne(query).lean();
  if (!existing) {
    throw new NotFoundError('Booking not found for this event');
  }

  if (existing.status !== 'confirmed') {
    throw new BadRequestError('Only confirmed bookings can be checked in', 'BOOKING_NOT_CONFIRMED');
  }

  if (existing.checkedInAt) {
    throw new ConflictError('Attendee is already checked in', 'ALREADY_CHECKED_IN');
  }

  const updated = await Booking.findOneAndUpdate(
    {
      _id: existing._id,
      eventId,
      status: 'confirmed',
      checkedInAt: null,
    },
    { $set: { checkedInAt: new Date() } },
    { new: true },
  )
    .populate('userId', 'name email')
    .lean();

  if (!updated) {
    throw new ConflictError('Attendee is already checked in', 'ALREADY_CHECKED_IN');
  }

  return updated;
}
