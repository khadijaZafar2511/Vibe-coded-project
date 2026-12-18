import type { UserRole } from '../../types/common.js';
import type { UserDocument } from './user.model.js';

export interface SafeUserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId: string | null;
  isActive: boolean;
  createdAt: string;
}

export function toSafeUserDto(user: UserDocument): SafeUserDto {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    departmentId: user.departmentId ? user.departmentId.toString() : null,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
  };
}
