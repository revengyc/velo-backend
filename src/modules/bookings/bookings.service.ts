import crypto from 'node:crypto';
import { BadRequestError, ConflictError, NotFoundError } from '../../utils/errors';
import { Event } from '../events/event.model';
import { Booking } from './booking.model';

function generateBookingReference(): string {
  return `VELO-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export async function createBooking(
  userId: string,
  eventId: string,
  idempotencyKey?: string,
) {
  if (idempotencyKey) {
    const existingByKey = await Booking.findOne({ userId, idempotencyKey })
      .populate('eventId', 'title category venue startDate endDate status')
      .lean();
    if (existingByKey) {
      return { booking: existingByKey, idempotentReplay: true };
    }
  }

  const existingConfirmed = await Booking.findOne({
    userId,
    eventId,
    status: 'confirmed',
  }).lean();
  if (existingConfirmed) {
    throw new ConflictError('You already have a confirmed booking for this event', 'ALREADY_BOOKED');
  }

  const now = new Date();
  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'published',
      availableSeats: { $gte: 1 },
      registrationDeadline: { $gt: now },
      endDate: { $gt: now },
    },
    { $inc: { availableSeats: -1 } },
    { new: true },
  );

  if (!updatedEvent) {
    const event = await Event.findById(eventId).lean();
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    if (event.status !== 'published') {
      throw new BadRequestError('This event is not open for booking', 'EVENT_NOT_PUBLISHED');
    }
    if (event.endDate <= now) {
      throw new BadRequestError('This event has already ended', 'EVENT_ENDED');
    }
    if (event.registrationDeadline <= now) {
      throw new BadRequestError('Registration deadline has passed', 'DEADLINE_PASSED');
    }
    if (event.availableSeats < 1) {
      throw new ConflictError('No seats available for this event', 'EVENT_FULL');
    }
    throw new BadRequestError('Unable to complete booking for this event');
  }

  try {
    const booking = await Booking.create({
      userId,
      eventId,
      bookingReference: generateBookingReference(),
      status: 'confirmed',
      ...(idempotencyKey ? { idempotencyKey } : {}),
    });

    const populated = await Booking.findById(booking._id)
      .populate('eventId', 'title category venue startDate endDate status')
      .lean();

    return { booking: populated, idempotentReplay: false };
  } catch (err) {
    // Compensate seat decrement if booking insert failed
    await Event.updateOne({ _id: eventId }, { $inc: { availableSeats: 1 } });

    const mongoErr = err as { code?: number };
    if (mongoErr.code === 11000) {
      if (idempotencyKey) {
        const existingByKey = await Booking.findOne({ userId, idempotencyKey })
          .populate('eventId', 'title category venue startDate endDate status')
          .lean();
        if (existingByKey) {
          return { booking: existingByKey, idempotentReplay: true };
        }
      }
      throw new ConflictError(
        'You already have a confirmed booking for this event',
        'ALREADY_BOOKED',
      );
    }
    throw err;
  }
}

export async function cancelBooking(userId: string, bookingId: string) {
  const existing = await Booking.findOne({ _id: bookingId, userId }).lean();
  if (!existing) {
    throw new NotFoundError('Booking not found');
  }

  if (existing.status === 'cancelled') {
    throw new BadRequestError('Booking is already cancelled', 'ALREADY_CANCELLED');
  }

  if (existing.checkedInAt) {
    throw new BadRequestError('Checked-in bookings cannot be cancelled', 'ALREADY_CHECKED_IN');
  }

  const event = await Event.findById(existing.eventId).lean();
  if (event && event.startDate <= new Date() && event.status === 'published') {
    throw new BadRequestError(
      'Bookings cannot be cancelled after the event has started',
      'EVENT_STARTED',
    );
  }

  const cancelled = await Booking.findOneAndUpdate(
    {
      _id: bookingId,
      userId,
      status: 'confirmed',
      checkedInAt: null,
    },
    { $set: { status: 'cancelled' } },
    { new: true },
  )
    .populate('eventId', 'title category venue startDate endDate status')
    .lean();

  if (!cancelled) {
    throw new ConflictError('Booking could not be cancelled');
  }

  await Event.updateOne({ _id: existing.eventId }, { $inc: { availableSeats: 1 } });

  return cancelled;
}

export async function getBookingById(userId: string, bookingId: string) {
  const booking = await Booking.findOne({ _id: bookingId, userId })
    .populate('eventId', 'title category venue startDate endDate status organizerId')
    .lean();

  if (!booking) {
    throw new NotFoundError('Booking not found');
  }
  return booking;
}
