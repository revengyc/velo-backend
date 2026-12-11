import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { Booking } from '../src/modules/bookings/booking.model';
import { Event } from '../src/modules/events/event.model';
import { User } from '../src/modules/users/user.model';

describe('Booking, Idempotency, Atomicity & Attendance Tests', () => {
  let mongoServer: MongoMemoryServer;
  const app = createApp();

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Promise.all([User.init(), Event.init(), Booking.init()]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await Promise.all([Booking.deleteMany({}), Event.deleteMany({}), User.deleteMany({})]);
  });

  async function setupOrganizerAndEvent(capacity = 5) {
    const organizerAgent = request.agent(app);
    await organizerAgent.post('/api/v1/auth/register').send({
      name: 'Organizer One',
      email: 'org@velo.dev',
      password: 'Password123!',
      role: 'organizer',
    });

    const now = Date.now();
    const createRes = await organizerAgent.post('/api/v1/events').send({
      title: 'Cloud Architecture Workshop',
      description: 'Deep dive into scalable cloud systems and resilient APIs.',
      category: 'Cloud Computing',
      venue: 'Tech Hub Room 101',
      startDate: new Date(now + 86400000 * 5).toISOString(),
      endDate: new Date(now + 86400000 * 6).toISOString(),
      registrationDeadline: new Date(now + 86400000 * 4).toISOString(),
      capacity,
      status: 'published',
    });

    return { organizerAgent, eventId: createRes.body.data.event._id as string };
  }

  it('books a seat, supports idempotency, prevents duplicate booking, and restores seat on cancel', async () => {
    const { eventId } = await setupOrganizerAndEvent(2);

    const userAgent = request.agent(app);
    await userAgent.post('/api/v1/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@velo.dev',
      password: 'Password123!',
    });

    const idempotencyKey = 'req-12345-abc';
    const firstBook = await userAgent
      .post('/api/v1/bookings')
      .set('Idempotency-Key', idempotencyKey)
      .send({ eventId });

    expect(firstBook.status).toBe(201);
    expect(firstBook.body.data.booking.bookingReference).toMatch(/^VELO-[A-F0-9]{8}$/);
    expect(firstBook.body.data.idempotentReplay).toBe(false);

    // Same idempotency key returns the same booking without decrementing another seat
    const replayBook = await userAgent
      .post('/api/v1/bookings')
      .set('Idempotency-Key', idempotencyKey)
      .send({ eventId });

    expect(replayBook.status).toBe(200);
    expect(replayBook.body.data.idempotentReplay).toBe(true);
    expect(replayBook.body.data.booking._id).toBe(firstBook.body.data.booking._id);

    const eventAfterBook = await Event.findById(eventId).lean();
    expect(eventAfterBook?.availableSeats).toBe(1);

    // Different idempotency key for same user + same event is rejected
    const duplicateBook = await userAgent
      .post('/api/v1/bookings')
      .set('Idempotency-Key', 'req-other-key')
      .send({ eventId });

    expect(duplicateBook.status).toBe(409);
    expect(duplicateBook.body.error.code).toBe('ALREADY_BOOKED');

    // Cancel booking and verify seat is restored
    const cancelRes = await userAgent.post(
      `/api/v1/bookings/${firstBook.body.data.booking._id}/cancel`,
    );
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.booking.status).toBe('cancelled');

    const eventAfterCancel = await Event.findById(eventId).lean();
    expect(eventAfterCancel?.availableSeats).toBe(2);
  });

  it('prevents overselling under concurrent booking requests', async () => {
    const { eventId } = await setupOrganizerAndEvent(1);

    const user1 = request.agent(app);
    const user2 = request.agent(app);

    await user1.post('/api/v1/auth/register').send({
      name: 'User One',
      email: 'u1@velo.dev',
      password: 'Password123!',
    });

    await user2.post('/api/v1/auth/register').send({
      name: 'User Two',
      email: 'u2@velo.dev',
      password: 'Password123!',
    });

    const [res1, res2] = await Promise.all([
      user1.post('/api/v1/bookings').send({ eventId }),
      user2.post('/api/v1/bookings').send({ eventId }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const eventAfter = await Event.findById(eventId).lean();
    expect(eventAfter?.availableSeats).toBe(0);
  });

  it('allows organizer to check in an attendee and prevents duplicate check-ins', async () => {
    const { organizerAgent, eventId } = await setupOrganizerAndEvent(5);

    const userAgent = request.agent(app);
    await userAgent.post('/api/v1/auth/register').send({
      name: 'Attendee One',
      email: 'attendee@velo.dev',
      password: 'Password123!',
    });

    const bookRes = await userAgent.post('/api/v1/bookings').send({ eventId });
    const bookingReference = bookRes.body.data.booking.bookingReference as string;

    const checkInRes = await organizerAgent
      .post(`/api/v1/attendance/events/${eventId}/check-in`)
      .send({ bookingReference });

    expect(checkInRes.status).toBe(200);
    expect(checkInRes.body.data.booking.checkedInAt).toBeTruthy();

    const dupCheckIn = await organizerAgent
      .post(`/api/v1/attendance/events/${eventId}/check-in`)
      .send({ bookingReference });

    expect(dupCheckIn.status).toBe(409);
    expect(dupCheckIn.body.error.code).toBe('ALREADY_CHECKED_IN');
  });
});
