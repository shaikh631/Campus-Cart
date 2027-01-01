import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import api from '../src/services/api';
import Notifications from '../src/pages/Notifications';

vi.mock('../src/services/api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn()
  }
}));

describe('Notifications', () => {
  beforeEach(() => {
    api.get.mockResolvedValue({
      data: {
        data: {
          unreadCount: 1,
          notifications: [{
            _id: 'notification-1',
            title: 'New purchase request',
            body: 'A student requested this item.',
            link: '/dashboard',
            createdAt: '2026-01-01T10:00:00.000Z',
            readAt: null
          }]
        }
      }
    });
    api.patch.mockResolvedValue({ data: { success: true } });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('loads notifications and marks an unread item as read', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><Notifications /></MemoryRouter>);

    expect(await screen.findByText('A student requested this item.')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Mark as read' }));

    await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/notifications/notification-1/read'));
    expect(screen.queryByRole('button', { name: 'Mark as read' })).toBeNull();
  });
});
