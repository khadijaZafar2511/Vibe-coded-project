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

function extractCookieValue(headers: string[] | undefined, name: string): string {
  const cookie = headers?.find((header) => header.startsWith(`${name}=`));
  return cookie?.split(';')[0].split('=')[1] ?? '';
}

function mockWorkflowStandaloneTransactionError() {
  const session = {
    withTransaction: vi.fn().mockRejectedValue(
      Object.assign(
        new Error('Transaction numbers are only allowed on a replica set member or mongos'),
        { code: 20 },
      ),
    ),
    endSession: vi.fn().mockResolvedValue(undefined),
  };
  vi.spyOn(mongoose, 'startSession').mockResolvedValue(
    session as unknown as mongoose.ClientSession,
  );
}

async function login(
  app: ReturnType<typeof createApp>,
  email: string,
  password: string,
) {
  const response = await request(app).post('/api/auth/login').send({ email, password });
  expect(response.status).toBe(200);
  const cookies = response.headers['set-cookie'] as unknown as string[];
  return {
    cookies,
    csrf: extractCookieValue(cookies, 'civicpulse_csrf'),
  };
}

async function createUser(
  name: string,
  email: string,
  role: 'citizen' | 'admin' | 'officer',
  departmentId: mongoose.Types.ObjectId | null = null,
) {
  return UserModel.create({
    name,
    email,
    passwordHash: await bcrypt.hash('Password123!', 10),
    role,
    departmentId,
    isActive: true,
  });
}

async function createIncident(
  reportedBy: mongoose.Types.ObjectId,
  status:
    | 'submitted'
    | 'under_review'
    | 'assigned'
    | 'in_progress'
    | 'awaiting_verification'
    | 'resolved'
    | 'rejected'
    | 'reopened' = 'submitted',
  assignedDepartment: mongoose.Types.ObjectId | null = null,
  assignedTo: mongoose.Types.ObjectId | null = null,
) {
  return IncidentModel.create({
    referenceCode: `CP-2026-${new mongoose.Types.ObjectId().toString().slice(-6).toUpperCase()}`,
    title: 'Workflow test incident',
    description: 'This incident is used for workflow integration testing.',
    category: 'pothole',
    status,
    location: {
      type: 'Point',
      coordinates: [77.5946, 12.9716],
      confirmedByCitizen: true,
    },
    reportedBy,
    assignedDepartment,
    assignedTo,
  });
}

describe('Milestone 2 workflow integration', () => {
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

  it('supports legacy incidents missing workflowRevision', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'LEGACY',
      supportedCategories: ['pothole'],
      contactEmail: 'legacy@example.org',
      isActive: true,
    });
    const incident = await createIncident(
      citizen._id,
      'under_review',
      dept._id,
      null,
    );
    await IncidentModel.collection.updateOne(
      { _id: incident._id },
      { $unset: { workflowRevision: '' } },
    );

    const session = await login(app, 'admin@example.org', 'Password123!');
    const assign = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ departmentId: dept._id.toString() });
    expect(assign.status).toBe(200);

    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.status).toBe('assigned');
    expect(persisted?.workflowRevision).toBe(1);
  });

  it('preserves and increments an existing non-zero workflowRevision', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'REVISION',
      supportedCategories: ['pothole'],
      contactEmail: 'revision@example.org',
      isActive: true,
    });
    const incident = await createIncident(citizen._id, 'under_review', dept._id, null);
    await IncidentModel.updateOne(
      { _id: incident._id },
      { $set: { workflowRevision: 7 } },
    );

    const session = await login(app, 'admin@example.org', 'Password123!');
    const assign = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ departmentId: dept._id.toString() });
    expect(assign.status).toBe(200);

    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.workflowRevision).toBe(8);
  });

  it('rejects invalid stored workflow revisions instead of matching revision zero', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'INVALIDREV',
      supportedCategories: ['pothole'],
      contactEmail: 'invalidrev@example.org',
      isActive: true,
    });
    const session = await login(app, 'admin@example.org', 'Password123!');

    for (const invalidRevision of [-1, 1.5, null, '4', Number.MAX_SAFE_INTEGER + 1]) {
      const incident = await createIncident(citizen._id, 'under_review');
      await IncidentModel.collection.updateOne(
        { _id: incident._id },
        { $set: { workflowRevision: invalidRevision } },
      );

      const response = await request(app)
        .post(`/api/incidents/${incident._id}/assign`)
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', session.csrf)
        .send({ departmentId: dept._id.toString() });

      expect(response.status).not.toBe(200);
      expect(response.body.success).toBe(false);
      const persisted = await IncidentModel.findById(incident._id);
      expect(persisted?.status).toBe('under_review');
      expect(persisted?.assignedDepartment).toBeNull();
    }
  });

  it('allows an administrator to begin review and reject only after under-review', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const incident = await createIncident(citizen._id);
    const session = await login(app, 'admin@example.org', 'Password123!');

    const directReject = await request(app)
      .post(`/api/incidents/${incident._id}/rejection`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ reason: 'Not appropriate for rejection' });
    expect(directReject.status).toBe(409);

    const review = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ status: 'under_review' });
    expect(review.status).toBe(200);
    expect(review.body.data.incident.status).toBe('under_review');

    const rejected = await request(app)
      .post(`/api/incidents/${incident._id}/rejection`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ reason: 'Duplicate and invalid report' });
    expect(rejected.status).toBe(200);
    expect(rejected.body.data.incident.status).toBe('rejected');

    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.status).toBe('rejected');
    expect(
      await IncidentEventModel.find({ incidentId: incident._id }).select('action'),
    ).toEqual(expect.arrayContaining([
      expect.objectContaining({ action: 'status_changed' }),
      expect.objectContaining({ action: 'incident_rejected' }),
    ]));
  });

  it('supports department-only and officer assignment plus reassignment', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const deptA = await DepartmentModel.create({
      name: 'Department A',
      code: 'DEPTA',
      supportedCategories: ['pothole'],
      contactEmail: 'depta@example.org',
      isActive: true,
    });
    const deptB = await DepartmentModel.create({
      name: 'Department B',
      code: 'DEPTB',
      supportedCategories: ['pothole'],
      contactEmail: 'deptb@example.org',
      isActive: true,
    });
    const officerA = await createUser('Officer A', 'officera@example.org', 'officer', deptA._id);
    const officerB = await createUser('Officer B', 'officerb@example.org', 'officer', deptB._id);
    const incident = await createIncident(
      citizen._id,
      'under_review',
    );
    const session = await login(app, 'admin@example.org', 'Password123!');

    const departmentOnly = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ departmentId: deptA._id.toString() });
    expect(departmentOnly.status).toBe(200);
    expect(departmentOnly.body.data.incident.status).toBe('assigned');
    expect(departmentOnly.body.data.incident.assignedDepartment).toBeUndefined();

    let persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.assignedDepartment?.toString()).toBe(deptA._id.toString());
    expect(persisted?.assignedTo).toBeNull();

    const validOfficer = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({
        departmentId: deptA._id.toString(),
        officerId: officerA._id.toString(),
      });
    expect(validOfficer.status).toBe(200);

    const reassign = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({
        departmentId: deptB._id.toString(),
        officerId: officerB._id.toString(),
      });
    expect(reassign.status).toBe(200);
    persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.assignedDepartment?.toString()).toBe(deptB._id.toString());
    expect(persisted?.assignedTo?.toString()).toBe(officerB._id.toString());
    expect(persisted?.status).toBe('assigned');

    const mismatch = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({
        departmentId: deptA._id.toString(),
        officerId: officerB._id.toString(),
      });
    expect(mismatch.status).toBe(409);
  });

  it('rejects assignment from submitted, awaiting verification, resolved and reopened states', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'DEPT',
      supportedCategories: ['pothole'],
      contactEmail: 'dept@example.org',
      isActive: true,
    });
    const session = await login(app, 'admin@example.org', 'Password123!');

    for (const status of ['submitted', 'awaiting_verification', 'resolved', 'reopened'] as const) {
      const incident = await createIncident(citizen._id, status);
      const response = await request(app)
        .post(`/api/incidents/${incident._id}/assign`)
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', session.csrf)
        .send({ departmentId: dept._id.toString() });
      expect(response.status).toBe(409);
    }
  });

  it('rejects invalid, inactive and mismatched assignment targets', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const activeDepartment = await DepartmentModel.create({
      name: 'Active Department',
      code: 'ACTIVE',
      supportedCategories: ['pothole'],
      contactEmail: 'active@example.org',
      isActive: true,
    });
    const inactiveDepartment = await DepartmentModel.create({
      name: 'Inactive Department',
      code: 'INACTIVE',
      supportedCategories: ['pothole'],
      contactEmail: 'inactive@example.org',
      isActive: false,
    });
    const activeOfficer = await createUser(
      'Active Officer',
      'activeofficer@example.org',
      'officer',
      activeDepartment._id,
    );
    await UserModel.create({
      name: 'Inactive Officer',
      email: 'inactiveofficer@example.org',
      passwordHash: await bcrypt.hash('Password123!', 10),
      role: 'officer',
      departmentId: activeDepartment._id,
      isActive: false,
    });
    await createUser(
      'Citizen With Officer Field',
      'citizenofficer@example.org',
      'citizen',
      activeDepartment._id,
    );
    const incident = await createIncident(citizen._id, 'under_review');
    const session = await login(app, 'admin@example.org', 'Password123!');

    const inactiveDepartmentResponse = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ departmentId: inactiveDepartment._id.toString() });
    expect(inactiveDepartmentResponse.status).toBe(404);

    const inactiveOfficerResponse = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({
        departmentId: activeDepartment._id.toString(),
        officerId: (
          await UserModel.findOne({ email: 'inactiveofficer@example.org' })
        )?._id.toString(),
      });
    expect(inactiveOfficerResponse.status).toBe(404);

    const nonOfficer = await UserModel.findOne({
      email: 'citizenofficer@example.org',
    });
    const nonOfficerResponse = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({
        departmentId: activeDepartment._id.toString(),
        officerId: nonOfficer?._id.toString(),
      });
    expect(nonOfficerResponse.status).toBe(404);

    const mismatchResponse = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({
        departmentId: (
          await DepartmentModel.findOne({ code: 'INACTIVE' })
        )?._id.toString(),
        officerId: activeOfficer._id.toString(),
      });
    expect([404, 409]).toContain(mismatchResponse.status);

    const invalidDepartmentResponse = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ departmentId: new mongoose.Types.ObjectId().toString() });
    expect(invalidDepartmentResponse.status).toBe(404);
  });

  it('allows an assigned officer to start, submit progress and resolution', async () => {
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'DEPT',
      supportedCategories: ['pothole'],
      contactEmail: 'dept@example.org',
      isActive: true,
    });
    const officer = await createUser('Officer', 'officer@example.org', 'officer', dept._id);
    const incident = await createIncident(
      citizen._id,
      'assigned',
      dept._id,
      officer._id,
    );
    const session = await login(app, 'officer@example.org', 'Password123!');

    const start = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ status: 'in_progress' });
    expect(start.status).toBe(200);
    expect(start.body.data.incident.status).toBe('in_progress');

    const progress = await request(app)
      .post(`/api/incidents/${incident._id}/progress`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ note: 'Inspection completed' });
    expect(progress.status).toBe(200);

    const resolution = await request(app)
      .post(`/api/incidents/${incident._id}/resolution`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ note: 'Repair completed and area cleaned' });
    expect(resolution.status).toBe(200);
    expect(resolution.body.data.incident.status).toBe('awaiting_verification');

    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.resolution.verificationStatus).toBe('pending_review');
    expect(persisted?.resolution.officerNote).toBe('Repair completed and area cleaned');

    expect(
      await IncidentEventModel.find({ incidentId: incident._id }).select('action'),
    ).toEqual(expect.arrayContaining([
      expect.objectContaining({ action: 'status_changed' }),
      expect.objectContaining({ action: 'progress_note_submitted' }),
      expect.objectContaining({ action: 'resolution_submitted' }),
    ]));
  });

  it('allows administrator verification approval and further-work rejection', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'DEPT',
      supportedCategories: ['pothole'],
      contactEmail: 'dept@example.org',
      isActive: true,
    });
    const officer = await createUser('Officer', 'officer@example.org', 'officer', dept._id);
    const incident = await createIncident(
      citizen._id,
      'awaiting_verification',
      dept._id,
      officer._id,
    );
    incident.resolution.officerNote = 'Repair completed';
    incident.resolution.submittedBy = officer._id;
    incident.resolution.submittedAt = new Date();
    incident.resolution.verificationStatus = 'pending_review';
    await incident.save();

    const adminSession = await login(app, 'admin@example.org', 'Password123!');
    const approved = await request(app)
      .post(`/api/incidents/${incident._id}/verification`)
      .set('Cookie', adminSession.cookies)
      .set('X-CSRF-Token', adminSession.csrf)
      .send({ decision: 'approved', note: 'Resolution verified' });
    expect(approved.status).toBe(200);
    expect(approved.body.data.incident.status).toBe('resolved');

    const reopen = await request(app)
      .post(`/api/incidents/${incident._id}/reopen`)
      .set('Cookie', adminSession.cookies)
      .set('X-CSRF-Token', adminSession.csrf)
      .send({ reason: 'New evidence shows incomplete repair' });
    expect(reopen.status).toBe(200);
    expect(reopen.body.data.incident.status).toBe('reopened');

    const review = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Cookie', adminSession.cookies)
      .set('X-CSRF-Token', adminSession.csrf)
      .send({ status: 'under_review' });
    expect(review.status).toBe(200);

    await IncidentModel.updateOne(
      { _id: incident._id },
      { $set: { status: 'awaiting_verification' } },
    );
    const furtherWork = await request(app)
      .post(`/api/incidents/${incident._id}/verification`)
      .set('Cookie', adminSession.cookies)
      .set('X-CSRF-Token', adminSession.csrf)
      .send({ decision: 'rejected', note: 'Additional inspection required' });
    expect(furtherWork.status).toBe(200);
    expect(furtherWork.body.data.incident.status).toBe('in_progress');
  });

  it('requires a reason for rejection, reopening and further-work decisions', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const incident = await createIncident(citizen._id, 'under_review');
    const session = await login(app, 'admin@example.org', 'Password123!');

    const rejectMissing = await request(app)
      .post(`/api/incidents/${incident._id}/rejection`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ reason: '' });
    expect(rejectMissing.status).toBe(400);

    const resolved = await createIncident(citizen._id, 'resolved');
    const reopenMissing = await request(app)
      .post(`/api/incidents/${resolved._id}/reopen`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ reason: '' });
    expect(reopenMissing.status).toBe(400);

    const awaiting = await createIncident(citizen._id, 'awaiting_verification');
    const furtherMissing = await request(app)
      .post(`/api/incidents/${awaiting._id}/verification`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ decision: 'rejected', note: '' });
    expect(furtherMissing.status).toBe(400);
  });

  it('denies citizen and unrelated-officer mutations', async () => {
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const deptA = await DepartmentModel.create({
      name: 'Department A',
      code: 'DEPTA',
      supportedCategories: ['pothole'],
      contactEmail: 'depta@example.org',
      isActive: true,
    });
    const deptB = await DepartmentModel.create({
      name: 'Department B',
      code: 'DEPTB',
      supportedCategories: ['pothole'],
      contactEmail: 'deptb@example.org',
      isActive: true,
    });
    const officerA = await createUser('Officer A', 'officera@example.org', 'officer', deptA._id);
    await createUser('Officer B', 'officerb@example.org', 'officer', deptB._id);
    const incident = await createIncident(
      citizen._id,
      'in_progress',
      deptA._id,
      officerA._id,
    );

    const unauthenticated = await request(app)
      .post(`/api/incidents/${incident._id}/progress`)
      .send({ note: 'Unauthenticated progress' });
    expect(unauthenticated.status).toBe(401);

    const citizenSession = await login(app, 'citizen@example.org', 'Password123!');
    const citizenResponse = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Cookie', citizenSession.cookies)
      .set('X-CSRF-Token', citizenSession.csrf)
      .send({ status: 'under_review' });
    expect(citizenResponse.status).toBe(403);

    const officerBSession = await login(app, 'officerb@example.org', 'Password123!');
    const officerResponse = await request(app)
      .post(`/api/incidents/${incident._id}/progress`)
      .set('Cookie', officerBSession.cookies)
      .set('X-CSRF-Token', officerBSession.csrf)
      .send({ note: 'Unauthorized progress' });
    expect(officerResponse.status).toBe(403);
  });

  it('does not report success when workflow audit persistence fails', async () => {
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'DEPT',
      supportedCategories: ['pothole'],
      contactEmail: 'dept@example.org',
      isActive: true,
    });
    const officer = await createUser('Officer', 'officer@example.org', 'officer', dept._id);
    const incident = await createIncident(
      citizen._id,
      'assigned',
      dept._id,
      officer._id,
    );
    const officerSession = await login(app, 'officer@example.org', 'Password123!');

    vi.spyOn(IncidentEventModel, 'create').mockRejectedValueOnce(
      new Error('Simulated workflow event write failure'),
    );

    const start = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Cookie', officerSession.cookies)
      .set('X-CSRF-Token', officerSession.csrf)
      .send({ status: 'in_progress' });
    expect(start.status).toBe(500);
    expect(start.body.success).toBe(false);

    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.status).toBe('assigned');
  });

  it('denies same-department unassigned and former officers after reassignment', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'DEPT',
      supportedCategories: ['pothole'],
      contactEmail: 'dept@example.org',
      isActive: true,
    });
    const officerA = await createUser('Officer A', 'officera@example.org', 'officer', dept._id);
    const officerB = await createUser('Officer B', 'officerb@example.org', 'officer', dept._id);
    const incident = await createIncident(
      citizen._id,
      'in_progress',
      dept._id,
      officerA._id,
    );

    const officerBSession = await login(app, 'officerb@example.org', 'Password123!');
    const unassignedProgress = await request(app)
      .post(`/api/incidents/${incident._id}/progress`)
      .set('Cookie', officerBSession.cookies)
      .set('X-CSRF-Token', officerBSession.csrf)
      .send({ note: 'Unauthorized same-department progress' });
    expect(unassignedProgress.status).toBe(403);

    const adminSession = await login(app, 'admin@example.org', 'Password123!');
    const reassign = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', adminSession.cookies)
      .set('X-CSRF-Token', adminSession.csrf)
      .send({
        departmentId: dept._id.toString(),
        officerId: officerB._id.toString(),
      });
    expect(reassign.status).toBe(200);

    const formerOfficerSession = await login(app, 'officera@example.org', 'Password123!');
    const formerOfficerProgress = await request(app)
      .post(`/api/incidents/${incident._id}/progress`)
      .set('Cookie', formerOfficerSession.cookies)
      .set('X-CSRF-Token', formerOfficerSession.csrf)
      .send({ note: 'Former officer progress' });
    expect(formerOfficerProgress.status).toBe(403);

    const staleResolution = await request(app)
      .post(`/api/incidents/${incident._id}/resolution`)
      .set('Cookie', formerOfficerSession.cookies)
      .set('X-CSRF-Token', formerOfficerSession.csrf)
      .send({ note: 'Former officer resolution' });
    expect(staleResolution.status).toBe(403);

    const verification = await request(app)
      .post(`/api/incidents/${incident._id}/verification`)
      .set('Cookie', formerOfficerSession.cookies)
      .set('X-CSRF-Token', formerOfficerSession.csrf)
      .send({ decision: 'approved', note: 'Unauthorized verification' });
    expect(verification.status).toBe(403);

    const reopen = await request(app)
      .post(`/api/incidents/${incident._id}/reopen`)
      .set('Cookie', formerOfficerSession.cookies)
      .set('X-CSRF-Token', formerOfficerSession.csrf)
      .send({ reason: 'Unauthorized reopen' });
    expect(reopen.status).toBe(403);
  });

  it('allows at most one concurrent administrator verification', async () => {
    await createUser('Admin A', 'admina@example.org', 'admin');
    await createUser('Admin B', 'adminb@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'VERIFY',
      supportedCategories: ['pothole'],
      contactEmail: 'verify@example.org',
      isActive: true,
    });
    const officer = await createUser('Officer', 'officer@example.org', 'officer', dept._id);
    const incident = await createIncident(
      citizen._id,
      'awaiting_verification',
      dept._id,
      officer._id,
    );
    incident.resolution.officerNote = 'Repair complete';
    incident.resolution.submittedBy = officer._id;
    incident.resolution.submittedAt = new Date();
    incident.resolution.verificationStatus = 'pending_review';
    await incident.save();

    const sessionA = await login(app, 'admina@example.org', 'Password123!');
    const sessionB = await login(app, 'adminb@example.org', 'Password123!');
    const results = await Promise.all([
      request(app)
        .post(`/api/incidents/${incident._id}/verification`)
        .set('Cookie', sessionA.cookies)
        .set('X-CSRF-Token', sessionA.csrf)
        .send({ decision: 'approved', note: 'Approved by admin A' }),
      request(app)
        .post(`/api/incidents/${incident._id}/verification`)
        .set('Cookie', sessionB.cookies)
        .set('X-CSRF-Token', sessionB.csrf)
        .send({ decision: 'rejected', note: 'Rejected by admin B' }),
    ]);

    expect(results.filter((result) => result.status === 200)).toHaveLength(1);
    expect(results.filter((result) => result.status === 409)).toHaveLength(1);

    const persisted = await IncidentModel.findById(incident._id);
    expect(['resolved', 'in_progress']).toContain(persisted?.status);
    expect(persisted?.resolution.verificationStatus).not.toBe('pending_review');
    const events = await IncidentEventModel.find({ incidentId: incident._id });
    expect(events.filter((event) => ['resolution_verified', 'resolution_rejected'].includes(event.action))).toHaveLength(1);
  });

  it('allows one competing resolution submission and rejects stale resolution submissions', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'RACE',
      supportedCategories: ['pothole'],
      contactEmail: 'race@example.org',
      isActive: true,
    });
    const officer = await createUser('Officer', 'officer@example.org', 'officer', dept._id);
    const incident = await createIncident(
      citizen._id,
      'in_progress',
      dept._id,
      officer._id,
    );
    const session = await login(app, 'officer@example.org', 'Password123!');

    const results = await Promise.all([
      request(app)
        .post(`/api/incidents/${incident._id}/resolution`)
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', session.csrf)
        .send({ note: 'Resolution one' }),
      request(app)
        .post(`/api/incidents/${incident._id}/resolution`)
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', session.csrf)
        .send({ note: 'Resolution two' }),
    ]);

    expect(results.filter((result) => result.status === 200)).toHaveLength(1);
    expect(results.filter((result) => result.status === 409)).toHaveLength(1);

    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.status).toBe('awaiting_verification');
    expect(persisted?.resolutionHistory).toHaveLength(1);
    const events = await IncidentEventModel.find({ incidentId: incident._id });
    expect(events.filter((event) => event.action === 'resolution_submitted')).toHaveLength(1);
  });

  it('allows one competing assignment and rejects stale reassignment', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    await createUser('Admin B', 'adminb@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'ASSIGNRACE',
      supportedCategories: ['pothole'],
      contactEmail: 'assignrace@example.org',
      isActive: true,
    });
    const officerA = await createUser('Officer A', 'officera@example.org', 'officer', dept._id);
    const officerB = await createUser('Officer B', 'officerb@example.org', 'officer', dept._id);
    const incident = await createIncident(citizen._id, 'under_review');
    const sessionA = await login(app, 'admin@example.org', 'Password123!');
    const sessionB = await login(app, 'adminb@example.org', 'Password123!');

    const results = await Promise.all([
      request(app)
        .post(`/api/incidents/${incident._id}/assign`)
        .set('Cookie', sessionA.cookies)
        .set('X-CSRF-Token', sessionA.csrf)
        .send({ departmentId: dept._id.toString(), officerId: officerA._id.toString() }),
      request(app)
        .post(`/api/incidents/${incident._id}/assign`)
        .set('Cookie', sessionB.cookies)
        .set('X-CSRF-Token', sessionB.csrf)
        .send({ departmentId: dept._id.toString(), officerId: officerB._id.toString() }),
    ]);

    expect(results.filter((result) => result.status === 200)).toHaveLength(1);
    expect(results.filter((result) => result.status === 409)).toHaveLength(1);

    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.status).toBe('assigned');
    expect([officerA._id.toString(), officerB._id.toString()])
      .toContain(persisted?.assignedTo?.toString());

    const events = await IncidentEventModel.find({ incidentId: incident._id });
    expect(
      events.filter(
        (event) =>
          event.action === 'incident_assigned' ||
          event.action === 'incident_reassigned',
      ),
    ).toHaveLength(1);
  });

  it('preserves repeated resolution submissions and verification decisions', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'DEPT',
      supportedCategories: ['pothole'],
      contactEmail: 'dept@example.org',
      isActive: true,
    });
    const officer = await createUser('Officer', 'officer@example.org', 'officer', dept._id);
    const incident = await createIncident(
      citizen._id,
      'in_progress',
      dept._id,
      officer._id,
    );
    const officerSession = await login(app, 'officer@example.org', 'Password123!');

    const firstResolution = await request(app)
      .post(`/api/incidents/${incident._id}/resolution`)
      .set('Cookie', officerSession.cookies)
      .set('X-CSRF-Token', officerSession.csrf)
      .send({ note: 'Initial repair completed' });
    expect(firstResolution.status).toBe(200);

    const adminSession = await login(app, 'admin@example.org', 'Password123!');
    const furtherWork = await request(app)
      .post(`/api/incidents/${incident._id}/verification`)
      .set('Cookie', adminSession.cookies)
      .set('X-CSRF-Token', adminSession.csrf)
      .send({ decision: 'rejected', note: 'Additional cleanup required' });
    expect(furtherWork.status).toBe(200);

    const secondResolution = await request(app)
      .post(`/api/incidents/${incident._id}/resolution`)
      .set('Cookie', officerSession.cookies)
      .set('X-CSRF-Token', officerSession.csrf)
      .send({ note: 'Cleanup completed and area rechecked' });
    expect(secondResolution.status).toBe(200);

    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.resolutionHistory).toHaveLength(2);
    expect(persisted?.resolutionHistory[0].verificationStatus).toBe('rejected');
    expect(persisted?.resolutionHistory[1].officerNote).toBe(
      'Cleanup completed and area rechecked',
    );
    expect(persisted?.resolution.officerNote).toBe(
      'Cleanup completed and area rechecked',
    );

    const verification = await request(app)
      .post(`/api/incidents/${incident._id}/verification`)
      .set('Cookie', adminSession.cookies)
      .set('X-CSRF-Token', adminSession.csrf)
      .send({ decision: 'approved', note: 'Approved' });
    expect(verification.status).toBe(200);

    const repeatedVerification = await request(app)
      .post(`/api/incidents/${incident._id}/verification`)
      .set('Cookie', adminSession.cookies)
      .set('X-CSRF-Token', adminSession.csrf)
      .send({ decision: 'approved', note: 'Approved again' });
    expect(repeatedVerification.status).toBe(409);
  });

  it('provides role-scoped incident event history in chronological order', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    await createUser(
      'Other Citizen',
      'other@example.org',
      'citizen',
    );
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'DEPT',
      supportedCategories: ['pothole'],
      contactEmail: 'dept@example.org',
      isActive: true,
    });
    const officer = await createUser('Officer', 'officer@example.org', 'officer', dept._id);
    const incident = await createIncident(
      citizen._id,
      'in_progress',
      dept._id,
      officer._id,
    );

    await IncidentEventModel.create({
      incidentId: incident._id,
      action: 'incident_created',
      performedBy: citizen._id,
      actorRole: 'citizen',
      previousValue: null,
      newValue: { status: 'submitted' },
      note: 'Initial report',
    });
    await IncidentEventModel.create({
      incidentId: incident._id,
      action: 'status_changed',
      performedBy: officer._id,
      actorRole: 'officer',
      previousValue: { status: 'assigned' },
      newValue: { status: 'in_progress' },
      note: 'Work started',
    });

    const ownerSession = await login(app, 'citizen@example.org', 'Password123!');
    const ownerHistory = await request(app)
      .get(`/api/incidents/${incident._id}/events`)
      .set('Cookie', ownerSession.cookies);
    expect(ownerHistory.status).toBe(200);
    expect(ownerHistory.body.data.events).toHaveLength(2);
    expect(ownerHistory.body.data.events[0].createdAt).toBeDefined();
    expect(ownerHistory.body.data.events[0]).not.toHaveProperty('actorId');
    expect(ownerHistory.body.data.events[1]).not.toHaveProperty('actorId');
    expect(
      new Date(ownerHistory.body.data.events[0].createdAt).getTime(),
    ).toBeLessThanOrEqual(
      new Date(ownerHistory.body.data.events[1].createdAt).getTime(),
    );

    const otherSession = await login(app, 'other@example.org', 'Password123!');
    const deniedHistory = await request(app)
      .get(`/api/incidents/${incident._id}/events`)
      .set('Cookie', otherSession.cookies);
    expect(deniedHistory.status).toBe(403);

    const officerSession = await login(app, 'officer@example.org', 'Password123!');
    const officerHistory = await request(app)
      .get(`/api/incidents/${incident._id}/events`)
      .set('Cookie', officerSession.cookies);
    expect(officerHistory.status).toBe(200);
    expect(officerHistory.body.data.events[0]).not.toHaveProperty('actorId');

    const adminSession = await login(app, 'admin@example.org', 'Password123!');
    const adminHistory = await request(app)
      .get(`/api/incidents/${incident._id}/events`)
      .set('Cookie', adminSession.cookies);
    expect(adminHistory.status).toBe(200);
    expect(adminHistory.body.data.events[0]).toHaveProperty('actorId');
  });

  it('rejects concurrent progress mutations that use the same workflowRevision', async () => {
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'CONCURRENT',
      supportedCategories: ['pothole'],
      contactEmail: 'concurrent@example.org',
      isActive: true,
    });
    const officer = await createUser(
      'Officer',
      'officer@example.org',
      'officer',
      dept._id,
    );
    const incident = await createIncident(
      citizen._id,
      'in_progress',
      dept._id,
      officer._id,
    );
    const session = await login(app, 'officer@example.org', 'Password123!');

    const results = await Promise.all([
      request(app)
        .post(`/api/incidents/${incident._id}/progress`)
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', session.csrf)
        .send({ note: 'Concurrent progress one' }),
      request(app)
        .post(`/api/incidents/${incident._id}/progress`)
        .set('Cookie', session.cookies)
        .set('X-CSRF-Token', session.csrf)
        .send({ note: 'Concurrent progress two' }),
    ]);

    expect(results.filter((result) => result.status === 200)).toHaveLength(1);
    expect(results.filter((result) => result.status === 409)).toHaveLength(1);

    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.workflowRevision).toBe(1);
    const events = await IncidentEventModel.find({ incidentId: incident._id });
    expect(events.filter((event) => event.action === 'progress_note_submitted')).toHaveLength(1);
  });

  it('compensates standalone review, rejecting misleading audit success', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const incident = await createIncident(citizen._id, 'submitted');
    const session = await login(app, 'admin@example.org', 'Password123!');
    mockWorkflowStandaloneTransactionError();
    vi.spyOn(IncidentEventModel, 'create').mockRejectedValueOnce(
      new Error('Simulated review event failure'),
    );

    const response = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ status: 'under_review' });

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INCIDENT_PERSISTENCE_FAILED');
    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.status).toBe('submitted');
    expect(await IncidentEventModel.countDocuments()).toBe(0);
  });

  it('compensates standalone start-work after audit persistence failure', async () => {
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'START',
      supportedCategories: ['pothole'],
      contactEmail: 'start@example.org',
      isActive: true,
    });
    const officer = await createUser('Officer', 'officer@example.org', 'officer', dept._id);
    const incident = await createIncident(
      citizen._id,
      'assigned',
      dept._id,
      officer._id,
    );
    const session = await login(app, 'officer@example.org', 'Password123!');
    mockWorkflowStandaloneTransactionError();
    vi.spyOn(IncidentEventModel, 'create').mockRejectedValueOnce(
      new Error('Simulated start-work event failure'),
    );

    const response = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ status: 'in_progress' });

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INCIDENT_PERSISTENCE_FAILED');
    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.status).toBe('assigned');
    expect(await IncidentEventModel.countDocuments()).toBe(0);
  });

  it('compensates standalone progress after audit persistence failure', async () => {
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'PROGRESS',
      supportedCategories: ['pothole'],
      contactEmail: 'progress@example.org',
      isActive: true,
    });
    const officer = await createUser('Officer', 'officer@example.org', 'officer', dept._id);
    const incident = await createIncident(
      citizen._id,
      'in_progress',
      dept._id,
      officer._id,
    );
    const session = await login(app, 'officer@example.org', 'Password123!');
    mockWorkflowStandaloneTransactionError();
    vi.spyOn(IncidentEventModel, 'create').mockRejectedValueOnce(
      new Error('Simulated progress event failure'),
    );

    const response = await request(app)
      .post(`/api/incidents/${incident._id}/progress`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ note: 'Progress that must be compensated' });

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INCIDENT_PERSISTENCE_FAILED');
    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.status).toBe('in_progress');
    expect(await IncidentEventModel.countDocuments()).toBe(0);
  });

  it('compensates standalone resolution after audit persistence failure', async () => {
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'RESOLUTION',
      supportedCategories: ['pothole'],
      contactEmail: 'resolution@example.org',
      isActive: true,
    });
    const officer = await createUser('Officer', 'officer@example.org', 'officer', dept._id);
    const incident = await createIncident(
      citizen._id,
      'in_progress',
      dept._id,
      officer._id,
    );
    const session = await login(app, 'officer@example.org', 'Password123!');
    mockWorkflowStandaloneTransactionError();
    vi.spyOn(IncidentEventModel, 'create').mockRejectedValueOnce(
      new Error('Simulated resolution event failure'),
    );

    const response = await request(app)
      .post(`/api/incidents/${incident._id}/resolution`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ note: 'Resolution that must be compensated' });

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INCIDENT_PERSISTENCE_FAILED');
    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.status).toBe('in_progress');
    expect(persisted?.resolution.officerNote).toBeNull();
    expect(persisted?.resolutionHistory).toHaveLength(0);
    expect(await IncidentEventModel.countDocuments()).toBe(0);
  });

  it('compensates standalone verification after audit persistence failure', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'VERIFYCOMP',
      supportedCategories: ['pothole'],
      contactEmail: 'verifycomp@example.org',
      isActive: true,
    });
    const officer = await createUser('Officer', 'officer@example.org', 'officer', dept._id);
    const incident = await createIncident(
      citizen._id,
      'awaiting_verification',
      dept._id,
      officer._id,
    );
    incident.resolution.officerNote = 'Repair complete';
    incident.resolution.submittedBy = officer._id;
    incident.resolution.submittedAt = new Date();
    incident.resolution.verificationStatus = 'pending_review';
    await incident.save();

    const session = await login(app, 'admin@example.org', 'Password123!');
    mockWorkflowStandaloneTransactionError();
    vi.spyOn(IncidentEventModel, 'create').mockRejectedValueOnce(
      new Error('Simulated verification event failure'),
    );

    const response = await request(app)
      .post(`/api/incidents/${incident._id}/verification`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ decision: 'approved', note: 'Approved but uncompensated' });

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INCIDENT_PERSISTENCE_FAILED');
    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.status).toBe('awaiting_verification');
    expect(persisted?.resolution.verificationStatus).toBe('pending_review');
    expect(await IncidentEventModel.countDocuments()).toBe(0);
  });

  it('compensates standalone rejection and reopening after audit persistence failure', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');

    const rejectionIncident = await createIncident(citizen._id, 'under_review');
    const adminSession = await login(app, 'admin@example.org', 'Password123!');
    mockWorkflowStandaloneTransactionError();
    vi.spyOn(IncidentEventModel, 'create').mockRejectedValueOnce(
      new Error('Simulated rejection event failure'),
    );
    const rejection = await request(app)
      .post(`/api/incidents/${rejectionIncident._id}/rejection`)
      .set('Cookie', adminSession.cookies)
      .set('X-CSRF-Token', adminSession.csrf)
      .send({ reason: 'Invalid report' });
    expect(rejection.status).toBe(500);
    expect(rejection.body.code).toBe('INCIDENT_PERSISTENCE_FAILED');
    expect((await IncidentModel.findById(rejectionIncident._id))?.status).toBe('under_review');

    vi.restoreAllMocks();
    const reopenIncident = await createIncident(citizen._id, 'resolved');
    mockWorkflowStandaloneTransactionError();
    vi.spyOn(IncidentEventModel, 'create').mockRejectedValueOnce(
      new Error('Simulated reopen event failure'),
    );
    const reopen = await request(app)
      .post(`/api/incidents/${reopenIncident._id}/reopen`)
      .set('Cookie', adminSession.cookies)
      .set('X-CSRF-Token', adminSession.csrf)
      .send({ reason: 'Needs reinspection' });
    expect(reopen.status).toBe(500);
    expect(reopen.body.code).toBe('INCIDENT_PERSISTENCE_FAILED');
    expect((await IncidentModel.findById(reopenIncident._id))?.status).toBe('resolved');
  });

  it('compensates standalone assignment after audit persistence failure', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'ASSIGNCOMP',
      supportedCategories: ['pothole'],
      contactEmail: 'assigncomp@example.org',
      isActive: true,
    });
    const officer = await createUser(
      'Officer',
      'officer@example.org',
      'officer',
      dept._id,
    );
    const incident = await createIncident(citizen._id, 'under_review');
    const session = await login(app, 'admin@example.org', 'Password123!');
    mockWorkflowStandaloneTransactionError();
    vi.spyOn(IncidentEventModel, 'create').mockRejectedValueOnce(
      new Error('Simulated assignment event failure'),
    );

    const response = await request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({
        departmentId: dept._id.toString(),
        officerId: officer._id.toString(),
      });

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INCIDENT_PERSISTENCE_FAILED');
    const persisted = await IncidentModel.findById(incident._id);
    expect(persisted?.status).toBe('under_review');
    expect(persisted?.assignedDepartment).toBeNull();
    expect(persisted?.assignedTo).toBeNull();
    expect(await IncidentEventModel.countDocuments()).toBe(0);
  });

  it('reports compensation skipped when matchedCount is zero', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const incident = await createIncident(citizen._id, 'submitted');
    const session = await login(app, 'admin@example.org', 'Password123!');
    mockWorkflowStandaloneTransactionError();
    vi.spyOn(IncidentEventModel, 'create').mockRejectedValueOnce(
      new Error('Simulated review event failure'),
    );
    vi.spyOn(IncidentModel, 'updateOne').mockResolvedValueOnce({
      acknowledged: true,
      matchedCount: 0,
      modifiedCount: 0,
      upsertedCount: 0,
      upsertedId: null,
      deletedCount: 0,
    } as never);

    const response = await request(app)
      .patch(`/api/incidents/${incident._id}/status`)
      .set('Cookie', session.cookies)
      .set('X-CSRF-Token', session.csrf)
      .send({ status: 'under_review' });

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INCIDENT_PERSISTENCE_FAILED');
  });

  it('does not let compensation overwrite a concurrent reassignment', async () => {
    await createUser('Admin', 'admin@example.org', 'admin');
    const citizen = await createUser('Citizen', 'citizen@example.org', 'citizen');
    const dept = await DepartmentModel.create({
      name: 'Department',
      code: 'COMPENSATE',
      supportedCategories: ['pothole'],
      contactEmail: 'compensate@example.org',
      isActive: true,
    });
    const officerA = await createUser(
      'Officer A',
      'officera@example.org',
      'officer',
      dept._id,
    );
    const officerB = await createUser(
      'Officer B',
      'officerb@example.org',
      'officer',
      dept._id,
    );
    const incident = await createIncident(
      citizen._id,
      'in_progress',
      dept._id,
      officerA._id,
    );

    const originalEventCreate = IncidentEventModel.create.bind(IncidentEventModel);
    vi.spyOn(IncidentEventModel, 'create').mockImplementation((async (input: unknown) => {
      const eventData = Array.isArray(input) ? input[0] : input;
      if (
        typeof eventData === 'object' &&
        eventData !== null &&
        'action' in eventData &&
        (eventData as { action?: string }).action === 'progress_note_submitted'
      ) {
        await new Promise((resolve) => setTimeout(resolve, 50));
        throw new Error('Simulated delayed workflow event failure');
      }
      return (originalEventCreate as unknown as (value: unknown) => Promise<unknown>)(
        input,
      );
    }) as never);

    const officerASession = await login(app, 'officera@example.org', 'Password123!');
    const operationA = request(app)
      .post(`/api/incidents/${incident._id}/progress`)
      .set('Cookie', officerASession.cookies)
      .set('X-CSRF-Token', officerASession.csrf)
      .send({ note: 'Progress during reassignment' });

    await new Promise((resolve) => setTimeout(resolve, 10));

    const adminSession = await login(app, 'admin@example.org', 'Password123!');
    const operationB = request(app)
      .post(`/api/incidents/${incident._id}/assign`)
      .set('Cookie', adminSession.cookies)
      .set('X-CSRF-Token', adminSession.csrf)
      .send({
        departmentId: dept._id.toString(),
        officerId: officerB._id.toString(),
      });

    const [resultA, resultB] = await Promise.all([operationA, operationB]);
    expect([200, 403, 409, 500]).toContain(resultA.status);
    expect([200, 409]).toContain(resultB.status);

    const persisted = await IncidentModel.findById(incident._id);
    if (resultB.status === 200) {
      expect(persisted?.assignedTo?.toString()).toBe(officerB._id.toString());
    } else {
      expect(persisted?.assignedTo?.toString()).toBe(officerA._id.toString());
    }

    const events = await IncidentEventModel.find({ incidentId: incident._id });
    expect(events.length).toBeLessThanOrEqual(1);
  });
});
