import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import {
  canOfficerActOnIncident,
  canUserViewIncident,
} from '../../src/modules/incidents/incident.policy.js';
import type { AuthenticatedUser } from '../../src/types/common.js';

describe('Incident ownership and department policy', () => {
  const citizenId = new mongoose.Types.ObjectId();
  const otherCitizenId = new mongoose.Types.ObjectId();
  const deptA = new mongoose.Types.ObjectId();
  const deptB = new mongoose.Types.ObjectId();
  const officerAId = new mongoose.Types.ObjectId();

  const incident = {
    reportedBy: citizenId,
    assignedDepartment: deptA,
    assignedTo: officerAId,
  };

  it('allows citizen owner to view their own report and blocks other citizens', () => {
    const owner: AuthenticatedUser = {
      id: citizenId.toString(),
      name: 'Owner',
      email: 'owner@example.org',
      role: 'citizen',
      departmentId: null,
    };
    const stranger: AuthenticatedUser = {
      id: otherCitizenId.toString(),
      name: 'Stranger',
      email: 'stranger@example.org',
      role: 'citizen',
      departmentId: null,
    };

    expect(canUserViewIncident(owner, incident)).toBe(true);
    expect(canUserViewIncident(stranger, incident)).toBe(false);
  });

  it('allows assigned department officer to view and act, while blocking unrelated departments', () => {
    const deptAOfficer: AuthenticatedUser = {
      id: officerAId.toString(),
      name: 'Dept A Officer',
      email: 'officera@example.org',
      role: 'officer',
      departmentId: deptA.toString(),
    };
    const deptBOfficer: AuthenticatedUser = {
      id: new mongoose.Types.ObjectId().toString(),
      name: 'Dept B Officer',
      email: 'officerb@example.org',
      role: 'officer',
      departmentId: deptB.toString(),
    };
    const deptAUnassignedOfficer: AuthenticatedUser = {
      id: new mongoose.Types.ObjectId().toString(),
      name: 'Dept A Unassigned Officer',
      email: 'deptaunassigned@example.org',
      role: 'officer',
      departmentId: deptA.toString(),
    };

    expect(canUserViewIncident(deptAOfficer, incident)).toBe(true);
    expect(canOfficerActOnIncident(deptAOfficer, incident)).toBe(true);
    expect(canUserViewIncident(deptAUnassignedOfficer, incident)).toBe(true);
    expect(canOfficerActOnIncident(deptAUnassignedOfficer, incident)).toBe(false);

    expect(canUserViewIncident(deptBOfficer, incident)).toBe(false);
    expect(canOfficerActOnIncident(deptBOfficer, incident)).toBe(false);
  });

  it('allows admins to view any incident while restricting officer mutation helper to officers', () => {
    const admin: AuthenticatedUser = {
      id: new mongoose.Types.ObjectId().toString(),
      name: 'Admin',
      email: 'admin@example.org',
      role: 'admin',
      departmentId: null,
    };

    expect(canUserViewIncident(admin, incident)).toBe(true);
    expect(canOfficerActOnIncident(admin, incident)).toBe(false);
  });
});
