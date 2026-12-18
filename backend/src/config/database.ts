import mongoose from 'mongoose';
import { logger } from './logger.js';

export async function connectDatabase(mongoUri: string): Promise<void> {
  if (!mongoUri) {
    throw new Error('Cannot connect to MongoDB: connection URI is empty');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(mongoUri);
  logger.info('Connected to MongoDB');
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB');
  }
}

export function getDatabaseHealth(): { connected: boolean; readyState: number } {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    readyState,
  };
}
