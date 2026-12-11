import bcrypt from 'bcryptjs';
import { logger } from '../config/logger';
import { Booking } from '../modules/bookings/booking.model';
import { Event } from '../modules/events/event.model';
import { User } from '../modules/users/user.model';
import { connectDatabase, disconnectDatabase } from './connection';

function addDays(base: Date, days: number, hours = 10): Date {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hours, 0, 0, 0);
  return d;
}

async function seed() {
  await connectDatabase();

  logger.info('Clearing existing Velo seed data...');
  await Promise.all([Booking.deleteMany({}), Event.deleteMany({}), User.deleteMany({})]);

  const passwordHash = await bcrypt.hash('VeloPass123!', 12);

  const [admin, organizer1, organizer2, user1, user2] = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'admin@velo.dev',
      passwordHash,
      role: 'admin',
      isActive: true,
    },
    {
      name: 'Priya Nair',
      email: 'priya@cloudnative.dev',
      passwordHash,
      role: 'organizer',
      isActive: true,
    },
    {
      name: 'Liam Chen',
      email: 'liam@aiworkshop.io',
      passwordHash,
      role: 'organizer',
      isActive: true,
    },
    {
      name: 'Maya Patel',
      email: 'maya@example.com',
      passwordHash,
      role: 'user',
      isActive: true,
    },
    {
      name: 'Noah Kim',
      email: 'noah@example.com',
      passwordHash,
      role: 'user',
      isActive: true,
    },
  ]);

  const now = new Date();

  const events = await Event.create([
    {
      title: 'Production RAG & Agentic Systems Workshop',
      description:
        'Hands-on engineering workshop covering retrieval-augmented generation, evaluation pipelines, tool calling, and latency optimization for LLM applications in production.',
      category: 'AI/ML',
      organizerId: organizer2._id,
      venue: 'Bengaluru Tech Hub, Hall B',
      startDate: addDays(now, 7, 9),
      endDate: addDays(now, 7, 17),
      registrationDeadline: addDays(now, 6, 18),
      capacity: 60,
      availableSeats: 58,
      status: 'published',
    },
    {
      title: 'Kubernetes & GitOps Deep Dive',
      description:
        'Learn how to run multi-cluster Kubernetes workloads with ArgoCD, progressive delivery, and zero-downtime rollouts.',
      category: 'DevOps',
      organizerId: organizer1._id,
      venue: 'San Francisco — SOMA Conference Center',
      startDate: addDays(now, 10, 10),
      endDate: addDays(now, 10, 16),
      registrationDeadline: addDays(now, 9, 20),
      capacity: 80,
      availableSeats: 79,
      status: 'published',
    },
    {
      title: 'Modern React Architecture & TypeScript Patterns',
      description:
        'Deep dive into scalable frontend architecture, TanStack Query caching strategies, code splitting, and strict TypeScript patterns for SaaS applications.',
      category: 'Web Development',
      organizerId: organizer1._id,
      venue: 'Online (Live Interactive)',
      startDate: addDays(now, 14, 14),
      endDate: addDays(now, 14, 18),
      registrationDeadline: addDays(now, 13, 23),
      capacity: 150,
      availableSeats: 150,
      status: 'published',
    },
    {
      title: 'Zero-Trust Cloud Security Summit',
      description:
        'Practical sessions on IAM least-privilege, container supply chain security, secret management, and incident response in cloud environments.',
      category: 'Cybersecurity',
      organizerId: organizer2._id,
      venue: 'London — Shoreditch Exchange',
      startDate: addDays(now, 21, 9),
      endDate: addDays(now, 21, 17),
      registrationDeadline: addDays(now, 19, 18),
      capacity: 100,
      availableSeats: 100,
      status: 'published',
    },
    {
      title: 'Distributed Cloud Databases & Scaling Workshop',
      description:
        'Explore sharding, indexing strategies, atomic operations, and connection pooling for high-throughput MongoDB and cloud-native databases.',
      category: 'Cloud Computing',
      organizerId: organizer1._id,
      venue: 'Austin — Domain Tech Campus',
      startDate: addDays(now, 25, 10),
      endDate: addDays(now, 25, 16),
      registrationDeadline: addDays(now, 24, 18),
      capacity: 45,
      availableSeats: 45,
      status: 'published',
    },
    {
      title: 'Applied Data Science & Feature Engineering',
      description:
        'Build reproducible ML feature pipelines, handle data drift, and benchmark tabular and time-series models.',
      category: 'Data Science',
      organizerId: organizer2._id,
      venue: 'New York — Midtown Dev Space',
      startDate: addDays(now, 30, 9),
      endDate: addDays(now, 30, 17),
      registrationDeadline: addDays(now, 28, 18),
      capacity: 50,
      availableSeats: 50,
      status: 'draft',
    },
  ]);

  await Booking.create([
    {
      userId: user1._id,
      eventId: events[0]._id,
      bookingReference: 'VELO-1001ABCD',
      status: 'confirmed',
    },
    {
      userId: user2._id,
      eventId: events[0]._id,
      bookingReference: 'VELO-1002EFGH',
      status: 'confirmed',
    },
    {
      userId: user1._id,
      eventId: events[1]._id,
      bookingReference: 'VELO-2001IJKL',
      status: 'confirmed',
    },
  ]);

  logger.info(
    {
      adminEmail: admin.email,
      organizerEmails: [organizer1.email, organizer2.email],
      userEmails: [user1.email, user2.email],
      eventsCount: events.length,
    },
    'Seed completed successfully (default password for all accounts: VeloPass123!)',
  );

  await disconnectDatabase();
}

seed().catch(async (err) => {
  logger.error({ err }, 'Seed failed');
  await disconnectDatabase();
  process.exit(1);
});
