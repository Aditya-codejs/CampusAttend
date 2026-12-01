import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProtectedRoute from './ProtectedRoute';
import { useAuth } from '../../context/AuthContext';

vi.mock('../../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const renderRoutes = () => render(
  <MemoryRouter initialEntries={['/admin']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <Routes>
      <Route
        path="/admin"
        element={(
          <ProtectedRoute allowedRoles={['admin']}>
            <h1>Admin area</h1>
          </ProtectedRoute>
        )}
      />
      <Route path="/login" element={<h1>Login page</h1>} />
      <Route path="/student" element={<h1>Student dashboard</h1>} />
    </Routes>
  </MemoryRouter>
);

describe('Protected routes', () => {
  beforeEach(() => {
    useAuth.mockReturnValue({ user: null, loading: false });
  });

  it('redirects signed-out visitors to login', () => {
    renderRoutes();
    expect(screen.getByRole('heading', { name: 'Login page' })).toBeInTheDocument();
  });

  it('redirects a signed-in user away from a role they do not have', () => {
    useAuth.mockReturnValue({ user: { role: 'student' }, loading: false });
    renderRoutes();
    expect(screen.getByRole('heading', { name: 'Student dashboard' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Admin area' })).not.toBeInTheDocument();
  });

  it('renders the protected content for an allowed role', () => {
    useAuth.mockReturnValue({ user: { role: 'admin' }, loading: false });
    renderRoutes();
    expect(screen.getByRole('heading', { name: 'Admin area' })).toBeInTheDocument();
  });
});
