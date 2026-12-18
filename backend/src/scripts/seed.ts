import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { getEnv } from '../config/env.js';
import { logger } from '../config/logger.js';
import { DepartmentModel } from '../modules/departments/department.model.js';
import { UserModel } from '../modules/users/user.model.js';

const seedEnvSchema = z.object({
  SEED_ADMIN_NAME: z.string().min(2),
  SEED_ADMIN_EMAIL: z.string().email().toLowerCase(),
  SEED_ADMIN_PASSWORD: z.string().min(8),
  SEED_OFFICER_NAME: z.string().min(2),
  SEED_OFFICER_EMAIL: z.string().email().toLowerCase(),
  SEED_OFFICER_PASSWORD: z.string().min(8),
  SEED_CITIZEN_NAME: z.string().min(2).optional(),
  SEED_CITIZEN_EMAIL: z.string().email().toLowerCase().optional(),
  SEED_CITIZEN_PASSWORD: z.string().min(8).optional(),
});

const INITIAL_DEPARTMENTS = [
  {
    name: 'Roads & Street Infrastructure',
    code: 'ROADS',
    description: 'Potholes, road surface damage, and public street lighting.',
    supportedCategories: ['pothole', 'broken_streetlight'],
    contactEmail: 'roads-ops@example.org',
  },
  {
    name: 'Sanitation & Solid Waste',
    code: 'SANITATION',
    description: 'Garbage accumulation, overflowing public bins, and street cleaning.',
    supportedCategories: ['garbage'],
    contactEmail: 'sanitation-ops@example.org',
  },
  {
    name: 'Water Supply & Drainage',
    code: 'WATER_SEWER',
    description: 'Water main leakage and sewerage overflow response.',
    supportedCategories: ['water_leakage', 'sewerage_problem'],
    contactEmail: 'water-ops@example.org',
  },
] as const;

async function runSeed(): Promise<void> {
  const env = getEnv();
  const parsedSeed = seedEnvSchema.safeParse(process.env);
  if (!parsedSeed.success) {
    const details = parsedSeed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(
      `Missing or invalid SEED_* environment variables for seeding: ${details}. Configure them in backend/.env.`,
    );
  }

  const seed = parsedSeed.data;
  await connectDatabase(env.MONGODB_URI);

  try {
    for (const dept of INITIAL_DEPARTMENTS) {
      await DepartmentModel.findOneAndUpdate(
        { code: dept.code },
        { $set: { ...dept, isActive: true } },
        { upsert: true, new: true, runValidators: true },
      );
    }

    const roadsDepartment = await DepartmentModel.findOne({ code: 'ROADS' });
    if (!roadsDepartment) {
      throw new Error('Failed to upsert default ROADS department');
    }

    const adminHash = await bcrypt.hash(seed.SEED_ADMIN_PASSWORD, 10);
    await UserModel.findOneAndUpdate(
      { email: seed.SEED_ADMIN_EMAIL },
      {
        $set: {
          name: seed.SEED_ADMIN_NAME,
          email: seed.SEED_ADMIN_EMAIL,
          passwordHash: adminHash,
          role: 'admin',
          departmentId: null,
          isActive: true,
        },
      },
      { upsert: true, new: true, runValidators: true },
    );

    const officerHash = await bcrypt.hash(seed.SEED_OFFICER_PASSWORD, 10);
    await UserModel.findOneAndUpdate(
      { email: seed.SEED_OFFICER_EMAIL },
      {
        $set: {
          name: seed.SEED_OFFICER_NAME,
          email: seed.SEED_OFFICER_EMAIL,
          passwordHash: officerHash,
          role: 'officer',
          departmentId: roadsDepartment._id,
          isActive: true,
        },
      },
      { upsert: true, new: true, runValidators: true },
    );

    if (seed.SEED_CITIZEN_EMAIL && seed.SEED_CITIZEN_PASSWORD && seed.SEED_CITIZEN_NAME) {
      const citizenHash = await bcrypt.hash(seed.SEED_CITIZEN_PASSWORD, 10);
      await UserModel.findOneAndUpdate(
        { email: seed.SEED_CITIZEN_EMAIL },
        {
          $set: {
            name: seed.SEED_CITIZEN_NAME,
            email: seed.SEED_CITIZEN_EMAIL,
            passwordHash: citizenHash,
            role: 'citizen',
            departmentId: null,
            isActive: true,
          },
        },
        { upsert: true, new: true, runValidators: true },
      );
    }

    logger.info('Seeded departments and environment-configured accounts successfully');
  } finally {
    await disconnectDatabase();
  }
}

runSeed().catch((err) => {
  logger.error({ err }, 'Seed script failed');
  process.exit(1);
});
