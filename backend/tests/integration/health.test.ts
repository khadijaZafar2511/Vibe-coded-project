import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { startTestDatabase, stopTestDatabase } from './memoryDb.js';

describe('Health endpoint integration', () => {
  const app = createApp();

  beforeAll(async () => {
    await startTestDatabase();
  });

  afterAll(async () => {
    await stopTestDatabase();
  });

  it('GET /api/health returns healthy status and configurable city context', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.service).toBe('civicpulse-ai-backend');
    expect(res.body.data.database.connected).toBe(true);
    expect(res.body.data.cityContext).toHaveProperty('cityName');
    expect(res.body.data.cityContext).toHaveProperty('defaultCenter');
  });

  it('returns structured 404 envelope for unknown API routes', async () => {
    const res = await request(app).get('/api/unknown-route');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('ROUTE_NOT_FOUND');
  });
});
