import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import Sidebar from './Sidebar';
import { useAuth } from '../../context/AuthContext';

vi.mock('../../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

describe('Sidebar navigation', () => {
  it('shows faculty links and navigates to attendance marking', async () => {
    useAuth.mockReturnValue({ user: { name: 'Faculty User', role: 'faculty' } });
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/faculty']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Sidebar isOpen={false} onClose={vi.fn()} />
        <Routes>
          <Route path="/faculty" element={<h1>Faculty dashboard</h1>} />
          <Route path="/faculty/mark-attendance" element={<h1>Mark attendance view</h1>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Mark Attendance/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /User Management/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Mark Attendance/ }));
    expect(screen.getByRole('heading', { name: 'Mark attendance view' })).toBeInTheDocument();
  });
});
