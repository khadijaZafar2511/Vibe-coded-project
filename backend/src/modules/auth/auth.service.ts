import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { getEnv } from '../../config/env.js';
import { ConflictError, ForbiddenError, UnauthorizedError } from '../../utils/errors.js';
import { UserModel, type UserDocument } from '../users/user.model.js';
import { toSafeUserDto, type SafeUserDto } from '../users/user.types.js';
import type { LoginInput, RegisterCitizenInput } from './auth.validator.js';

const BCRYPT_SALT_ROUNDS = 10;

export function signAccessToken(user: Pick<UserDocument, '_id' | 'role'>): string {
  const env = getEnv();
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    },
  );
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

export async function registerCitizen(
  input: RegisterCitizenInput,
): Promise<{ user: SafeUserDto; token: string }> {
  const existing = await UserModel.findOne({ email: input.email });
  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  const user = await UserModel.create({
    name: input.name,
    email: input.email,
    passwordHash,
    role: 'citizen',
    departmentId: null,
    isActive: true,
  });

  const token = signAccessToken(user);
  return {
    user: toSafeUserDto(user),
    token,
  };
}

export async function loginUser(input: LoginInput): Promise<{ user: SafeUserDto; token: string }> {
  const user = await UserModel.findOne({ email: input.email }).select('+passwordHash');
  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (!user.isActive) {
    throw new ForbiddenError('This account has been deactivated', 'ACCOUNT_INACTIVE');
  }

  const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordMatches) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const token = signAccessToken(user);
  return {
    user: toSafeUserDto(user),
    token,
  };
}

export async function getCurrentUserProfile(userId: string): Promise<SafeUserDto> {
  const user = await UserModel.findById(userId);
  if (!user || !user.isActive) {
    throw new UnauthorizedError('Account not found or inactive');
  }
  return toSafeUserDto(user);
}
