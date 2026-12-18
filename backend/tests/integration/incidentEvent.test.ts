import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { IncidentEventModel } from '../../src/modules/incident-events/incidentEvent.model.js';
import {
  listEventsForIncident,
  recordIncidentEvent,
} from '../../src/modules/incident-events/incidentEvent.service.js';
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from './memoryDb.js';

describe('IncidentEvent immutability integration', () => {
  beforeAll(async () => {
    await startTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await stopTestDatabase();
  });

  it('allows append-only creation and blocks replace, update, save, and delete operations', async () => {
    const incidentId = new mongoose.Types.ObjectId();
    const actorId = new mongoose.Types.ObjectId();

    const created = await recordIncidentEvent({
      incidentId,
      action: 'incident_created',
      performedBy: actorId,
      actorRole: 'citizen',
      previousValue: null,
      newValue: { status: 'submitted' },
      note: 'Original immutable audit record',
    });

    await expect(
      IncidentEventModel.replaceOne(
        { _id: created._id },
        {
          incidentId,
          action: 'status_changed',
          performedBy: actorId,
          actorRole: 'admin',
          note: 'Replaced record',
        },
      ),
    ).rejects.toThrow(/immutable/i);

    await expect(
      IncidentEventModel.findOneAndReplace(
        { _id: created._id },
        {
          incidentId,
          action: 'status_changed',
          performedBy: actorId,
          actorRole: 'admin',
          note: 'Replaced via findOneAndReplace',
        },
      ),
    ).rejects.toThrow(/immutable/i);

    await expect(
      IncidentEventModel.updateOne({ _id: created._id }, { $set: { note: 'Updated' } }),
    ).rejects.toThrow(/immutable/i);

    await expect(
      IncidentEventModel.updateMany({ incidentId }, { $set: { note: 'Bulk updated' } }),
    ).rejects.toThrow(/immutable/i);

    await expect(
      IncidentEventModel.findOneAndUpdate({ _id: created._id }, { $set: { note: 'Updated' } }),
    ).rejects.toThrow(/immutable/i);

    await expect(IncidentEventModel.deleteOne({ _id: created._id })).rejects.toThrow(/immutable/i);
    await expect(IncidentEventModel.deleteMany({ incidentId })).rejects.toThrow(/immutable/i);
    await expect(IncidentEventModel.findOneAndDelete({ _id: created._id })).rejects.toThrow(
      /immutable/i,
    );

    const fetched = await IncidentEventModel.findById(created._id);
    expect(fetched).not.toBeNull();
    if (fetched) {
      fetched.note = 'Mutated in memory';
      await expect(fetched.save()).rejects.toThrow(/immutable/i);
      await expect(fetched.deleteOne()).rejects.toThrow(/immutable/i);
    }

    const events = await listEventsForIncident(incidentId);
    expect(events).toHaveLength(1);
    expect(events[0].note).toBe('Original immutable audit record');
    expect(events[0].action).toBe('incident_created');
  });
});
