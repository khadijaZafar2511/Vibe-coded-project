import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '@/app/providers/authContext';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';

function renderWithMockAuth(ui: JSX.Element, overrides: Partial<AuthContextValue> = {}) {
  const value: AuthContextValue = {
    user: null,
    isLoading: false,
    refreshUser: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...overrides,
  };

  return {
    value,
    ...render(
      <AuthContext.Provider value={value}>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthContext.Provider>,
    ),
  };
}

describe('Authentication pages', () => {
  it('shows validation errors on empty login submit', async () => {
    const user = userEvent.setup();
    const { value } = renderWithMockAuth(<LoginPage />);

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/enter your password/i)).toBeInTheDocument();
    expect(value.login).not.toHaveBeenCalled();
  });

  it('validates password match on citizen registration and discloses citizen-only policy', async () => {
    const user = userEvent.setup();
    const { value } = renderWithMockAuth(<RegisterPage />);

    expect(screen.getByRole('alert')).toHaveTextContent(/creates citizen accounts only/i);

    await user.type(screen.getByLabelText(/full name/i), 'Alex Citizen');
    await user.type(screen.getByLabelText(/email address/i), 'alex@example.org');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Different123!');
    await user.click(screen.getByRole('button', { name: /create citizen account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    await waitFor(() => expect(value.register).not.toHaveBeenCalled());
  });
});
