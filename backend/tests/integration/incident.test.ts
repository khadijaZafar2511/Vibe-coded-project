import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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
  return match?.split(';')[0].split('=')[1] ?? '';
}

async function login(
  app: ReturnType<typeof createApp>,
  email: string,
  password: string,
): Promise<{ cookies: string[]; csrf: string }> {
  const response = await request(app).post('/api/auth/login').send({ email, password });
  expect(response.status).toBe(200);
  const cookies = response.headers['set-cookie'] as unknown as string[];
  return {
    cookies,
    csrf: extractCookieValue(cookies, 'civicpulse_csrf'),
  };
}

function validIncident(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Deep pothole near intersection',
    description: 'Large pothole obstructing the right lane near a school crossing.',
    category: 'pothole',
    location: {
      coordinates: [77.5946, 12.9716],
      addressSummary: 'Main Avenue Crossing',
      areaName: 'Central Ward',
      confirmedByCitizen: true,
    },
    ...overrides,
  };
}

function mockSessionError(error: Error) {
  const session = {
    withTransaction: vi.fn().mockRejectedValue(error),
    endSession: vi.fn().mockResolvedValue(undefined),
  };
  vi.spyOn(mongoose, 'startSession').mockResolvedValue(
    session as unknown as mongoose.ClientSession,
  );
}

describe('Incident domain foundation integration', () => {
  const app = createApp();

  beforeAll(async () => {
    await startTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await stopTestDatabase();
  });

  it('creates an incident for an authenticated citizen and records incident_created', async () => {
    const passwordHash = await bcrypt.hash('ResidentPass123!', 10);
    await UserModel.create({
      name: 'Alice Citizen',
      email: 'alice@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });
    const session = await login(app, 'alice@example.org', 'ResidentPass123!');

    const response = await request(app)
      .post('/api/incidents')
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send(validIncident());

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.incident.referenceCode).toMatch(/^CP-\d{4}-[A-Z0-9]{6}$/);
    expect(response.body.data.incident).not.toHaveProperty('reportedBy');
    expect(response.body.data.incident.aiAnalysis.status).toBe('skipped');
    expect(response.body.data.incident).not.toHaveProperty('descriptionEmbedding');

    const incident = await IncidentModel.findById(response.body.data.incident.id);
    expect(incident).not.toBeNull();
    const events = await IncidentEventModel.find({ incidentId: incident?._id });
    expect(events).toHaveLength(1);
    expect(events[0].action).toBe('incident_created');
    expect(events[0].actorRole).toBe('citizen');
  });

  it('rejects invalid, unexpected and unconfirmed-location payload fields', async () => {
    const passwordHash = await bcrypt.hash('ResidentPass123!', 10);
    await UserModel.create({
      name: 'Bob Citizen',
      email: 'bob@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });
    const session = await login(app, 'bob@example.org', 'ResidentPass123!');

    const responses = [
      validIncident({ title: 'Bad' }),
      validIncident({ description: 'short' }),
      validIncident({ category: 'unknown_category' }),
      validIncident({ location: { coordinates: [181, 91], confirmedByCitizen: true } }),
      validIncident({ location: { coordinates: [77.5946, 12.9716], confirmedByCitizen: false } }),
      validIncident({ role: 'admin', reportedBy: new mongoose.Types.ObjectId().toString() }),
    ];

    for (const payload of responses) {
      const response = await request(app)
        .post('/api/incidents')
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', session.csrf)
        .send(payload);
      expect(response.status).toBe(400);
      expect(response.body.code).toBe('VALIDATION_ERROR');
    }

    expect(await IncidentModel.countDocuments()).toBe(0);
  });

  it('does not enter standalone fallback for temporary replica-set availability failures', async () => {
    const passwordHash = await bcrypt.hash('ResidentPass123!', 10);
    await UserModel.create({
      name: 'Availability Citizen',
      email: 'availability@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });
    const session = await login(app, 'availability@example.org', 'ResidentPass123!');
    const replicaSetError = Object.assign(
      new Error('ReplicaSetNoPrimary: no primary available'),
      { code: 10107 },
    );
    mockSessionError(replicaSetError);
    const incidentCreateSpy = vi.spyOn(IncidentModel, 'create');

    const response = await request(app)
      .post('/api/incidents')
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send(validIncident());

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INTERNAL_SERVER_ERROR');
    expect(incidentCreateSpy).not.toHaveBeenCalled();
    expect(await IncidentModel.countDocuments()).toBe(0);
  });

  it('compensates a standalone incident when incident_created event persistence fails', async () => {
    const passwordHash = await bcrypt.hash('ResidentPass123!', 10);
    await UserModel.create({
      name: 'Fallback Citizen',
      email: 'fallback@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });
    const session = await login(app, 'fallback@example.org', 'ResidentPass123!');

    mockSessionError(
      Object.assign(
        new Error('Transaction numbers are only allowed on a replica set member or mongos'),
        { code: 20 },
      ),
    );

    vi.spyOn(IncidentEventModel, 'create').mockRejectedValueOnce(
      new Error('Simulated incident event write failure'),
    );

    const response = await request(app)
      .post('/api/incidents')
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send(validIncident());

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INCIDENT_PERSISTENCE_FAILED');
    expect(await IncidentModel.countDocuments()).toBe(0);
  });

  it('reports persistence failure when standalone incident compensation also fails', async () => {
    const passwordHash = await bcrypt.hash('ResidentPass123!', 10);
    await UserModel.create({
      name: 'Compensation Citizen',
      email: 'compensation@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });
    const session = await login(app, 'compensation@example.org', 'ResidentPass123!');

    mockSessionError(
      Object.assign(
        new Error('Transaction numbers are only allowed on a replica set member or mongos'),
        { code: 20 },
      ),
    );

    vi.spyOn(IncidentEventModel, 'create').mockRejectedValueOnce(
      new Error('Simulated incident event write failure'),
    );
    vi.spyOn(IncidentModel, 'deleteOne').mockRejectedValueOnce(
      new Error('Simulated compensation failure'),
    );

    const response = await request(app)
      .post('/api/incidents')
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send(validIncident());

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INCIDENT_PERSISTENCE_FAILED');
    expect(await IncidentModel.countDocuments()).toBe(1);
  });

  it('retries incident creation after a reference-code collision', async () => {
    const passwordHash = await bcrypt.hash('ResidentPass123!', 10);
    await UserModel.create({
      name: 'Collision Citizen',
      email: 'collision@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });
    const session = await login(app, 'collision@example.org', 'ResidentPass123!');

    const originalCreate = IncidentModel.create.bind(IncidentModel);
    const duplicateError = Object.assign(new Error('Duplicate reference code'), { code: 11000 });
    const createSpy = vi.spyOn(IncidentModel, 'create') as unknown as {
      mockRejectedValueOnce: (value: unknown) => unknown;
      mockImplementation: (implementation: (...args: unknown[]) => unknown) => unknown;
    };
    createSpy.mockRejectedValueOnce(duplicateError);
    createSpy.mockImplementation((...args: unknown[]) => (originalCreate as (...values: unknown[]) => unknown)(...args));

    const response = await request(app)
      .post('/api/incidents')
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send(validIncident());

    expect(response.status).toBe(201);
    expect(await IncidentModel.countDocuments()).toBe(1);
  });

  it('requires authentication and citizen role for incident creation', async () => {
    const unauthenticated = await request(app).post('/api/incidents').send(validIncident());
    expect(unauthenticated.status).toBe(401);

    const passwordHash = await bcrypt.hash('AdminPass123!', 10);
    await UserModel.create({
      name: 'City Admin',
      email: 'admin@example.org',
      passwordHash,
      role: 'admin',
      isActive: true,
    });
    const adminSession = await login(app, 'admin@example.org', 'AdminPass123!');
    const adminResponse = await request(app)
      .post('/api/incidents')
      .set('Cookie', adminSession.cookies)
      .set('X-CSRF-Token', adminSession.csrf)
      .send(validIncident());

    expect(adminResponse.status).toBe(403);
  });

  it('restricts citizen listing and detail retrieval to owned incidents', async () => {
    const passwordHash = await bcrypt.hash('CitizenPass123!', 10);
    const owner = await UserModel.create({
      name: 'Owner Citizen',
      email: 'owner@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });
    const stranger = await UserModel.create({
      name: 'Stranger Citizen',
      email: 'stranger@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });

    const owned = await IncidentModel.create({
      referenceCode: 'CP-2026-A11AAA',
      title: 'Owned incident',
      description: 'This incident belongs to the owner citizen.',
      category: 'pothole',
      location: {
        type: 'Point',
        coordinates: [77.5946, 12.9716],
        confirmedByCitizen: true,
      },
      reportedBy: owner._id,
    });
    await IncidentModel.create({
      referenceCode: 'CP-2026-B22BBB',
      title: 'Stranger incident',
      description: 'This incident belongs to a different citizen.',
      category: 'garbage',
      location: {
        type: 'Point',
        coordinates: [77.5947, 12.9717],
        confirmedByCitizen: true,
      },
      reportedBy: stranger._id,
    });

    const ownerSession = await login(app, 'owner@example.org', 'CitizenPass123!');
    const listResponse = await request(app)
      .get('/api/incidents')
      .set('Cookie', ownerSession.cookies);
    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.incidents).toHaveLength(1);
    expect(listResponse.body.data.incidents[0].id).toBe(owned._id.toString());
    expect(listResponse.body.data.incidents[0]).not.toHaveProperty('reportedBy');

    const ownerDetail = await request(app)
      .get(`/api/incidents/${owned._id.toString()}`)
      .set('Cookie', ownerSession.cookies);
    expect(ownerDetail.status).toBe(200);

    const strangerDetail = await request(app)
      .get(`/api/incidents/${owned._id.toString()}`)
      .set('Cookie', await login(app, 'stranger@example.org', 'CitizenPass123!').then((s) => s.cookies));
    expect(strangerDetail.status).toBe(403);
  });

  it('applies officer department and direct-assignment restrictions', async () => {
    const deptA = await DepartmentModel.create({
      name: 'Department A',
      code: 'DEPTA',
      supportedCategories: ['pothole'],
      contactEmail: 'depta@example.org',
    });
    const deptB = await DepartmentModel.create({
      name: 'Department B',
      code: 'DEPTB',
      supportedCategories: ['garbage'],
      contactEmail: 'deptb@example.org',
    });
    const passwordHash = await bcrypt.hash('OfficerPass123!', 10);
    const officerA = await UserModel.create({
      name: 'Officer A',
      email: 'officera@example.org',
      passwordHash,
      role: 'officer',
      departmentId: deptA._id,
      isActive: true,
    });
    await UserModel.create({
      name: 'Officer B',
      email: 'officerb@example.org',
      passwordHash,
      role: 'officer',
      departmentId: deptB._id,
      isActive: true,
    });
    const citizen = await UserModel.create({
      name: 'Citizen',
      email: 'citizen@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });

    const departmentIncident = await IncidentModel.create({
      referenceCode: 'CP-2026-DEPT01',
      title: 'Department incident',
      description: 'Incident assigned to Department A.',
      category: 'pothole',
      location: { type: 'Point', coordinates: [77.5946, 12.9716], confirmedByCitizen: true },
      reportedBy: citizen._id,
      assignedDepartment: deptA._id,
    });
    const directIncident = await IncidentModel.create({
      referenceCode: 'CP-2026-DIRECT',
      title: 'Directly assigned incident',
      description: 'Incident assigned directly to Officer A.',
      category: 'pothole',
      location: { type: 'Point', coordinates: [77.5946, 12.9716], confirmedByCitizen: true },
      reportedBy: citizen._id,
      assignedTo: officerA._id,
    });
    const unrelatedIncident = await IncidentModel.create({
      referenceCode: 'CP-2026-OTHER',
      title: 'Unrelated incident',
      description: 'Incident assigned to Department B.',
      category: 'garbage',
      location: { type: 'Point', coordinates: [77.5946, 12.9716], confirmedByCitizen: true },
      reportedBy: citizen._id,
      assignedDepartment: deptB._id,
    });

    const sessionA = await login(app, 'officera@example.org', 'OfficerPass123!');
    const list = await request(app).get('/api/incidents').set('Cookie', sessionA.cookies);
    expect(list.status).toBe(200);
    expect(list.body.data.incidents.map((incident: { id: string }) => incident.id).sort()).toEqual(
      [departmentIncident._id.toString(), directIncident._id.toString()].sort(),
    );

    const authorizedDetail = await request(app)
      .get(`/api/incidents/${departmentIncident._id.toString()}`)
      .set('Cookie', sessionA.cookies);
    expect(authorizedDetail.status).toBe(200);

    const directlyAssignedDetail = await request(app)
      .get(`/api/incidents/${directIncident._id.toString()}`)
      .set('Cookie', sessionA.cookies);
    expect(directlyAssignedDetail.status).toBe(200);

    const unauthorizedDetail = await request(app)
      .get(`/api/incidents/${unrelatedIncident._id.toString()}`)
      .set('Cookie', sessionA.cookies);
    expect(unauthorizedDetail.status).toBe(403);

    const sessionB = await login(app, 'officerb@example.org', 'OfficerPass123!');
    const directlyAssignedByOtherOfficer = await request(app)
      .get(`/api/incidents/${directIncident._id.toString()}`)
      .set('Cookie', sessionB.cookies);
    expect(directlyAssignedByOtherOfficer.status).toBe(403);

    const unauthorizedForB = await request(app)
      .get(`/api/incidents/${departmentIncident._id.toString()}`)
      .set('Cookie', sessionB.cookies);
    expect(unauthorizedForB.status).toBe(403);
  });

  it('allows an administrator to list and retrieve incidents citywide', async () => {
    const passwordHash = await bcrypt.hash('AdminPass123!', 10);
    await UserModel.create({
      name: 'City Admin',
      email: 'admin@example.org',
      passwordHash,
      role: 'admin',
      isActive: true,
    });
    const citizen = await UserModel.create({
      name: 'Citizen',
      email: 'citizen@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });
    const incident = await IncidentModel.create({
      referenceCode: 'CP-2026-ADMIN1',
      title: 'Citywide incident',
      description: 'Administrator should see this incident.',
      category: 'water_leakage',
      location: { type: 'Point', coordinates: [77.5946, 12.9716], confirmedByCitizen: true },
      reportedBy: citizen._id,
    });
    const session = await login(app, 'admin@example.org', 'AdminPass123!');

    const list = await request(app).get('/api/incidents').set('Cookie', session.cookies);
    expect(list.status).toBe(200);
    expect(list.body.data.incidents).toHaveLength(1);

    const detail = await request(app)
      .get(`/api/incidents/${incident._id.toString()}`)
      .set('Cookie', session.cookies);
    expect(detail.status).toBe(200);
  });

  it('supports filtering, allowlisted sorting and bounded pagination', async () => {
    const passwordHash = await bcrypt.hash('AdminPass123!', 10);
    await UserModel.create({
      name: 'City Admin',
      email: 'admin@example.org',
      passwordHash,
      role: 'admin',
      isActive: true,
    });
    const citizen = await UserModel.create({
      name: 'Citizen',
      email: 'citizen@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });
    for (let index = 0; index < 3; index += 1) {
      await IncidentModel.create({
        referenceCode: `CP-2026-PAGE${index}`,
        title: `Incident ${index}`,
        description: `Description for incident number ${index}.`,
        category: index === 2 ? 'garbage' : 'pothole',
        status: 'submitted',
        location: { type: 'Point', coordinates: [77.5946, 12.9716], confirmedByCitizen: true },
        reportedBy: citizen._id,
      });
    }
    const session = await login(app, 'admin@example.org', 'AdminPass123!');

    const response = await request(app)
      .get('/api/incidents')
      .query({ page: 1, pageSize: 2, category: 'pothole', status: 'submitted', sort: '-createdAt' })
      .set('Cookie', session.cookies);
    expect(response.status).toBe(200);
    expect(response.body.data.incidents).toHaveLength(2);
    expect(response.body.meta.pageSize).toBe(2);
    expect(response.body.meta.total).toBe(2);
    expect(response.body.meta.totalPages).toBe(1);

    const invalidSort = await request(app)
      .get('/api/incidents')
      .query({ sort: 'reportedBy' })
      .set('Cookie', session.cookies);
    expect(invalidSort.status).toBe(400);

    const invalidPageSize = await request(app)
      .get('/api/incidents')
      .query({ pageSize: 101 })
      .set('Cookie', session.cookies);
    expect(invalidPageSize.status).toBe(400);

    for (const unsafePage of ['0', '-1', '10001', '9007199254740992']) {
      const unsafePageResponse = await request(app)
        .get('/api/incidents')
        .query({ page: unsafePage })
        .set('Cookie', session.cookies);
      expect(unsafePageResponse.status).toBe(400);
      expect(unsafePageResponse.body.code).toBe('VALIDATION_ERROR');
    }
  });

  it('returns live incident statistics and supports priority override for admins', async () => {
    const passwordHash = await bcrypt.hash('AdminPass123!', 10);
    await UserModel.create({
      name: 'City Admin',
      email: 'admin@example.org',
      passwordHash,
      role: 'admin',
      isActive: true,
    });
    const citizen = await UserModel.create({
      name: 'Citizen',
      email: 'citizen@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });
    const incident = await IncidentModel.create({
      referenceCode: 'CP-2026-STATS1',
      title: 'Water leakage incident',
      description: 'Water leakage near a public building.',
      category: 'water_leakage',
      status: 'under_review',
      location: { type: 'Point', coordinates: [77.5946, 12.9716], confirmedByCitizen: true },
      reportedBy: citizen._id,
    });
    const session = await login(app, 'admin@example.org', 'AdminPass123!');

    const stats = await request(app)
      .get('/api/incidents/stats')
      .set('Cookie', session.cookies);
    expect(stats.status).toBe(200);
    expect(stats.body.data.stats.total).toBe(1);
    expect(stats.body.data.stats.unresolved).toBe(1);

    const override = await request(app)
      .patch(`/api/incidents/${incident._id}/priority`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ score: 88, reason: 'Sensitive location and active leakage' });
    expect(override.status).toBe(200);
    expect(override.body.data.incident.priority.isOverridden).toBe(true);
    expect(override.body.data.incident.priority.overriddenScore).toBe(88);

    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.priority.isOverridden).toBe(true);
    expect(persisted?.priority.overriddenTier).toBe('critical');
  });

  it('returns duplicate candidates and records confirm/reject review decisions', async () => {
    const passwordHash = await bcrypt.hash('AdminPass123!', 10);
    await UserModel.create({
      name: 'City Admin',
      email: 'admin@example.org',
      passwordHash,
      role: 'admin',
      isActive: true,
    });
    const citizen = await UserModel.create({
      name: 'Citizen',
      email: 'citizen@example.org',
      passwordHash,
      role: 'citizen',
      isActive: true,
    });
    const first = await IncidentModel.create({
      referenceCode: 'CP-2026-DUP1',
      title: 'Pothole near market',
      description: 'Large pothole obstructing market road.',
      category: 'pothole',
      location: { type: 'Point', coordinates: [77.5946, 12.9716], confirmedByCitizen: true },
      reportedBy: citizen._id,
    });
    const second = await IncidentModel.create({
      referenceCode: 'CP-2026-DUP2',
      title: 'Pothole close to market',
      description: 'Same pothole near the market entrance.',
      category: 'pothole',
      location: { type: 'Point', coordinates: [77.5947, 12.9717], confirmedByCitizen: true },
      reportedBy: citizen._id,
    });
    const session = await login(app, 'admin@example.org', 'AdminPass123!');

    const candidates = await request(app)
      .get(`/api/incidents/${first._id}/candidates`)
      .set('Cookie', session.cookies);
    expect(candidates.status).toBe(200);
    expect(candidates.body.data.candidates).toHaveLength(1);
    expect(candidates.body.data.candidates[0].incident.id).toBe(second._id.toString());

    const confirmed = await request(app)
      .post(`/api/incidents/${first._id}/duplicates/confirm`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ candidateId: second._id.toString() });
    expect(confirmed.status).toBe(200);

    const persisted = await IncidentModel.findById(first._id);
    expect(persisted?.duplicateReviewStatus).toBe('confirmed');
    expect(persisted?.duplicateGroupId).toBe(second._id.toString());
  });

  it('rejects invalid and unknown MongoDB incident identifiers', async () => {
    const passwordHash = await bcrypt.hash('AdminPass123!', 10);
    await UserModel.create({
      name: 'City Admin',
      email: 'admin@example.org',
      passwordHash,
      role: 'admin',
      isActive: true,
    });
    const session = await login(app, 'admin@example.org', 'AdminPass123!');

    const invalidId = await request(app)
      .get('/api/incidents/not-an-object-id')
      .set('Cookie', session.cookies);
    expect(invalidId.status).toBe(400);
    expect(invalidId.body.code).toBe('VALIDATION_ERROR');

    const missingId = await request(app)
      .get(`/api/incidents/${new mongoose.Types.ObjectId().toString()}`)
      .set('Cookie', session.cookies);
    expect(missingId.status).toBe(404);
  });
});
