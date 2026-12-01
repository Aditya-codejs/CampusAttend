import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StudentRegister from './StudentRegister';
import { academicAPI, authAPI } from '../../services/api';
import toast from 'react-hot-toast';

vi.mock('../../services/api', () => ({
  academicAPI: {
    getCourses: vi.fn(),
    getSections: vi.fn(),
  },
  authAPI: {
    registerStudent: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const renderRegistration = () => render(
  <MemoryRouter initialEntries={['/register/student']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <Routes>
      <Route path="/register/student" element={<StudentRegister />} />
      <Route path="/login" element={<h1>Login destination</h1>} />
    </Routes>
  </MemoryRouter>
);

describe('Student registration workflow', () => {
  const fillField = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

  beforeEach(() => {
    academicAPI.getCourses.mockResolvedValue({ data: { data: [] } });
    academicAPI.getSections.mockResolvedValue({ data: { data: [] } });
    authAPI.registerStudent.mockResolvedValue({ data: { success: true } });
  });

  it('rejects mismatched passwords without sending the form', async () => {
    const user = userEvent.setup();
    renderRegistration();

    fillField('Full Name *', 'Test Student');
    fillField('Email *', 'student@example.test');
    fillField('Password *', 'secret123');
    fillField('Confirm Password *', 'different');
    await user.click(screen.getByRole('button', { name: 'Register as Student' }));

    expect(toast.error).toHaveBeenCalledWith('Passwords do not match');
    expect(authAPI.registerStudent).not.toHaveBeenCalled();
  });

  it('submits registration and navigates to login on success', async () => {
    const user = userEvent.setup();
    renderRegistration();

    fillField('Full Name *', 'Test Student');
    fillField('Email *', 'student@example.test');
    fillField('Password *', 'secret123');
    fillField('Confirm Password *', 'secret123');
    fillField('Roll Number', 'TEST001');
    await user.click(screen.getByRole('button', { name: 'Register as Student' }));

    await waitFor(() => expect(authAPI.registerStudent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Test Student',
        email: 'student@example.test',
        password: 'secret123',
        rollNumber: 'TEST001',
      })
    ));
    expect(await screen.findByRole('heading', { name: 'Login destination' })).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith('Registration successful! Please log in.');
  });

  it('displays the API error and remains on the form when registration fails', async () => {
    const user = userEvent.setup();
    authAPI.registerStudent.mockRejectedValue({
      response: { data: { error: 'Email already registered' } },
    });
    renderRegistration();

    fillField('Full Name *', 'Test Student');
    fillField('Email *', 'student@example.test');
    fillField('Password *', 'secret123');
    fillField('Confirm Password *', 'secret123');
    await user.click(screen.getByRole('button', { name: 'Register as Student' }));

    expect(await screen.findByRole('heading', { name: 'Student Registration' })).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith('Email already registered');
  });
});
