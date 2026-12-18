import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '@/app/providers/authContext';
import { LandingPage } from '@/features/landing/pages/LandingPage';

function renderWithAuth(authOverrides: Partial<AuthContextValue> = {}) {
  const value: AuthContextValue = {
    user: null,
    isLoading: false,
    refreshUser: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...authOverrides,
  };

  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('LandingPage', () => {
  it('renders CivicPulse AI identity, reporting CTA, and clearly labelled demo snapshot', () => {
    renderWithAuth();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /explainable, prioritized/i,
    );
    expect(screen.getAllByRole('link', { name: /report an issue/i }).length).toBeGreaterThan(0);
    expect(screen.getByText(/sample demo snapshot/i)).toBeInTheDocument();
  });
});
