import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let mongoServer: MongoMemoryServer | null = null;

function findSystemMongodBinary(): { systemBinary: string; version: string } | null {
  if (process.env.MONGOMS_SYSTEM_BINARY) {
    return null;
  }

  const pathEnv = process.env.PATH ?? '';
  const pathEntries = pathEnv.split(path.delimiter).filter(Boolean);
  const binaryNames = process.platform === 'win32' ? ['mongod.exe', 'mongod'] : ['mongod'];

  for (const dir of pathEntries) {
    for (const binName of binaryNames) {
      const candidate = path.join(dir, binName);
      try {
        fs.accessSync(candidate, fs.constants.X_OK);
        const output = execFileSync(candidate, ['--version'], {
          encoding: 'utf8',
          timeout: 5000,
          stdio: ['ignore', 'pipe', 'ignore'],
        });
        const match = output.match(/db\s+version\s+v?(\d+\.\d+\.\d+)/i);
        if (match?.[1]) {
          return { systemBinary: candidate, version: match[1] };
        }
      } catch {
        // Ignore non-executable entries or inaccessible PATH directories
      }
    }
  }

  return null;
}

export async function startTestDatabase(): Promise<void> {
  try {
    const detected = findSystemMongodBinary();
    mongoServer = await MongoMemoryServer.create(
      detected
        ? {
            binary: {
              systemBinary: detected.systemBinary,
              version: detected.version,
            },
          }
        : undefined,
    );
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new Error(
      `MongoMemoryServer infrastructure failure — integration tests cannot run without a MongoDB binary: ${reason}`,
    );
  }
}

export async function clearTestDatabase(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function stopTestDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
}
