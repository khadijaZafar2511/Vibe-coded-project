import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { getEnv } from './config/env.js';
import { logger } from './config/logger.js';

async function bootstrap(): Promise<void> {
  const env = getEnv();
  await connectDatabase(env.MONGODB_URI);

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'CivicPulse AI backend listening');
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down backend server');
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error({ err }, 'Failed to start CivicPulse AI backend');
  process.exit(1);
});
