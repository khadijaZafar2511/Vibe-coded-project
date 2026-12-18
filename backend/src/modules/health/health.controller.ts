import type { Request, Response } from 'express';
import { getCityConfig } from '../../config/cityConfig.js';
import { getDatabaseHealth } from '../../config/database.js';
import { sendSuccess } from '../../utils/apiResponse.js';

export function getHealthController(_req: Request, res: Response): Response {
  const dbHealth = getDatabaseHealth();
  const cityConfig = getCityConfig();
  const status = dbHealth.connected ? 'ok' : 'degraded';

  return sendSuccess(res, 200, 'CivicPulse AI backend health status', {
    status,
    service: 'civicpulse-ai-backend',
    timestamp: new Date().toISOString(),
    database: dbHealth,
    cityContext: cityConfig,
  });
}
