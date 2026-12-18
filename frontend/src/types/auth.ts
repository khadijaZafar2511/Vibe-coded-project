export type UserRole = 'citizen' | 'admin' | 'officer';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterCitizenPayload {
  name: string;
  email: string;
  password: string;
}
