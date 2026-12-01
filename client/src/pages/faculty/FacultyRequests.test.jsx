import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { correctionAPI, leaveAPI } from '../../services/api';
import { ToastProvider } from '../../context/ToastContext';
import FacultyRequests from './FacultyRequests';

vi.mock('../../services/api', () => ({
  leaveAPI: {
    getPending: vi.fn(),
    review: vi.fn(),
  },
  correctionAPI: {
    getPending: vi.fn(),
    reply: vi.fn(),
  },
}));

describe('Faculty correction reviews', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    leaveAPI.getPending.mockResolvedValue({ data: { data: [] } });
    correctionAPI.getPending.mockResolvedValue({
      data: {
        data: [{
          _id: 'correction-1',
          student: { name: 'QA Student', rollNumber: 'QA001' },
          attendance: {
            subject: { name: 'Test Subject' },
            date: '2026-11-10T00:00:00.000Z',
          },
          reason: 'I attended this class',
          evidence: '',
          status: 'pending',
          thread: [],
        }],
      },
    });
    correctionAPI.reply.mockResolvedValue({ data: { data: { status: 'approved' } } });
  });

  it('sends the API action and corrected status when approving a correction', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <FacultyRequests />
      </ToastProvider>
    );

    await screen.findByText('No Pending Leave Requests');
    await user.click(screen.getByRole('button', { name: /Correction Tickets/ }));
    await user.click(screen.getByRole('button', { name: 'Respond / Resolve' }));
    await user.type(screen.getByPlaceholderText('Explain your finding or confirmation...'), 'Verified');
    await user.click(screen.getByRole('button', { name: 'Send Reply' }));

    await waitFor(() => {
      expect(correctionAPI.reply).toHaveBeenCalledWith('correction-1', {
        message: 'Verified',
        action: 'approve',
        newStatus: 'present',
      });
    });
  });

  it('rejects an empty correction reply', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <FacultyRequests />
      </ToastProvider>
    );

    await screen.findByText('No Pending Leave Requests');
    await user.click(screen.getByRole('button', { name: /Correction Tickets/ }));
    await user.click(screen.getByRole('button', { name: 'Respond / Resolve' }));
    fireEvent.submit(screen.getByPlaceholderText('Explain your finding or confirmation...').closest('form'));

    expect(correctionAPI.reply).not.toHaveBeenCalled();
  });
});
