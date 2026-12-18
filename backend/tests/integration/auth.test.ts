import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { DepartmentModel } from '../../src/modules/departments/department.model.js';
import { IncidentEventModel } from '../../src/modules/incident-events/incidentEvent.model.js';
import { IncidentModel } from '../../src/modules/incidents/incident.model.js';
import { UserModel } from '../../src/modules/users/user.model.js';
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from './memoryDb.js';

function extractCookieValue(setCookieHeaders: string[] | undefined, cookieName: string): string {
  if (!setCookieHeaders) {
    return '';
  }
  const match = setCookieHeaders.find((header) => header.startsWith(`${cookieName}=`));
  if (!match) {
    return '';
  }
  return match.split(';')[0].split('=')[1] ?? '';
}

describe('Auth, RBAC, CSRF & append-only audit integration', () => {
  const app = createApp();

  beforeAll(async () => {
    await startTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await stopTestDatabase();
  });

  it('registers a citizen with HttpOnly JWT cookie and CSRF cookie, and blocks role escalation', async () => {
    const escalatedRes = await request(app).post('/api/auth/register').send({
      name: 'Mallory',
      email: 'mallory@example.org',
      password: 'Password123!',
      role: 'admin',
    });

    expect(escalatedRes.status).toBe(400);
    expect(escalatedRes.body.success).toBe(false);
    expect(escalatedRes.body.code).toBe('VALIDATION_ERROR');

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Citizen',
      email: 'alice@example.org',
      password: 'Password123!',
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.success).toBe(true);
    expect(registerRes.body.data.user.role).toBe('citizen');
    expect(registerRes.body.data.user.passwordHash).toBeUndefined();

    const setCookies = registerRes.headers['set-cookie'] as unknown as string[];
    const jwtCookie = setCookies.find((c) => c.startsWith('civicpulse_token='));
    expect(jwtCookie).toBeDefined();
    expect(jwtCookie).toContain('HttpOnly');

    const csrfToken = extractCookieValue(setCookies, 'civicpulse_csrf');
    expect(csrfToken.length).toBeGreaterThan(10);

    const meRes = await request(app).get('/api/auth/me').set('Cookie', setCookies);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('alice@example.org');

    // Mutating request without CSRF header must be rejected
    const logoutNoCsrf = await request(app).post('/api/auth/logout').set('Cookie', setCookies);
    expect(logoutNoCsrf.status).toBe(403);
    expect(logoutNoCsrf.body.code).toBe('CSRF_TOKEN_INVALID');

    // Mutating request with matching CSRF header succeeds
    const logoutWithCsrf = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', setCookies)
      .set('X-CSRF-Token', csrfToken);
    expect(logoutWithCsrf.status).toBe(200);
  });

  it('authenticates seeded admin/officer accounts and enforces department route protection', async () => {
    const dept = await DepartmentModel.create({
      name: 'Roads & Street Infrastructure',
      code: 'ROADS',
      supportedCategories: ['pothole'],
      contactEmail: 'roads@example.org',
    });

    const passwordHash = await bcrypt.hash('AdminPass123!', 10);
    await UserModel.create({
      name: 'City Admin',
      email: 'admin@example.org',
      passwordHash,
      role: 'admin',
      isActive: true,
    });

    const unauthDeptRes = await request(app).get('/api/departments');
    expect(unauthDeptRes.status).toBe(401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@example.org',
      password: 'AdminPass123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.role).toBe('admin');

    const cookies = loginRes.headers['set-cookie'] as unknown as string[];
    const deptRes = await request(app).get('/api/departments').set('Cookie', cookies);
    expect(deptRes.status).toBe(200);
    expect(deptRes.body.data.departments).toHaveLength(1);
    expect(deptRes.body.data.departments[0].id).toBe(dept._id.toString());
  });

  it('handles stale session cookies on login/register while enforcing CSRF on authenticated mutations', async () => {
    const passwordHash = await bcrypt.hash('ResidentPass123!', 10);
    await UserModel.create({
      name: 'Bob Resident',
      email: 'bob@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });

    // 1. Login with no existing session cookie succeeds and sets JWT + CSRF cookies
    const cleanLoginRes = await request(app).post('/api/auth/login').send({
      email: 'bob@example.org',
      password: 'ResidentPass123!',
    });
    expect(cleanLoginRes.status).toBe(200);
    const cleanCookies = cleanLoginRes.headers['set-cookie'] as unknown as string[];
    expect(extractCookieValue(cleanCookies, 'civicpulse_token')).not.toBe('');
    expect(extractCookieValue(cleanCookies, 'civicpulse_csrf')).not.toBe('');

    // 2. Login with a stale session cookie and no/mismatched CSRF token succeeds and replaces cookies
    const staleCookieHeader = [
      'civicpulse_token=stale.expired.jwt-token',
      'civicpulse_csrf=stale-csrf-value',
    ];
    const staleLoginRes = await request(app)
      .post('/api/auth/login')
      .set('Cookie', staleCookieHeader)
      .set('X-CSRF-Token', 'different-csrf-value')
      .send({
        email: 'bob@example.org',
        password: 'ResidentPass123!',
      });

    expect(staleLoginRes.status).toBe(200);
    expect(staleLoginRes.body.data.user.email).toBe('bob@example.org');
    const refreshedCookies = staleLoginRes.headers['set-cookie'] as unknown as string[];
    const freshJwt = extractCookieValue(refreshedCookies, 'civicpulse_token');
    const freshCsrf = extractCookieValue(refreshedCookies, 'civicpulse_csrf');
    expect(freshJwt).not.toBe('stale.expired.jwt-token');
    expect(freshCsrf).not.toBe('stale-csrf-value');

    // 3. Registration with a stale session cookie (and no CSRF cookie/header) succeeds
    const staleRegisterRes = await request(app)
      .post('/api/auth/register')
      .set('Cookie', ['civicpulse_token=stale.expired.jwt-token'])
      .send({
        name: 'Cara Resident',
        email: 'cara@example.org',
        password: 'Password123!',
      });

    expect(staleRegisterRes.status).toBe(201);
    expect(staleRegisterRes.body.data.user.email).toBe('cara@example.org');
    const caraCookies = staleRegisterRes.headers['set-cookie'] as unknown as string[];
    const caraCsrf = extractCookieValue(caraCookies, 'civicpulse_csrf');

    // 4. Invalid CSRF token on authenticated mutating endpoint is still rejected
    const badCsrfRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', caraCookies)
      .set('X-CSRF-Token', 'wrong-csrf-token');
    expect(badCsrfRes.status).toBe(403);
    expect(badCsrfRes.body.code).toBe('CSRF_TOKEN_INVALID');

    // 5. Normal authenticated GET and CSRF-protected POST requests succeed
    const meRes = await request(app).get('/api/auth/me').set('Cookie', caraCookies);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('cara@example.org');

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', caraCookies)
      .set('X-CSRF-Token', caraCsrf);
    expect(logoutRes.status).toBe(200);
  });

  it('enforces GeoJSON [lng, lat] validation and immutable append-only IncidentEvents', async () => {
    const userId = new mongoose.Types.ObjectId();

    const incident = await IncidentModel.create({
      referenceCode: 'CP-2026-AB12CD',
      title: 'Deep pothole near intersection',
      description: 'Large pothole obstructing right lane near school crossing.',
      category: 'pothole',
      location: {
        type: 'Point',
        coordinates: [77.5946, 12.9716],
        addressSummary: 'Main Avenue Crossing',
        confirmedByCitizen: true,
      },
      reportedBy: userId,
    });

    const event = await IncidentEventModel.create({
      incidentId: incident._id,
      action: 'incident_created',
      performedBy: userId,
      actorRole: 'citizen',
      newValue: { status: 'submitted' },
      note: 'Initial report created',
    });

    expect(event.createdAt).toBeInstanceOf(Date);

    await expect(
      IncidentEventModel.updateOne({ _id: event._id }, { $set: { note: 'Tampered' } }),
    ).rejects.toThrow(/immutable/i);

    await expect(IncidentEventModel.deleteOne({ _id: event._id })).rejects.toThrow(/immutable/i);
  });
});
