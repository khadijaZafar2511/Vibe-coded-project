import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '@/app/providers/authContext';
import { ProtectedRoute } from '@/app/router/ProtectedRoute';
import type { AuthUser } from '@/types/auth';

function renderProtected(user: AuthUser | null) {
  const value: AuthContextValue = {
    user,
    isLoading: false,
    refreshUser: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  };

  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <div>Admin Workspace</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to login', () => {
    renderProtected(null);
    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  it('blocks authenticated citizens from admin routes', () => {
    renderProtected({
      id: '1',
      name: 'Citizen User',
      email: 'citizen@example.org',
      role: 'citizen',
      departmentId: null,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    expect(screen.getByText(/access restricted/i)).toBeInTheDocument();
    expect(screen.queryByText('Admin Workspace')).not.toBeInTheDocument();
  });

  it('renders admin route when user has admin role', () => {
    renderProtected({
      id: '2',
      name: 'Admin User',
      email: 'admin@example.org',
      role: 'admin',
      departmentId: null,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    expect(screen.getByText('Admin Workspace')).toBeInTheDocument();
  });
});
