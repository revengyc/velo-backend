import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { User } from '../src/modules/users/user.model';

describe('Auth & RBAC Integration Tests', () => {
  let mongoServer: MongoMemoryServer;
  const app = createApp();

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  it('registers a user, sets HTTP-only cookie, and fetches /auth/me', async () => {
    const agent = request.agent(app);

    const registerRes = await agent.post('/api/v1/auth/register').send({
      name: 'Alice Developer',
      email: 'alice@velo.dev',
      password: 'Password123!',
      role: 'user',
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.success).toBe(true);
    expect(registerRes.body.data.user.email).toBe('alice@velo.dev');
    expect(registerRes.body.data.user.role).toBe('user');
    expect(registerRes.body.data.user.passwordHash).toBeUndefined();
    expect(registerRes.headers['set-cookie']).toBeDefined();

    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('alice@velo.dev');
  });

  it('rejects duplicate email registration', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Alice',
      email: 'alice@velo.dev',
      password: 'Password123!',
    });

    const dupRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Two',
      email: 'alice@velo.dev',
      password: 'Password123!',
    });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.success).toBe(false);
    expect(dupRes.body.error.code).toBe('EMAIL_IN_USE');
  });

  it('rejects invalid credentials on login', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Bob',
      email: 'bob@velo.dev',
      password: 'Password123!',
    });

    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'bob@velo.dev',
      password: 'WrongPassword!',
    });

    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('enforces RBAC on organizer and admin routes', async () => {
    const userAgent = request.agent(app);
    await userAgent.post('/api/v1/auth/register').send({
      name: 'Regular User',
      email: 'user@velo.dev',
      password: 'Password123!',
      role: 'user',
    });

    const createEventRes = await userAgent.post('/api/v1/events').send({
      title: 'Unauthorized Event',
      description: 'Should not be allowed for regular user',
      category: 'AI/ML',
      venue: 'Online',
      startDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      endDate: new Date(Date.now() + 86400000 * 4).toISOString(),
      registrationDeadline: new Date(Date.now() + 86400000 * 2).toISOString(),
      capacity: 10,
    });

    expect(createEventRes.status).toBe(403);

    const adminStatsRes = await userAgent.get('/api/v1/admin/stats');
    expect(adminStatsRes.status).toBe(403);
  });
});
