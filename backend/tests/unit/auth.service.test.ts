import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getEnv } from '../../src/config/env.js';
import {
  generateCsrfToken,
  getCurrentUserProfile,
  loginUser,
  registerCitizen,
  signAccessToken,
} from '../../src/modules/auth/auth.service.js';
import { UserModel } from '../../src/modules/users/user.model.js';
import { ConflictError, ForbiddenError, UnauthorizedError } from '../../src/utils/errors.js';

describe('auth.service unit tests', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('signs a JWT containing sub and role claims verifiable with JWT_SECRET', () => {
    const userId = new mongoose.Types.ObjectId();
    const token = signAccessToken({ _id: userId, role: 'officer' });
    const decoded = jwt.verify(token, getEnv().JWT_SECRET) as { sub: string; role: string };

    expect(decoded.sub).toBe(userId.toString());
    expect(decoded.role).toBe('officer');
  });

  it('generates distinct 48-character hex CSRF tokens', () => {
    const first = generateCsrfToken();
    const second = generateCsrfToken();

    expect(first).toMatch(/^[0-9a-f]{48}$/);
    expect(second).toMatch(/^[0-9a-f]{48}$/);
    expect(first).not.toBe(second);
  });

  it('throws ConflictError when registering an email that already exists', async () => {
    vi.spyOn(UserModel, 'findOne').mockResolvedValue({ _id: new mongoose.Types.ObjectId() } as never);
    const createSpy = vi.spyOn(UserModel, 'create');

    await expect(
      registerCitizen({
        name: 'Existing User',
        email: 'existing@example.org',
        password: 'Password123!',
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    expect(createSpy).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedError when loginUser cannot find the email', async () => {
    const selectMock = vi.fn().mockResolvedValue(null);
    vi.spyOn(UserModel, 'findOne').mockReturnValue({ select: selectMock } as never);

    await expect(
      loginUser({ email: 'missing@example.org', password: 'Password123!' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    expect(selectMock).toHaveBeenCalledWith('+passwordHash');
  });

  it('throws ForbiddenError (ACCOUNT_INACTIVE) when an inactive user attempts to log in', async () => {
    const selectMock = vi.fn().mockResolvedValue({
      _id: new mongoose.Types.ObjectId(),
      isActive: false,
      passwordHash: 'hashed',
      role: 'citizen',
    });
    vi.spyOn(UserModel, 'findOne').mockReturnValue({ select: selectMock } as never);
    const compareSpy = vi.spyOn(bcrypt, 'compare');

    await expect(
      loginUser({ email: 'inactive@example.org', password: 'Password123!' }),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'ACCOUNT_INACTIVE',
    });

    await expect(
      loginUser({ email: 'inactive@example.org', password: 'Password123!' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(compareSpy).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedError when loginUser receives an incorrect password', async () => {
    const passwordHash = await bcrypt.hash('CorrectPass123!', 4);
    const selectMock = vi.fn().mockResolvedValue({
      _id: new mongoose.Types.ObjectId(),
      isActive: true,
      passwordHash,
      role: 'citizen',
    });
    vi.spyOn(UserModel, 'findOne').mockReturnValue({ select: selectMock } as never);

    await expect(
      loginUser({ email: 'user@example.org', password: 'WrongPassword!' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('throws UnauthorizedError in getCurrentUserProfile when user is missing or inactive', async () => {
    vi.spyOn(UserModel, 'findById').mockResolvedValueOnce(null as never);
    await expect(getCurrentUserProfile('507f1f77bcf86cd799439011')).rejects.toBeInstanceOf(
      UnauthorizedError,
    );

    vi.spyOn(UserModel, 'findById').mockResolvedValueOnce({ isActive: false } as never);
    await expect(getCurrentUserProfile('507f1f77bcf86cd799439011')).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('returns SafeUserDto in getCurrentUserProfile for an active user', async () => {
    const id = new mongoose.Types.ObjectId();
    const createdAt = new Date('2026-01-01T00:00:00.000Z');
    vi.spyOn(UserModel, 'findById').mockResolvedValue({
      _id: id,
      name: 'Active Citizen',
      email: 'active@example.org',
      role: 'citizen',
      departmentId: null,
      isActive: true,
      createdAt,
    } as never);

    const profile = await getCurrentUserProfile(id.toString());

    expect(profile).toEqual({
      id: id.toString(),
      name: 'Active Citizen',
      email: 'active@example.org',
      role: 'citizen',
      departmentId: null,
      isActive: true,
      createdAt: createdAt.toISOString(),
    });
  });
});
